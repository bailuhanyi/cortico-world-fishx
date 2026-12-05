import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import sports from '../src/data/sports.json' with { type: 'json' };
import { deletePreset, exportSportPack, loadRecent, loadState, recordImageForLatestPlay, recordPlay, savePreset } from '../src/state.js';

const root = await mkdtemp(join(tmpdir(), 'fishx-state-test-'));
try {
  assert.deepEqual(await loadRecent(root), []);
  await assert.rejects(readdir(join(root, 'fish-x')));

  await recordPlay(root, 'sport-1');
  await recordPlay(root, 'sport-2');
  const stateFile = join(root, 'fish-x', 'state.json');
  const firstState = JSON.parse(await readFile(stateFile, 'utf8'));
  assert.equal(firstState.schemaVersion, 3);
  assert.equal(firstState.profile.totalPlays, 2);
  assert.equal(firstState.album['sport-1'].count, 1);
  assert.deepEqual(firstState.recent.map(item => item.id), ['sport-1', 'sport-2']);
  assert.ok(firstState.recent.every(item => Number.isFinite(Date.parse(item.at))));
  assert.deepEqual(await readdir(root), ['fish-x']);

  for (let index = 0; index < 52; index += 1) await recordPlay(root, `sport-${index}`);
  const limited = await loadRecent(root);
  assert.equal(limited.length, 50);
  assert.equal(limited.at(-1).id, 'sport-51');
  assert.deepEqual(await readdir(join(root, 'fish-x')), ['state.json']);

  await writeFile(stateFile, '{broken', 'utf8');
  assert.deepEqual(await loadRecent(root), []);
  await writeFile(stateFile, JSON.stringify({ schemaVersion: 2, recent: [{ id: 'ok', at: 'now' }] }), 'utf8');
  assert.deepEqual(await loadRecent(root), []);
  assert.equal((await loadState(root)).schemaVersion, 3);
  await recordPlay(root, 'sport-1', 'caption', { sportName: 'Sport 1', weather: 'sunny-morning', outcome: 'great' });
  const digest = 'a'.repeat(64);
  await recordImageForLatestPlay(root, { name: `${digest.slice(0, 16)}.png`, sha256: digest, bytes: 1 });
  const recent = await loadRecent(root);
  assert.equal(recent[0].sportName, 'Sport 1');
  assert.equal(recent[0].weather, 'sunny-morning');
  assert.equal(recent[0].outcome, 'great');
  assert.equal((await loadState(root)).album['sport-1'].lastImage, `${digest.slice(0, 16)}.png`);
} finally {
  await rm(root, { recursive: true, force: true });
}

async function withStateFixture(action) {
  const parent = resolve(tmpdir());
  const directory = await mkdtemp(join(parent, 'fishx-souvenir-test-'));
  const stateFile = join(directory, 'fish-x', 'state.json');
  try {
    await mkdir(join(directory, 'fish-x'));
    await action({ directory, stateFile });
  } finally {
    const target = resolve(directory);
    assert.equal(dirname(target), parent);
    assert.ok(basename(target).startsWith('fishx-souvenir-test-'));
    await rm(target, { recursive: true, force: true });
  }
}

const builtinSouvenirs = sports.flatMap(sport => sport.souvenirs);
const damageVariants = [
  { name: '??????', desc: '???????????????' },
  { name: '旧名称', desc: '\uFFFD' },
  { name: '\uFFFD', desc: '旧描述' },
  { desc: '旧描述' },
  { name: '旧名称' },
  { name: '', desc: '旧描述' },
  { name: '旧名称', desc: '   ' },
  { name: null, desc: '旧描述' },
];
const healthySouvenir = {
  id: builtinSouvenirs[0].id, name: '我的中文纪念品?', desc: '保留已有中文描述？', count: 7,
};
const customSouvenir = { id: 'custom-keepsake', name: '??????', desc: '\uFFFD', count: 3 };
const unknownSouvenir = { id: 'unknown-keepsake', desc: '', count: 2 };

