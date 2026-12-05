import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import definition from '../src/index.js';
import { loadState, recordPlay, addCustomSport, removeCustomSport } from '../src/state.js';
import { effectiveSports, fishxGo, fishxList, fishxState, getDailyChallenge } from '../src/tools.js';
import { saveDrawConfig } from '../src/draw.js';

const ROOT = resolve(fileURLToPath(new URL('../', import.meta.url)));
const PREFIX = '.fishx-webui-api-';
const SPORTS = ['climb', 'surf', 'ski'].map((id, index) => ({
  id,
  name: `Sport ${index + 1}`,
  tag: `tag-${index + 1}`,
  aliases: [`Alias ${index + 1}`],
  scene: `scene-${index + 1}`,
  pose: `pose-${index + 1}`,
  props: [`prop-${index + 1}`],
  light: 'soft daylight',
  safety: 'safe, controlled scene',
  captions: [`caption-${id}-a`, `caption-${id}-b`, `caption-${id}-c`],
}));
const PUBLIC_SPORTS = SPORTS.map(({ id, name, tag }) => ({ id, name, tag }));
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR4nGP4zwAAAgEBADK6K5IAAAAASUVORK5CYII=',
  'base64',
);

async function fixture(action) {
  const directory = await mkdtemp(join(ROOT, PREFIX));
  try {
    await action(directory);
  } finally {
    // Resolve and verify the exact cleanup target before removing it.
    const target = resolve(directory);
    assert.equal(dirname(target), ROOT);
    assert.ok(basename(target).startsWith(PREFIX));
    await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

function makeWorld(dataDir, config = {}) {
  return definition.create({
    cfg: { worlds: { fishx: { fishxSports: JSON.stringify(SPORTS), ...config } } },
    dataDir,
  });
}

function object(value, label) {
  assert.ok(value !== null && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
}

function keys(value, expected, label) {
  object(value, label);
  assert.deepEqual(Object.keys(value).sort(), [...expected].sort(), `${label} fields`);
}

function text(value, label) {
  assert.equal(typeof value, 'string', `${label} must be text`);
  assert.ok(value.trim().length > 0, `${label} must not be empty`);
}

async function invoke(world, method, args = []) {
  assert.equal(typeof world.webUi, 'function', 'World must implement webUi(locale)');
  const ui = world.webUi('zh');
  object(ui, 'Chinese Web UI');
  assert.equal(typeof ui.invoke, 'function', 'Web UI must implement invoke(panelId, method, argsArray)');
  const result = await ui.invoke('play', method, args);
  // Web UI RPC returns the business object directly; only tool handlers use text envelopes.
  object(result, `UI invoke(${method}) result`);
  assert.equal(Object.hasOwn(result, 'text'), false, 'UI invoke must not return a tool text envelope');
  return result;
}

function failure(result) {
  keys(result, ['ok', 'error'], 'business error');
  assert.equal(result.ok, false);
  text(result.error, 'business error.error');
}

function sport(result, expected) {
  keys(result, ['id', 'name', 'tag'], 'public sport');
  assert.deepEqual(result, expected);
}

function playReceipt(result, expectedSport, drawing = null) {
  keys(result, ['ok', 'receipt'], 'play response');
  assert.equal(result.ok, true);
  keys(result.receipt, ['tripId', 'sport', 'caption', 'packItem', 'companionNote', 'expedition', 'storyContext', 'draw'], 'play receipt');
  assert.equal(typeof result.receipt.companionNote, 'string');
  sport(result.receipt.sport, expectedSport);
  text(result.receipt.caption, 'receipt.caption');
  object(result.receipt.storyContext, 'receipt.storyContext');
  for (const field of ['weather', 'outcome', 'domain', 'domainLevel', 'leveledUp', 'souvenir', 'gear', 'totalPlays', 'sportCount', 'dailyCompleted', 'streak', 'newAchievements', 'personality']) {
    assert.ok(Object.hasOwn(result.receipt.storyContext, field), `storyContext requires ${field}`);
  }
  assert.ok(SPORTS.find(item => item.id === expectedSport.id).captions.includes(result.receipt.caption));
  if (drawing === null) {
    assert.equal(result.receipt.draw, null, 'text mode must explicitly return draw:null');
  } else {
    keys(result.receipt.draw, ['tool', 'send', 'prompt'], 'draw');
    assert.equal(result.receipt.draw.tool, drawing.tool);
    assert.equal(result.receipt.draw.send, drawing.send);
    text(result.receipt.draw.prompt, 'draw.prompt');
  }
  return result.receipt;
}

function historyItem(item, { caption = false } = {}) {
  object(item, 'history item');
  const required = ['at', 'sportId', 'sportName'];
  const allowed = [...required, 'tripId', 'image', 'weather', 'outcome', 'gear', 'souvenir', 'location', 'packItem', 'companionNote', 'userReaction', 'expedition', 'mood', ...(caption ? ['caption'] : [])];
  for (const key of required) assert.ok(Object.hasOwn(item, key), `history item requires ${key}`);
  for (const key of Object.keys(item)) assert.ok(allowed.includes(key), `unexpected history field: ${key}`);
  text(item.at, 'history item.at');
  const expected = PUBLIC_SPORTS.find(entry => entry.id === item.sportId);
  assert.ok(expected, 'history must identify a configured sport');
  assert.equal(item.sportName, expected.name);
  if (Object.hasOwn(item, 'caption')) text(item.caption, 'history item.caption');
  if (Object.hasOwn(item, 'image')) text(item.image, 'history item.image');
}

function stateResponse(result, expectedConfig = { drawTool: '', send: true, noRepeat: 3 }) {
  keys(result, ['ok', 'sports', 'config', 'drawConfig', 'history', 'last', 'profile', 'album', 'souvenirs', 'unlockedGear', 'dailyChallenge', 'streak', 'achievements', 'achievementCatalog', 'personality', 'seasonState', 'visitedLocations', 'customLocations', 'expeditions', 'expeditionProgress', 'personalityTendency', 'packItems', 'dailyCounts', 'dailyCountsStart', 'presets', 'moodOptions', 'collectionCatalog'], 'state response');
  assert.equal(result.ok, true);
  assert.deepEqual(result.sports, PUBLIC_SPORTS.map(sport => ({ ...sport, domain: 'park', isCustom: false, locations: [] })));
  keys(result.config, ['drawTool', 'send', 'noRepeat'], 'state config');
  assert.deepEqual(result.config, expectedConfig);
  keys(result.drawConfig, ['mode', 'apiProtocol', 'apiBaseUrl', 'hasApiKey', 'apiKeyMasked', 'apiModel', 'apiSize', 'comfyUrl', 'comfyWorkflow', 'comfyNegative', 'localProtocol', 'sdwebuiUrl', 'sdwebuiCfg', 'sdwebuiNegative', 'sdwebuiSteps', 'sdwebuiSampler'], 'public draw config');
  assert.equal(result.drawConfig.hasApiKey, false);
  assert.ok(Array.isArray(result.history));
  for (const item of result.history) historyItem(item);
  if (result.last !== null) {
    object(result.last, 'last');
    const { caption, prompt, ...historyFields } = result.last;
    keys(result.last, ['at', 'sportId', 'sportName', 'caption', 'prompt', 'tripId', 'companionNote',
      ...['weather', 'outcome', 'gear', 'souvenir', 'location', 'packItem', 'expedition', 'userReaction', 'mood'].filter(key => Object.hasOwn(result.last, key)),
      ...(Object.hasOwn(result.last, 'image') ? ['image'] : [])], 'last');
    historyItem(historyFields);
    text(caption, 'last.caption');
    text(prompt, 'last.prompt');
  }
  return result;
}

function historyResponse(result) {
  keys(result, ['ok', 'items'], 'history response');
  assert.equal(result.ok, true);
  assert.ok(Array.isArray(result.items));
  for (const item of result.items) historyItem(item, { caption: true });
  return result.items;
}

async function snapshot(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const result = [];
  for (const entry of entries.sort((left, right) => left.name.localeCompare(right.name))) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      result.push({ name: entry.name, entries: await snapshot(path) });
    } else {
      assert.equal(entry.isFile(), true, 'fixtures must contain only ordinary files and directories');
      const metadata = await stat(path, { bigint: true });
      result.push({ name: entry.name, bytes: (await readFile(path)).toString('base64'),
        mtime: metadata.mtimeNs, ctime: metadata.ctimeNs });
    }
  }
  return result;
}

async function attachImage(world, directory) {
  const source = join(directory, 'fixture.png');
  await writeFile(source, PNG);
  assert.equal(typeof world.tools, 'function');
  const tool = world.tools().find(entry => entry.name === 'fishx_attach_image');
  assert.ok(tool, 'World must expose fishx_attach_image to attach a generated image');
  assert.equal(typeof tool.handler, 'function');
  const outcome = await tool.handler({ path: source });
  object(outcome, 'attach tool outcome');
  assert.equal(typeof outcome.text, 'string', 'tool handler must return a text envelope');
  const attached = JSON.parse(outcome.text);
  keys(attached, ['ok', 'image', 'bytes'], 'attached image');
  assert.equal(attached.ok, true);
  text(attached.image, 'attached image name');
  assert.equal(isAbsolute(attached.image), false);
  assert.equal(/[\\/\0]/u.test(attached.image), false, 'image must be a single filename');
  assert.notEqual(attached.image, '.');
  assert.notEqual(attached.image, '..');
  assert.equal(attached.bytes, PNG.length);
  return { source, image: attached.image };
}

function fileResponse(result, directory, image) {
  const path = resolve(directory, 'fish-x', 'images', image);
  keys(result, ['$file'], 'image response');
  keys(result.$file, ['path', 'mime', 'bytes', 'sha256'], 'file descriptor');
  assert.deepEqual(result.$file, {
    path,
    mime: 'image/png',
    bytes: PNG.length,
    sha256: createHash('sha256').update(PNG).digest('hex'),
  });
  return path;
}

test('UI panels validate their metadata and play GET whitelist excludes play', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    assert.equal(typeof world.webUi, 'function', 'World must implement webUi(locale)');
    const ui = world.webUi('zh');
    object(ui, 'Chinese Web UI');
    assert.equal(typeof ui.invoke, 'function', 'Web UI must implement invoke(panelId, method, argsArray)');
    assert.ok(Array.isArray(ui.panels), 'UI.panels must be an array');
    assert.ok(ui.panels.length > 0, 'UI.panels must contain at least one panel');

    const ids = new Set();
    for (const [index, panel] of ui.panels.entries()) {
      object(panel, `UI.panels[${index}]`);
      assert.equal(typeof panel.id, 'string', `UI.panels[${index}].id must be text`);
      assert.match(panel.id, /^[a-z0-9-]+$/, `invalid panel id: ${panel.id}`);
      assert.equal(ids.has(panel.id), false, `duplicate panel id: ${panel.id}`);
      ids.add(panel.id);
      text(panel.title, `UI.panels[${index}].title`);
      assert.ok(Array.isArray(panel.getMethods), `UI.panels[${index}].getMethods must be an array`);
      for (const [methodIndex, method] of panel.getMethods.entries()) {
        assert.equal(typeof method, 'string', `UI.panels[${index}].getMethods[${methodIndex}] must be text`);
        text(method, `UI.panels[${index}].getMethods[${methodIndex}]`);
      }
      assert.equal(new Set(panel.getMethods).size, panel.getMethods.length,
        `UI.panels[${index}].getMethods must not contain duplicates`);
    }

    const playPanel = ui.panels.find(panel => panel.id === 'play');
    assert.ok(playPanel, 'UI.panels must include the play panel');
    assert.deepEqual([...playPanel.getMethods].sort(), ['history', 'image', 'state']);
    assert.equal(playPanel.getMethods.includes('play'), false);
    assert.deepEqual(await readdir(directory), []);
  });
});

