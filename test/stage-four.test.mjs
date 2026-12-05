import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import sports from '../src/data/sports.json' with { type: 'json' };
import { WEATHER_POOL } from '../src/prompt.js';
import { EXPEDITIONS, loadState, recordImageForLatestPlay, recordPlay, withPlayLock } from '../src/state.js';
import { ACHIEVEMENT_CATALOG, computePersonality, fishxGo, fishxInvoke, fishxList, fishxState, getDailyChallenge } from '../src/tools.js';

const DOMAINS = ['air', 'water', 'snow', 'rock', 'park'];
const PROGRESS_KEYS = ['streak', 'daily', 'achievements', 'nightPlays'];
const VIEW_KEYS = ['dailyChallenge', 'streak', 'achievements', 'achievementCatalog', 'personality'];
const progress = state => Object.fromEntries(PROGRESS_KEYS.map(key => [key, state[key]]));
const view = state => Object.fromEntries(VIEW_KEYS.map(key => [key, state[key]]));
const RealDate = Date;

test('v0.9 moods persist in history and last, preview is read-only and invalid moods fail', async context => {
  await fixture(context, async ({ directory, env, stateFile }) => {
    const initial = await fishxState(env);
    assert.ok(initial.moodOptions.length >= 4 && initial.moodOptions.length <= 5);
    assert.equal(new Set(initial.moodOptions.map(item => item.id)).size, initial.moodOptions.length);
    assert.deepEqual(initial.dailyCounts, {});
    assert.equal(initial.dailyCountsStart, null);
    assert.deepEqual(await readdir(directory), []);
    for (const option of initial.moodOptions) {
      assert.ok(option.label && option.note);
      const preview = await fishxGo({ sport: 'surfing', mood: option.id, dryRun: true }, env);
      assert.equal(preview.ok, true);
      assert.deepEqual(preview.storyContext.mood, option);
      assert.deepEqual(await readdir(directory), []);
    }
    for (const option of initial.moodOptions) {
      const result = await fishxInvoke('play', [{ sport: 'surfing', mood: option.id, packItemId: '' }], env);
      assert.equal(result.ok, true);
      assert.deepEqual(result.receipt.storyContext.mood, option);
      const state = await loadState(directory);
      assert.equal(state.recent.at(-1).mood, option.id);
      assert.deepEqual(state.recent.at(-1).storyContext.mood, option);
      assert.equal(state.last.mood, option.id);
      const viewState = await fishxState(env);
      assert.equal(viewState.last.mood, option.id);
      assert.equal(viewState.history.at(-1).mood, option.id);
      assert.equal((await fishxInvoke('history', [], env)).items.at(-1).mood, option.id);
    }
    const before = await readFile(stateFile, 'utf8');
    for (const mood of ['invalid', ' ', 42, {}, false]) {
      assert.equal((await fishxGo({ mood }, env)).ok, false);
      assert.equal((await fishxInvoke('play', [{ mood, dryRun: true }], env)).ok, false);
    }
    await fishxGo({ mood: 'chill', dryRun: true }, env);
    assert.equal(await readFile(stateFile, 'utf8'), before);
    const state = await fishxState(env);
    assert.deepEqual(state.dailyCounts, { '2026-12-02': initial.moodOptions.length });
    assert.equal(state.dailyCountsStart, '2026-12-02');
    state.dailyCounts['2026-12-02'] = 999;
    state.moodOptions[0].label = 'changed';
    const fresh = await fishxState(env);
    assert.equal(fresh.dailyCounts['2026-12-02'], initial.moodOptions.length);
    assert.deepEqual(fresh.moodOptions, initial.moodOptions);
    for (const mood of [undefined, null, '']) {
      assert.equal((await fishxGo({ mood }, env)).ok, true);
      assert.equal(Object.hasOwn((await loadState(directory)).recent.at(-1), 'mood'), false);
      assert.equal(Object.hasOwn((await fishxState(env)).last, 'mood'), false);
    }
  });
});

