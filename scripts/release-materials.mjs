// 发行材料只从受信提交与隔离构建读取；不扫描安装目录或租户数据。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { linuxPolicy, linuxBuildContext, requiredGlibc } from './release-materials-linux.mjs';
import { digest, nonDevClosure, validateSbom } from './release-cargo-graph.mjs';

import layout from './source-layout.cjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const deploymentPaths = [
  'deploy/single-instance/Caddyfile', 'deploy/single-instance/alerts.test.yml',
  'deploy/single-instance/alerts.yml', 'deploy/single-instance/bootstrap.toml',
  'deploy/single-instance/memoswish-self-host@.service', 'deploy/single-instance/local.toml',
  'deploy/single-instance/prometheus.yml', 'deploy/single-instance/public.toml',
  'deploy/single-instance/tls-acme.caddy', 'deploy/single-instance/tools.json',
  'docs/operations/self-hosted.md', 'docs/operations/self-hosted-tasks.md',
  'docs/operations/self-hosted-recovery.md', 'docs/operations/backup-restore.md',
  'docs/operations/speech.md', 'scripts/self-hosted-tools.mjs',
  'scripts/self-hosted-client.mjs', 'scripts/supply-chain-install.mjs',
  'scripts/supply-chain-policy.mjs', 'scripts/fuzz-policy-check.mjs',
  'scripts/backup-embedded', 'scripts/backup-embedded.mjs', 'scripts/restore-embedded',
  'scripts/legacy-environment.cjs', 'scripts/legacy-environment.sh', 'scripts/run-caddy',
];
export const deploymentExecutables = ['scripts/backup-embedded', 'scripts/restore-embedded', 'scripts/run-caddy'];
export function deploymentFiles(names) {
  const { migrations } = layout.sourceLayout(names);
  return [...new Set([...deploymentPaths, ...names.filter(n => !n.endsWith('/') && (n.startsWith(migrations + '/') && /\/(sqlite|postgres)\/[^/]+\.sql$/.test(n) || n.startsWith('server/tests/mcp-interop/')))])].sort();
}

export const serverNotice = 'Memoswish contributors — Apache-2.0. Starter content and synthesis presets carry project-supplied rights assertions.\nCargo/native license texts and attributions are in THIRD_PARTY_NOTICES.txt, materials/native-licenses/ and exact materials/sources/ archives.\nOptional external eSpeak engine, voices and models require separate redistribution review. See docs/licensing/espeak-distribution.md.\n';
export const materialName = 'materials/manifest.json';
const jsonBytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const parse = bytes => JSON.parse(bytes.toString());
function run(program, args, options = {}) {
  return execFileSync(program, args, { encoding: 'utf8', timeout: 180000, maxBuffer: 256 * 1024 * 1024, stdio: [options.input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], ...options });
}
function safe(name) {
  assert(typeof name === 'string' && /^[A-Za-z0-9][A-Za-z0-9_.+/@-]*$/.test(name) && !name.split('/').some(p => ['', '.', '..'].includes(p)), 'Unsafe material path');
  return name;
}
const equal = (a, b, message) => assert.deepEqual(a, b, message);
const sha = value => assert.match(value, /^[a-f0-9]{64}$/);

function onlyFields(record, fields) {
  assert(record && typeof record === 'object' && !Array.isArray(record) &&
    Object.keys(record).every(key => fields.includes(key)), 'Unexpected public material field');
}

function verifyPublicBuild(build, expected) {
  const linuxFloor = expected.target === 'x86_64-unknown-linux-gnu' ? ['container', 'glibc_required'] : [];
  onlyFields(build, ['schema', 'source_sha', 'target', 'edition', 'features', 'build_host', 'command', 'binary_sha256',
    'source_archive_sha256', 'locks', 'source_files', 'rustc', 'cargo', 'compiled', 'units', 'native_scripts', 'generator',
    'capabilities', ...linuxFloor]);
  equal(build.edition, expected.edition, 'Build edition mismatch');
  onlyFields(build.build_host, ['os', 'arch', 'release', 'runner_image']);
  for (const unit of build.units) onlyFields(unit, ['id', 'features', 'kind', 'host']);
  for (const script of build.native_scripts) {
    onlyFields(script, ['id', 'linked_libs', 'outputs']);
    for (const output of script.outputs) onlyFields(output, ['path', 'sha256']);
  }
}

