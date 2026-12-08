import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const reviewedFiles = JSON.parse(readFileSync(new URL('./privacy-postgres-reviewed.json', import.meta.url), 'utf8'));
const reviewedPostgres = Object.fromEntries(reviewedFiles.map(({ file, sha256 }) => [file, sha256]));

const migrationPath = 'server/crates/memoswish-storage/migrations';

function migrations(root, backend) {
  const directory = join(root, migrationPath, backend);
  const files = readdirSync(directory).filter(name => name.endsWith('.sql')).sort();
  if (!files.length) throw new Error(`${backend}: no migrations found`);
  return files.map(name => ({ name, sql: readFileSync(join(directory, name), 'utf8') }));
}

export function sqliteTables(files) {
  const marker = 'MEMOSWISH_PRIVACY_TABLES';
  const sql = 'PRAGMA foreign_keys=ON;\n' + files.map(file => file.sql).join('\n')
    + `\n.print ${marker}\nSELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY name;\n`;
  const result = spawnSync('sqlite3', ['-batch', '-bail', '-json', ':memory:'], { input: sql, encoding: 'utf8' });
  if (result.error || result.status !== 0) {
    throw new Error(`sqlite: migration execution failed: ${result.error?.message ?? result.stderr.trim()}`);
  }
  const output = result.stdout.split(`${marker}\n`);
  if (output.length !== 2) throw new Error('sqlite: missing schema query output');
  return (JSON.parse(output[1] || '[]')).map(row => row.name);
}

// 分词时保留引号和美元引用整体，避免注释、正文与函数内分号伪造顶层 DDL。
export function sqlStatements(sql) {
  const statements = [];
  let tokens = [];
  let offset = 0;
  while (offset < sql.length) {
    const rest = sql.slice(offset);
    const whitespace = rest.match(/^(?:\s+|--[^\r\n]*(?:\r\n|[\r\n]|$))/);
    if (whitespace) { offset += whitespace[0].length; continue; }
    if (rest.startsWith('/*')) {
      let depth = 1;
      offset += 2;
      while (depth && offset < sql.length) {
        if (sql.startsWith('/*', offset)) { depth++; offset += 2; }
        else if (sql.startsWith('*/', offset)) { depth--; offset += 2; }
        else offset++;
      }
      if (depth) throw new Error('postgres: unterminated block comment');
      continue;
    }
    const quoted = rest.match(/^(?:[eE]'(?:[^'\\]|\\[\s\S]|'')*'|'(?:[^']|'')*'|"(?:[^"]|"")*")/);
    const dollar = rest.match(/^\$(?:[a-z_][a-z0-9_]*)?\$/i)?.[0];
    if (dollar) {
      const end = sql.indexOf(dollar, offset + dollar.length);
      if (end < 0) throw new Error('postgres: unterminated dollar quote');
      tokens.push(sql.slice(offset, end + dollar.length));
      offset = end + dollar.length;
    } else if (quoted) {
      tokens.push(quoted[0]);
      offset += quoted[0].length;
    } else if (rest[0] === "'" || rest[0] === '"') {
      throw new Error('postgres: unterminated quoted token');
    } else if (rest[0] === ';') {
      if (tokens.length) statements.push(tokens);
      tokens = [];
      offset++;
    } else {
      const token = rest.match(/^[a-z_][a-z0-9_$]*/i)?.[0] ?? rest[0];
      tokens.push(token.toLowerCase());
      offset += token.length;
    }
  }
  if (tokens.length) statements.push(tokens);
  return statements;
}

function identifier(token) {
  if (/^"(?:[^"]|"")+"$/.test(token ?? '')) return token.slice(1, -1).replaceAll('""', '"');
  if (/^[a-z_][a-z0-9_$]*$/.test(token ?? '')) return token;
  throw new Error(`postgres: unsupported table identifier: ${token}`);
}

const sqlName = '(?:[a-z_][a-z0-9_$]*|"(?:[^"]|"")+")';
const sqlRelation = `(?:(?:public|"public") \\. )?${sqlName}`;
const sqlLiteral = String.raw`(?:[eE]'(?:[^'\\]|\\[\s\S]|'')*'|'(?:[^']|'')*'|\$(?:[a-zA-Z_][a-zA-Z0-9_]*)?\$[\s\S]*\$(?:[a-zA-Z_][a-zA-Z0-9_]*)?\$)`;