test('initial state exposes the public contract without creating persistent files', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    const result = stateResponse(await invoke(world, 'state', []));
    assert.equal(result.drawConfig.mode, 'none');
    assert.deepEqual(result.history, []);
    assert.equal(result.last, null);
    assert.deepEqual(await readdir(directory), []);
    assert.deepEqual(await invoke(world, 'state', []), result);
    assert.deepEqual(historyResponse(await invoke(world, 'history', [])), []);
    assert.deepEqual(await readdir(directory), []);
  });
});

test('custom sports add, persist, play, list and remove through POST-only RPC methods', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    const panel = world.webUi('zh').panels.find(item => item.id === 'play');
    assert.deepEqual([...panel.getMethods].sort(), ['history', 'image', 'state']);

    const added = await invoke(world, 'addSport', [{
      name: '云端滑板', domain: 'air', scene: '在教练陪同下沿安全平台缓缓滑行。',
      props: '头盔与护膝', caption: '今天的风也给我鼓掌啦。',
    }]);
    assert.equal(added.ok, true);
    assert.equal(added.sport.name, '云端滑板');
    assert.match(added.sport.id, /^custom-/u);
    assert.equal(added.sport.isCustom, true);
    assert.equal(added.sport.domain, 'air');
    assert.equal(added.sport.tag, '空中');
    assert.equal(added.sport.captions.length, 3);
    assert.equal(added.sport.souvenirs.length, 2);

    const state = await invoke(world, 'state', []);
    assert.ok(state.sports.some(item => item.id === added.sport.id && item.isCustom && item.domain === 'air'));
    assert.ok((await invoke(world, 'history', [])).items.length === 0);
    const selected = await fishxList({ view: 'sport', id: added.sport.id }, {
      dataDir: directory, sports: SPORTS, config: {},
    });
    assert.equal(selected.ok, true);
    assert.equal(selected.sport.id, added.sport.id);
    assert.equal((await fishxGo({ sport: added.sport.id, dryRun: true }, {
      dataDir: directory, sports: SPORTS, config: { fishxDrawTool: '' },
    })).sport.id, added.sport.id);
    assert.ok(getDailyChallenge(state.sports).sportId);

    const recreated = makeWorld(directory);
    assert.ok((await invoke(recreated, 'state', [])).sports.some(item => item.id === added.sport.id));
    assert.deepEqual(await invoke(recreated, 'removeSport', [{ id: added.sport.id }]), { ok: true, id: added.sport.id });
    assert.equal((await invoke(recreated, 'state', [])).sports.some(item => item.id === added.sport.id), false);
    failure(await invoke(recreated, 'removeSport', [{ id: added.sport.id }]));
    failure(await invoke(recreated, 'removeSport', [{ id: 'climb' }]));
  });
});

