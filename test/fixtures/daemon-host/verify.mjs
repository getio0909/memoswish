import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

import { cargoEdition } from '../../../scripts/edition-check.mjs';
import { rustHostGraph } from '../../../scripts/edition-host.mjs';

const fixture = import.meta.dirname;
const server = resolve(fixture, '../../../server');
const daemon = join(server, 'crates/memoswishd');
const host = mkdtempSync(join(tmpdir(), 'memoswish-daemon-host-'));
const env = { ...process.env, CARGO_TARGET_DIR: resolve(process.env.CARGO_TARGET_DIR || join(server, 'target')) };
const cargo = (args, stdio = 'inherit') => execFileSync(process.env.CARGO || 'cargo', args, {
  cwd: host, env, stdio, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024,
});

try {
  const manifest = readFileSync(join(fixture, 'Cargo.toml'), 'utf8');
  const path = '"../../../server/crates/memoswishd"';
  assert.equal(manifest.split(path).length, 2, 'Expected one local daemon dependency');
  writeFileSync(join(host, 'Cargo.toml'), manifest.replace(path, JSON.stringify(daemon)));
  copyFileSync(join(server, 'Cargo.lock'), join(host, 'Cargo.lock'));
  cpSync(join(fixture, 'src'), join(host, 'src'), { recursive: true });
  const metadata = JSON.parse(cargo(['metadata', '--format-version', '1'], 'pipe'));
  const core = resolve(server, '..');
  const coreMetadata = JSON.parse(cargo(['metadata', '--manifest-path', join(server, 'Cargo.toml'), '--locked', '--all-features', '--format-version', '1'], 'pipe'));
  assert.deepEqual(cargoEdition(core, coreMetadata), []);
  rustHostGraph(metadata, host, core);
  cargo(['run', '--locked', '--', join(host, 'installation')]);

  // 用单独编译的负例验证宿主不能访问私有组装接口。
  mkdirSync(join(host, 'src/bin'));
  writeFileSync(join(host, 'src/bin/private-api.rs'), 'use memoswishd::app::AppState;\nfn main() { let _ = std::mem::size_of::<AppState>(); }\n');
  assert.throws(() => cargo(['check', '--locked', '--bin', 'private-api'], 'pipe'),
    error => error.status !== 0 && /module `app` is private/.test(error.stderr));
  console.log('PASS private assembly API is inaccessible');
} finally {
  rmSync(host, { recursive: true, force: true });
}