// 字段取自锁定的 cargo-cyclonedx；生成器已去掉时间戳和随机序列号。
function verifyPublicCargoBom(bom, build) {
  onlyFields(bom, ['bomFormat', 'specVersion', 'version', 'metadata', 'components', 'dependencies']);
  onlyFields(bom.metadata, ['tools', 'authors', 'component', 'properties']);
  equal(bom.metadata.properties, [{ name: 'cdx:rustc:sbom:target:triple', value: build.target }], 'SBOM target mismatch');
  equal(bom.metadata.tools, [{ vendor: 'CycloneDX', name: build.generator.name, version: build.generator.version }], 'SBOM tool mismatch');
  for (const author of bom.metadata.authors ?? []) onlyFields(author, ['name', 'email']);
  function checkComponent(component) {
    onlyFields(component, ['type', 'bom-ref', 'author', 'name', 'version', 'description', 'scope', 'hashes',
      'licenses', 'purl', 'externalReferences', 'components']);
    for (const hash of component.hashes ?? []) onlyFields(hash, ['alg', 'content']);
    for (const license of component.licenses ?? []) onlyFields(license, ['expression']);
    for (const reference of component.externalReferences ?? []) onlyFields(reference, ['type', 'url']);
    for (const child of component.components ?? []) checkComponent(child);
  }
  checkComponent(bom.metadata.component);
  for (const component of bom.components) checkComponent(component);
  for (const edge of bom.dependencies) onlyFields(edge, ['ref', 'dependsOn']);
}

export function sealMaterials(files, identity) {
  assert(!files[materialName], 'Material manifest already exists');
  files[materialName] = jsonBytes({ schema: 1, ...identity, files: Object.keys(files).sort().map(name => ({ path: name, sha256: digest(files[name]) })) });
  return files;
}