test('v0.9 preset RPCs serialize with plays, enforce limits and return independent copies', async context => {
  await fixture(context, async ({ directory, env, stateFile }) => {
    let release;
    let entered;
    const enteredLock = new Promise(resolve => { entered = resolve; });
    const gate = new Promise(resolve => { release = resolve; });
    const held = withPlayLock(directory, async () => { entered(); await gate; });
    await enteredLock;
    let saved = false;
    const saving = fishxInvoke('savePreset', [{ id: 'sea', name: '海风', weather: 'sunny-morning', gear: 'basic-suit', packItemId: 'sea-salt-candy' }], env)
      .then(result => { saved = true; return result; });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(saved, false);
    release();
    await held;
    const result = await saving;
    assert.equal(result.ok, true);
    assert.equal(result.presets.length, 1);
    const selected = result.presets[0];
    assert.equal((await fishxGo({ sport: 'surfing', ...selected }, env)).ok, true);
    const before = await readFile(stateFile, 'utf8');
    for (const params of [{ name: '' }, { name: '海'.repeat(25) }, { name: '海', gear: 'invalid' },
      { name: '海', weather: 'invalid' }, { name: '海', packItemId: 'invalid' }]) {
      assert.equal((await fishxInvoke('savePreset', [params], env)).ok, false);
    }
    assert.equal(await readFile(stateFile, 'utf8'), before);
    const concurrent = await Promise.all(Array.from({ length: 7 }, (_, index) => fishxInvoke('savePreset', [{ name: `预设${index}` }], env)));
    assert.equal(concurrent.filter(item => item.ok).length, 5);
    assert.equal((await fishxInvoke('savePreset', [{ ...selected, name: '改名' }], env)).presets.length, 6);
    result.presets[0].name = 'changed';
    const viewState = await fishxState(env);
    assert.equal(viewState.presets[0].name, '改名');
    viewState.presets[0].name = 'changed again';
    assert.equal((await loadState(directory)).presets[0].name, '改名');
    const deleted = await fishxInvoke('deletePreset', [{ id: 'sea' }], env);
    assert.equal(deleted.ok, true);
    assert.equal(deleted.presets.length, 5);
    assert.ok(!deleted.presets.some(item => item.id === 'sea'));
    assert.equal((await fishxInvoke('deletePreset', [{}], env)).ok, false);
    assert.equal((await loadState(directory)).profile.totalPlays, 1);
  });
});

test('v0.9 collection catalog includes every builtin clue and unlocks without polluting collections', async context => {
  await fixture(context, async ({ directory, env, save }) => {
    const initial = await fishxState(env);
    const catalog = initial.collectionCatalog;
    assert.deepEqual(catalog.sports.map(item => item.id), sports.map(item => item.id));
    assert.deepEqual(catalog.locations.map(item => item.id), sports.flatMap(item => item.locations.map(location => location.id)));
    assert.deepEqual(catalog.souvenirs.map(item => item.id), sports.flatMap(item => item.souvenirs.map(souvenir => souvenir.id)));
    for (const entries of Object.values(catalog)) {
      for (const entry of entries) {
        assert.equal(entry.unlocked, false);
        assert.ok(entry.name && entry.clue.length > 10);
        assert.ok(DOMAINS.includes(entry.domain));
      }
    }
    assert.ok(catalog.sports.every(item => /季/u.test(item.clue) && /星夜/u.test(item.clue)));
    for (const route of EXPEDITIONS) {
      for (const stop of route.stops) {
        const entry = catalog.locations.find(item => item.id === stop.locationId);
        assert.ok(entry.expeditionIds.includes(route.id));
        assert.ok(entry.clue.includes(route.name));
      }
    }
    assert.deepEqual(initial.album, {});
    assert.deepEqual(initial.souvenirs, {});
    assert.deepEqual(initial.visitedLocations, {});
    assert.deepEqual(await readdir(directory), []);
    const seeded = await loadState(directory);
    const sport = sports[0];
    seeded.album[sport.id] = { count: 1 };
    seeded.souvenirs[sport.souvenirs[0].id] = { ...sport.souvenirs[0], count: 1 };
    seeded.visitedLocations[sport.locations[0].id] = { ...sport.locations[0], sportId: sport.id, count: 1 };
    await save(seeded);
    const viewState = await fishxState(env);
    for (const [kind, id] of [['sports', sport.id], ['locations', sport.locations[0].id], ['souvenirs', sport.souvenirs[0].id]]) {
      assert.deepEqual(viewState.collectionCatalog[kind].filter(item => item.unlocked).map(item => item.id), [id]);
      viewState.collectionCatalog[kind][0].name = 'changed';
    }
    assert.equal((await fishxState(env)).collectionCatalog.sports[0].name, sport.name);
    const persisted = await loadState(directory);
    assert.deepEqual(persisted.album, seeded.album);
    assert.deepEqual(persisted.souvenirs, seeded.souvenirs);
    assert.equal(Object.hasOwn(persisted.visitedLocations[sport.locations[0].id], 'clue'), false);
  });
});

