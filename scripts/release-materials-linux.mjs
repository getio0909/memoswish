import './legacy-environment.cjs';
// 复用官方镜像与宿主 binutils；容器只编译，材料图与许可核验沿用原入口。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { digest } from './release-cargo-graph.mjs';

export const linuxDefinition = 'deploy/release/linux-x86_64.Containerfile';
// execFileSync 沿用系统 PATH 查找；显式覆盖作为单个程序路径传入，不经 shell。
export const podman = process.env.MEMOSWISH_PODMAN || 'podman';
const commandSettings = { encoding: 'utf8', timeout: 1800000, maxBuffer: 256 * 1024 * 1024 };
const execute = (program, args, { combineOutput = false, ...options } = {}) => {
  const settings = { ...commandSettings, ...options };
  try {
    if (!combineOutput) return execFileSync(program, args, settings);
    const result = spawnSync(program, args, settings);
    if (result.error) throw result.error;
    assert.equal(result.status, 0, 'Container log inspection failed');
    return result.stdout + result.stderr;
  } catch (error) {
    if (program === podman && error.code === 'ENOENT') {
      throw Object.assign(new Error('Podman executable unavailable; install rootless Podman on PATH or set MEMOSWISH_PODMAN'), { code: 'PODMAN_NOT_FOUND' });
    }
    throw error;
  }
};
export function linuxPolicy(load) {
  const definition = load(linuxDefinition).toString();
  const image = definition.match(/^FROM (docker\.io\/library\/rust:(\d+\.\d+\.\d+)-bookworm@sha256:[a-f0-9]{64}) AS build$/m);
  const smoke = definition.match(/^FROM (docker\.io\/library\/debian:bookworm-slim@sha256:[a-f0-9]{64}) AS smoke$/m);
  assert(image && smoke && definition.includes(`LABEL memoswish.rust="${image[2]}" memoswish.glibc="2.36"`), 'Invalid Linux release definition');
  return { image: image[1], digest: image[1].split('@')[1], toolchain: image[2], glibc_floor: '2.36', smoke_image: smoke[1] };
}
export function compareVersions(a, b) {
  const left = a.split('.').map(Number), right = b.split('.').map(Number);
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}
export function requiredGlibc(binary, floor, runner = execute) {
  assert(/^\d+\.\d+(?:\.\d+)?$/.test(floor), 'Invalid GLIBC floor');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'memoswish-glibc-'));
  try {
    const file = path.join(temp, 'memoswishd'); fs.writeFileSync(file, binary);
    const output = runner('readelf', ['--version-info', '--wide', file], { env: { ...process.env, LC_ALL: 'C' } });
    // 只读取版本需求段，排除符号表和版本定义中的同名字符串。
    const needs = output.split(/(?=Version (?:symbols|definition|needs) section)/)
      .filter(section => section.startsWith('Version needs section')).join('\n');
    assert(needs, 'Missing ELF version requirements');
    const names = [...needs.matchAll(/Name: (GLIBC_\S+)/g)].map(m => m[1]);
    assert(names.length > 0 && names.every(n => /^GLIBC_\d+\.\d+(?:\.\d+)?$/.test(n)), 'Unknown GLIBC requirement');
    const maximum = names.map(n => n.slice(6)).sort(compareVersions).at(-1);
    assert(compareVersions(maximum, floor) <= 0, `GLIBC requirement ${maximum} exceeds floor ${floor}`);
    return maximum;
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
}
export function linuxBuildContext(checkout, policy, runner = execute, target = 'x86_64-unknown-linux-gnu', cargoHome = path.join(os.homedir(), '.cache', 'memoswish-release', 'cargo')) {
  assert.equal(process.platform, 'linux', 'Linux release requires a Linux build host');
  const arch = { 'x86_64-unknown-linux-gnu': 'x64', 'aarch64-unknown-linux-gnu': 'arm64' }[target];
  assert.equal(process.arch, arch, 'Linux release requires a native build host');
  assert.equal(runner(podman, ['info', '--format', '{{.Host.Security.Rootless}}']).trim(), 'true', 'Rootless Podman required');
  fs.mkdirSync(cargoHome, { recursive: true });
  for (const name of ['config', 'config.toml', 'credentials', 'credentials.toml']) assert(!fs.existsSync(path.join(cargoHome, name)), 'Unqualified release cache configuration');
  const base = ['run', '--rm', '--platform', arch === 'x64' ? 'linux/amd64' : 'linux/arm64', '--read-only', '--cap-drop=all', '--security-opt=no-new-privileges',
    '--volume', `${checkout}:/SOURCE:ro`, '--volume', `${cargoHome}:/CARGO:rw`,
    '--env', 'CARGO_HOME=/CARGO', '--env', `RUSTUP_TOOLCHAIN=${policy.toolchain}`, '--workdir', '/SOURCE/server'];
  const probe = command => runner(podman, [...base, policy.image, ...command]).trim();
  const rustc = probe(['rustc', '-vV']), cargo = probe(['cargo', '-V']);
  assert(rustc.startsWith(`rustc ${policy.toolchain} `) && cargo.startsWith(`cargo ${policy.toolchain} `), 'Container toolchain mismatch');
  assert.equal(probe(['getconf', 'GNU_LIBC_VERSION']), `glibc ${policy.glibc_floor}`, 'Container GLIBC floor mismatch');
  return {
    rustc, cargo, cargoHome, container: policy,
    runner(program, args, options) {
      assert.equal(program, 'cargo', 'Unsupported container build command');
      const directory = options.env.CARGO_TARGET_DIR;
      assert.equal(options.env.CARGO_BUILD_BUILD_DIR, directory, 'Split build outputs');
      const result = runner(podman, [...base, '--volume', `${directory}:/BUILD:rw`,
        '--env', 'CARGO_BUILD_JOBS=16', '--env', 'CARGO_TARGET_DIR=/BUILD', '--env', 'CARGO_BUILD_BUILD_DIR=/BUILD', policy.image, 'cargo', ...args]);
      // 容器固定路径保证二进制可复现，回执映射回独占宿主目录供既有所有权检查。
      return result.trim().split('\n').map(line => {
        const message = JSON.parse(line);
        return JSON.stringify(message, (_key, value) => typeof value === 'string'
          ? value.replaceAll('/SOURCE', checkout).replaceAll('/BUILD', directory).replaceAll('/CARGO', cargoHome) : value);
      }).join('\n');
    },
  };
}

