import { readdirSync } from 'node:fs';
import { join } from 'node:path';

export const allowed = {
  'memoswish-fuzz': ['memoswish-content', 'memoswish-media', 'memoswish-core', 'memoswish-protocol'],
  'memoswish-protocol': [],
  'memoswish-core': ['memoswish-protocol'],
  'memoswish-storage': ['memoswish-core', 'memoswish-protocol'],
  'memoswish-auth': ['memoswish-core', 'memoswish-protocol'],
  'memoswish-content': ['memoswish-core', 'memoswish-protocol'],
  'memoswish-media': ['memoswish-core', 'memoswish-protocol', 'memoswish-content', 'memoswish-auth'],
  'memoswish-feed': ['memoswish-core', 'memoswish-protocol'],
  'memoswish-application': ['memoswish-auth', 'memoswish-content', 'memoswish-media', 'memoswish-feed', 'memoswish-core', 'memoswish-protocol'],
  'memoswish-mcp': ['memoswish-application', 'memoswish-auth', 'memoswish-content', 'memoswish-media', 'memoswish-feed', 'memoswish-core', 'memoswish-protocol'],
  memoswishd: ['memoswish-protocol', 'memoswish-core', 'memoswish-storage', 'memoswish-auth', 'memoswish-content', 'memoswish-media', 'memoswish-feed', 'memoswish-application', 'memoswish-mcp'],
};

export function filesBelow(root, extension) {
  return readdirSync(root, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, 'en')).flatMap(entry => {
    const file = join(root, entry.name);
    if (entry.isDirectory()) return filesBelow(file, extension);
    return entry.isFile() && (!extension || file.endsWith(extension)) ? [file] : [];
  });
}