test('v0.9 export RPC forwards selected IDs including builtin landmarks and empty selection', async context => {
  await fixture(context, async ({ env, save }) => {
    const location = { id: 'custom-beach', name: '海滩', region: '海边', scenery: '金色沙滩' };
    const state = { schemaVersion: 3, recent: [], customSports: [{ id: 'custom-wave', name: '踏浪' }],
      customLocations: { surfing: [location], 'custom-wave': [location] } };
    await save(state);
    for (const sportIds of [undefined, null, [], ['surfing'], ['custom-wave']]) {
      const result = await fishxInvoke('exportSports', [{ sportIds }], env);
      assert.equal(result.ok, true);
      assert.deepEqual(result.pack.customSports, sportIds == null || sportIds.includes('custom-wave') ? state.customSports : []);
      assert.deepEqual(Object.keys(result.pack.customLocations), sportIds == null ? ['surfing', 'custom-wave'] : sportIds);
    }
    assert.equal((await fishxInvoke('exportSports', [{ sportIds: 'surfing' }], env)).ok, false);
  });
});

async function fixture(context, action) {
  const parent = resolve(tmpdir());
  const directory = await mkdtemp(join(parent, 'fishx-stage-four-'));
  let clock = new RealDate(2026, 11, 2, 12);
  context.mock.method(globalThis, 'Date', class extends RealDate {
    constructor(...args) { super(...(args.length ? args : [clock.getTime()])); }
    static now() { return clock.getTime(); }
  });
  const setDate = date => { clock = new RealDate(date); };
  const stateFile = join(directory, 'fish-x', 'state.json');
  const save = async state => {
    await mkdir(join(directory, 'fish-x'), { recursive: true });
    await writeFile(stateFile, JSON.stringify(state));
  };
  const env = {
    dataDir: directory, sports, config: { fishxDrawTool: '' },
    pickCaption: sport => sport.captions[0], buildPrompt: () => 'prompt',
  };
  try {
    await action({ directory, stateFile, env, save, setDate });
  } finally {
    context.mock.restoreAll();
    const target = resolve(directory);
    assert.equal(dirname(target), parent);
    assert.ok(basename(target).startsWith('fishx-stage-four-'));
    await rm(target, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
}

function challengeParams(pool = sports) {
  const challenge = getDailyChallenge(pool);
  return { sport: challenge.sportId, weather: challenge.weatherId ?? 'sunny-morning', gear: 'basic-suit' };
}

test('v0.4 daily recommendations are deterministic, order independent, local and optionally weather-free', () => {
  const seenSports = new Set();
  const seenWeather = new Set();
  for (let day = 1; day <= 31; day += 1) {
    const morning = new Date(2026, 11, day, 0, 1);
    const challenge = getDailyChallenge(sports, morning);
    assert.deepEqual(challenge, getDailyChallenge([...sports].reverse(), new Date(2026, 11, day, 23, 59)));
    assert.equal(challenge.date, `2026-12-${String(day).padStart(2, '0')}`);
    assert.equal(challenge.sportName, sports.find(sport => sport.id === challenge.sportId).name);
    assert.equal(challenge.weatherName, WEATHER_POOL.find(weather => weather.id === challenge.weatherId)?.name ?? null);
    seenSports.add(challenge.sportId);
    seenWeather.add(challenge.weatherId);
  }
  assert.ok(seenSports.size > 1);
  assert.ok(seenWeather.has(null));
  assert.ok(seenWeather.size > 1);
  assert.deepEqual(getDailyChallenge([], new Date(2026, 11, 2)), {
    date: '2026-12-02', sportId: null, sportName: null, weatherId: null, weatherName: null,
  });
});

test('v0.4 uses local midnight and calendar yesterday through DST, leap days and year boundaries', () => {
  const source = `
    import assert from 'node:assert/strict';
    import { getDailyChallenge } from './src/tools.js';
    assert.equal(getDailyChallenge([], new Date('2026-12-02T16:30:00Z')).date, '2026-12-03');
    assert.equal(getDailyChallenge([], new Date('2026-12-02T15:59:59Z')).date, '2026-12-02');
  `;
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', source], {
    cwd: new URL('../', import.meta.url), env: { ...process.env, TZ: 'Asia/Shanghai' }, encoding: 'utf8',
  });
  assert.equal(result.status, 0, result.stderr);
  const dst = spawnSync(process.execPath, ['--test', '--test-name-pattern=^v0.4 streaks advance', 'test/stage-four.test.mjs'], {
    cwd: new URL('../', import.meta.url), env: { ...process.env, TZ: 'America/New_York' }, encoding: 'utf8',
  });
  assert.equal(dst.status, 0, `${dst.stdout}\n${dst.stderr}`);
});