test('custom sport RPC rejects invalid names, domains and duplicate built-in names', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    failure(await invoke(world, 'addSport', [{ name: '   ' }]));
    failure(await invoke(world, 'addSport', [{ name: '超'.repeat(31) }]));
    failure(await invoke(world, 'addSport', [{ name: '新\n运动' }]));
    failure(await invoke(world, 'addSport', [{ name: '新运动', domain: 'void' }]));
    failure(await invoke(world, 'addSport', [{ name: 'Sport 1' }]));
    failure(await invoke(world, 'addSport', [{ name: '高空跳伞' }]));
    assert.deepEqual(await readdir(directory), []);
  });
});

test('location, season and sport-pack operations use POST RPC and persist their results', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    const location = { id: 'test-coast', name: '测试海岸', region: '测试地区', scenery: '清澈海湾映着柔和晨光。' };
    assert.deepEqual(await invoke(world, 'upsertLocation', [{ sportId: 'climb', location }]), { ok: true, location });
    const played = await invoke(world, 'play', [{ sport: 'climb', locationId: location.id }]);
    assert.deepEqual(played.receipt.storyContext.location, location);
    const state = await invoke(world, 'state', []);
    assert.equal(state.visitedLocations[location.id].count, 1);
    assert.deepEqual(state.last.location, location);
    assert.equal(state.customLocations.climb[0].id, location.id);
    assert.equal((await invoke(world, 'setSeason', [{ seasonOverride: 'summer' }])).seasonOverride, 'summer');
    const exported = await invoke(world, 'exportSports', []);
    assert.equal(exported.pack.format, 'cortico-fishx-sport-pack');
    const imported = await invoke(world, 'importSports', [{ pack: exported.pack }]);
    assert.equal(imported.ok, true);
    assert.equal((await invoke(world, 'removeLocation', [{ sportId: 'climb', locationId: location.id }])).id, location.id);
  });
});