// 正向识别不会声明表身份的 DDL；过程调用、物化视图和未知对象类型继续失败。
const nonTableDdl = [
  `create (?:unique )?index (?:concurrently )?(?:(?:if not exists )?${sqlName} )?on (?:only )?${sqlRelation} (?:using ${sqlName} )?\\( .+ \\)(?: (?:include|nulls|with|tablespace|where) .+)?`,
  `drop index (?:concurrently )?(?:if exists )?${sqlRelation}(?: , ${sqlRelation})*(?: cascade| restrict)?`,
  `create (?:or replace )?function ${sqlRelation} \\(.*\\) .+`,
  `drop function (?:if exists )?${sqlRelation}(?: \\(.*\\))?(?: , ${sqlRelation}(?: \\(.*\\))?)*(?: cascade| restrict)?`,
  `create (?:or replace )?(?:constraint )?trigger ${sqlName} (?:before|after|instead of) .+ on ${sqlRelation} .*execute (?:function|procedure) ${sqlRelation} \\(.*\\)`,
  `drop trigger (?:if exists )?${sqlName} on ${sqlRelation}(?: cascade| restrict)?`,
  `create (?:or replace )?view ${sqlRelation}(?: \\(.*\\))?(?: with \\(.*\\))? as (?:select|with) .+`,
  `drop view (?:if exists )?${sqlRelation}(?: , ${sqlRelation})*(?: cascade| restrict)?`,
  `comment on (?:table|column|index|constraint|trigger|function|view|schema|sequence|type) .+ is (?:${sqlLiteral}|null)`,
].map(pattern => new RegExp(`^(?:${pattern})$`, 's'));

const columnOrConstraintAlter = [
  `add (?:column )?(?:if not exists )?${sqlName} .+`,
  `add (?:constraint ${sqlName} )?(?:check|unique|primary key|foreign key|exclude) .+`,
  `drop (?:column |constraint )?(?:if exists )?${sqlName}(?: cascade| restrict)?`,
  `alter (?:column )?${sqlName} .+`,
  `validate constraint ${sqlName}`,
  `rename (?:column |constraint )?${sqlName} to ${sqlName}`,
].map(pattern => new RegExp(`^(?:${pattern})$`, 's'));

// 按顶层逗号分别核对 ALTER 动作，防止支持的列变更掩盖后续表身份或 schema 变更。
function nonIdentityAlter(tokens) {
  const actions = [[]];
  let depth = 0;
  for (const token of tokens) {
    if (token === '(' || token === '[') depth++;
    if (token === ')' || token === ']') depth--;
    if (depth < 0) return false;
    if (token === ',' && depth === 0) actions.push([]);
    else actions.at(-1).push(token);
  }
  if (depth) return false;
  return actions.every(action => columnOrConstraintAlter.some(pattern => pattern.test(action.join(' '))));
}