test('v0.4 smooth v3 completion preserves old records and new fields survive image and legacy writes', async context => {
  await fixture(context, async ({ directory, stateFile, save }) => {
    await recordPlay(directory, sports[0].id, 'kept', { weather: 'starry-twilight' });
    const old = await loadState(directory);
    for (const key of PROGRESS_KEYS) delete old[key];
    await save(old);
    const migrated = await loadState(directory);
    assert.deepEqual(migrated, {
      ...old, streak: { current: 0, best: 0, lastDate: null },
      daily: { date: null, sportId: null, weatherId: null, completed: false, completedCount: 0 },
      achievements: {}, nightPlays: 0,
    });
    assert.equal(await readFile(stateFile, 'utf8'), JSON.stringify(old));
    migrated.streak = { current: 3, best: 7, lastDate: '2026-12-02' };
    migrated.daily = { date: '2026-12-02', sportId: sports[0].id, weatherId: null, completed: true, completedCount: 4 };
    migrated.achievements = { 'first-flight': { ...ACHIEVEMENT_CATALOG[0], unlockedAt: new Date().toISOString() } };
    migrated.nightPlays = 2;
    await save(migrated);
    const digest = 'b'.repeat(64);
    await recordImageForLatestPlay(directory, { name: `${digest.slice(0, 16)}.png`, sha256: digest, bytes: 1 });
    assert.deepEqual(progress(await loadState(directory)), progress(migrated));
    await recordPlay(directory, sports[1].id, 'legacy caller');
    assert.deepEqual(progress(await loadState(directory)), progress(migrated));
    assert.equal((await loadState(directory)).schemaVersion, 3);
  });
});

test('v0.4 partially missing or malformed counters are normalized without losing v3 history', async context => {
  await fixture(context, async ({ directory, save }) => {
    const state = await loadState(directory);
    state.recent = [{ id: 'kept', at: '2026-12-01T00:00:00Z' }];
    state.streak = { current: 2, lastDate: '2026-02-30' };
    state.daily = { completedCount: 3, completed: 'true' };
    state.nightPlays = -1;
    await save(state);
    const loaded = await loadState(directory);
    assert.equal(loaded.recent[0].id, 'kept');
    assert.deepEqual(loaded.streak, { current: 2, best: 2, lastDate: null });
    assert.deepEqual(loaded.daily, { date: null, sportId: null, weatherId: null, completed: false, completedCount: 3 });
    assert.equal(loaded.nightPlays, 0);
  });
});

for (const [outcome, roll, xp] of [['funny', 0, 15], ['steady', 0.4, 20], ['great', 0.9, 25]]) {
  test(`v0.4 ${outcome} daily completion doubles XP once and guarantees a souvenir`, async context => {
    await fixture(context, async ({ directory, env, save }) => {
      const params = challengeParams();
      const selected = sports.find(sport => sport.id === params.sport);
      const seed = await loadState(directory);
      seed.album[selected.id] = { count: 1 };
      seed.profile.totalPlays = 1;
      await save(seed);
      let calls = 0;
      context.mock.method(Math, 'random', () => calls++ === 0 ? roll : 0.99);
      const first = await fishxGo(params, env);
      assert.equal(first.ok, true);
      assert.equal(first.storyContext.outcome, outcome);
      assert.equal(first.storyContext.dailyCompleted, true);
      assert.ok(first.storyContext.souvenir);
      const firstState = await loadState(directory);
      assert.equal(firstState.profile.domains[selected.domain].xp, xp * 2);
      assert.equal(firstState.daily.completedCount, 1);
      assert.equal(firstState.daily.completed, true);
      assert.equal(firstState.profile.domains[selected.domain].level, 1 + Math.floor(xp * 2 / 50));
      calls = 0;
      const second = await fishxGo(params, env);
      assert.equal(second.storyContext.dailyCompleted, false);
      assert.equal((await loadState(directory)).profile.domains[selected.domain].xp, xp * 3);
      assert.equal((await loadState(directory)).daily.completedCount, 1);
      if (outcome !== 'great') assert.equal(second.storyContext.souvenir, null);
    });
  });
}

