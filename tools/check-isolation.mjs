import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const SELF = 'cortico-world-fishx';
const walk = (dir) => readdirSync(dir).flatMap((name) => {
  const full = join(dir, name);
  return statSync(full).isDirectory() ? walk(full) : [full];
});
const files = walk(SRC).filter((f) => /\.(js|mjs|json)$/u.test(f));
let failures = 0;
const ok = (condition, message) => {
  if (condition) console.log(`  ok ${message}`);
  else { failures += 1; console.error(`  FAIL ${message}`); }
};
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//gu, '').replace(/(^|[^:])\/\/.*$/gmu, '$1');
console.log(`Checking ${files.length} src file(s)`);
for (const file of files) {
  const code = stripComments(readFileSync(file, 'utf8'));
  const rel = relative(ROOT, file);
  const packages = [...code.matchAll(/cortico-world-[\w-]+/gu)].map((m) => m[0]).filter((v) => v !== SELF);
  ok(packages.length === 0, `${rel}: no foreign World package references`);
  ok(!/imggen-library|feast\/state\.json|feast\/life|scenes\//u.test(code), `${rel}: no external plugin data access`);
  const imports = [
    ...code.matchAll(/\bfrom\s+['"]([^'"]+)['"]/gu),
    ...code.matchAll(/\bimport\s*['"]([^'"]+)['"]/gu),
    ...code.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/gu),
  ].map((m) => m[1]);
  const dynamic = [...code.matchAll(/\bimport\s*\(([^)]*)\)/gu)];
  ok(dynamic.every(([, argument]) => /^\s*(['"])[^'"]+\1\s*$/u.test(argument)), `${rel}: dynamic imports use literal paths`);
  const allowed = new Set(['node:fs', 'node:fs/promises', 'node:path', 'node:url', 'node:zlib', 'node:os', 'node:crypto']);
  ok(imports.every((specifier) => {
    if (allowed.has(specifier)) return true;
    if (!specifier.startsWith('./') && !specifier.startsWith('../')) return false;
    const local = relative(SRC, resolve(dirname(file), specifier));
    return !isAbsolute(local) && local !== '..' && !local.startsWith('..\\') && !local.startsWith('../');
  }), `${rel}: imports are built-in or stay inside src`);
  ok(!/\brequire\s*\(/u.test(code), `${rel}: no untracked CommonJS loading`);
}
console.log('Checking ENV_PROMPT.md');
const prompt = readFileSync(join(SRC, 'ENV_PROMPT.md'), 'utf8');
ok(prompt.includes('fishx_go') && prompt.includes('fishx_list'), 'ENV_PROMPT.md: fishx tools only');
ok(prompt.includes('fish-x/'), 'ENV_PROMPT.md: local fish-x storage');
if (failures) process.exitCode = 1;
else console.log('Isolation checks passed');