// 每个材料都有独立摘要；外层发行摘要绑定最终归档，避免自引用摘要。
export function verifyMaterials(reader, expected, loadSource, binaryName, archiveSource = sha => run('git', ['archive', '--format=tar', sha], { cwd: root, encoding: 'buffer' }), { mappedRelease = false } = {}) {
  const manifest = parse(reader.get(materialName));
  if (mappedRelease) onlyFields(manifest, ['schema', 'source_sha', 'target', 'edition', 'features', 'payload', 'files']);
  assert.equal(manifest.schema, 1, 'Unknown materials schema');
  for (const key of ['source_sha', 'target', 'edition', 'features']) equal(manifest[key], expected[key], 'Material identity mismatch');
  equal(manifest.payload, { path: binaryName, sha256: digest(reader.get(binaryName)) }, 'Material payload mismatch');
  assert(Array.isArray(manifest.files) && manifest.files.length > 0, 'Empty material manifest');
  const seen = new Set();
  for (const file of manifest.files) {
    if (mappedRelease) onlyFields(file, ['path', 'sha256']);
    safe(file.path);
    assert(file.path.startsWith('materials/') && file.path !== materialName && !seen.has(file.path), 'Duplicate or invalid material');
    seen.add(file.path); sha(file.sha256);
    assert.equal(digest(reader.get(file.path)), file.sha256, 'Material checksum mismatch');
  }
  equal([...seen].sort(), reader.names.filter(n => n.startsWith('materials/') && n !== materialName).sort(), 'Uninventoried material');
  // 只有下面按构建图、锁文件和对应源码独立核验过的材料可以随包发布。
  const approved = new Set();
  const material = name => {
    approved.add(name);
    return reader.get(name);
  };
  const build = parse(material('materials/build.json'));
  if (mappedRelease) verifyPublicBuild(build, expected);
  assert.equal(build.schema, 1, 'Unknown build record schema');
  assert(['linux', 'darwin', 'win32'].includes(build.build_host?.os) && typeof build.build_host.arch === 'string' && typeof build.build_host.release === 'string' && build.build_host.release.length > 0, 'Missing build host capabilities');
  assert(build.build_host.runner_image === null || typeof build.build_host.runner_image === 'string', 'Invalid runner image');
  equal(build.source_sha, expected.source_sha, 'Build source mismatch');
  equal(build.target, expected.target, 'Build platform mismatch');
  equal(build.features, expected.features, 'Build features mismatch');
  equal(build.binary_sha256, manifest.payload.sha256, 'Build payload mismatch');
  const identity = layout.workspaceIdentity(loadSource('server/Cargo.toml'));
  const daemon = identity + 'd';
  equal(build.command, ['cargo', 'build', '--release', '--locked', '-p', daemon, '--target', expected.target, '--message-format=json'], 'Unsupported build command');
  assert(typeof build.rustc === 'string' && build.rustc.startsWith('rustc ') && typeof build.cargo === 'string' && build.cargo.startsWith('cargo '), 'Missing toolchain');
  if (expected.target === 'x86_64-unknown-linux-gnu') {
    equal(build.container, linuxPolicy(loadSource), 'Linux container policy mismatch');
    assert(build.rustc.startsWith(`rustc ${build.container.toolchain} `) && build.cargo.startsWith(`cargo ${build.container.toolchain} `), 'Linux toolchain mismatch');
    equal(build.glibc_required, requiredGlibc(reader.get(binaryName), build.container.glibc_floor), 'GLIBC receipt mismatch');
  }
  equal(build.locks, { 'server/Cargo.lock': digest(loadSource('server/Cargo.lock')) }, 'Build lock mismatch');
  equal(build.capabilities, { native_execution: true, tts: 'external-command-or-http', bundled_engines: [], bundled_voices: [], bundled_models: [], signing: 'external' }, 'Build capability mismatch');
  const resolution = parse(material('materials/cargo-resolution.json'));
  const resolvedBom = parse(material('materials/cargo-resolved.cdx.json'));
  if (mappedRelease) verifyPublicCargoBom(resolvedBom, build);
  const resolvedMember = resolution.packages.find(p => p.name === daemon)?.id;
  validateSbom(resolvedBom, resolution, resolvedMember);
  const graph = parse(material('materials/cargo-graph.json'));
  const bom = parse(material('materials/cargo.cdx.json'));
  const member = graph.packages.find(p => p.name === daemon)?.id;
  validateSbom(bom, graph, member);
  const reconciled = reconcileCargo(resolution, resolvedBom, build.units, daemon);
  equal(reconciled.graph, graph, 'Cargo artifact graph reconciliation mismatch');
  equal(reconciled.bom, bom, 'Cargo artifact SBOM reconciliation mismatch');
  equal(build.compiled.sort(), [...nonDevClosure(graph, member)].sort(), 'Build and SBOM graph mismatch');
  const osv = parse(material('materials/osv-scanner.json'));
  equal(osv, osvInput(graph.packages.filter(p => p.source).map(p => ({ name: p.name, version: p.version, ecosystem: 'crates.io' }))), 'OSV release graph mismatch');
  equal(build.generator, { name: 'cargo-cyclonedx', version: '0.5.10', target: expected.target, features: expected.features }, 'SBOM generator mismatch');
  const inventory = parse(reader.get('docs/licensing/inventory.json'));
  const native = parse(material('materials/native.json'));
  assert.equal(native.schema, 1, 'Unknown native schema');
  equal(parse(material('materials/native.cdx.json')), nativeBom(native, graph, material), 'Native SBOM mismatch');
  equal(native.components.map(p => p.id).sort(), graph.packages.filter(p => p.links).map(p => p.id).sort(), 'Native component coverage mismatch');
  for (const pkg of graph.packages) {
    if (!pkg.source) continue;
    const entry = inventory.packages.find(p => p.ecosystem === 'cargo' && p.name === pkg.name && p.version === pkg.version);
    assert(entry && entry.licenses.length > 0, 'Unlicensed Cargo component');
    const source = `materials/sources/${pkg.name}-${pkg.version}.crate`;
    const lockEntry = loadSource('server/Cargo.lock').toString().split('[[package]]').find(p => p.includes(`\nname = "${pkg.name}"\n`) && p.includes(`\nversion = "${pkg.version}"\n`));
    const checksum = lockEntry?.match(/\nchecksum = "([a-f0-9]{64})"/)?.[1];
    assert(checksum && digest(material(source)) === checksum, 'Cargo corresponding source mismatch');
  }
  for (const component of native.components) {
    const pkg = graph.packages.find(p => p.id === component.id);
    equal(component.name, pkg.links, 'Native identity mismatch');
    assert(Array.isArray(component.linked_libs) && Array.isArray(component.licenses) && component.licenses.length > 0, 'Missing native resolution/license evidence');
    equal(component.source, `materials/sources/${pkg.name}-${pkg.version}.crate`, 'Native source mismatch');
    const receipt = build.native_scripts.find(s => s.id === component.id);
    equal(component.linked_libs, receipt?.linked_libs, 'Native build receipt mismatch');
    equal(component.outputs, receipt?.outputs, 'Native output receipt mismatch');
    assert(Array.isArray(component.outputs) && component.outputs.every(o => typeof o.path === 'string' && /^[a-f0-9]{64}$/.test(o.sha256)), 'Missing native output hashes');
    const prefix = `${pkg.name}-${pkg.version}/`;
    const nativeSource = material(component.source);
    const nativeLicenses = run('tar', ['-tzf', '-'], { input: nativeSource }).trim().split('\n').filter(n => !n.endsWith('/') && /^(?:licen[cs]e|copying|notice|copyright|authors)(?:[._-]|$)/i.test(path.posix.basename(n)));
    equal(component.licenses.map(l => l.path).sort(), nativeLicenses.map(n => `materials/native-licenses/${pkg.name}-${pkg.version}/${n.slice(prefix.length)}`).sort(), 'Native source license coverage mismatch');
    for (const license of component.licenses) {
      safe(license.path); assert(license.path.startsWith('materials/native-licenses/'), 'Native license path');
      const member = prefix + license.path.slice(`materials/native-licenses/${pkg.name}-${pkg.version}/`.length);
      equal(material(license.path), run('tar', ['-xzOf', '-', member], { input: nativeSource, encoding: 'buffer' }), 'Native source license text mismatch');
      assert(material(license.path).length > 0 && digest(material(license.path)) === license.sha256, 'Native license mismatch');
    }
  }
  assert(Array.isArray(native.system_dependencies) && native.system_dependencies.every(n => typeof n === 'string' && n.length > 0), 'Missing system dependency inspection');
  validateSystemLibraries(native.system_dependencies, expected.target);
  equal(native.system_scope, 'operating-system-prerequisite; not redistributed', 'System dependency scope');
  const content = parse(material('materials/content.json'));
  equal(content, contentRecord(loadSource, identity), 'Content, voice or model declaration mismatch');
  equal(material('materials/NOTICE.txt').toString(), noticeFor(identity), 'Artifact NOTICE mismatch');
  const sourceArchive = material('materials/source.tar');
  assert(sourceArchive.length > 0 && digest(sourceArchive) === build.source_archive_sha256, 'Source archive mismatch');
  equal(digest(sourceArchive), digest(archiveSource(expected.source_sha)), 'Source archive differs from exact Git source');
  equal(Object.keys(build.source_files).sort(), [...new Set(['server/Cargo.toml', ...graph.packages.filter(p => !p.source).map(p => `server/crates/${p.name}/Cargo.toml`), ...contentPaths(identity)])].sort(), 'Missing source manifest identity');
  equal(build.source_files, Object.fromEntries(Object.keys(build.source_files).sort().map(n => [n, digest(loadSource(n))])), 'Source file drift');
  equal([...seen].sort(), [...approved].sort(), 'Unapproved server material');
  return manifest.files.map(f => f.path).concat(materialName);
}