test('v0.4 rejects mismatched sport/weather, handles no-weather days and custom souvenir pools', async context => {
  await fixture(context, async ({ directory, env, setDate }) => {
    let weatherDay;
    let freeDay;
    for (let day = 1; day <= 31; day += 1) {
      const date = new Date(2026, 11, day, 12);
      const challenge = getDailyChallenge(sports, date);
      if (challenge.weatherId) weatherDay ??= date;
      else freeDay ??= date;
    }
    setDate(weatherDay);
    const params = challengeParams();
    const wrongWeather = WEATHER_POOL.find(weather => weather.id !== params.weather).id;
    const wrongSport = sports.find(sport => sport.id !== params.sport).id;
    assert.equal((await fishxGo({ ...params, weather: wrongWeather }, env)).storyContext.dailyCompleted, false);
    assert.equal((await fishxGo({ ...params, sport: wrongSport }, env)).storyContext.dailyCompleted, false);
    assert.equal((await loadState(directory)).daily.completedCount, 0);
    assert.equal((await fishxGo(params, env)).storyContext.dailyCompleted, true);
    setDate(freeDay);
    const custom = [{ ...sports[0], id: 'custom', souvenirs: [] }];
    const completed = await fishxGo(challengeParams(custom), { ...env, sports: custom });
    assert.equal(completed.storyContext.dailyCompleted, true);
    assert.equal(completed.storyContext.souvenir.id, 'custom-daily-memento');
    assert.equal((await loadState(directory)).daily.completedCount, 2);
  });
});

test('v0.4 read views roll challenges forward without writes; dryRun and failures never earn growth', async context => {
  await fixture(context, async ({ directory, stateFile, env, setDate }) => {
    const initial = await fishxState(env);
    assert.deepEqual(view(initial), view(await fishxList({ view: 'album' }, env)));
    assert.deepEqual(await readdir(directory), []);
    const preview = await fishxGo({ ...challengeParams(), dryRun: true }, env);
    assert.equal(preview.storyContext.dailyCompleted, false);
    assert.deepEqual(preview.storyContext.newAchievements, []);
    assert.equal(preview.storyContext.streak, 0);
    assert.equal(preview.storyContext.personality.id, 'explorer');
    assert.deepEqual(await readdir(directory), []);
    await fishxGo(challengeParams(), env);
    const before = await readFile(stateFile, 'utf8');
    setDate(new Date(2026, 11, 3, 0, 1));
    const tomorrow = await fishxState(env);
    assert.equal(tomorrow.dailyChallenge.date, '2026-12-03');
    assert.equal(tomorrow.dailyChallenge.completed, false);
    assert.equal(tomorrow.dailyChallenge.completedCount, 1);
    assert.deepEqual(view(tomorrow), view(await fishxList({ view: 'album' }, env)));
    await fishxGo({ ...challengeParams(), dryRun: true }, env);
    const failed = await fishxGo(challengeParams(), { ...env, buildPrompt() { throw new Error('prompt failed'); } });
    assert.equal(failed.ok, false);
    assert.equal(await readFile(stateFile, 'utf8'), before);
    await fishxGo(challengeParams(), env);
    assert.equal((await loadState(directory)).daily.completedCount, 2);
  });
});

test('v0.4 concurrent daily claims award once and persist receipt achievements exactly once', async context => {
  await fixture(context, async ({ directory, env }) => {
    context.mock.method(Math, 'random', () => 0);
    const params = challengeParams();
    const receipts = await Promise.all(Array.from({ length: 5 }, () => fishxGo(params, env)));
    assert.ok(receipts.every(receipt => receipt.ok));
    assert.equal(receipts.filter(receipt => receipt.storyContext.dailyCompleted).length, 1);
    assert.equal(receipts.flatMap(receipt => receipt.storyContext.newAchievements).filter(item => item.id === 'first-flight').length, 1);
    const state = await loadState(directory);
    assert.equal(state.daily.completedCount, 1);
    assert.equal(state.profile.totalPlays, 5);
    assert.equal(state.streak.current, 1);
    assert.equal(state.profile.domains[receipts[0].storyContext.domain].xp, 90);
    assert.deepEqual(state.recent.map(entry => entry.storyContext), receipts.map(receipt => receipt.storyContext));
  });
});

