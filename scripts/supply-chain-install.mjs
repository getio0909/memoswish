import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolPins } from './supply-chain-policy.mjs';

export function checksum(bytes, expected) {
  assert.match(expected, /^[a-f0-9]{64}$/);
  assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, 'Tool download checksum mismatch');
}

function run(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8', timeout: 180000, maxBuffer: 8 * 1024 * 1024 });
  assert(!result.error && result.status === 0, `${command}: verified install failed: ${result.error?.message ?? result.stderr}`);
  return result.stdout;
}

export function install(directory) {
  assert(process.platform === 'linux' && process.arch === 'x64', 'Pinned installer supports Linux x86_64 only; coverage gap on other hosts');
  const destination = resolve(directory);
  mkdirSync(destination, { recursive: true });
  const temp = mkdtempSync(join(tmpdir(), 'memoswish-supply-chain-install-'));
  try {
    for (const tool of toolPins()) {
      const archive = join(temp, tool.name + '.download');
      run('curl', ['--fail', '--silent', '--show-error', '--location', '--proto', '=https', '--connect-timeout', '15', '--max-time', '120', tool.url, '-o', archive]);
      checksum(readFileSync(archive), tool.sha256);
      let binary = archive;
      if (tool.format === 'tar.xz') {
        run('tar', ['-xJf', archive, '-C', temp, tool.member]);
        binary = join(temp, tool.member);
      } else assert.equal(tool.format, 'binary', 'Unsupported tool archive');
      chmodSync(binary, 0o755);
      assert.equal(run(binary, tool.version_args).trim().split('\n')[0], tool.version_line, 'Tool version mismatch');
      const staged = join(destination, `.${tool.name}.installing`);
      copyFileSync(binary, staged);
      chmodSync(staged, 0o755);
      renameSync(staged, join(destination, tool.name));
      console.log(`Installed checksum-verified ${tool.name} ${tool.version}`);
    }
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 3, 'Usage: node scripts/supply-chain-install.mjs <bin-dir>');
  install(process.argv[2]);
}