test('play without a sport chooses a configured sport and accepts array arguments', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    const result = await invoke(world, 'play', [{ dryRun: true }]);
    const selected = PUBLIC_SPORTS.find(entry => entry.id === result.receipt?.sport?.id);
    assert.ok(selected, 'unspecified sport must select from the configured list');
    playReceipt(result, selected);
    assert.deepEqual(await readdir(directory), []);
  });
});

test('panel play wakes the host with drawing instructions while preserving the receipt contract', async () => {
  await fixture(async directory => {
    await saveDrawConfig(directory, { mode: 'delegate' });
    const world = makeWorld(directory, { fishxDrawTool: 'custom_draw', fishxRef: 'Blue Whale' });
    const pushed = [];
    await world.start({ pushEvent: async (...args) => pushed.push(args) });
    const result = await invoke(world, 'play', [{}]);
    const receipt = playReceipt(result, PUBLIC_SPORTS.find(entry => entry.id === result.receipt.sport.id),
      { tool: 'custom_draw', send: true });
    assert.equal(Object.keys(receipt).sort().join(','), 'caption,companionNote,draw,expedition,packItem,sport,storyContext,tripId');
    assert.equal(pushed.length, 1);
    const [event, options] = pushed[0];
    assert.deepEqual(options, { trigger: 'flush' });
    assert.equal(event.type, 'fishx.play');
    assert.equal(event.source, 'fishx');
    assert.equal(event.origin, 'external');
    assert.equal(Number.isNaN(Date.parse(event.ts)), false);
    assert.match(event.text, new RegExp(result.receipt.sport.name));
    assert.match(event.text, new RegExp(result.receipt.caption));
    assert.ok(event.text.includes(result.receipt.draw.prompt));
    assert.match(event.text, /draw\.tool: custom_draw/u);
    assert.match(event.text, /draw\.send: true/u);
    assert.match(event.text, /draw\.characters/u);
  });
});