// 异步等待客户端完成，信号只取消本次验收；启动尚未完成时不得提前清理后再遗留迟到容器。
const executeSmoke = async (program, args, { combineOutput = false, ...options } = {}) => {
  try {
    // 独立进程组避免终端信号同时杀死启动客户端；仍保留引用并等待其完成。
    const result = await new Promise((resolve, reject) => {
      const child = spawn(program, args, { ...options, timeout: commandSettings.timeout, detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
      const stdout = [], stderr = [];
      let size = 0, failure;
      const collect = chunks => chunk => {
        if (failure) return;
        size += chunk.length;
        if (size > commandSettings.maxBuffer) {
          failure = new Error('Container output exceeded budget');
          child.kill('SIGTERM');
        } else chunks.push(chunk);
      };
      child.stdout.on('data', collect(stdout)); child.stderr.on('data', collect(stderr));
      child.on('error', error => { failure = error; });
      // close 是客户端与输出管道均已结束的屏障，清理不得早于此处。
      child.on('close', (code, signal) => {
        if (failure) reject(failure);
        else if (code !== 0 || signal) reject(new Error('Container command failed'));
        else resolve({ stdout: Buffer.concat(stdout).toString(), stderr: Buffer.concat(stderr).toString() });
      });
    });
    return result.stdout + (combineOutput ? result.stderr : '');
  } catch (error) {
    if (program === podman && error.code === 'ENOENT') {
      throw Object.assign(new Error('Podman executable unavailable; install rootless Podman on PATH or set MEMOSWISH_PODMAN'), { code: 'PODMAN_NOT_FOUND' });
    }
    throw error;
  }
};

export function checkLinuxSmoke(report, binary, policy, version) {
  assert.equal(report.result, 'PASS', 'Floor smoke did not pass');
  assert.equal(report.image, policy.smoke_image, 'Floor smoke image mismatch');
  assert.equal(report.version, `memoswishd ${version}`, 'Floor smoke version mismatch');
  assert.equal(report.readyz, 200, 'Floor smoke readiness mismatch');
  assert.equal(report.binary_sha256, digest(binary), 'Floor smoke packaged binary digest mismatch');
}

export async function smokeLinux(binary, config, policy, version, runner = executeSmoke, fetcher = fetch) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'memoswish-floor-smoke-'));
  const snapshot = path.join(temp, 'memoswishd');
  const owned = [];
  const cancellation = new AbortController();
  const interrupt = signal => cancellation.abort(Object.assign(new Error(`Floor smoke interrupted by ${signal}`), { code: signal }));
  const onInt = () => interrupt('SIGINT'), onTerm = () => interrupt('SIGTERM');
  process.on('SIGINT', onInt); process.on('SIGTERM', onTerm);
  // 名称在发起启动前确定，CID 文件留在私有目录；启动响应丢失时仍能精确回收。
  const start = async args => {
    cancellation.signal.throwIfAborted();
    const name = `memoswish-floor-${randomUUID()}`;
    const cidfile = path.join(temp, `${name}.cid`);
    owned.push(name);
    const output = await runner(podman, [...base, '--name', name, '--cidfile', cidfile, ...args]);
    cancellation.signal.throwIfAborted();
    return { name, output };
  };
  const base = ['run', '--rm', '--platform', 'linux/amd64', '--read-only', '--cap-drop=all', '--security-opt=no-new-privileges'];
  let report;
  try {
    fs.copyFileSync(binary, snapshot); fs.chmodSync(snapshot, 0o755);
    const binarySha256 = digest(fs.readFileSync(snapshot));
    fs.writeFileSync(path.join(temp, 'config.toml'), config.replace('127.0.0.1:8787', '127.0.0.1:0').replace('data_dir = "./data"', 'health_bind = "127.0.0.1:0"\ndata_dir = "/state/data"'));
    const volumes = ['--volume', `${temp}:/input:ro`];
    assert.equal((await start([...volumes, policy.smoke_image, '/input/memoswishd', '--version'])).output.trim(), `memoswishd ${version}`, 'Floor binary version mismatch');
    const { name: container } = await start(['--detach', '--network=host', '--tmpfs', '/state:rw', ...volumes,
      policy.smoke_image, '/input/memoswishd', '--config', '/input/config.toml', 'serve']);
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      cancellation.signal.throwIfAborted();
      const logs = await runner(podman, ['logs', container], { combineOutput: true });
      cancellation.signal.throwIfAborted();
      const address = logs.replace(/\x1b\[[0-9;]*m/g, '').match(/listening.*addr=(127\.0\.0\.1:\d+)/)?.[1];
      if (address) {
        try {
          const response = await fetcher(`http://${address}/readyz`, { signal: AbortSignal.any([cancellation.signal, AbortSignal.timeout(1000)]) });
          if (response.ok) { report = { image: policy.smoke_image, version: `memoswishd ${version}`, readyz: response.status, binary_sha256: binarySha256 }; break; }
        } catch {}
      }
      cancellation.signal.throwIfAborted();
      assert.equal((await runner(podman, ['inspect', '--format', '{{.State.Running}}', container])).trim(), 'true', 'Floor daemon exited before readiness');
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (!report) throw new Error('Floor daemon readiness timed out');
  } finally {
    try {
      // 每个启动都已结束才进入清理；即使一个回收失败，也尝试其他本次容器。
      const results = await Promise.allSettled(owned.map(async name => runner(podman, ['rm', '--ignore', '--force', name])));
      const failed = results.find(result => result.status === 'rejected');
      if (failed) throw failed.reason;
    } finally {
      fs.rmSync(temp, { recursive: true, force: true });
      process.removeListener('SIGINT', onInt); process.removeListener('SIGTERM', onTerm);
    }
  }
  cancellation.signal.throwIfAborted();
  return report;
}
