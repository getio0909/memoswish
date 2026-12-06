// 从两个独立的公开提交生成归档。共享许可及部署文件来自完整仓，程序只从服务端提交构建。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildServer, deploymentExecutables, deploymentFiles } from './release-materials.mjs';
import { archiveReader, checkExecutable, packageIdentity, run, stageServer, verifyServer } from './release-server-package.mjs';

function pinnedTree(directory, commit) {
  assert.match(commit, /^[0-9a-f]{40}$/);
  const git = (args, encoding = 'utf8') => run('git', ['--no-replace-objects', ...args], { cwd: directory, encoding });
  assert.equal(git(['rev-parse', 'HEAD']).trim(), commit, 'Public checkout differs from pin');
  return {
    file: name => git(['show', commit + ':' + name], 'buffer'),
    names: () => git(['ls-tree', '-rz', '--name-only', commit]).split('\0').filter(Boolean),
    archive: sha => {
      assert.equal(sha, commit);
      return git(['archive', '--format=tar', sha], 'buffer');
    },
  };
}

function helpers(full, archive, temp, create) {
  const names = deploymentFiles(full.names());
  if (create) {
    for (const name of names) {
      const file = path.join(temp, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, full.file(name), { mode: 0o644 });
    }
    for (const name of deploymentExecutables) fs.chmodSync(path.join(temp, name), 0o755);
    run('tar', ['-czf', archive, '-C', temp, '--files-from=-'], { input: names.join('\n') + '\n' });
  }
  const reader = archiveReader(archive);
  assert.deepEqual(reader.names.sort(), names, 'Unexpected helper inventory');
  for (const name of names) assert(reader.get(name).equals(full.file(name)), 'Helper differs from pinned full source: ' + name);
  for (const name of deploymentExecutables) checkExecutable(reader, name);
}

export function deliver([mode, serverPath, serverSha, fullPath, fullSha, version, target, distPath, input]) {
  assert(['build', 'package', 'verify', 'helpers', 'verify-helpers'].includes(mode), 'Unknown delivery operation');
  assert(['x86_64-unknown-linux-gnu', 'aarch64-unknown-linux-gnu'].includes(target), 'Expected native Linux target');
  const server = pinnedTree(serverPath, serverSha), full = pinnedTree(fullPath, fullSha);
  const load = name => (name.startsWith('server/') || name.startsWith('deploy/release/') ? server : full).file(name);
  assert.match(version, /^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/);
  const expected = packageIdentity({ sha: serverSha, tag: 'v' + version, candidate: version.includes('-') }, load);
  const dist = path.resolve(distPath);
  fs.mkdirSync(dist, { recursive: true });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'memoswish-package-'));
  try {
    if (mode.endsWith('helpers')) {
      helpers(full, path.join(dist, 'memoswish-deployment-helpers.tar.gz'), temp, mode === 'helpers');
      return;
    }
    const stem = 'memoswishd-' + version + '-' + target;
    const archive = path.join(dist, stem + '.tar.gz'), sbom = path.join(dist, stem + '.cdx.json');
    if (mode !== 'verify') {
      const materials = mode === 'build' ? path.join(temp, 'build') : path.resolve(input);
      if (mode === 'build') buildServer({ source_sha: serverSha, target, repository: serverPath, out: materials });
      const out = path.join(temp, 'stage');
      stageServer({ out, target, binary: path.join(materials, 'memoswishd'), materials }, expected, load, server.archive, [], true);
      run('tar', ['-czf', archive, '-C', out, '-T', path.join(out, 'package-files.txt')]);
      fs.copyFileSync(path.join(out, 'materials/cargo.cdx.json'), sbom);
    }
    const reader = archiveReader(archive);
    verifyServer(reader, { target, profile: 'community-server' }, expected, load, server.archive, { mappedRelease: true });
    assert(reader.get('materials/cargo.cdx.json').equals(fs.readFileSync(sbom)), 'External SBOM differs from tarball');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) deliver(process.argv.slice(2));