test('panel dryRun and stopped worlds do not push host events', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    const pushed = [];
    await world.start({ pushEvent: async event => pushed.push(event) });
    playReceipt(await invoke(world, 'play', [{ sport: 'climb', dryRun: true }]), PUBLIC_SPORTS[0]);
    assert.deepEqual(pushed, []);
    const mainSessionTool = world.tools().find(entry => entry.name === 'fishx_go');
    const toolReceipt = JSON.parse((await mainSessionTool.handler({ sport: 'ski' })).text);
    assert.equal(toolReceipt.ok, true);
    assert.deepEqual(pushed, [], 'main-session fishx_go must not enqueue another wake event');
    await world.stop();
    playReceipt(await invoke(world, 'play', [{ sport: 'surf' }]), PUBLIC_SPORTS[1]);
    assert.deepEqual(pushed, []);
  });
});

test('host event push failure does not change the successful play receipt', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    await world.start({ pushEvent: async () => { throw new Error('host unavailable'); } });
    const result = await invoke(world, 'play', [{ sport: 'ski' }]);
    playReceipt(result, PUBLIC_SPORTS[2]);
  });
});

test('state projects configured draw tool, send and no-repeat values', async () => {
  await fixture(async directory => {
    await saveDrawConfig(directory, { mode: 'delegate' });
    const world = makeWorld(directory, { fishxDrawTool: 'custom_draw', fishxSend: false, fishxNoRepeat: 2 });
    stateResponse(await invoke(world, 'state', []), { drawTool: 'custom_draw', send: false, noRepeat: 2 });
    playReceipt(await invoke(world, 'play', [{ sport: 'climb', dryRun: true }]), PUBLIC_SPORTS[0],
      { tool: 'custom_draw', send: false });
    assert.deepEqual(await readdir(join(directory, 'fish-x')), ['draw-config.json']);
  });
});

test('play dryRun creates no files and leaves existing persisted state untouched', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    playReceipt(await invoke(world, 'play', [{ sport: 'climb', dryRun: true }]), PUBLIC_SPORTS[0]);
    assert.deepEqual(await readdir(directory), []);
    const empty = stateResponse(await invoke(world, 'state', []));
    assert.deepEqual(empty.history, []);
    assert.equal(empty.last, null);

    playReceipt(await invoke(world, 'play', [{ sport: 'climb' }]), PUBLIC_SPORTS[0]);
    const before = stateResponse(await invoke(world, 'state', []));
    const files = await snapshot(directory);
    playReceipt(await invoke(world, 'play', [{ sport: 'surf', dryRun: true }]), PUBLIC_SPORTS[1]);
    assert.deepEqual(await invoke(world, 'state', []), before);
    assert.deepEqual(await snapshot(directory), files);
  });
});

