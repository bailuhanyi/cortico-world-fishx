import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import timers from 'node:timers';
import { syncBuiltinESMExports } from 'node:module';
import { isAbsolute, join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import definition from '../src/index.js';
import { resolveSports } from '../src/tools.js';
import { loadRecent, loadState, recordPlay } from '../src/state.js';
import { saveDrawConfig } from '../src/draw.js';

async function fixture(action) {
  const root = await fsp.mkdtemp(join(tmpdir(), 'fishx-integration-'));
  try { await action(root); }
  finally { await fsp.rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); }
}

// The host passes a tool's text result to the model; recover the plugin receipt for business assertions.
const unwrap = (out) => typeof out === 'string' ? JSON.parse(out) : JSON.parse(out.text);

function handlers(dataDir, config = {}) {
  const world = definition.create({ dataDir, cfg: { worlds: { fishx: config } } });
  return Object.fromEntries(world.tools().map(tool => [tool.name, async (args) => unwrap(await tool.handler(args))]));
}

function assertConfigGroups(world) {
  const defaults = definition.defaults();
  const expectedPaths = Object.keys(defaults)
    .filter(key => key !== 'enabled')
    .map(key => `worlds.${definition.id}.${key}`)
    .sort();
  assert.equal(expectedPaths.length, 9);
  for (const language of ['zh', 'en']) {
    const groups = world.webUi(language)?.config;
    assert.equal(groups.length, 1);
    const [group] = groups;
    assert.equal(group.id, `world:${definition.id}`);
    assert.equal(group.owner, `world:${definition.id}`);
    const paths = Object.keys(group.schema?.properties ?? {}).sort();
    assert.deepEqual(paths, expectedPaths);
    for (const path of paths) {
      assert.ok(Object.hasOwn(defaults, path.slice(`worlds.${definition.id}.`.length)));
    }
  }
}

const preset = resolveSports().sports;

test('create, tool declaration and lifecycle do no file IO or scheduling', async () => {
  await fixture(async root => {
    const changed = [];
    const forbid = () => { throw new Error('create must be pure'); };
    for (const [object, keys] of [
      [fs, ['readFileSync', 'readFile', 'mkdirSync', 'mkdir', 'writeFileSync', 'writeFile']],
      [fsp, ['readFile', 'mkdir', 'writeFile']],
      [timers, ['setInterval', 'setTimeout', 'setImmediate']],
      [globalThis, ['setInterval', 'setTimeout', 'setImmediate']],
    ]) {
      for (const key of keys) { changed.push([object, key, object[key]]); object[key] = forbid; }
    }
    syncBuiltinESMExports();
    try {
      const world = definition.create({ dataDir: join(root, 'absent'), cfg: {} });
      assert.equal(world.id, definition.id);
      assert.deepEqual(await world.envPromptVars(), {});
      assertConfigGroups(world);
      const promptDocs = world.webUi('zh').promptDocs;
      assert.equal(promptDocs.length, 1);
      assert.equal(promptDocs[0].role, 'envPrompt');
      assert.equal(isAbsolute(promptDocs[0].path), true);
      const declaredTools = world.tools();
      assert.deepEqual(declaredTools.map(({ name }) => name), ['fishx_go', 'fishx_attach_image', 'fishx_list']);
      assert.deepEqual(declaredTools.map(({ name, tags }) => [name, tags]), [
        ['fishx_go', ['read', 'write']],
        ['fishx_attach_image', ['read', 'write']],
        ['fishx_list', ['read', 'snapshot']],
      ]);
      for (const tool of declaredTools) {
        assert.equal(typeof tool.handler, 'function');
        assert.equal(tool.parameters.type, 'object');
      }
      await world.start();
      await world.stop();
      const automatic = definition.create({ dataDir: join(root, 'absent'), cfg: { fishxAutoOuting: true } });
      automatic.tools();
      assertConfigGroups(automatic);
    } finally {
      for (const [object, key, value] of changed) object[key] = value;
      syncBuiltinESMExports();
    }
    assert.deepEqual(await fsp.readdir(root), []);
  });
});

