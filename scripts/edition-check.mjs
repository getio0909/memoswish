import { readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { allowed } from './architecture-check.mjs';

const registry = 'registry+https://github.com/rust-lang/crates.io-index';

// Cargo 负责 TOML 语义解析；本地清单额外禁止覆盖入口和带引号的根键，防止转义隐藏策略键。
export function manifestPolicy(source) {
  return source.split('\n').some(line => {
    const text = line.trimStart();
    if (text.startsWith('#')) return false;
    if (/^\[\[?\s*["']/.test(text) || /^(?:"(?:\\.|[^"\\])*"|'[^']*')\s*[.=]/.test(text)) return true;
    return /^(?:\[\[?\s*)?(?:patch|replace)\s*(?:[.\]=]|$)/.test(text);
  });
}

export function retiredServerFeatureFailures(metadata) {
  const retired = new Set(['commercial-saas', 'commercial-quota']);
  const isRetired = feature => retired.has(feature.split('/').at(-1));
  return metadata.packages.filter(pkg => pkg.source === null).flatMap(pkg => {
    const declared = Object.entries(pkg.features ?? {}).flatMap(([name, forwards]) => [name, ...forwards]);
    const requested = pkg.dependencies.flatMap(dep => dep.path ? dep.features ?? [] : []);
    return [...new Set([...declared, ...requested].filter(isRetired))]
      .map(feature => `Retired server Cargo feature: ${pkg.name} -> ${feature}`);
  });
}

export function cargoEdition(root, metadata, names = Object.keys(allowed), { host } = {}) {
  const failures = [];
  const manifests = new Map(names.map(name => [name,
    name === 'memoswish-fuzz' ? join(root, 'server/fuzz/Cargo.toml') : join(root, 'server/crates', name, 'Cargo.toml'),
  ]));
  if (host) manifests.set(host.name, join(host.path, 'Cargo.toml'));
  const localIdentity = (name, manifest) => manifests.has(name)
    && resolve(manifest) === manifests.get(name)
    && realpathSync(manifest) === manifests.get(name);
  if (!metadata?.packages?.length || !metadata.resolve?.nodes?.length || !metadata.workspace_members?.length) {
    return ['Missing Cargo edition dependency graph'];
  }
  failures.push(...retiredServerFeatureFailures(metadata));
  if (resolve(metadata.workspace_root) !== (host?.path || join(root, 'server'))) failures.push('Unexpected Cargo workspace root');
  const packages = new Map(metadata.packages.map(pkg => [pkg.id, pkg]));
  const nodes = new Map(metadata.resolve.nodes.map(node => [node.id, node]));
  if (packages.size !== metadata.packages.length || nodes.size !== packages.size) failures.push('Incomplete Cargo edition graph');
  for (const id of metadata.workspace_members) {
    const pkg = packages.get(id);
    if (!pkg || pkg.source !== null || !localIdentity(pkg.name, pkg.manifest_path)) failures.push('Unreviewed Cargo workspace identity');
  }
  for (const pkg of packages.values()) {
    const local = pkg.source === null;
    if (local ? !localIdentity(pkg.name, pkg.manifest_path) : pkg.source !== registry) {
      failures.push(`Forbidden Cargo package source/path: ${pkg.name}`);
    }
    for (const dep of pkg.dependencies) {
      if (dep.path) {
        // 精确包身份与真实路径同时验证，拒绝 ../、相似前缀和符号链接逃逸。
        if (dep.source != null || !localIdentity(dep.name, join(dep.path, 'Cargo.toml'))) {
          failures.push(`Forbidden Cargo declaration path: ${pkg.name} -> ${dep.name}`);
        }
      } else if (dep.source !== registry || (dep.registry && dep.registry !== registry.slice(9))) {
        failures.push(`Forbidden Cargo declaration source: ${pkg.name} -> ${dep.name}`);
      }
    }
    const node = nodes.get(pkg.id);
    if (!node || !Array.isArray(node.dependencies) || node.dependencies.some(id => !packages.has(id))) {
      failures.push(`Missing Cargo resolved node: ${pkg.name}`);
    }
  }
  for (const manifest of [join(root, 'server/Cargo.toml'), ...manifests.values()]) {
    if (manifestPolicy(readFileSync(manifest, 'utf8'))) failures.push(`Forbidden Cargo manifest override/key: ${manifest}`);
  }
  return failures;
}