test('normal play persists its receipt, state history and last across World recreation', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    const receipt = playReceipt(await invoke(world, 'play', [{ sport: 'climb' }]), PUBLIC_SPORTS[0]);
    const state = stateResponse(await invoke(world, 'state', []));
    assert.equal(state.history.length, 1);
    assert.equal(state.last.sportId, receipt.sport.id);
    assert.equal(state.last.sportName, receipt.sport.name);
    assert.equal(state.last.caption, receipt.caption);
    assert.equal(receipt.draw, null);
    text(state.last.prompt, 'persisted prompt');
    assert.deepEqual(state.history[0], {
      at: state.last.at, tripId: receipt.tripId, sportId: receipt.sport.id, sportName: receipt.sport.name,
      companionNote: receipt.companionNote,
      weather: receipt.storyContext.weather, outcome: receipt.storyContext.outcome, gear: receipt.storyContext.gear,
      ...(receipt.packItem ? { packItem: receipt.packItem } : {}),
      ...(receipt.expedition ? { expedition: receipt.expedition } : {}),
      ...(receipt.storyContext.souvenir ? { souvenir: receipt.storyContext.souvenir } : {}),
    });
    assert.ok((await readdir(join(directory, 'fish-x'))).length > 0, 'normal play must persist files');
    const files = await snapshot(directory);
    const recreated = makeWorld(directory);
    assert.deepEqual(await invoke(recreated, 'state', []), state);
    const items = historyResponse(await invoke(recreated, 'history', []));
    assert.equal(items.length, 1);
    assert.equal(items[0].at, state.last.at);
    assert.equal(items[0].sportId, receipt.sport.id);
    if (Object.hasOwn(items[0], 'caption')) assert.equal(items[0].caption, receipt.caption);
    assert.deepEqual(await snapshot(directory), files);
  });
});

test('text configuration returns draw:null and still persists caption and prompt', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory, { fishxDrawTool: '', fishxSend: false, fishxNoRepeat: 0 });
    const receipt = playReceipt(await invoke(world, 'play', [{ sport: 'surf' }]), PUBLIC_SPORTS[1], null);
    const state = stateResponse(await invoke(world, 'state', []), { drawTool: '', send: false, noRepeat: 0 });
    assert.equal(state.history.length, 1);
    assert.equal(state.last.sportId, 'surf');
    assert.equal(state.last.caption, receipt.caption);
    assert.deepEqual(await invoke(makeWorld(directory, { fishxDrawTool: '', fishxSend: false, fishxNoRepeat: 0 }), 'state', []), state);
  });
});

test('history limit selects the latest plays without changing stored data', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    for (const [index, entry] of PUBLIC_SPORTS.entries()) {
      playReceipt(await invoke(world, 'play', [{ sport: entry.id }]), PUBLIC_SPORTS[index]);
    }
    const files = await snapshot(directory);
    const all = historyResponse(await invoke(world, 'history', []));
    assert.equal(all.length, 3);
    assert.deepEqual(all.map(item => item.sportId).sort(), ['climb', 'ski', 'surf']);
    const two = historyResponse(await invoke(world, 'history', [{ limit: 2 }]));
    assert.equal(two.length, 2);
    assert.deepEqual(two.map(item => item.sportId).sort(), ['ski', 'surf']);
    for (const item of two) assert.deepEqual(item, all.find(entry => entry.sportId === item.sportId));
    const one = historyResponse(await invoke(world, 'history', [{ limit: 1 }]));
    assert.equal(one.length, 1);
    assert.equal(one[0].sportId, 'ski');
    assert.deepEqual(historyResponse(await invoke(world, 'history', [{ limit: 99 }])), all);
    assert.deepEqual(await snapshot(directory), files);
  });
});

test('unknown sport is a direct business error object and never modifies state', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    failure(await invoke(world, 'play', [{ sport: '__missing_sport__' }]));
    assert.deepEqual(await readdir(directory), []);
    playReceipt(await invoke(world, 'play', [{ sport: 'climb' }]), PUBLIC_SPORTS[0]);
    const before = stateResponse(await invoke(world, 'state', []));
    const files = await snapshot(directory);
    failure(await invoke(world, 'play', [{ sport: '__missing_sport__', dryRun: true }]));
    assert.deepEqual(await invoke(world, 'state', []), before);
    assert.deepEqual(await snapshot(directory), files);
  });
});