function noticeFor(identity) {
  return serverNotice.replace(/^\S+ contributors/, attributionFor(identity));
}
function attributionFor(identity) {
  return (identity === 'learntok' ? 'LearnTok' : 'Memoswish') + ' contributors';
}
function contentPaths(identity) {
  return [`server/crates/${identity}-content/src/starter.rs`, `server/crates/${identity}-media/src/bgm.rs`];
}
export function contentRecord(load, identity = 'memoswish') {
  const [starter, media] = contentPaths(identity);
  return {
    schema: 1,
    starter: [{ source: starter, sha256: digest(load(starter)), license: 'Apache-2.0', attribution: attributionFor(identity), rights_status: 'project-supplied assertion' }],
    media: [{ source: media, sha256: digest(load(media)), license: 'Apache-2.0', attribution: attributionFor(identity), distribution: 'synthesis code and presets; audio generated at runtime', rights_status: 'project-supplied assertion' }],
    engines: [], voices: [], models: [], uploaded_media: 'excluded; tenant data never read',
    external_espeak: 'optional executable installed separately; see docs/licensing/espeak-distribution.md',
  };
}

// Cargo workspace 的解析图可含未构建的 feature 并集；按真实编译单元收敛逐产物图。
export function reconcileCargo(resolution, resolvedBom, units, daemon = 'memoswishd') {
  assert(Array.isArray(units) && units.length > 0, 'Missing compiler unit evidence');
  const ids = new Set(units.map(u => u.id));
  const member = resolution.packages.find(p => p.name === daemon)?.id;
  const possible = nonDevClosure(resolution, member);
  assert([...ids].every(id => possible.has(id)) && ids.has(member), 'Compiled component outside resolved graph');
  for (const unit of units) assert(Array.isArray(unit.features) && unit.features.every(f => typeof f === 'string') && Array.isArray(unit.kind) && typeof unit.host === 'boolean', 'Unknown compiler unit');
  const graph = {
    packages: resolution.packages.filter(p => ids.has(p.id)),
    resolve: { nodes: resolution.resolve.nodes.filter(n => ids.has(n.id)).map(n => ({ id: n.id, features: [...new Set(units.filter(u => u.id === n.id).flatMap(u => u.features))].sort(), deps: n.deps.filter(d => ids.has(d.pkg)) })) },
  };
  const bom = structuredClone(resolvedBom);
  bom.components = bom.components.filter(c => ids.has(c['bom-ref']));
  bom.dependencies = bom.dependencies.filter(d => ids.has(d.ref)).map(d => ({ ...d, dependsOn: (d.dependsOn ?? []).filter(id => ids.has(id)) }));
  equal([...nonDevClosure(graph, member)].sort(), [...ids].sort(), 'Unreachable compiler component');
  validateSbom(bom, graph, member);
  return { graph, bom };
}

