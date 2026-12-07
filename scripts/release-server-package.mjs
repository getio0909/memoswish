import fs from 'node:fs';
import { linuxPolicy, requiredGlibc } from './release-materials-linux.mjs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { deploymentExecutables, deploymentFiles, materialFiles, sealMaterials, verifyMaterials } from './release-materials.mjs';
export const targets = {
  'x86_64-unknown-linux-gnu': 'memoswishd-linux-x86_64.tar.gz',
  'aarch64-apple-darwin': 'memoswishd-macos-arm64.tar.gz',
  'x86_64-apple-darwin': 'memoswishd-macos-x86_64.tar.gz',
  'x86_64-pc-windows-msvc': 'memoswishd-windows-x86_64.zip',
};
export const sampleConfig = 'bind = "127.0.0.1:8787"\nmode = "single_user"\ndata_dir = "./data"\nregistration_open = false\nseed_demo = false\n\n[tts]\ndefault_engine = "unconfigured"\nauto_detect_espeak = false\ncommands = []\nhttp = []\n\n[mcp]\nhttp_enabled = false\n\n[oauth]\nenabled = false\n\n[oidc]\nenabled = false\n\n[object_store]\nbackend = "local"\n';
export const serverSourceInstructions = 'MPL covered source archives are distributed in sources/. SHA256SUMS and server/Cargo.lock verify the exact upstream bytes. No covered files were modified. See docs/licensing/README.md and THIRD_PARTY_NOTICES.txt. Native code, complete locked crate sources, source identity and content declarations are in materials/. Optional eSpeak engines, voices and models are installed separately. See docs/licensing/espeak-distribution.md.\n';
export const legalPaths = ['LICENSE', 'THIRD_PARTY_NOTICES.txt', 'docs/licensing/README.md', 'docs/licensing/inventory.json', 'server/Cargo.lock', 'apps/mobile/pubspec.lock', 'scripts/fitness/pubspec.lock', 'compatibility/matrix.json', 'docs/licensing/espeak-distribution.md', 'docs/licensing/pub-decisions.json'];
export const armTarget = 'aarch64-unknown-linux-gnu';
export const shaPattern = /^[a-f0-9]{64}$/;
export class PreflightError extends Error {}
export function requireThat(condition, code) {
  if (!condition) throw new PreflightError(code);
}
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export function run(program, args, options = {}) {
  try {
    return execFileSync(program, args, { encoding: 'utf8', timeout: 60_000, maxBuffer: 256 * 1024 * 1024, stdio: [options.input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], ...options });
  } catch {
    throw new PreflightError('TOOL_FAILED');
  }
}
export function regular(file) {
  const stat = fs.lstatSync(file);
  requireThat(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0, 'REGULAR_FILE_REQUIRED');
  return file;
}
export const read = file => fs.readFileSync(regular(file));
export function json(bytes) {
  try { return JSON.parse(bytes); } catch { throw new PreflightError('INVALID_JSON'); }
}
export function safeName(name) {
  requireThat(typeof name === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.+/@-]*$/.test(name) && !name.split('/').some(p => ['', '.', '..'].includes(p)), 'UNSAFE_PATH');
  return name;
}
import layout from './source-layout.cjs';
export function packageIdentity({ sha, tag, candidate }, load) {
  requireThat(/^[a-f0-9]{40}$/.test(sha), 'SOURCE_SHA');
  requireThat(typeof tag === 'string' && /^v\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/.test(tag), 'TAG');
  requireThat(typeof candidate === 'boolean', 'RELEASE_MODE');
  const manifest = load('server/Cargo.toml').toString();
  const name = layout.workspaceIdentity(manifest);
  const server = manifest.match(/^version = "([^"]+)"/m)?.[1];
  const app = load('apps/mobile/pubspec.yaml').toString().match(/^version: ([^\s]+)/m)?.[1];
  const protocol = load(`server/crates/${name}-protocol/src/lib.rs`).toString().match(/PROTOCOL_VERSION: &str = "([^"]+)"/)?.[1];
  requireThat(server && app && protocol && (tag.split('-')[0] === `v${server}` || (candidate && tag === `v${server}`)), 'PRODUCT_VERSION');
  return { schema: 1, source_sha: sha, tag, candidate, server_version: server, app_version: app, protocol_version: protocol, edition: 'community', features: ['default'] };
}
// 只支持离线单用户发行示例；完整部署配置仍归 S26 的无副作用验证入口。
export function checkConfig(bytes) {
  requireThat(bytes.toString() === sampleConfig, 'CONFIG_UNSUPPORTED_OR_UNSAFE');
}
export function cleanEnvironment(temp) {
  const env = { HOME: temp, USERPROFILE: temp, TMPDIR: temp, TEMP: temp, TMP: temp };
  for (const key of ['PATH', 'SystemRoot', 'SYSTEMROOT', 'WINDIR', 'PATHEXT']) if (process.env[key]) env[key] = process.env[key];
  return env;
}
export function nativeEvidence(binary, configFile, expected, runner = run) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'memoswish-preflight-'));
  try {
    const options = { cwd: temp, env: cleanEnvironment(temp) };
    requireThat(runner(binary, ['--version'], options).trim() === `memoswishd ${expected.server_version}`, 'BINARY_VERSION');
    // Config::load/Config::redacted 只读路径复用，绝不调用 Daemon::start。
    const config = runner(binary, ['--config', configFile, 'config'], options);
    requireThat(/^bind = "127\.0\.0\.1:8787"$/m.test(config) && /^mode = "single_user"$/m.test(config) && /^registration_open = false$/m.test(config) && /^seed_demo = false$/m.test(config), 'CONFIG_CLI');
    for (const section of ['oauth', 'oidc']) {
      requireThat(/^enabled = false$/m.test(config.split(`[${section}]\n`)[1]?.split(/\n\[/)[0] ?? ''), 'CONFIG_CLI');
    }
    requireThat(!/^enabled = true$/m.test(config) && /^auto_detect_espeak = false$/m.test(config) && /^http_enabled = false$/m.test(config) && /^backend = "local"$/m.test(config), 'CONFIG_CLI');
    const ai = config.split('[ai]\n')[1]?.split(/\n\[/)[0] ?? '';
    requireThat(!/^base_url =|^api_key =/m.test(ai), 'CONFIG_CLI');
    requireThat(fs.readdirSync(temp).length === 0, 'CONFIG_SIDE_EFFECT');
    return { version: `memoswishd ${expected.server_version}`, config: 'offline-single-user', sha256: sha256(read(binary)) };
  } finally { fs.rmSync(temp, { recursive: true, force: true }); }
}

export function checkLinuxGlibc(bytes, floor) {
  try { return requiredGlibc(bytes, floor); } catch { throw new PreflightError('LINUX_GLIBC_REQUIREMENT'); }
}

export function checkBinary(bytes, target) {
  requireThat(bytes.length >= 64, 'BINARY_HEADER');
  if (['x86_64-unknown-linux-gnu', 'aarch64-unknown-linux-gnu'].includes(target)) {
    const machine = target.startsWith('aarch64') ? 183 : 62;
    requireThat(bytes.subarray(0, 4).equals(Buffer.from([127, 69, 76, 70])) && bytes[4] === 2 && bytes[5] === 1 && bytes.readUInt16LE(18) === machine, 'BINARY_TARGET');
  } else if (target.endsWith('apple-darwin')) {
    requireThat(bytes.readUInt32LE(0) === 0xfeedfacf && bytes.readUInt32LE(4) === (target.startsWith('aarch64') ? 0x100000c : 0x1000007), 'BINARY_TARGET');
  } else if (target === 'x86_64-pc-windows-msvc') {
    const offset = bytes.readUInt32LE(60);
    requireThat(bytes.toString('ascii', 0, 2) === 'MZ' && offset + 6 <= bytes.length && bytes.toString('ascii', offset, offset + 4) === 'PE\0\0' && bytes.readUInt16LE(offset + 4) === 0x8664, 'BINARY_TARGET');
  } else throw new PreflightError('UNSUPPORTED_TARGET');
}

export function archiveReader(file, runner = run) {
  regular(file);
  const zip = /\.(zip|apk)$/.test(file);
  const names = runner(zip ? 'unzip' : 'tar', zip ? ['-Z1', file] : ['-tf', file]).replace(/\n$/, '').split('\n');
  const listing = runner(zip ? 'unzip' : 'tar', zip ? ['-Z', '-l', file] : ['-tvf', file]).trimEnd().split('\n');
  const verbose = zip ? listing.filter(line => (/^[\-dlcbps?][rwxstST-]{9}\s/.test(line) || /^[d-][rwx-]{6}\s+\d+\.\d+\s+fat\s/.test(line))) : listing;
  requireThat(names.length === verbose.length && names.length > 0 && names.length <= 5000, 'ARCHIVE_ENTRIES');
  const nodes = new Set();
  const files = new Set();
  const modes = new Map();
  for (let i = 0; i < names.length; i++) {
    const directory = names[i].endsWith('/');
    const name = directory ? names[i].slice(0, -1) : names[i];
    safeName(name);
    requireThat(!nodes.has(name) && verbose[i][0] === (directory ? 'd' : '-'), 'ARCHIVE_LINK_OR_DUPLICATE');
    nodes.add(name);
    if (!zip) modes.set(name, verbose[i].slice(1, 10));
    if (!directory) files.add(name);
  }
  if (!zip) {
    const parents = new Set();
    for (const file of files) {
      for (let dir = path.posix.dirname(file); dir !== '.' && !parents.has(dir); dir = path.posix.dirname(dir)) parents.add(dir);
    }
    for (const name of nodes) {
      requireThat(files.has(name) !== parents.has(name), 'UNINVENTORIED_ARCHIVE_PATH');
      if (parents.has(name)) requireThat(executableMode(modes.get(name)), 'PACKAGED_DIRECTORY_MODE');
    }
  }
  // 已验证的 GNU tar 列表提供成员大小；有界批量读取避免逐文件重复解压完整源包。
  const sizes = zip ? [] : verbose.map(line => line.match(/^[-d][rwxstST-]{9}\s+\S+\s+(\d+)\s+\d{4}-\d\d-\d\d\s+\d\d:\d\d\s/)?.[1]);
  const total = sizes.reduce((sum, size) => sum + Number(size), 0);
  const batch = !zip && sizes.length === names.length && sizes.every(size => size !== undefined) && Number.isSafeInteger(total) && total <= 256 * 1024 * 1024;
  let contents;
  const offsets = new Map();
  let offset = 0;
  for (let i = 0; i < sizes.length; i++) {
    if (files.has(names[i])) offsets.set(names[i], { start: offset, end: offset + Number(sizes[i]) });
    offset += Number(sizes[i]);
  }
  return {
    names: [...files],
    modes,
    get(name) {
      safeName(name);
      requireThat(files.has(name), 'PACKAGED_FILE_MISSING');
      if (batch) {
        contents ??= runner('tar', ['-xOf', file], { encoding: 'buffer' });
        requireThat(Buffer.isBuffer(contents) && contents.length === total, 'ARCHIVE_CONTENT_SIZE');
        const range = offsets.get(name);
        return contents.subarray(range.start, range.end);
      }
      return runner(zip ? 'unzip' : 'tar', zip ? ['-p', file, name] : ['-xOf', file, name], { encoding: 'buffer' });
    },
  };
}
function executableMode(mode) {
  return /^[r-][w-]x[r-][w-]x[r-][w-]x$/.test(mode);
}
export function checkExecutable(reader, name) {
  requireThat(executableMode(reader.modes.get(name)), 'PACKAGED_EXECUTABLE_MODE');
}
function checksumLines(files) {
  return Object.keys(files).sort().map(name => `${sha256(files[name])}  ${name}\n`).join('');
}
export function mplPackages(inventory) {
  return inventory.packages.filter(p => p.ecosystem === 'cargo' && p.licenseExpression?.includes('MPL-2.0'));
}
function crateChecksum(lock, name, version) {
  const entry = lock.split('[[package]]').find(p => p.includes(`\nname = "${name}"\n`) && p.includes(`\nversion = "${version}"\n`));
  const checksum = entry?.match(/\nchecksum = "([a-f0-9]{64})"/)?.[1];
  requireThat(checksum, 'SOURCE_LOCK_CHECKSUM');
  return checksum;
}
// 复用同次构建已提供的精确源包，组包不再依赖宿主 Cargo 缓存。
export function stageMplSources(files) {
  const inventory = json(files['docs/licensing/inventory.json']);
  for (const p of mplPackages(inventory)) {
    const basename = `${p.name}-${p.version}.crate`;
    const bytes = files[`materials/sources/${basename}`];
    requireThat(Buffer.isBuffer(bytes), 'MPL_SOURCE_MISSING');
    requireThat(sha256(bytes) === crateChecksum(files['server/Cargo.lock'].toString(), p.name, p.version), 'MPL_SOURCE_CHECKSUM');
    files[`sources/${basename}`] = bytes;
  }
}
// 沿用许可生成器的包身份、字段与分隔格式，逐份核验原始文本摘要而非只比较 Git 快照。
export function checkNotices(notices, inventory) {
  requireThat(Array.isArray(inventory.packages) && inventory.packages.length > 0, 'LICENSE_INVENTORY');
  const entries = inventory.packages.flatMap(p => {
    requireThat(Array.isArray(p.licenses) && p.licenses.length > 0, 'LICENSE_INVENTORY');
    const header = ['='.repeat(78), `${p.ecosystem}: ${p.name} ${p.version}`, `Source: ${p.source}`, `Upstream: ${p.upstream ?? '(unspecified)'}`,
      ...(p.licenseExpression ? [`License expression: ${p.licenseExpression}`] : []),
      ...(p.selectedLicense ? [`Selected license: ${p.selectedLicense}`] : []),
      ...(p.licenseScope ? [`License scope: ${p.licenseScope}`, `License evidence: ${p.licenseEvidence}`] : [])].join('\n');
    return p.licenses.map((file, i) => ({ marker: `${i === 0 ? `${header}\n` : ''}--- ${file.path} ---\n`, sha256: file.sha256 }));
  });
  let cursor = notices.indexOf(`\n${entries[0].marker}`);
  requireThat(cursor >= 0 && notices.endsWith('\n'), 'LICENSE_NOTICE_CONTENT');
  cursor += 1 + entries[0].marker.length;
  for (let i = 0; i < entries.length; i++) {
    const next = entries[i + 1];
    const end = next ? notices.indexOf(`\n\n${next.marker}`, cursor) : notices.length - 1;
    requireThat(end >= cursor && shaPattern.test(entries[i].sha256) && sha256(Buffer.from(notices.slice(cursor, end))) === entries[i].sha256, 'LICENSE_NOTICE_CONTENT');
    if (next) cursor = end + 2 + next.marker.length;
  }
}
export function checkLegal(reader, load) {
  for (const name of legalPaths) requireThat(reader.get(name).equals(load(name)), 'PACKAGED_LEGAL_DRIFT');
  const inventory = json(reader.get('docs/licensing/inventory.json'));
  for (const [name, sum] of Object.entries(inventory.locks)) requireThat(sha256(reader.get(name)) === sum, 'LICENSE_LOCK_DRIFT');
  checkNotices(reader.get('THIRD_PARTY_NOTICES.txt').toString(), inventory);
  const lock = reader.get('server/Cargo.lock').toString();
  for (const p of mplPackages(inventory)) {
    requireThat(sha256(reader.get(`sources/${p.name}-${p.version}.crate`)) === crateChecksum(lock, p.name, p.version), 'MPL_SOURCE_CHECKSUM');
  }
  requireThat(reader.get('SOURCES.txt').toString().includes('sources/'), 'SOURCE_INSTRUCTIONS');
}
export function same(actual, expected, code) {
  requireThat(JSON.stringify(actual) === JSON.stringify(expected), code);
}

export function verifyServer(reader, row, expected, load, archiveSource, { mappedRelease = false } = {}) {
  const metadata = json(reader.get('release.json'));
  for (const [key, value] of Object.entries(expected)) same(metadata[key], value, 'ARTIFACT_IDENTITY');
  requireThat(Object.hasOwn(targets, row.target) || row.target === armTarget, 'UNSUPPORTED_TARGET');
  if (mappedRelease) same(Object.keys(metadata).sort(), [...Object.keys(expected), 'target', 'native_check'].sort(), 'ARTIFACT_FIELDS');
  requireThat(metadata.target === row.target, 'ARTIFACT_TARGET');
  const binaryName = row.target.includes('windows') ? 'memoswishd.exe' : 'memoswishd';
  const binary = reader.get(binaryName);
  checkBinary(binary, row.target);
  if (binaryName === 'memoswishd') checkExecutable(reader, binaryName);
  if (row.target === 'x86_64-unknown-linux-gnu') checkLinuxGlibc(binary, linuxPolicy(load).glibc_floor);
  same(metadata.native_check, { version: `memoswishd ${expected.server_version}`, config: 'offline-single-user', sha256: sha256(binary) }, 'NATIVE_EVIDENCE');
  checkConfig(reader.get('release-config.toml'));
  checkLegal(reader, load);
  const files = {};
  for (const name of reader.names) {
    if (name === 'SHA256SUMS') continue;
    files[name] = reader.get(name);
  }
  requireThat(reader.get('SHA256SUMS').toString() === checksumLines(files), 'PACKAGED_CHECKSUMS');
  if (mappedRelease) requireThat(reader.get('SOURCES.txt').equals(Buffer.from(serverSourceInstructions)), 'SOURCE_INSTRUCTIONS');
  let materials;
  try { materials = verifyMaterials(reader, { ...expected, target: row.target }, load, binaryName, archiveSource, { mappedRelease }); }
  catch { throw new PreflightError('MATERIALS_INVALID'); }
  const bundle = row.profile === 'deployment-bundle';
  const bundleFiles = bundle ? deploymentFiles(run('tar', ['-tf', '-'], { input: reader.get('materials/source.tar') }).trim().split('\n')) : [];
  for (const name of bundleFiles) requireThat(reader.get(name).equals(load(name)), 'DEPLOYMENT_DRIFT');
  if (bundle) for (const name of deploymentExecutables) checkExecutable(reader, name);
  const allowed = new Set([...materials, ...bundleFiles, ...legalPaths, binaryName, 'release.json', 'release-config.toml', 'SOURCES.txt', 'SHA256SUMS']);
  for (const p of mplPackages(json(reader.get('docs/licensing/inventory.json')))) allowed.add(`sources/${p.name}-${p.version}.crate`);
  requireThat(reader.names.every(name => allowed.has(name)), 'UNINVENTORIED_PAYLOAD');
  return metadata;
}

export function stageServer(options, expected, load, archiveSource, bundleFiles = [], mappedRelease = false) {
  const sha = expected.source_sha;
  const binary = path.resolve(regular(options.binary));
  checkBinary(read(binary), options.target);
  if (options.target === 'x86_64-unknown-linux-gnu') checkLinuxGlibc(read(binary), linuxPolicy(load).glibc_floor);
  const output = path.resolve(options.out);
  requireThat(!fs.existsSync(output), 'OUTPUT_EXISTS');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.mkdirSync(output);
  try {
    const files = Object.fromEntries(Object.entries(materialFiles(path.join(path.resolve(options.materials), 'materials'))).map(([n, b]) => [`materials/${n}`, b]));
    requireThat(Object.keys(files).length > 0 && Object.keys(files).every(n => n.startsWith('materials/')), 'MATERIALS_INPUT');
    for (const name of bundleFiles) files[name] = load(name);
    for (const name of legalPaths) files[name] = load(name);
    files['release-config.toml'] = Buffer.from(sampleConfig);
    fs.writeFileSync(path.join(output, 'release-config.toml'), sampleConfig);
    const native = nativeEvidence(binary, path.join(output, 'release-config.toml'), expected);
    const binaryName = options.target.includes('windows') ? 'memoswishd.exe' : 'memoswishd';
    files[binaryName] = read(binary);
    files['release.json'] = Buffer.from(`${JSON.stringify({ ...expected, target: options.target, native_check: native }, null, 2)}\n`);
    stageMplSources(files);
    files['SOURCES.txt'] = Buffer.from(serverSourceInstructions);
    const materials = Object.fromEntries(Object.entries(files).filter(([n]) => n.startsWith('materials/')));
    sealMaterials(materials, { source_sha: sha, target: options.target, edition: expected.edition, features: expected.features, payload: { path: binaryName, sha256: sha256(files[binaryName]) } });
    Object.assign(files, materials);
    try { verifyMaterials({ names: Object.keys(files), get: n => files[n] ?? (() => { throw new Error('Missing material'); })() }, { ...expected, target: options.target }, load, binaryName, archiveSource, { mappedRelease }); }
    catch (cause) { throw new PreflightError('MATERIALS_INVALID', { cause }); }
    files.SHA256SUMS = Buffer.from(checksumLines(files));
    for (const [name, bytes] of Object.entries(files)) {
      const dest = path.join(output, name);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, bytes);
    }
    fs.chmodSync(path.join(output, binaryName), 0o755);
    for (const name of options.bundle ? deploymentExecutables : []) fs.chmodSync(path.join(output, name), 0o755);
    // 固定文件清单交给 tar，避免目录、符号链接和未声明文件混入。
    fs.writeFileSync(path.join(output, 'package-files.txt'), `${Object.keys(files).sort().join('\n')}\n`);
  } catch (error) { fs.rmSync(output, { recursive: true, force: true }); throw error; }
}