// 表身份语法单独跟踪；标准非建表 DDL 正向识别，其余仅允许逐字节固定的历史豁免。
export function postgresTables(files) {
  const tables = new Set();
  for (const { name, sql } of files) {
    const reviewed = Object.hasOwn(reviewedPostgres, name)
      && createHash('sha256').update(sql).digest('hex') === reviewedPostgres[name];
    for (const original of sqlStatements(sql)) {
      const tokens = [...original];
      const take = word => tokens[0] === word && (tokens.shift(), true);
      const unsupported = () => {
        throw new Error(`postgres: unsupported schema statement in ${name}: ${original.join(' ')}`);
      };
      const relation = () => {
        const first = identifier(tokens.shift());
        if (!take('.')) return first;
        if (first !== 'public') unsupported();
        return identifier(tokens.shift());
      };
      if (take('create') && take('table')) {
        const conditional = take('if');
        if (conditional && !(take('not') && take('exists'))) unsupported();
        const table = relation();
        // 只接受显式列定义；AS、PARTITION、INHERITS 及其他尾缀须单独审阅。
        if (!take('(')) unsupported();
        let depth = 1;
        while (depth && tokens.length) {
          const token = tokens.shift();
          if (token === '(') depth++;
          if (token === ')') depth--;
        }
        if (depth || tokens.length) unsupported();
        if (tables.has(table) && !conditional) throw new Error(`postgres: duplicate table ${table} in ${name}`);
        tables.add(table);
      } else if (original[0] === 'drop' && original[1] === 'table') {
        tokens.splice(0, tokens.length, ...original.slice(2));
        const conditional = take('if');
        if (conditional && !take('exists')) unsupported();
        do {
          const table = relation();
          if (!tables.delete(table) && !conditional) throw new Error(`postgres: unknown dropped table ${table} in ${name}`);
        } while (take(','));
        take('cascade') || take('restrict');
        if (tokens.length) unsupported();
      } else if (original[0] === 'alter' && original[1] === 'table') {
        tokens.splice(0, tokens.length, ...original.slice(2));
        const conditional = take('if');
        if (conditional && !take('exists')) unsupported();
        take('only');
        const table = relation();
        take('*');
        if (tokens[0] === 'rename' && tokens[1] === 'to') {
          tokens.splice(0, 2);
          const next = identifier(tokens.shift());
          if (tokens.length) unsupported();
          if (conditional && !tables.has(table)) continue;
          if (!tables.delete(table)) throw new Error(`postgres: unknown renamed table ${table} in ${name}`);
          if (tables.has(next)) throw new Error(`postgres: duplicate renamed table ${next} in ${name}`);
          tables.add(next);
        } else if (!nonIdentityAlter(tokens) && !reviewed) unsupported();
      } else if (!nonTableDdl.some(pattern => pattern.test(original.join(' '))) && !reviewed) {
        // 包括 DO、动态 EXECUTE、嵌套 CREATE SCHEMA、TEMP/UNLOGGED、SET 及未知 DDL。
        unsupported();
      }
    }
  }
  return [...tables].sort();
}

// 仅首列声明表身份；正文中的字段名和其他章节不能替代清单条目。
export function inventoryTables(document, backend) {
  const section = document.match(/^## 1\.[^\n]*\n([\s\S]*?)(?=^## 2\.)/m)?.[1];
  if (!section) throw new Error('Inventory: missing persistent data section');
  const names = new Set();
  const applicable = new Set();
  for (const row of section.split('\n').filter(line => line.startsWith('|'))) {
    const cell = row.split('|')[1].trim();
    const only = cell.startsWith('SQLite 专用。') ? 'sqlite' : undefined;
    for (const [, name] of cell.matchAll(/`([^`]+)`/g)) {
      if (names.has(name)) throw new Error(`Inventory: duplicate table entry: ${name}`);
      names.add(name);
      if (!only || !backend || only === backend) applicable.add(name);
    }
  }
  if (!names.size) throw new Error('Inventory: no persistent table entries');
  return applicable;
}

export function checkInventory(root = process.cwd()) {
  const document = readFileSync(join(root, 'docs/privacy/data-inventory.md'), 'utf8');
  const errors = [];
  for (const [backend, list] of [['sqlite', sqliteTables], ['postgres', postgresTables]]) {
    const inventory = inventoryTables(document, backend);
    const tables = list(migrations(root, backend));
    const missing = tables.filter(name => !inventory.has(name));
    const stale = [...inventory].filter(name => !tables.includes(name)).sort();
    if (missing.length) errors.push(`${backend}: Unlisted persistent tables: ${missing.join(', ')}`);
    if (stale.length) errors.push(`${backend}: Inventory entries without persistent tables: ${stale.join(', ')}`);
  }
  if (errors.length) throw new Error(errors.join('\n'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    if (process.argv[2] === '--inventory-json') {
      const backend = process.argv[3];
      if (backend !== undefined && !['sqlite', 'postgres'].includes(backend)) throw new Error('Invalid inventory backend');
      const document = readFileSync(join(process.cwd(), 'docs/privacy/data-inventory.md'), 'utf8');
      console.log(JSON.stringify([...inventoryTables(document, backend)].sort()));
    } else {
      checkInventory();
      console.log('Privacy inventory coverage passed: SQLite and PostgreSQL (offline).');
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