export function nativeBom(native, graph, read) {
  const components = native.components.map(component => {
    const pkg = graph.packages.find(p => p.id === component.id);
    return {
      type: 'library', 'bom-ref': component.id, name: component.name, version: pkg.version,
      properties: [{ name: 'learntok:version-scope', value: 'containing Cargo source package' }, { name: 'learntok:source-sha256', value: digest(read(component.source)) }, { name: 'learntok:linked-libs', value: component.linked_libs.join(',') }],
      licenses: component.licenses.map(l => ({ license: { name: path.posix.basename(l.path), url: l.path } })),
    };
  });
  return { bomFormat: 'CycloneDX', specVersion: '1.5', version: 1, components };
}

export function osvInput(packages) {
  return { results: [{ packages: [...packages].sort((a, b) => `${a.ecosystem}/${a.name}@${a.version}`.localeCompare(`${b.ecosystem}/${b.name}@${b.version}`)).map(p => ({ package: p })) }] };
}

function writeFiles(directory, files) {
  for (const [name, bytes] of Object.entries(files)) {
    safe(name); const file = path.join(directory, name);
    fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, bytes);
  }
}
function normalize(value, directory) {
  return JSON.parse(JSON.stringify(value).replaceAll(directory.replaceAll('\\', '/'), '/SOURCE').replaceAll(directory.replaceAll('\\', '\\\\'), '/SOURCE'));
}

export function validateSystemLibraries(libraries, target) {
  assert(libraries.length > 0, 'Empty native dependency inspection');
  const linux = new Set(['libc.so.6', 'libgcc_s.so.1', 'libm.so.6', 'libpthread.so.0', 'libdl.so.2', 'librt.so.1']);
  if (target === 'x86_64-unknown-linux-gnu') linux.add('ld-linux-x86-64.so.2');
  if (target === 'aarch64-unknown-linux-gnu') linux.add('ld-linux-aarch64.so.1');
  const windows = /^(?:api-ms-win-[\w.-]+|ext-ms-win-[\w.-]+|advapi32|bcrypt|crypt32|cryptnet|dnsapi|iphlpapi|kernel32|msvcrt|ncrypt|normaliz|ntdll|ole32|oleaut32|combase|psapi|secur32|shell32|shlwapi|ucrtbase|user32|userenv|vcruntime140(?:_1)?|ws2_32)\.dll$/i;
  const known = library => target.endsWith('linux-gnu') ? linux.has(library) : target.endsWith('apple-darwin') ? /^\/(?:usr\/lib\/|System\/Library\/Frameworks\/)/.test(library) : windows.test(library);
  assert(libraries.every(known), 'Uninventoried external native library');
}

export function dynamicLibraries(binary, target, runner = run) {
  if (target.endsWith('linux-gnu')) return [...runner('readelf', ['-d', binary]).matchAll(/\(NEEDED\).*\[([^\]]+)\]/g)].map(m => m[1]).sort();
  if (target.endsWith('apple-darwin')) return runner('otool', ['-L', binary]).trim().split('\n').slice(1).map(n => n.trim()).sort();
  assert.equal(target, 'x86_64-pc-windows-msvc', 'Unsupported native platform');
  let dumpbin = 'dumpbin';
  if (process.platform === 'win32' && runner === run) {
    const vswhere = path.join(process.env['ProgramFiles(x86)'], 'Microsoft Visual Studio/Installer/vswhere.exe');
    const installation = run(vswhere, ['-latest', '-products', '*', '-requires', 'Microsoft.VisualStudio.Component.VC.Tools.x86.x64', '-property', 'installationPath']).trim();
    const tools = path.join(installation, 'VC/Tools/MSVC');
    const version = fs.readdirSync(tools).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).at(-1);
    dumpbin = path.join(tools, version, 'bin/Hostx64/x64/dumpbin.exe');
  }
  return [...runner(dumpbin, ['/DEPENDENTS', binary]).matchAll(/^\s+([A-Za-z0-9_.-]+\.dll)\s*$/gmi)].map(m => m[1]).sort();
}

