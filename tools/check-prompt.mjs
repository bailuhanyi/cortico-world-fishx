import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const prompt = readFileSync(new URL('../src/ENV_PROMPT.md', import.meta.url), 'utf8');
for (const phrase of [
  '让鱼去玩极限运动',
  '出去野一次',
  '去疯一下',
  'fishx_go',
  'fishx_list',
  'draw.tool',
  'imggen_draw',
  'send',
  'caption',
  'prompt',
  '回执不代表图已生成',
  '绝不假装画过',
  '不伪报已安装',
  'fishxDrawTool',
  '纯文字模式',
  'fish-x/',
]) {
  assert.ok(prompt.includes(phrase), `ENV_PROMPT.md is missing: ${phrase}`);
}
assert.match(prompt, /回执带\s*`draw`[\s\S]*当前会话确有\s*`draw\.tool`/u,
  'Drawing must depend on the receipt and an available session tool');
assert.match(prompt, /没有\s*`draw\.tool`[\s\S]*只发\s*`caption`/u,
  'Missing drawing tools must fall back to the caption');
assert.match(prompt, /回执不带\s*`draw`[\s\S]*不自行委派/u,
  'Text-only receipts must not delegate drawing');
assert.match(prompt, /实际成功生成图片后[\s\S]*图和\s*`caption`/u,
  'Image delivery must follow actual generation');
console.log('[check-prompt] OK: fishx intent, conditional drawing, and honest text fallback');