test('fully default World handlers return text-only receipts without recommending external tools', async () => {
  await fixture(async root => {
    for (const config of [{}, definition.defaults()]) {
      const world = definition.create({ dataDir: root, cfg: { worlds: { fishx: config } } });
      const go = world.tools().find(tool => tool.name === 'fishx_go');
      const receipt = unwrap(await go.handler({ sport: 'skydiving', dryRun: true }));
      assert.equal(receipt.ok, true);
      assert.equal(receipt.draw, null);
      assert.ok(receipt.caption);
      assert.match(receipt.note, /纯文字模式/u);
      assert.doesNotMatch(JSON.stringify(receipt), /imggen_draw|custom_draw/u);
      const state = await world.webUi().invoke('play', 'state', []);
      assert.equal(state.config.drawTool, '');
      assert.equal(state.drawConfig.mode, 'none');
    }
    assert.deepEqual(await fsp.readdir(root), []);
  });
});

test('real World handlers return eighteen sports and a complete explicit delegation receipt', async () => {
  await fixture(async root => {
    await saveDrawConfig(root, { mode: 'delegate' });
    const world = definition.create({ dataDir: root, cfg: { fishxDrawTool: 'custom_draw' } });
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
    assert.equal(fs.existsSync(promptDoc.path), true);

    const rawTools = Object.fromEntries(world.tools().map(({ name, handler }) => [name, handler]));
    const tools = Object.fromEntries(Object.entries(rawTools)
      .map(([name, handler]) => [name, async (args) => unwrap(await handler(args))]));
    const listedOut = await rawTools.fishx_list({});
    assert.deepEqual(Object.keys(listedOut), ['text']);
    assert.equal(typeof listedOut.text, 'string');
    const listed = JSON.parse(listedOut.text);
    assert.deepEqual(listed.sports.map(sport => sport.id), preset.map(sport => sport.id));

    const successfulOut = await rawTools.fishx_go({ sport: '高空跳伞', dryRun: true });
    assert.deepEqual(Object.keys(successfulOut), ['text']);
    assert.equal(typeof successfulOut.text, 'string');
    const receipt = JSON.parse(successfulOut.text);
    assert.equal(receipt.ok, true);
    assert.deepEqual(receipt.sport, { id: 'skydiving', name: '跳伞', tag: '空中' });
    assert.equal(receipt.draw.tool, 'custom_draw');
    assert.equal(receipt.draw.send, true);
    assert.equal(receipt.draw.outfits.length, 1);
    assert.ok(receipt.draw.props.length > 0);
    assert.match(receipt.draw.situation, /检定/u);
    assert.equal(receipt.storyContext.domain, 'air');
    assert.ok(['great', 'steady', 'funny'].includes(receipt.storyContext.outcome));
    assert.equal(receipt.storyContext.totalPlays, 1, 'story context describes the projected play');
    assert.equal('characters' in receipt.draw, false);
    assert.equal('scene' in receipt.draw, false);
    assert.equal('negative_prompt' in receipt.draw, false);
    assert.match(receipt.note, /不代表图已生成/);
    assert.match(receipt.draw.prompt, /人类双手与双腿双脚/);
    assert.match(receipt.draw.prompt, /不画多余肢体或畸形手脚/);
    const headings = ['角色锚：', '运动场景：', '画风：', '安全向与负面向：'];
    assert.deepEqual(receipt.draw.prompt.split('\n\n').map((part, index) => part.startsWith(headings[index])), [true, true, true, true]);

    const failedOut = await rawTools.fishx_go({ sport: '__missing_sport__', dryRun: true });
    assert.deepEqual(Object.keys(failedOut).sort(), ['failed', 'text']);
    assert.equal(failedOut.failed, true);
    assert.equal(typeof failedOut.text, 'string');
    const failedReceipt = JSON.parse(failedOut.text);
    assert.equal(failedReceipt.ok, false);
    assert.match(failedReceipt.error, /未找到该运动/);

    assert.deepEqual((await tools.fishx_list({ view: 'sport', id: '冲浪' })).sport, preset[3]);
    assert.deepEqual(await tools.fishx_list({ view: 'history' }), { ok: true, history: [] });
    assert.deepEqual(await fsp.readdir(join(root, 'fish-x')), ['draw-config.json']);
  });
});