test('missing image returns a direct business error without creating files', async () => {
  await fixture(async directory => {
    failure(await invoke(makeWorld(directory), 'image', [{ name: 'missing.png' }]));
    assert.deepEqual(await readdir(directory), []);
  });
});

test('attached PNG is linked in state and history and returned as a verified file descriptor', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    playReceipt(await invoke(world, 'play', [{ sport: 'climb' }]), PUBLIC_SPORTS[0]);
    const { image } = await attachImage(world, directory);
    const before = await snapshot(directory);
    const state = stateResponse(await invoke(world, 'state', []));
    assert.equal(state.last.image, image);
    assert.equal(state.history.length, 1);
    assert.equal(state.history[0].image, image);
    const items = historyResponse(await invoke(world, 'history', [{ limit: 1 }]));
    assert.equal(items.length, 1);
    assert.equal(items[0].image, image);
    const path = fileResponse(await invoke(world, 'image', [{ name: image }]), directory, image);
    assert.deepEqual(await readFile(path), PNG);
    const recreated = makeWorld(directory);
    assert.deepEqual(await invoke(recreated, 'state', []), state);
    fileResponse(await invoke(recreated, 'image', [{ name: image }]), directory, image);
    assert.deepEqual(await snapshot(directory), before);
  });
});

test('an image referenced by state but missing on disk returns an explicit missing-file error', async () => {
  await fixture(async directory => {
    const world = makeWorld(directory);
    playReceipt(await invoke(world, 'play', [{ sport: 'climb' }]), PUBLIC_SPORTS[0]);
    const { image } = await attachImage(world, directory);
    const recorded = stateResponse(await invoke(world, 'state', []));
    assert.equal(recorded.last.image, image);
    assert.equal(recorded.history[0].image, image);
    const path = fileResponse(await invoke(world, 'image', [{ name: image }]), directory, image);
    const imagesDirectory = resolve(directory, 'fish-x', 'images');
    assert.equal(dirname(resolve(path)), imagesDirectory, 'delete only the fixture image inside fish-x/images');
    assert.equal(basename(path), image);
    await rm(path);
    const files = await snapshot(directory);
    const recreated = makeWorld(directory);
    assert.deepEqual(await invoke(recreated, 'state', []), recorded, 'keep the recorded image association');
    const result = await invoke(recreated, 'image', [{ name: image }]);
    failure(result);
    assert.match(result.error, /图片|图像|image|文件|file/i);
    assert.match(result.error, /不存在|未找到|丢失|缺失|missing|not found|does not exist|unavailable|ENOENT/i);
    assert.deepEqual(await snapshot(directory), files);
  });
});

const INVALID_IMAGE_NAMES = [
  ['parent path with slash', () => '../state.json'],
  ['parent path with backslash', () => '..\\state.json'],
  ['escape to an existing PNG with slash', ({ source }) => `../../${basename(source)}`],
  ['escape to an existing PNG with backslash', ({ source }) => `..\\..\\${basename(source)}`],
  ['native absolute path to an existing PNG', ({ source }) => source],
  ['POSIX absolute path', ({ image }) => `/${image}`],
  ['Windows drive absolute path', ({ image }) => `C:\\fishx-escape\\${image}`],
  ['UNC absolute path', ({ image }) => `\\\\fishx-host\\share\\${image}`],
  ['Windows drive-relative path', ({ image }) => `C:${image}`],
  ['dot path with slash to the existing image', ({ image }) => `./${image}`],
  ['dot path with backslash to the existing image', ({ image }) => `.\\${image}`],
  ['nested path with slash', ({ image }) => `nested/${image}`],
  ['nested path with backslash', ({ image }) => `nested\\${image}`],
  ['percent-encoded slash traversal', () => '%2e%2e%2fstate.json'],
  ['percent-encoded backslash traversal', () => '%2E%2E%5Cstate.json'],
  ['double-encoded traversal', () => '%252e%252e%252fstate.json'],
  ['percent-encoded absolute path', ({ source }) => encodeURIComponent(source)],
  ['percent-encoded path separator', ({ image }) => `%2f${image}`],
  ['percent-encoded NUL', ({ image }) => `${image}%00.png`],
  ['literal NUL', ({ image }) => `${image}\0.png`],
];

