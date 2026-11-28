import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cargoEdition } from './edition-check.mjs';
import { filesBelow } from './architecture-check.mjs';

function publicHostSource(source) {
  if (/\binclude(?:_str|_bytes)?\s*!|#\s*\[[^\]]*\bpath\s*=/.test(source)) throw new Error('Host source inclusion is forbidden');
}

export function rustHostGraph(metadata, host, core) {
  if (metadata.workspace_root !== host || metadata.workspace_members.length !== 1 || !metadata.resolve?.nodes?.length) {
    throw new Error('Host must have an independent resolved workspace');
  }
  const root = metadata.packages.find(pkg => metadata.workspace_members.includes(pkg.id));
  if (root?.manifest_path !== join(host, 'Cargo.toml')) throw new Error('Unexpected host workspace root');
  for (const dep of root.dependencies) {
    if (dep.path ? dep.name !== 'memoswishd' || dep.path !== join(core, 'server/crates/memoswishd')
      : dep.source !== 'registry+https://github.com/rust-lang/crates.io-index') {
      throw new Error('Host dependencies must use public daemon API or crates.io');
    }
  }
  const failures = cargoEdition(core, metadata, undefined, { host: { name: root.name, path: host } });
  if (failures.length) throw new Error(failures.join('\n'));
  for (const file of filesBelow(join(host, 'src'), '.rs')) {
    publicHostSource(readFileSync(file, 'utf8'));
  }
}