test('configured drawing name and text mode work through the World entry point', async () => {
  await fixture(async root => {
    await saveDrawConfig(root, { mode: 'delegate' });
    const custom = await handlers(root, { fishxDrawTool: 'custom_draw', fishxRef: '鱼参考', fishxSend: false })
      .fishx_go({ sport: 'surfing', dryRun: true });
    assert.equal(custom.draw.tool, 'custom_draw');
    assert.equal(custom.draw.send, false);
    assert.deepEqual(custom.draw.characters, ['鱼参考']);
    const text = await handlers(root, { fishxDrawTool: '  ' }).fishx_go({ sport: 'surfing', dryRun: true });
    assert.equal(text.ok, true);
    assert.equal('draw' in text, false);
    assert.match(text.note, /纯文字模式/);
    assert.deepEqual(await fsp.readdir(join(root, 'fish-x')), ['draw-config.json']);
  });
});

test('complete custom sports replace the preset; malformed and incomplete arrays fall back with a receipt warning', async () => {
  await fixture(async root => {
    const custom = { ...preset[0], id: 'custom', name: '自定运动', aliases: ['自定'] };
    const tools = handlers(root, { fishxSports: JSON.stringify([custom]), fishxDrawTool: '' });
    assert.equal((await tools.fishx_list({})).sports.length, 1);
    assert.equal((await tools.fishx_go({ sport: '自定', dryRun: true })).sport.id, 'custom');
    const withoutTag = { ...custom }; delete withoutTag.tag;
    const invalid = ['{broken', '[]', '{}', JSON.stringify([withoutTag]),
      JSON.stringify([custom, { ...custom, id: 'CUSTOM' }]),
      ...['scene', 'pose', 'props', 'light', 'safety', 'aliases', 'captions'].map(key => JSON.stringify([{ ...custom, [key]: {} }])),
      JSON.stringify([{ ...custom, captions: ['', '', ''] }]),
      JSON.stringify([{ ...custom, captions: ['同一句', '同一句', '同一句'] }]),
    ];
    for (const fishxSports of invalid) {
      const fallback = handlers(root, { fishxSports });
      assert.equal((await fallback.fishx_list({})).sports.length, 18);
      const receipt = await fallback.fishx_go({ sport: 'skydiving', dryRun: true });
      assert.equal(receipt.ok, true);
      assert.match(receipt.note, /配置无效.*回退/);
    }
    assert.deepEqual(await fsp.readdir(root), []);
  });
});

test('caption rounds persist across recreation and history truncation; previews consume nothing', async () => {
  await fixture(async root => {
    const original = Math.random;
    Math.random = () => 0;
    try {
      const play = () => handlers(root, { fishxDrawTool: '' }).fishx_go({ sport: 'skydiving' });
      const first = await play();
      const stateFile = join(root, 'fish-x', 'state.json');
      const before = await fsp.readFile(stateFile, 'utf8');
      const preview = await handlers(root).fishx_go({ sport: 'skydiving', dryRun: true });
      assert.notEqual(preview.caption, first.caption);
      await handlers(root).fishx_list({ view: 'all' });
      await handlers(root).fishx_list({ view: 'sport', id: 'surfing' });
      await handlers(root).fishx_list({ view: 'history', all: true });
      assert.equal(await fsp.readFile(stateFile, 'utf8'), before);
      for (let index = 0; index < 51; index += 1) await recordPlay(root, 'surfing');
      assert.equal((await loadRecent(root)).some(item => item.id === 'skydiving'), false);
      const second = await play();
      const third = await play();
      assert.equal(new Set([first.caption, second.caption, third.caption]).size, 3);
      const fourth = await play();
      assert.equal(fourth.caption, first.caption);
      assert.deepEqual((await loadState(root)).captionRounds.skydiving, [first.caption]);
      assert.equal((await loadRecent(root)).length, 50);
      assert.deepEqual(await fsp.readdir(root), ['fish-x']);
      assert.deepEqual(await fsp.readdir(join(root, 'fish-x')), ['state.json']);
    } finally { Math.random = original; }
  });
});