// 不依赖链接器猜测静态代码来源；保留 Cargo 原生构建回执、完整源包及所有内层许可。
function nativeComponents(graph, messages, files) {
  return graph.packages.filter(p => p.links).map(pkg => {
    const directory = path.dirname(pkg.manifest_path);
    const licenses = [];
    function visit(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) visit(file);
        if (entry.isFile() && /^(?:licen[cs]e|copying|notice|copyright|authors)(?:[._-]|$)/i.test(entry.name)) {
          const name = `materials/native-licenses/${pkg.name}-${pkg.version}/${path.relative(directory, file).replaceAll('\\', '/')}`;
          files[safe(name)] = fs.readFileSync(file);
          licenses.push({ path: name, sha256: digest(files[name]) });
        }
      }
    }
    visit(directory);
    assert(licenses.length > 0, 'Missing native license texts');
    const script = messages.find(m => m.reason === 'build-script-executed' && m.package_id === pkg.id);
    assert(script, 'Missing native build-script record');
    const outputs = [];
    function inspectOutputs(dir) {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const file = path.join(dir, entry.name);
        if (entry.isDirectory()) inspectOutputs(file);
        if (entry.isFile() && /\.(a|lib|so|dylib|dll)$/.test(entry.name)) outputs.push({ path: path.relative(script.out_dir, file).replaceAll('\\', '/'), sha256: digest(fs.readFileSync(file)) });
      }
    }
    inspectOutputs(script.out_dir);
    return { id: pkg.id, name: pkg.links, outputs: outputs.sort((a, b) => a.path.localeCompare(b.path)), source: `materials/sources/${pkg.name}-${pkg.version}.crate`, linked_libs: script.linked_libs, licenses: licenses.sort((a, b) => a.path.localeCompare(b.path)) };
  });
}

// 独占目录覆盖最终与中间产物；回执校验和所有读取完成后才清理。
export function withMaterialBuild({ cwd, target, output }, consume, runner = run) {
  const owned = fs.mkdtempSync(path.join(output, '.cargo-build-'));
  try {
    const directory = fs.realpathSync(owned);
    const args = ['build', '--release', '--locked', '-p', 'memoswishd', '--target', target, '--message-format=json'];
    const buildLog = runner('cargo', args, { cwd, timeout: 1800000, env: { ...process.env, CARGO_TARGET_DIR: directory, CARGO_BUILD_BUILD_DIR: directory } });
    const messages = buildLog.trim().split('\n').map(line => JSON.parse(line));
    assert(messages.at(-1)?.reason === 'build-finished' && messages.at(-1).success, 'Incomplete Cargo build');
    function ownedPath(file) {
      assert(typeof file === 'string' && path.isAbsolute(file), 'Non-absolute Cargo output');
      for (const candidate of [file, fs.realpathSync(file)]) {
        const relative = path.relative(directory, candidate);
        assert(relative && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative), 'Cargo output outside owned build directory');
      }
      return file;
    }
    const artifacts = messages.filter(m => m.reason === 'compiler-artifact' && m.target.name === 'memoswishd' && m.target.kind.includes('bin') && m.executable);
    assert.equal(artifacts.length, 1, 'Missing or ambiguous compiled executable');
    const artifact = artifacts[0];
    assert.equal(artifact.fresh, false, 'Executable not produced by this invocation');
    equal(fs.realpathSync(artifact.manifest_path), fs.realpathSync(path.join(cwd, 'crates/memoswishd/Cargo.toml')), 'Executable source manifest mismatch');
    assert(artifact.filenames.includes(artifact.executable), 'Executable missing from compiler artifact');
    const executable = ownedPath(artifact.executable);
    assert(fs.statSync(executable).isFile(), 'Non-regular compiled executable');
    for (const message of messages.filter(m => m.reason === 'build-script-executed')) {
      assert(fs.statSync(ownedPath(message.out_dir)).isDirectory(), 'Non-directory native build output');
    }
    return consume({ args, messages, executable, binary: fs.readFileSync(executable) });
  } finally {
    fs.rmSync(owned, { recursive: true, force: true });
  }
}

