import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, readFileSync, realpathSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const host = resolve(import.meta.dirname, '..');
const flutter = (...args) => execFileSync(process.env.FLUTTER || 'flutter', args, { cwd: host, stdio: 'inherit' });
if (!existsSync(resolve(host, 'pubspec.lock'))) copyFileSync(resolve(host, '../../pubspec.lock'), resolve(host, 'pubspec.lock'));
flutter('pub', 'get');
const config = pathToFileURL(resolve(host, '.dart_tool/package_config.json'));
const core = JSON.parse(readFileSync(config)).packages.find(pkg => pkg.name === 'memoswish');
assert.equal(realpathSync(fileURLToPath(new URL(core.rootUri, config))), realpathSync(resolve(host, '../..')));
const repo = resolve(host, '../../../..');
const fitness = resolve(repo, 'scripts/fitness');
const dart = process.env.DART || 'dart';
for (const args of [['pub', 'get', '--enforce-lockfile'], ['run', 'edition_test.dart'], ['run', 'edition.dart', '--host', host, repo]]) {
  execFileSync(dart, args, { cwd: fitness, stdio: 'inherit' });
}
flutter('analyze', '--no-pub', 'lib', 'test');
const output = execFileSync(process.env.FLUTTER || 'flutter', ['test', '--no-pub', '--reporter', 'expanded'], {
  cwd: host, stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8',
});
process.stdout.write(output);
assert.match(output, /\+\d+: All tests passed!/);
flutter('build', 'bundle', '--debug', '--target-platform', 'linux-x64', '--no-pub');