test('v0.4 streaks advance by local calendar day, preserve best and reset on gaps or clock rollback', async context => {
  await fixture(context, async ({ directory, env, setDate }) => {
    const dates = [
      [new Date(2024, 1, 28, 23, 59), 1, 1],
      [new Date(2024, 1, 29, 0, 1), 2, 2],
      [new Date(2024, 1, 29, 23, 59), 2, 2],
      [new Date(2024, 2, 1, 0, 1), 3, 3],
      [new Date(2024, 2, 3, 12), 1, 3],
      [new Date(2024, 2, 2, 12), 1, 3],
      [new Date(2024, 11, 31, 23, 59), 1, 3],
      [new Date(2025, 0, 1, 0, 1), 2, 3],
      [new Date(2026, 2, 7, 12), 1, 3],
      [new Date(2026, 2, 8, 12), 2, 3],
      [new Date(2026, 2, 9, 12), 3, 3],
      [new Date(2026, 9, 31, 12), 1, 3],
      [new Date(2026, 10, 1, 12), 2, 3],
      [new Date(2026, 10, 2, 12), 3, 3],
    ];
    for (const [date, current, best] of dates) {
      setDate(date);
      const receipt = await fishxGo({ sport: sports[0].id, weather: 'sunny-morning' }, env);
      const state = await loadState(directory);
      assert.equal(receipt.storyContext.streak, current);
      assert.deepEqual(state.streak, { current, best, lastDate: getDailyChallenge(sports, date).date });
    }
    assert.ok((await loadState(directory)).achievements['streak-3']);
  });
});

test('v0.4 the three-day daily milestone unlocks only on the third completed day', async context => {
  await fixture(context, async ({ directory, env, setDate }) => {
    for (let day = 1; day <= 3; day += 1) {
      setDate(new Date(2026, 11, day, 12));
      const receipt = await fishxGo(challengeParams(), env);
      assert.equal(receipt.storyContext.newAchievements.some(item => item.id === 'daily-hero'), day === 3);
      assert.equal(receipt.storyContext.newAchievements.some(item => item.id === 'streak-3'), day === 3);
      assert.equal((await loadState(directory)).daily.completedCount, day);
    }
  });
});

test('v0.4 album, night and souvenir milestones unlock at their thresholds without repeating', async context => {
  await fixture(context, async ({ directory, env }) => {
    context.mock.method(Math, 'random', () => 0);
    for (let index = 0; index < sports.length; index += 1) {
      const receipt = await fishxGo({ sport: sports[index].id, weather: 'starry-twilight' }, env);
      const ids = receipt.storyContext.newAchievements.map(item => item.id);
      assert.equal(ids.includes('first-flight'), index === 0);
      assert.equal(ids.includes('night-owl'), index === 2);
      assert.equal(ids.includes('souvenir-hunter'), index === 5);
      assert.equal(ids.includes('album-half'), index === 5);
      assert.equal(ids.includes('album-master'), index === 17);
      for (const item of receipt.storyContext.newAchievements) {
        assert.deepEqual(item, { ...ACHIEVEMENT_CATALOG.find(entry => entry.id === item.id), unlockedAt: new Date().toISOString() });
      }
    }
    const before = await loadState(directory);
    assert.equal(before.nightPlays, 18);
    const repeated = await fishxGo({ sport: sports[0].id, weather: 'sunny-morning' }, env);
    assert.equal(repeated.storyContext.newAchievements.length, 0);
    const after = await loadState(directory);
    assert.equal(after.nightPlays, 18);
    assert.deepEqual(after.achievements, before.achievements);
  });
});

