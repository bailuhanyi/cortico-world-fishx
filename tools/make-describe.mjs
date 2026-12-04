import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(ROOT, 'describe.json');
const definition = (await import(new URL('../src/index.js', import.meta.url))).default;
const tools = definition.describe.tools.map(({ name, description, parameters, tags, summary }) => ({
  name, description, parameters, tags: [...tags], ...(summary ? { summary } : {}),
}));
const file = {
  tools,
  events: definition.describe.events.map(({ type, description, trigger, tags }) => ({
    type, description, ...(trigger ? { trigger } : {}), ...(tags ? { tags: [...tags] } : {}),
  })),
  prompts: [{
    key: 'worlds.fishx.env',
    title: '大肥鱼极限运动运行提示',
    role: 'envPrompt',
    content: readFileSync(join(ROOT, 'src', 'ENV_PROMPT.md'), 'utf8').replace(/\r\n/gu, '\n'),
  }],
};
const json = `${JSON.stringify(file, null, 2)}\n`;
if (process.argv.includes('--check')) {
  const current = existsSync(output) ? readFileSync(output, 'utf8') : '';
  if (current.trim() !== json.trim()) {
    console.error(`✗ ${relative(ROOT, output)} differs; run node tools/make-describe.mjs`);
    process.exitCode = 1;
  } else console.log(`✓ ${relative(ROOT, output)} matches (${tools.length} tools)`);
} else {
  writeFileSync(output, json, 'utf8');
  console.log(`✓ wrote ${relative(ROOT, output)} (${tools.length} tools)`);
}
