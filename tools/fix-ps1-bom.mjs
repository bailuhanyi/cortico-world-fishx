import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const files = [join(root, 'install.ps1')];

function collect(directory) {
  if (!existsSync(directory)) return;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) collect(file);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.ps1')) files.push(file);
  }
}

collect(join(root, 'tools'));
let fixed = 0;
for (const file of files) {
  assert.ok(existsSync(file), `Missing PowerShell script: ${relative(root, file)}`);
  const before = readFileSync(file);
  const text = before.toString('utf8').replace(/^\uFEFF+/u, '');
  const after = Buffer.from(`\uFEFF${text}`, 'utf8');
  if (before.equals(after)) continue;
  assert.ok(!check, `${relative(root, file)} must use UTF-8 with one BOM`);
  writeFileSync(file, after);
  fixed += 1;
}
console.log(`[fix-ps1-bom] OK: ${files.length} script(s), ${fixed} updated`);
