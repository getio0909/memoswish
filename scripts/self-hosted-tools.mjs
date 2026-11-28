import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { checksum } from './supply-chain-install.mjs';

const pins = JSON.parse(fs.readFileSync(new URL('../deploy/single-instance/tools.json', import.meta.url)));
export function installTools(destination) {
  assert.equal(`${process.platform}-${process.arch}`, pins.platform);
  // 专用新目录避免覆盖宿主工具，失败时仅回收本次创建的目录。
  fs.mkdirSync(destination, { mode: 0o700 });
  const temporary = fs.mkdtempSync(path.join(destination, '.download-'));
  try {
    for (const tool of pins.tools) {
      const archive = path.join(temporary, `${tool.name}.tgz`);
      execFileSync('curl', ['--fail', '--silent', '--show-error', '--location', '--proto', '=https', '--connect-timeout', '15', '--max-time', '180', tool.url, '-o', archive]);
      checksum(fs.readFileSync(archive), tool.sha256);
      for (const [name, member] of Object.entries(tool.members)) {
        execFileSync('tar', ['-xzf', archive, '-C', temporary, member]);
        checksum(fs.readFileSync(path.join(temporary, member)), tool.binary_sha256[name]);
        fs.copyFileSync(path.join(temporary, member), path.join(destination, name));
        fs.chmodSync(path.join(destination, name), 0o700);
      }
      console.log(`Installed verified ${tool.name} ${tool.version}`);
    }
  } catch (error) {
    fs.rmSync(destination, { recursive: true, force: true });
    throw error;
  } finally { fs.rmSync(temporary, { recursive: true, force: true }); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  assert.equal(process.argv.length, 3, 'Usage: node scripts/self-hosted-tools.mjs NEW_DIRECTORY');
  installTools(path.resolve(process.argv[2]));
}
