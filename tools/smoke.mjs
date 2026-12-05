import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import definition, { FISHX_TOOL_DECLS, FISHX_WORLD_ID } from '../src/index.js';
import { saveDrawConfig } from '../src/draw.js';

assert.equal(definition.id, 'fishx');
assert.equal(FISHX_WORLD_ID, 'fishx');
assert.equal(definition.label, '青空极限运动');
assert.deepEqual(definition.defaults(), {
  enabled: false,
  fishxRef: '',
  fishxCard: '',
  fishxStyle: '',
  fishxNoRepeat: 3,
  fishxSend: true,
  fishxSports: '',
  fishxDrawTool: '',
  fishxAutoOuting: false,
  fishxAutoOutingHours: 8,
});
assert.equal(FISHX_TOOL_DECLS.length, 3);
assert.deepEqual(FISHX_TOOL_DECLS.map(({ name }) => name).sort(), ['fishx_attach_image', 'fishx_go', 'fishx_list']);
assert.deepEqual(definition.describe.tools.map(({ name }) => name).sort(), ['fishx_attach_image', 'fishx_go', 'fishx_list']);
assert.deepEqual(definition.describe.events.map(({ type }) => type), ['fishx.play']);
const dataDir = fileURLToPath(new URL('../validation/smoke-data/', import.meta.url));
const existed = existsSync(dataDir);
const world = definition.create({ cfg: {}, dataDir });
assert.equal(world.id, definition.id);
assert.deepEqual(await world.envPromptVars(), {});
const expectedConfigPaths = Object.keys(definition.defaults())
  .filter(key => key !== 'enabled')
  .map(key => `worlds.${definition.id}.${key}`)
  .sort();
assert.equal(expectedConfigPaths.length, 9);
for (const language of ['zh', 'en']) {
  const groups = world.webUi(language).config;
  assert.equal(groups.length, 1);
  assert.equal(groups[0].id, `world:${definition.id}`);
  assert.equal(groups[0].owner, `world:${definition.id}`);
  const paths = Object.keys(groups[0].schema.properties).sort();
  assert.deepEqual(paths, expectedConfigPaths);
  for (const path of paths) {
    assert.ok(Object.hasOwn(definition.defaults(), path.slice(`worlds.${definition.id}.`.length)));
  }
}
const promptDocs = world.webUi('zh').promptDocs;
assert.equal(promptDocs.length, 1);
const [promptDoc] = promptDocs;
assert.equal(promptDoc.key, `worlds.${definition.id}.env`);
assert.equal(promptDoc.title, definition.label);
assert.equal(promptDoc.role, 'envPrompt');
assert.equal(typeof promptDoc.description, 'string');
const expectedPrompt = fileURLToPath(new URL('../src/ENV_PROMPT.md', import.meta.url));
assert.equal(promptDoc.path, expectedPrompt);
assert.equal(isAbsolute(promptDoc.path), true);
assert.equal(existsSync(promptDoc.path), true);

const tools = world.tools();
assert.equal(tools.length, 3);
assert.deepEqual(tools.map(({ name }) => name).sort(), ['fishx_attach_image', 'fishx_go', 'fishx_list']);
assert.deepEqual(tools.map(({ name, tags }) => [name, tags]), [
  ['fishx_go', ['read', 'write']],
  ['fishx_attach_image', ['read', 'write']],
  ['fishx_list', ['read', 'snapshot']],
]);
for (const tool of tools) {
  assert.equal(tool.parameters.type, 'object');
  assert.equal(typeof tool.handler, 'function');
}
const handlers = Object.fromEntries(tools.map(({ name, handler }) => [name, handler]));
const listedOut = await handlers.fishx_list({});
assert.deepEqual(Object.keys(listedOut), ['text']);
assert.equal(typeof listedOut.text, 'string');
const listed = JSON.parse(listedOut.text);
assert.equal(listed.sports.length, 18);
const successfulOut = await handlers.fishx_go({ sport: 'skydiving', dryRun: true });
assert.deepEqual(Object.keys(successfulOut), ['text']);
assert.equal(typeof successfulOut.text, 'string');
const receipt = JSON.parse(successfulOut.text);
assert.equal(receipt.ok, true);
assert.equal(receipt.draw, null);
assert.match(receipt.note, /纯文字模式/u);
assert.equal(JSON.stringify(receipt).includes('imggen_draw'), false);
assert.equal(JSON.stringify(receipt).includes('custom_draw'), false);
assert.match(receipt.note, /不代表图已生成/u);
const failedOut = await handlers.fishx_go({ sport: '__missing_sport__', dryRun: true });
assert.deepEqual(Object.keys(failedOut).sort(), ['failed', 'text']);
assert.equal(failedOut.failed, true);
assert.equal(typeof failedOut.text, 'string');
assert.equal(JSON.parse(failedOut.text).ok, false);
assert.equal(existsSync(dataDir), existed, 'Preview and listing must not create data directories');
const delegatedDir = await mkdtemp(join(tmpdir(), 'fishx-smoke-'));
try {
  await saveDrawConfig(delegatedDir, { mode: 'delegate' });
  const delegatedWorld = definition.create({ cfg: { fishxDrawTool: 'custom_draw' }, dataDir: delegatedDir });
  const delegatedOut = await delegatedWorld.tools().find(tool => tool.name === 'fishx_go')
    .handler({ sport: 'skydiving', dryRun: true });
  const delegated = JSON.parse(delegatedOut.text);
  assert.equal(delegated.ok, true);
  assert.equal(delegated.draw.tool, 'custom_draw');
  assert.equal('characters' in delegated.draw, false);
} finally {
  assert.equal(dirname(resolve(delegatedDir)), resolve(tmpdir()));
  assert.ok(basename(delegatedDir).startsWith('fishx-smoke-'));
  await rm(delegatedDir, { recursive: true, force: true });
}
console.log('[smoke] OK: World contract, default text-only mode, explicit delegation, eighteen sports, and no preview writes');
