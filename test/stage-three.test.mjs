import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import definition from '../src/index.js';
import { loadState, recordPlay, withPlayLock } from '../src/state.js';
import { saveDrawConfig } from '../src/draw.js';
import './stage-four.test.mjs';

const DETAIL_KEYS = ['weather', 'outcome', 'gear', 'souvenir'];
const details = entry => Object.fromEntries(DETAIL_KEYS.filter(key => Object.hasOwn(entry, key)).map(key => [key, entry[key]]));

async function fixture(context, action) {
  const parent = resolve(tmpdir());
  const directory = await mkdtemp(join(parent, 'fishx-stage-three-'));
  const timers = [];
  const worlds = [];
  context.mock.method(globalThis, 'setInterval', (callback, delay) => {
    const timer = { callback, delay, cleared: false, unreferenced: false, unref() { this.unreferenced = true; } };
    timers.push(timer);
    return timer;
  });
  context.mock.method(globalThis, 'clearInterval', timer => { timer.cleared = true; });
  const create = (config = {}) => {
    const world = definition.create({ dataDir: directory, cfg: { worlds: { fishx: config } } });
    worlds.push(world);
    return world;
  };
  try {
    await action({ directory, timers, create });
  } finally {
    await Promise.all(worlds.map(world => world.stop()));
    context.mock.restoreAll();
    assert.equal(dirname(resolve(directory)), parent);
    assert.ok(basename(directory).startsWith('fishx-stage-three-'));
    await rm(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

test('v0.5.0 preserves nine localized settings and matching generated event metadata', async context => {
  const metadata = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
  const described = JSON.parse(await readFile(new URL('../describe.json', import.meta.url), 'utf8'));
  assert.equal(metadata.version, '0.9.1');
  assert.deepEqual(described.events, definition.describe.events);
  await fixture(context, async ({ create }) => {
    const defaults = definition.defaults();
    assert.equal(defaults.fishxAutoOuting, false);
    assert.equal(defaults.fishxAutoOutingHours, 8);
    const expected = Object.keys(defaults).filter(key => key !== 'enabled').map(key => `worlds.fishx.${key}`).sort();
    assert.equal(expected.length, 9);
    for (const language of ['zh', 'en']) {
      const properties = create().webUi(language).config[0].schema.properties;
      assert.deepEqual(Object.keys(properties).sort(), expected);
      assert.equal(properties['worlds.fishx.fishxAutoOuting'].type, 'boolean');
      assert.equal(properties['worlds.fishx.fishxAutoOutingHours'].type, 'integer');
      assert.equal(properties['worlds.fishx.fishxAutoOutingHours'].minimum, 1);
      for (const property of Object.values(properties)) {
        assert.ok(property.title);
        assert.ok(property.description);
      }
    }
  });
});

test('automatic outings require strict opt-in and a callable host pushEvent', async context => {
  await fixture(context, async ({ create, timers, directory }) => {
    for (const setting of [undefined, false, 'true', 1]) {
      await create({ fishxAutoOuting: setting }).start({ pushEvent() { assert.fail('unexpected push'); } });
    }
    for (const host of [undefined, null, {}, { pushEvent: true }]) {
      await create({ fishxAutoOuting: true }).start(host);
    }
    assert.equal(timers.length, 0);
    assert.deepEqual(await readdir(directory), []);
  });
});

test('intervals default to eight hours, normalize invalid values and avoid timer overflow', async context => {
  await fixture(context, async ({ create, timers, directory }) => {
    for (const [hours, expected] of [[undefined, 8], [3, 3], [2.9, 2], [0, 1], [-2, 1], ['2', 2], ['invalid', 8], [Infinity, 8]]) {
      const world = create({ fishxAutoOuting: true, fishxAutoOutingHours: hours });
      await world.start({ pushEvent() {} });
      assert.equal(timers.at(-1).delay, expected * 3_600_000);
      assert.equal(timers.at(-1).unreferenced, true);
      await world.stop();
      assert.equal(timers.at(-1).cleared, true);
    }
    await create({ fishxAutoOuting: true, fishxAutoOutingHours: Number.MAX_VALUE }).start({ pushEvent() {} });
    assert.equal(timers.at(-1).delay, 2_147_483_647);
    assert.deepEqual(await readdir(directory), []);
  });
});

for (const drawTool of ['', 'custom_draw']) {
  test(`automatic outings persist normal gameplay and deliver postcards (${drawTool || 'text only'})`, async context => {
    await fixture(context, async ({ create, timers, directory }) => {
      const events = [];
      const host = { pushEvent(event, options) { assert.equal(this, host); events.push({ event, options }); } };
      const world = create({ fishxAutoOuting: true, fishxDrawTool: drawTool, fishxNoRepeat: 3, fishxSend: false, fishxRef: '角色' });
      await world.start(host);
      assert.deepEqual(await readdir(directory), []);
      if (drawTool) await saveDrawConfig(directory, { mode: 'delegate' });
      for (let count = 1; count <= 4; count += 1) {
        await timers[0].callback();
        const state = await loadState(directory);
        assert.equal(state.profile.totalPlays, count);
        assert.equal(state.recent.length, count);
        assert.equal(new Set(state.recent.map(entry => entry.id)).size, count);
        const { event, options } = events.at(-1);
        assert.deepEqual(options, { trigger: 'flush' });
        assert.deepEqual(Object.keys(event).sort(), ['type', 'ts', 'source', 'origin', 'auto', 'text'].sort());
        assert.equal(event.type, 'fishx.play');
        assert.equal(event.source, 'fishx');
        assert.equal(event.origin, 'external');
        assert.equal(event.auto, true);
        assert.ok(Number.isFinite(Date.parse(event.ts)));
        assert.match(event.text, /青空自主出行 · 偷偷出去玩了一趟，给你带回明信片/u);
        assert.doesNotMatch(event.text, /主人在面板点击/u);
        const storyLine = event.text.split('\n').find(line => line.startsWith('当下手账上下文：'));
        const story = JSON.parse(storyLine.slice('当下手账上下文：'.length));
        assert.equal(story.totalPlays, count);
        assert.ok(story.weather.id);
        assert.ok(story.gear.id);
        assert.ok(['great', 'steady', 'funny'].includes(story.outcome));
        assert.ok(story.souvenir.id);
        assert.deepEqual(details(state.recent.at(-1)), details(story));
        if (drawTool) {
          assert.match(event.text, /draw.tool: custom_draw/u);
          assert.match(event.text, /draw.send: false/u);
          assert.match(event.text, /draw.characters: \["角色"\]/u);
          assert.ok(event.text.includes(state.recent.at(-1).prompt));
        } else {
          assert.match(event.text, /纯文字模式/u);
          assert.doesNotMatch(event.text, /draw.tool:/u);
        }
      }
      const state = await loadState(directory);
      assert.equal(events.length, 4);
      assert.ok(state.unlockedGear.includes('action-cam'));
      assert.equal(Object.keys(state.album).length, 4);
      assert.equal(Object.keys(state.souvenirs).length, 4);
      assert.ok(Object.values(state.profile.domains).some(domain => domain.xp > 0));
      const reopened = create().webUi();
      const reopenedState = await reopened.invoke('play', 'state');
      const reopenedHistory = await reopened.invoke('play', 'history');
      assert.deepEqual(reopenedState.history.map(details), state.recent.map(details));
      assert.deepEqual(reopenedHistory.items.map(details), state.recent.map(details));
      assert.deepEqual(details(reopenedState.last), details(state.recent.at(-1)));
    });
  });
}

test('slow event delivery skips overlapping ticks and stop waits for the in-flight task', async context => {
  await fixture(context, async ({ create, timers, directory }) => {
    const entered = Promise.withResolvers();
    const delivery = Promise.withResolvers();
    const world = create({ fishxAutoOuting: true });
    await world.start({ pushEvent() { entered.resolve(); return delivery.promise; } });
    const task = timers[0].callback();
    try {
      await entered.promise;
      await timers[0].callback();
      assert.equal((await loadState(directory)).profile.totalPlays, 1);
      let stopped = false;
      const stopping = world.stop().then(() => { stopped = true; });
      assert.equal(timers[0].cleared, true);
      assert.equal(world.autoOutingTimer, null);
      await timers[0].callback();
      assert.equal(stopped, false);
      delivery.resolve();
      await stopping;
      await task;
      assert.equal(world.autoOutingTask, null);
      assert.equal(world.host, null);
      assert.equal((await loadState(directory)).profile.totalPlays, 1);
    } finally { delivery.resolve(); }
  });
});

test('stop during gameplay suppresses a late push and restart replaces the timer', async context => {
  await fixture(context, async ({ create, timers, directory }) => {
    const release = Promise.withResolvers();
    const entered = Promise.withResolvers();
    const blocker = withPlayLock(directory, async () => { entered.resolve(); await release.promise; });
    const events = [];
    const world = create({ fishxAutoOuting: true });
    try {
      await entered.promise;
      await world.start({ pushEvent: event => events.push(event) });
      timers[0].callback();
      const stopping = world.stop();
      release.resolve();
      await blocker;
      await stopping;
      assert.equal(events.length, 0);
      await world.start({ pushEvent: event => events.push(event) });
      await world.start({ pushEvent: event => events.push(event) });
      assert.equal(timers[1].cleared, true);
      await timers[0].callback();
      await timers[1].callback();
      await timers[2].callback();
      assert.equal(events.length, 1);
      assert.equal((await loadState(directory)).profile.totalPlays, 2);
      world.config.fishxAutoOuting = false;
      await world.start({ pushEvent: event => events.push(event) });
      assert.equal(timers[2].cleared, true);
      await timers[2].callback();
      assert.equal(events.length, 1);
      await world.stop();
      await world.stop();
    } finally { release.resolve(); await blocker; }
  });
});

test('push failures and gameplay failures release the lock without unhandled rejections', async context => {
  await fixture(context, async ({ create, timers, directory }) => {
    let pushes = 0;
    const world = create({ fishxAutoOuting: true });
    await world.start({
      async pushEvent() { pushes += 1; throw new Error('offline'); },
      logger: { warn() { throw new Error('logger unavailable'); } },
    });
    await timers[0].callback();
    await timers[0].callback();
    assert.equal(pushes, 2);
    const sports = world.sports;
    world.sports = [];
    await timers[0].callback();
    assert.equal(world.autoOutingTask, null);
    assert.equal(pushes, 2);
    world.sports = sports;
    await timers[0].callback();
    assert.equal(pushes, 3);
    assert.equal((await loadState(directory)).profile.totalPlays, 3);
  });
});

test('reopened state/history preserve string and object details, including legacy records', async context => {
  await fixture(context, async ({ create, directory }) => {
    const variants = [
      {},
      { weather: '晴天', outcome: 'steady', gear: 'basic-suit', souvenir: '贝壳' },
      { weather: { id: 'sunny-morning', name: '晴朗清晨' }, outcome: { id: 'great' }, gear: { id: 'action-cam' }, souvenir: { id: 'shell', name: '贝壳' } },
      { weather: null, outcome: 7, gear: [], souvenir: false },
    ];
    for (const variant of variants) {
      await recordPlay(directory, 'skydiving', 'caption', { sportName: '跳伞', prompt: 'prompt', ...variant });
      const ui = create().webUi();
      const state = await ui.invoke('play', 'state');
      const history = await ui.invoke('play', 'history', [{ limit: 1 }]);
      const expected = variant === variants.at(-1) ? {} : variant;
      assert.equal(state.ok, true);
      assert.equal(history.ok, true);
      assert.deepEqual(details(state.last), expected);
      assert.deepEqual(details(state.history.at(-1)), expected);
      assert.deepEqual(details(history.items[0]), expected);
    }
    const path = join(directory, 'fish-x', 'state.json');
    const before = await readFile(path, 'utf8');
    const stored = JSON.parse(before);
    stored.recent = [stored.recent[0]];
    await writeFile(path, JSON.stringify(stored));
    const legacy = await create().webUi().invoke('play', 'state');
    assert.deepEqual(details(legacy.last), {});
    assert.equal(legacy.last.caption, 'caption');
    assert.equal(legacy.last.prompt, 'prompt');
    assert.equal(await readFile(path, 'utf8'), JSON.stringify(stored));
  });
});