await withStateFixture(async ({ directory, stateFile }) => {
  const recent = builtinSouvenirs.map((souvenir, index) => ({
    id: 'legacy-sport', at: '2026-12-01T12:00:00Z', tripId: `legacy-trip-${index}`,
    souvenir: { id: souvenir.id, ...damageVariants[index % damageVariants.length], seasonal: 'winter' },
  }));
  const souvenirs = Object.fromEntries(recent.map((entry, index) => [entry.souvenir.id, {
    ...entry.souvenir, count: index + 1, firstAt: entry.at, sportId: entry.id,
  }]));
  const last = { id: 'legacy-last', souvenir: { id: builtinSouvenirs[1].id, desc: '\uFFFD' } };
  const preserved = [healthySouvenir, customSouvenir, unknownSouvenir, builtinSouvenirs[0], null];
  for (const [index, souvenir] of preserved.entries()) {
    recent.push({ id: 'preserved-sport', at: '2026-12-02T12:00:00Z', souvenir });
    souvenirs[`preserved-${index}`] = souvenir;
  }
  souvenirs['legacy-count-only'] = 4;
  const customSports = [{ id: 'custom-sport', souvenirs: [customSouvenir] }];
  await writeFile(stateFile, JSON.stringify({ schemaVersion: 3, recent, souvenirs, last, customSports }));
  const loaded = await loadState(directory);
  const persisted = JSON.parse(await readFile(stateFile, 'utf8'));
  assert.deepEqual(persisted, loaded, 'self-healed state must be written back');
  for (const [index, builtin] of builtinSouvenirs.entries()) {
    assert.match(builtin.name, /\p{Script=Han}/u);
    assert.match(builtin.desc, /\p{Script=Han}/u);
    assert.deepEqual(loaded.recent[index].souvenir, { ...recent[index].souvenir, name: builtin.name, desc: builtin.desc });
    assert.deepEqual(loaded.souvenirs[builtin.id], { ...souvenirs[builtin.id], name: builtin.name, desc: builtin.desc });
  }
  assert.deepEqual(loaded.last, { ...last, souvenir: { ...last.souvenir, ...builtinSouvenirs[1] } });
  assert.deepEqual(loaded.recent.slice(-preserved.length).map(entry => entry.souvenir), preserved);
  for (const [index, souvenir] of preserved.entries()) {
    assert.deepEqual(loaded.souvenirs[`preserved-${index}`], souvenir);
  }
  assert.equal(loaded.souvenirs['legacy-count-only'], 4);
  assert.deepEqual(loaded.customSports, customSports);
  assert.deepEqual(await readdir(join(directory, 'fish-x')), ['state.json']);
  const sentinel = new Date('2000-01-01T00:00:00Z');
  await utimes(stateFile, sentinel, sentinel);
  const before = await stat(stateFile);
  const contents = await readFile(stateFile, 'utf8');
  assert.deepEqual(await loadState(directory), loaded);
  assert.deepEqual(await loadRecent(directory), loaded.recent);
  assert.equal(await readFile(stateFile, 'utf8'), contents);
  assert.equal((await stat(stateFile)).mtimeMs, before.mtimeMs, 'healing must only write once');
});

for (const lastSouvenir of [healthySouvenir, customSouvenir]) {
  await withStateFixture(async ({ directory, stateFile }) => {
    const preserved = [healthySouvenir, customSouvenir, unknownSouvenir, builtinSouvenirs[0]];
    const fixture = {
      schemaVersion: 3,
      recent: preserved.map(souvenir => ({ id: 'sport', at: '2026-12-01T12:00:00Z', souvenir })),
      last: { souvenir: lastSouvenir },
      souvenirs: Object.fromEntries(preserved.map(souvenir => [souvenir.id, souvenir])),
    };
    const contents = JSON.stringify(fixture);
    await writeFile(stateFile, contents);
    const sentinel = new Date('2000-01-01T00:00:00Z');
    await utimes(stateFile, sentinel, sentinel);
    const before = await stat(stateFile);
    const loaded = await loadState(directory);
    assert.deepEqual(loaded.recent.map(entry => entry.souvenir), preserved);
    assert.deepEqual(loaded.last, fixture.last);
    assert.deepEqual(loaded.souvenirs, fixture.souvenirs);
    assert.equal(await readFile(stateFile, 'utf8'), contents, 'healthy and unknown souvenirs must not trigger writes');
    assert.equal((await stat(stateFile)).mtimeMs, before.mtimeMs);
  });
}

await withStateFixture(async ({ directory, stateFile }) => {
  await writeFile(stateFile, JSON.stringify({
    schemaVersion: 3, recent: [], last: { souvenir: { id: builtinSouvenirs[0].id, name: '??' } },
  }));
  const loaded = await loadState(directory);
  assert.deepEqual(loaded.last.souvenir, builtinSouvenirs[0]);
  assert.deepEqual(JSON.parse(await readFile(stateFile, 'utf8')), loaded);
});

