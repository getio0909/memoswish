// 源码身份由所选 Git 树的迁移清单决定，两种布局不得混用。
const identities = ['learntok', 'memoswish'];
const migrationsFor = identity => `server/crates/${identity}-storage/migrations`;

function sourceLayout(paths) {
  const files = [...paths];
  const matches = identities.filter(identity => files.some(file => file.startsWith(migrationsFor(identity) + '/')));
  if (matches.length !== 1) throw new Error('Expected exactly one source migration layout');
  const identity = matches[0];
  const migrations = migrationsFor(identity);
  const inventories = ['sqlite', 'postgres'].map(backend => files
    .filter(file => file.startsWith(`${migrations}/${backend}/`) && file.endsWith('.sql'))
    .map(file => file.slice(migrations.length + backend.length + 2)).sort());
  if (!inventories[0].length || JSON.stringify(inventories[0]) !== JSON.stringify(inventories[1])) {
    throw new Error('Expected nonempty paired source migrations');
  }
  return { identity, migrations, protocol: `server/crates/${identity}-protocol/src/lib.rs` };
}

function commitLayout(git, commit) {
  return sourceLayout(git('ls-tree', '-r', '--name-only', commit, '--', ...identities.map(migrationsFor)).toString().trim().split('\n'));
}

function workspaceIdentity(manifest) {
  const members = manifest.toString().match(/^default-members\s*=\s*\[\s*"crates\/([^"]+)"\s*\]/m);
  const identity = identities.find(name => members?.[1] === name + 'd');
  if (!identity) throw new Error('Missing canonical source daemon');
  return identity;
}

module.exports = { sourceLayout, commitLayout, migrationsFor, workspaceIdentity };