test('v0.4 all-rounder requires five level-two domains and unlocks on the leveling play', async context => {
  await fixture(context, async ({ directory, env, save }) => {
    const seed = await loadState(directory);
    seed.profile.totalPlays = 10;
    seed.profile.domains = Object.fromEntries(DOMAINS.map(domain => [domain, { xp: 50, level: 2 }]));
    seed.profile.domains.air = { xp: 25, level: 1 };
    await save(seed);
    context.mock.method(Math, 'random', () => 0.99);
    const before = await fishxGo({ sport: sports.find(sport => sport.domain === 'water').id }, env);
    assert.equal(before.storyContext.newAchievements.some(item => item.id === 'all-rounder'), false);
    const leveled = await fishxGo({ sport: sports.find(sport => sport.domain === 'air').id }, env);
    assert.equal(leveled.storyContext.leveledUp, true);
    assert.equal(leveled.storyContext.newAchievements.some(item => item.id === 'all-rounder'), true);
    assert.ok((await loadState(directory)).achievements['all-rounder']);
  });
});

test('v0.5 custom album entries cannot substitute for the eighteen built-in sports', async context => {
  await fixture(context, async ({ directory, env, save }) => {
    const seed = await loadState(directory);
    seed.album = Object.fromEntries(Array.from({ length: 18 }, (_, index) => [`custom-${index}`, { count: 1 }]));
    await save(seed);
    const receipt = await fishxGo({ sport: sports[0].id }, env);
    assert.equal(receipt.storyContext.newAchievements.some(item => item.id === 'album-half'), true);
    assert.equal(receipt.storyContext.newAchievements.some(item => item.id === 'album-master'), false);
  });
});

test('v0.4 personality handles zero, balanced, all five leaders and stable partial ties', () => {
  const domains = Object.fromEntries(DOMAINS.map(domain => [domain, { xp: 50, level: 2 }]));
  assert.deepEqual(computePersonality({ totalPlays: 0, domains }), {
    id: 'explorer', name: '元气探索者', desc: '对青空下的一切新鲜运动都充满好奇',
  });
  assert.equal(computePersonality({ totalPlays: 10, domains }).id, 'explorer');
  const expected = ['wind-chaser', 'wave-rider', 'snow-brave', 'cliff-walker', 'street-free'];
  for (const [index, domain] of DOMAINS.entries()) {
    const profile = { totalPlays: 11, domains: { ...domains, [domain]: { xp: 75, level: 2 } } };
    const original = structuredClone(profile);
    const personality = computePersonality(profile);
    assert.equal(personality.id, expected[index]);
    assert.ok(personality.name && personality.desc);
    assert.deepEqual(profile, original);
  }
  assert.equal(computePersonality({ totalPlays: 12, domains: { ...domains, air: { xp: 75 }, water: { xp: 75 } } }).id, 'wind-chaser');
  assert.equal(computePersonality().id, 'explorer');
});

test('v0.4 play events, persisted context and both read contracts expose consistent growth', async context => {
  await fixture(context, async ({ directory, env }) => {
    const events = [];
    const result = await fishxInvoke('play', [challengeParams()], { ...env, pushEvent: event => events.push(event) });
    assert.equal(result.ok, true);
    assert.equal(events.length, 1);
    const story = result.receipt.storyContext;
    assert.equal(story.dailyCompleted, true);
    assert.ok(story.newAchievements.some(item => item.id === 'first-flight'));
    assert.match(events[0].text, /今日青空挑战完成（双倍 XP、必掉纪念品）/u);
    assert.match(events[0].text, /初次起飞/u);
    assert.ok(events[0].text.includes(story.personality.name));
    const stored = await loadState(directory);
    assert.deepEqual(stored.recent.at(-1).storyContext, story);
    const state = await fishxState(env);
    assert.deepEqual(view(state), view(await fishxList({ view: 'album' }, env)));
    assert.deepEqual(state.personality, story.personality);
    assert.deepEqual(state.achievements['first-flight'], story.newAchievements.find(item => item.id === 'first-flight'));
    assert.deepEqual(state.achievementCatalog, ACHIEVEMENT_CATALOG);
    assert.equal(state.achievementCatalog.length, 14);
    assert.equal(state.streak.current, story.streak);
    assert.equal(state.dailyChallenge.completed, true);
    await fishxInvoke('play', [{ ...challengeParams(), dryRun: true }], { ...env, pushEvent: event => events.push(event) });
    assert.equal(events.length, 1);
  });
});