await withStateFixture(async ({ directory, stateFile }) => {
  await writeFile(stateFile, JSON.stringify({
    schemaVersion: 3, recent: [], souvenirs: { [builtinSouvenirs[0].id]: { id: builtinSouvenirs[0].id, desc: '\uFFFD' } },
  }));
  const loaded = await loadState(directory);
  assert.deepEqual(loaded.souvenirs[builtinSouvenirs[0].id], builtinSouvenirs[0]);
  assert.deepEqual(JSON.parse(await readFile(stateFile, 'utf8')), loaded);
});

for (const loadFirst of [true, false]) {
  await withStateFixture(async ({ directory, stateFile }) => {
    await writeFile(stateFile, JSON.stringify({
      schemaVersion: 3,
      recent: [{ id: 'legacy', at: '2026-12-01T12:00:00Z', souvenir: { id: builtinSouvenirs[0].id, name: '??' } }],
    }));
    const actions = [() => loadState(directory), () => recordPlay(directory, 'new-play', '新记录')];
    if (!loadFirst) actions.reverse();
    await Promise.all(actions.map(action => action()));
    const persisted = JSON.parse(await readFile(stateFile, 'utf8'));
    assert.deepEqual(persisted.recent[0].souvenir, builtinSouvenirs[0]);
    assert.deepEqual(persisted.recent.map(entry => entry.id), ['legacy', 'new-play']);
    assert.equal(persisted.profile.totalPlays, 1, 'healing must not overwrite concurrent plays');
  });
}

await withStateFixture(async ({ directory, stateFile }) => {
  const recent = [
    { id: 'surfing', at: new Date(2026, 10, 30, 23, 59).toISOString() },
    { id: 'surfing', at: new Date(2026, 11, 1, 0, 1).toISOString() },
    { id: 'surfing', at: new Date(2026, 11, 1, 23, 59).toISOString() },
    { id: 'surfing', at: 'invalid-date' },
  ];
  const contents = JSON.stringify({ schemaVersion: 3, recent, profile: { totalPlays: 300 } });
  await writeFile(stateFile, contents);
  const sentinel = new Date('2000-01-01T00:00:00Z');
  await utimes(stateFile, sentinel, sentinel);
  const before = await stat(stateFile);
  for (let index = 0; index < 2; index += 1) {
    const state = await loadState(directory);
    assert.deepEqual(state.dailyCounts, { '2026-11-30': 1, '2026-12-01': 2 });
    assert.equal(state.dailyCountsStart, '2026-11-30');
    assert.deepEqual(state.presets, []);
    assert.equal(state.profile.totalPlays, 300);
  }
  assert.equal(await readFile(stateFile, 'utf8'), contents);
  assert.equal((await stat(stateFile)).mtimeMs, before.mtimeMs);
  await recordPlay(directory, 'surfing', 'new', { at: new Date(2026, 11, 1, 23, 59).toISOString() });
  const persisted = JSON.parse(await readFile(stateFile, 'utf8'));
  assert.deepEqual(persisted.dailyCounts, { '2026-11-30': 1, '2026-12-01': 3 });
  assert.equal(persisted.dailyCountsStart, '2026-11-30');
  assert.deepEqual((await loadState(directory)).dailyCounts, persisted.dailyCounts);
  assert.deepEqual(await readdir(join(directory, 'fish-x')), ['state.json']);
});

await withStateFixture(async ({ directory, stateFile }) => {
  await writeFile(stateFile, JSON.stringify({ schemaVersion: 3, recent: [] }));
  assert.equal((await loadState(directory)).dailyCountsStart, null);
  const contents = await readFile(stateFile, 'utf8');
  await recordPlay(directory, 'surfing', 'preview', { dryRun: true });
  assert.equal(await readFile(stateFile, 'utf8'), contents);
  await Promise.all(Array.from({ length: 84 }, (_, index) => recordPlay(directory, 'surfing', `day-${index}`, {
    at: new Date(2026, 8, 1 + index, 0, 1).toISOString(),
  })));
  const state = await loadState(directory);
  assert.equal(state.recent.length, 50);
  assert.equal(Object.keys(state.dailyCounts).length, 84);
  assert.ok(Object.values(state.dailyCounts).every(count => count === 1));
  assert.equal(state.dailyCountsStart, '2026-09-01');
  await Promise.all(Array.from({ length: 8 }, () => recordPlay(directory, 'surfing', 'same-day', {
    at: new Date(2026, 8, 1, 23, 59).toISOString(),
  })));
  const persisted = JSON.parse(await readFile(stateFile, 'utf8'));
  assert.equal(persisted.dailyCounts['2026-09-01'], 9);
  assert.equal(Object.values(persisted.dailyCounts).reduce((sum, count) => sum + count, 0), 92);
  assert.equal(persisted.recent.length, 50);
});