export function buildServer({ source_sha, target, out, repository = root, cargoCache }) {
  assert.match(source_sha, /^[a-f0-9]{40}$/);
  assert.equal(run('git', ['rev-parse', 'HEAD'], { cwd: repository }).trim(), source_sha, 'Checkout source mismatch');
  assert(['x86_64-unknown-linux-gnu', 'aarch64-unknown-linux-gnu', 'aarch64-apple-darwin', 'x86_64-apple-darwin', 'x86_64-pc-windows-msvc'].includes(target), 'Unsupported build target');
  const overrides = /^(?:RUSTFLAGS|CARGO_ENCODED_RUSTFLAGS|RUSTC_WRAPPER|RUSTC_WORKSPACE_WRAPPER|CC|CXX|AR|CFLAGS|CXXFLAGS|LDFLAGS|SQLITE3_.+|LIBSQLITE3_SYS_.+|AWS_LC_SYS_.+|OPENSSL_.+|PKG_CONFIG_PATH|CMAKE_.+|CARGO_TARGET_.+_(?:LINKER|RUSTFLAGS))$/;
  assert(!Object.entries(process.env).some(([key, value]) => value && overrides.test(key)), 'Unqualified build override');
  const output = path.resolve(out);
  assert(!fs.existsSync(output), 'Output directory exists');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'memoswish-release-source-'));
  let outputCreated = false;
  try {
    fs.mkdirSync(path.dirname(output), { recursive: true });
    fs.mkdirSync(output);
    outputCreated = true;
    const generator = parse(fs.readFileSync(path.join(root, 'scripts/supply-chain-tools.json'))).tools.find(t => t.name === 'cargo-cyclonedx');
    assert.equal(generator.version, '0.5.10', 'Unreviewed SBOM generator');
    assert.equal(run(generator.name, generator.version_args).trim().split('\n')[0], generator.version_line, 'SBOM generator version mismatch');
    const archive = run('git', ['archive', '--format=tar', source_sha], { cwd: repository, encoding: 'buffer' });
    const archivePath = path.join(temp, 'source.tar'); fs.writeFileSync(archivePath, archive);
    const checkout = path.join(temp, 'checkout'); fs.mkdirSync(checkout);
    run('tar', ['-xf', archivePath, '-C', checkout]);
    const cwd = path.join(checkout, 'server');
    const lock = fs.readFileSync(path.join(cwd, 'Cargo.lock'));
    const load = name => run('git', ['show', source_sha + ':' + name], { cwd: repository, encoding: 'buffer' });
    const linux = target.endsWith('-linux-gnu') ? linuxBuildContext(checkout, linuxPolicy(load), undefined, target, cargoCache) : null;
    withMaterialBuild({ cwd, target, output }, ({ args, messages, executable, binary }) => {
      const toolOptions = { cwd, ...(linux ? { env: { ...process.env, CARGO_HOME: linux.cargoHome } } : {}) };
      const metadata = JSON.parse(run('cargo', ['metadata', '--locked', '--format-version', '1', '--filter-platform', target], toolOptions));
      run('cargo-cyclonedx', ['cyclonedx', '--format', 'json', '--spec-version', '1.5', '--target', target, '--all'], toolOptions);
      equal(fs.readFileSync(path.join(cwd, 'Cargo.lock')), lock, 'SBOM mutated Cargo.lock');
      const member = metadata.packages.find(p => p.name === 'memoswishd').id;
      const bom = parse(fs.readFileSync(path.join(cwd, 'crates/memoswishd/memoswishd.cdx.json')));
      bom.components.sort((a, b) => a['bom-ref'].localeCompare(b['bom-ref']));
      bom.dependencies.sort((a, b) => a.ref.localeCompare(b.ref));
      for (const edge of bom.dependencies) if (edge.dependsOn) edge.dependsOn.sort();
      validateSbom(bom, metadata, member);
      const possible = nonDevClosure(metadata, member);
      const resolution = { packages: metadata.packages.filter(p => possible.has(p.id)), resolve: { nodes: metadata.resolve.nodes.filter(n => possible.has(n.id)).map(n => ({ ...n, deps: n.deps.filter(d => d.dep_kinds.some(k => k.kind !== 'dev')) })) } };
      const units = messages.filter(m => m.reason === 'compiler-artifact').map(m => ({ id: m.package_id, features: [...m.features].sort(), kind: [...m.target.kind].sort(), host: !m.filenames.some(n => n.replaceAll('\\', '/').includes('/' + target + '/')) })).sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
      const compiled = [...new Set(units.map(m => m.id))].sort();
      const { graph, bom: artifactBom } = reconcileCargo(resolution, bom, units);
      const files = { 'materials/source.tar': archive };
      const native = { schema: 1, components: nativeComponents(graph, messages, files), system_dependencies: dynamicLibraries(executable, target), system_scope: 'operating-system-prerequisite; not redistributed' };
      validateSystemLibraries(native.system_dependencies, target);
      const cache = path.join(linux?.cargoHome || process.env.CARGO_HOME || path.join(os.homedir(), '.cargo'), 'registry/cache');
      for (const pkg of graph.packages.filter(p => p.source)) {
        const basename = `${pkg.name}-${pkg.version}.crate`;
        const candidates = fs.readdirSync(cache).map(d => path.join(cache, d, basename)).filter(f => fs.existsSync(f));
        assert(candidates.length > 0, 'Missing locked Cargo source archive');
        files[`materials/sources/${basename}`] = fs.readFileSync(candidates[0]);
      }
      const sourceFiles = ['server/Cargo.toml', ...graph.packages.filter(p => !p.source).map(p => path.relative(checkout, p.manifest_path).replaceAll('\\', '/')), 'server/crates/memoswish-content/src/starter.rs', 'server/crates/memoswish-media/src/bgm.rs'];
      const build = {
        schema: 1, build_host: { os: process.platform, arch: process.arch, release: os.release(), runner_image: process.env.ImageVersion ?? null }, source_sha, target, edition: 'community', features: ['default'], command: ['cargo', ...args],
        binary_sha256: digest(binary), source_archive_sha256: digest(archive),
        locks: { 'server/Cargo.lock': digest(lock) }, source_files: Object.fromEntries([...new Set(sourceFiles)].sort().map(n => [n, digest(load(n))])),
        rustc: linux?.rustc ?? run('rustc', ['-vV']).trim(), cargo: linux?.cargo ?? run('cargo', ['-V']).trim(),
        ...(target === 'x86_64-unknown-linux-gnu' ? { container: linux.container, glibc_required: requiredGlibc(binary, linux.container.glibc_floor) } : {}), compiled, units, native_scripts: native.components.map(c => ({ id: c.id, linked_libs: c.linked_libs, outputs: c.outputs })),
        generator: { name: 'cargo-cyclonedx', version: '0.5.10', target, features: ['default'] },
        capabilities: { native_execution: true, tts: 'external-command-or-http', bundled_engines: [], bundled_voices: [], bundled_models: [], signing: 'external' },
      };
      files['materials/build.json'] = jsonBytes(normalize(build, checkout));
      const publicGraph = graph => ({ ...graph, packages: graph.packages.map(({ id, name, version, source, links }) => ({ id, name, version, source, links })) });
      files['materials/cargo-graph.json'] = jsonBytes(normalize(publicGraph(graph), checkout));
      files['materials/cargo-resolution.json'] = jsonBytes(normalize(publicGraph(resolution), checkout));
      delete bom.serialNumber;
      if (bom.metadata) delete bom.metadata.timestamp;
      files['materials/cargo-resolved.cdx.json'] = jsonBytes(normalize(bom, checkout));
      delete artifactBom.serialNumber;
      if (artifactBom.metadata) delete artifactBom.metadata.timestamp;
      files['materials/cargo.cdx.json'] = jsonBytes(normalize(artifactBom, checkout));
      files['materials/osv-scanner.json'] = jsonBytes(osvInput(graph.packages.filter(p => p.source).map(p => ({ name: p.name, version: p.version, ecosystem: 'crates.io' }))));
      files['materials/native.json'] = jsonBytes(normalize(native, checkout));
      files['materials/native.cdx.json'] = jsonBytes(normalize(nativeBom(native, graph, n => files[n]), checkout));
      files['materials/content.json'] = jsonBytes(contentRecord(load));
      files['materials/NOTICE.txt'] = Buffer.from(serverNotice);
      writeFiles(output, files);
      fs.writeFileSync(path.join(output, target.includes('windows') ? 'memoswishd.exe' : 'memoswishd'), binary, { mode: 0o755 });
      console.log('PASS isolated locked server build and artifact materials');
    }, linux?.runner ?? run);
  } catch (error) {
    if (outputCreated) fs.rmSync(output, { recursive: true, force: true });
    throw error;
  }
  finally { fs.rmSync(temp, { recursive: true, force: true }); }
}

export function materialFiles(directory) {
  const result = {};
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const absolute = path.join(dir, entry.name);
      assert(!entry.isSymbolicLink(), 'Symlink material');
      if (entry.isDirectory()) visit(absolute);
      else { assert(entry.isFile(), 'Non-regular material'); result[safe(path.relative(directory, absolute).replaceAll('\\', '/'))] = fs.readFileSync(absolute); }
    }
  }
  visit(directory);
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const [command, source_sha, target, out] = process.argv.slice(2);
    assert(command === 'server' && process.argv.length === 6, 'Usage: release-materials.mjs server <source-sha> <target> <new-output-directory>');
    buildServer({ source_sha, target, out });
  } catch (error) {
    console.error(error.code === 'PODMAN_NOT_FOUND' ? `FAIL release-materials: ${error.message}` : 'FAIL release-materials: build, material or prerequisite validation failed');
    process.exitCode = 1;
  }
}