test('v0.8 expeditions start, advance in order, double the final-stop XP award, complete and abandon', async context => {
  await fixture(context, async ({ directory, env, save }) => {
    const initial = await fishxState(env);
    assert.equal(initial.expeditions.length, 4);
    assert.equal(initial.expeditions[0].stops.length, 3);
    const started = await fishxInvoke('startExpedition', [{ expeditionId: 'pacific-wave' }], env);
    assert.equal(started.ok, true);
    const route = initial.expeditions[0];
    const seed = await loadState(directory);
    seed.profile.totalPlays = 1;
    seed.album['cliff-diving'] = { count: 1 };
    await save(seed);
    for (const [index, stop] of route.stops.entries()) {
      const beforeXp = (await loadState(directory)).profile.domains[sports.find(s => s.id === stop.sportId).domain].xp;
      const receipt = await fishxGo({ expeditionId: 'pacific-wave', dryRun: false, weather: 'sunny-morning' }, env);
      assert.equal(receipt.ok, true);
      assert.equal(receipt.sport.id, stop.sportId);
      assert.equal(receipt.storyContext.location.id, stop.locationId);
      assert.equal(receipt.storyContext.expedition.progress, index + 1);
      const state = await loadState(directory);
      const base = ({ great: 25, steady: 20, funny: 15 })[receipt.storyContext.outcome];
      assert.equal(state.profile.domains[sports.find(s => s.id === stop.sportId).domain].xp - beforeXp,
        base * (receipt.storyContext.dailyCompleted ? 2 : 1) + (index === 2 ? base : 0));
      if (index < 2) assert.equal(state.expeditions.activeId, 'pacific-wave');
      else {
        assert.equal(state.expeditions.activeId, null);
        assert.ok(state.expeditions.completedIds.includes('pacific-wave'));
        assert.ok(receipt.storyContext.newAchievements.some(item => item.id === 'expedition-pacific-wave'));
      }
    }
    assert.equal((await fishxInvoke('startExpedition', [{ expeditionId: 'missing' }], env)).ok, false);
    await fishxInvoke('startExpedition', [{ expeditionId: 'alpine-frost' }], env);
    assert.equal((await fishxInvoke('abandonExpedition', [], env)).ok, true);
    assert.equal((await loadState(directory)).expeditions.activeId, null);
  });
});

test('v0.8 pack items change play context and companion reactions are one-shot and update personality', async context => {
  await fixture(context, async ({ directory, env }) => {
    const receipt = await fishxGo({ sport: 'surfing', locationId: 'surfing-banzai-pipeline', packItemId: 'sea-salt-candy' }, env);
    assert.equal(receipt.ok, true);
    assert.equal(receipt.packItem.id, 'sea-salt-candy');
    assert.match(receipt.companionNote, /冲浪/u);
    assert.match(receipt.companionNote, /海盐能量糖/u);
    const tripId = receipt.tripId;
    const reacted = await fishxInvoke('reactTrip', [{ tripId, reaction: 'praise' }], env);
    assert.equal(reacted.ok, true);
    assert.equal(reacted.trip.userReaction, 'praise');
    assert.equal(reacted.personality.tendency.warmth, 1);
    const repeated = await fishxInvoke('reactTrip', [{ tripId, reaction: 'praise' }], env);
    assert.equal(repeated.ok, false);
    assert.equal((await fishxState(env)).history.at(-1).userReaction, 'praise');
    assert.equal((await fishxGo({ sport: 'surfing', packItemId: 'invalid' }, env)).ok, false);
  });
});

test('v0.8 migrates older v3 state without clearing its history or progress', async context => {
  await fixture(context, async ({ directory, env, save }) => {
    const old = await loadState(directory);
    old.recent = [{ id: 'surfing', at: '2026-11-02T08:00:00.000Z', sportId: 'surfing', caption: 'kept' }];
    old.profile.totalPlays = 7;
    old.expeditions = undefined;
    old.personalityTendency = undefined;
    await save(old);
    const migrated = await loadState(directory);
    assert.equal(migrated.recent[0].caption, 'kept');
    assert.ok(migrated.recent[0].tripId.startsWith('legacy-'));
    assert.deepEqual(migrated.expeditions, { activeId: null, progress: [], completedIds: [] });
    assert.deepEqual(migrated.personalityTendency, { warmth: 0, courage: 0, joy: 0 });
    assert.equal(migrated.profile.totalPlays, 7);
    assert.equal((await fishxState(env)).packItems.length, 5);
  });
});