test('stage-two panel choices and collection data round-trip through the real RPC contract', async () => {
  await fixture(async directory => {
    const world = definition.create({ cfg: { worlds: { fishx: {} } }, dataDir: directory });
    const initial = await invoke(world, 'state', []);
    assert.equal(initial.sports.length, 18);
    assert.equal(initial.profile.totalPlays, 0);
    assert.deepEqual(Object.keys(initial.profile.domains).sort(), ['air', 'park', 'rock', 'snow', 'water']);
    assert.deepEqual(initial.unlockedGear, ['basic-suit']);
    for (let count = 1; count <= 3; count += 1) {
      const result = await invoke(world, 'play', [{ sport: 'skydiving', weather: 'sunny-morning', gear: 'basic-suit' }]);
      assert.equal(result.receipt.storyContext.totalPlays, count);
      assert.equal(result.receipt.storyContext.weather.id, 'sunny-morning');
      assert.equal(result.receipt.storyContext.gear.id, 'basic-suit');
    }
    const before = await invoke(world, 'state', []);
    assert.ok(before.unlockedGear.includes('action-cam'));
    const { receipt } = await invoke(world, 'play', [{ sport: 'skydiving', weather: 'starry-twilight', gear: 'action-cam' }]);
    assert.equal(receipt.storyContext.weather.name, '星夜微光');
    assert.equal(receipt.storyContext.gear.name, '运动相机');
    assert.equal(receipt.storyContext.totalPlays, 4);
    assert.equal(receipt.storyContext.sportCount, 4);
    const after = await invoke(world, 'state', []);
    assert.equal(after.profile.totalPlays, 4);
    assert.equal(after.album.skydiving.count, 4);
    assert.equal(after.profile.domains.air.xp - before.profile.domains.air.xp, { great: 25, steady: 20, funny: 15 }[receipt.storyContext.outcome] * (receipt.storyContext.dailyCompleted ? 2 : 1));
    assert.equal(after.profile.domains.air.level, Math.min(10, 1 + Math.floor(after.profile.domains.air.xp / 50)));
    assert.equal(after.last.caption, receipt.caption);
    assert.equal(receipt.draw, null);
    text(after.last.prompt, 'persisted prompt');
    assert.ok(['great', 'steady', 'funny'].includes(after.album.skydiving.bestOutcome));
    assert.ok(Object.values(after.souvenirs).length >= 1);
    for (const souvenir of Object.values(after.souvenirs)) {
      text(souvenir.name, 'souvenir name');
      text(souvenir.desc, 'souvenir description');
      assert.equal(souvenir.sportId, 'skydiving');
      assert.ok(souvenir.count >= 1);
    }
    const { image } = await attachImage(world, directory);
    const attached = await invoke(world, 'state', []);
    assert.equal(attached.last.image, image);
    assert.equal(attached.album.skydiving.lastImage, image);
    assert.equal(attached.last.at, after.last.at);
    assert.equal(attached.profile.totalPlays, after.profile.totalPlays);
    const history = await invoke(world, 'history', [{ limit: 1 }]);
    assert.equal(history.items[0].image, image);
    assert.equal(history.items[0].at, after.last.at);
    fileResponse(await invoke(world, 'image', [{ name: image }]), directory, image);
    const files = await snapshot(directory);
    const dryRun = await invoke(world, 'play', [{ sport: 'skydiving', weather: 'misty-breeze', gear: 'action-cam', dryRun: true }]);
    assert.equal(dryRun.receipt.storyContext.weather.name, '薄雾微风');
    assert.equal(dryRun.receipt.storyContext.gear.id, 'action-cam');
    assert.deepEqual(await invoke(world, 'state', []), attached);
    assert.deepEqual(await snapshot(directory), files);
  });
});

for (const [label, name] of INVALID_IMAGE_NAMES) {
  test(`image rejects ${label} and preserves files and recorded state`, async () => {
    await fixture(async directory => {
      const world = makeWorld(directory);
      playReceipt(await invoke(world, 'play', [{ sport: 'climb' }]), PUBLIC_SPORTS[0]);
      const attached = await attachImage(world, directory);
      const recorded = stateResponse(await invoke(world, 'state', []));
      assert.equal(recorded.last.image, attached.image);
      const files = await snapshot(directory);
      failure(await invoke(world, 'image', [{ name: name(attached) }]));
      assert.deepEqual(await invoke(world, 'state', []), recorded);
      assert.deepEqual(await snapshot(directory), files);
    });
  });
}