await withStateFixture(async ({ directory, stateFile }) => {
  await writeFile(stateFile, JSON.stringify({
    schemaVersion: 3, recent: [{ id: 'surfing', at: new Date().toISOString() }],
    dailyCounts: { '2026-02-30': 3, '2026-12-01': 12, '2026-12-02': -1, '2026-12-03': '2' },
    dailyCountsStart: 'invalid',
  }));
  const state = await loadState(directory);
  assert.deepEqual(state.dailyCounts, { '2026-12-01': 12 });
  assert.equal(state.dailyCountsStart, '2026-12-01');
});

await withStateFixture(async ({ directory, stateFile }) => {
  const saved = await savePreset(directory, { name: '  晴空出发  ' });
  assert.match(saved[0].id, /^[a-z0-9-]+$/u);
  assert.deepEqual(saved[0], { id: saved[0].id, name: '晴空出发', weather: '', gear: '', packItemId: '' });
  await savePreset(directory, { id: saved[0].id, name: '星夜', weather: 'starry-twilight', gear: 'aurora-paint', packItemId: 'wind-goggles' });
  assert.equal((await loadState(directory)).presets.length, 1);
  const before = await readFile(stateFile, 'utf8');
  for (const value of [null, {}, { name: '' }, { name: '  ' }, { name: '风'.repeat(25) },
    { name: '风', id: '' }, { name: '风', id: 'invalid id' }, { name: '风', weather: 'rain' },
    { name: '风', gear: 'missing' }, { name: '风', packItemId: 'missing' }, { name: '风', weather: null }]) {
    await assert.rejects(savePreset(directory, value), TypeError);
  }
  assert.equal(await readFile(stateFile, 'utf8'), before);
  const results = await Promise.allSettled(Array.from({ length: 8 }, (_, index) => savePreset(directory, { id: `preset-${index}`, name: '风'.repeat(24) })));
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 5);
  assert.equal(results.filter(result => result.status === 'rejected').length, 3);
  assert.equal((await loadState(directory)).presets.length, 6);
  assert.equal((await savePreset(directory, { id: saved[0].id, name: '可更新满额预设' })).length, 6);
  const deleted = await deletePreset(directory, saved[0].id);
  assert.equal(deleted.length, 5);
  assert.deepEqual(await deletePreset(directory, saved[0].id), deleted);
  await assert.rejects(deletePreset(directory, ''), TypeError);
  const seeded = await loadState(directory);
  seeded.presets = [...deleted, deleted[0], { id: 'bad', name: ' ' },
    { id: 'extra', name: '新预设' }, { id: 'overflow', name: '超过六组' }];
  await writeFile(stateFile, JSON.stringify(seeded));
  const cleaned = (await loadState(directory)).presets;
  assert.equal(cleaned.length, 6);
  assert.equal(new Set(cleaned.map(item => item.id)).size, 6);
  assert.equal(cleaned.at(-1).id, 'extra');
});

{
  const location = { id: 'custom-coast', name: '海岸', region: '海湾', scenery: '蔚蓝海风' };
  const state = {
    customSports: [{ id: 'custom-one', name: '一号' }, { id: 'custom-two', name: '二号' }],
    customLocations: { 'custom-one': [location], 'custom-two': [location], surfing: [location] },
  };
  for (const options of [{}, { sportIds: undefined }, { sportIds: null }]) {
    const pack = exportSportPack(state, options);
    assert.deepEqual(pack.customSports, state.customSports);
    assert.deepEqual(pack.customLocations, state.customLocations);
  }
  const selected = exportSportPack(state, { sportIds: ['custom-one', 'surfing', 'custom-one', 'unknown'] });
  assert.deepEqual(selected.customSports, [state.customSports[0]]);
  assert.deepEqual(selected.customLocations, { 'custom-one': [location], surfing: [location] });
  const builtinOnly = exportSportPack(state, { sportIds: ['surfing'] });
  assert.deepEqual(builtinOnly.customSports, []);
  assert.deepEqual(builtinOnly.customLocations, { surfing: [location] });
  const empty = exportSportPack(state, { sportIds: [] });
  assert.deepEqual(empty.customSports, []);
  assert.deepEqual(empty.customLocations, {});
  selected.customSports[0].name = 'changed';
  selected.customLocations.surfing[0].name = 'changed';
  assert.equal(state.customSports[0].name, '一号');
  assert.equal(state.customLocations.surfing[0].name, '海岸');
  for (const sportIds of ['custom-one', {}, [12]]) assert.throws(() => exportSportPack(state, { sportIds }), TypeError);
}

console.log('state tests passed (including souvenir healing, daily counts, legacy backfill, presets and selected export)');