test('non-preview play records dynamic context, progression, souvenirs, and album view', async () => {
  await fixture(async root => {
    const world = definition.create({ dataDir: root, cfg: { worlds: { fishx: { fishxDrawTool: '' } } } });
    const go = world.tools().find(item => item.name === 'fishx_go');
    const first = JSON.parse((await go.handler({ sport: 'skydiving', weather: 'golden-sunset', gear: 'basic-suit' })).text);
    assert.equal(first.storyContext.weather.id, 'golden-sunset');
    assert.equal(first.storyContext.domain, 'air');
    assert.equal(first.storyContext.totalPlays, 1);
    assert.equal(first.storyContext.sportCount, 1);
    assert.ok(first.storyContext.souvenir, 'first play guarantees a souvenir');
    const list = world.tools().find(item => item.name === 'fishx_list');
    const view = JSON.parse((await list.handler({ view: 'album' })).text);
    assert.equal(view.profile.totalPlays, 1);
    assert.equal(view.album.skydiving.count, 1);
    assert.ok(view.souvenirs[first.storyContext.souvenir.id]);
    assert.ok(view.unlockedGear.includes('basic-suit'));
  });
});

test('repeated plays level a domain and unlock the progression gear milestones', async () => {
  await fixture(async root => {
    const world = definition.create({ dataDir: root, cfg: { worlds: { fishx: { fishxDrawTool: '' } } } });
    const go = world.tools().find(item => item.name === 'fishx_go');
    for (let index = 0; index < 10; index += 1) {
      const result = JSON.parse((await go.handler({ sport: 'skydiving' })).text);
      assert.equal(result.storyContext.totalPlays, index + 1);
    }
    const state = JSON.parse((await world.tools().find(item => item.name === 'fishx_list').handler({ view: 'album' })).text);
    assert.ok(state.profile.domains.air.level >= 2);
    assert.equal(state.album.skydiving.count, 10);
    assert.ok(state.unlockedGear.includes('action-cam'));
    assert.ok(state.unlockedGear.includes('drone-wide'));
    assert.ok(state.unlockedGear.includes('aurora-paint'));
  });
});

test('simultaneous handlers preserve history, recent exclusion and caption round uniqueness', async () => {
  await fixture(async root => {
    const tools = handlers(root, { fishxDrawTool: '' });
    const receipts = await Promise.all(Array.from({ length: 3 }, () => tools.fishx_go({ sport: 'skydiving' })));
    assert.ok(receipts.every(receipt => receipt.ok));
    assert.equal(new Set(receipts.map(receipt => receipt.caption)).size, 3);
    assert.equal((await loadRecent(root)).length, 3);
    const random = await Promise.all(Array.from({ length: 3 }, () => tools.fishx_go({})));
    assert.equal(new Set(random.map(receipt => receipt.sport.id)).size, 3);
    assert.ok(random.every(receipt => receipt.sport.id !== 'skydiving'));
    const before = (await loadRecent(root)).length;
    await Promise.all(Array.from({ length: 8 }, (_, index) => recordPlay(root, `direct-${index}`)));
    assert.equal((await loadRecent(root)).length, before + 8);
  });
});

test('recent exclusion overrides, exhaustion and damaged state recover through actual handlers', async () => {
  await fixture(async root => {
    const tools = handlers(root, { fishxSports: JSON.stringify([preset[0]]), fishxNoRepeat: 3, fishxDrawTool: '' });
    for (let index = 0; index < 4; index += 1) assert.equal((await tools.fishx_go({})).ok, true);
    assert.equal((await tools.fishx_go({ excludeRecent: 100, dryRun: true })).ok, true);
    await fsp.writeFile(join(root, 'fish-x', 'state.json'), '{damaged');
    assert.deepEqual(await tools.fishx_list({ view: 'history' }), { ok: true, history: [] });
    assert.equal((await tools.fishx_go({})).ok, true);
    assert.equal((await loadRecent(root)).length, 1);
  });
});
