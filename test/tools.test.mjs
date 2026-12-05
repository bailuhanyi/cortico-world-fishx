import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fishxGo, fishxList, resolveSports } from '../src/tools.js';
import { loadRecent, recordPlay } from '../src/state.js';
import { saveDrawConfig } from '../src/draw.js';

function makeSport(index) {
  return {
    id: `sport-${index}`,
    name: `Sport ${index}`,
    aliases: [`Alias ${index}`],
    tag: `tag-${index}`,
    scene: `scene-${index}`,
    pose: `pose-${index}`,
    props: [`prop-${index}`],
    light: `light-${index}`,
    captions: [`caption-${index}-a`, `caption-${index}-b`, `caption-${index}-c`],
    safety: 'safe',
  };
}

const sports = Array.from({ length: 18 }, (_, index) => makeSport(index + 1));
const helpers = {
  buildPrompt: (sport, options) => `${sport.id}:${options.ref ?? ''}:${options.style ?? ''}`,
  pickCaption: sport => sport.captions[0],
};
const root = await mkdtemp(join(tmpdir(), 'fishx-tools-test-'));
const env = { dataDir: root, sports, config: { fishxDrawTool: '', fishxNoRepeat: 3 }, ...helpers };
const originalRandom = Math.random;
try {
  const resolved = resolveSports({ fishxSports: '' }, sports);
  assert.equal(resolved.warning, null);
  assert.equal(resolved.sports, sports);

  const override = [makeSport(99)];
  const validOverride = resolveSports({ fishxSports: JSON.stringify(override) }, sports);
  assert.deepEqual(validOverride.sports, override);
  assert.equal(validOverride.warning, null);

  const invalidOverride = resolveSports({ fishxSports: '{bad json' }, sports);
  assert.equal(invalidOverride.sports, sports);
  assert.match(invalidOverride.warning, /回退到内置/);
  const warningReceipt = await fishxGo({ sport: 'sport-1', dryRun: true }, {
    ...env,
    sports: invalidOverride.sports,
  });
  assert.ok(warningReceipt.note.includes(invalidOverride.warning));

  const selectedById = await fishxGo({ sport: 'sport-1', dryRun: true }, env);
  assert.equal(selectedById.sport.id, 'sport-1');
  assert.equal(selectedById.caption, 'caption-1-a');
  assert.equal('scene' in selectedById, false);
  assert.equal(selectedById.draw, null);
  assert.ok(selectedById.note.includes('当前为纯文字模式'));
  assert.ok(selectedById.note.includes('回执不代表图已生成；无出图工具时只发 caption'));
  assert.equal(selectedById.dryRun, true);
  assert.deepEqual(await loadRecent(root), []);

  const selectedByAlias = await fishxGo({ sport: 'aLiAs 2', dryRun: true }, env);
  assert.equal(selectedByAlias.sport.id, 'sport-2');
  const selectedByName = await fishxGo({ sport: 'Sport 4', dryRun: true }, env);
  assert.equal(selectedByName.sport.id, 'sport-4');
  assert.equal((await fishxGo({ sport: 'missing', dryRun: true }, env)).error, '未找到该运动');

  await recordPlay(root, 'sport-1');
  await recordPlay(root, 'sport-2');
  Math.random = () => 0;
  const avoidsRecent = await fishxGo({}, { ...env, config: { fishxNoRepeat: 2, fishxDrawTool: '' } });
  assert.equal(avoidsRecent.sport.id, 'sport-3');

  const onlyRecent = [sports[0], sports[1]];
  const shuffledFallback = await fishxGo({}, {
    ...env,
    sports: onlyRecent,
    config: { fishxNoRepeat: 2, fishxDrawTool: '' },
  });
  assert.ok(onlyRecent.some(item => item.id === shuffledFallback.sport.id));
  assert.equal(shuffledFallback.ok, true);

  await saveDrawConfig(root, { mode: 'delegate' });
  const drawingWithoutRef = await fishxGo({ sport: 'sport-3', dryRun: true }, {
    ...env,
    config: { fishxDrawTool: 'custom_draw', fishxRef: '' },
  });
  assert.equal(drawingWithoutRef.draw.tool, 'custom_draw');
  assert.equal('characters' in drawingWithoutRef.draw, false);

  const drawing = await fishxGo({ sport: 'sport-3', dryRun: true }, {
    ...env,
    config: { fishxDrawTool: 'custom_draw', fishxRef: 'Character Ref', fishxStyle: 'ink', fishxSend: false },
  });
  assert.deepEqual(drawing.draw, {
    tool: 'custom_draw',
    send: false,
    prompt: 'sport-3:Character Ref:ink',
    outfits: ['专业运动服'],
    props: ['prop-3'],
    situation: `天气：${drawing.storyContext.weather.name}；检定结果：${({ great: '惊艳舒展', steady: '平稳从容', funny: '可爱小插曲但安全稳妥' })[drawing.storyContext.outcome]}`,
    characters: ['Character Ref'],
  });

  const all = await fishxList({}, env);
  assert.equal(all.sports.length, 18);
  assert.deepEqual(Object.keys(all.sports[0]), ['id', 'name', 'tag', 'aliases']);
  const one = await fishxList({ view: 'sport', id: 'sport-2' }, env);
  assert.deepEqual(one.sport, { ...sports[1], locations: [] });
  const historyTen = await fishxList({ view: 'history' }, env);
  assert.ok(historyTen.history.length <= 10);
  const beforeList = await readFile(join(root, 'fish-x', 'state.json'), 'utf8');
  const allHistory = await fishxList({ view: 'history', all: true }, env);
  assert.equal(allHistory.history.length, (await loadRecent(root)).length);
  assert.equal(await readFile(join(root, 'fish-x', 'state.json'), 'utf8'), beforeList);
  const album = await fishxList({ view: 'album' }, env);
  assert.equal(album.ok, true);
  assert.ok(album.profile && album.album && album.souvenirs && album.unlockedGear);
} finally {
  Math.random = originalRandom;
  await rm(root, { recursive: true, force: true });
}

console.log('tools tests passed');
