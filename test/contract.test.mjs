import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fishxGo } from '../src/tools.js';

const sport = {
  id: 'climb',
  name: 'Climb',
  aliases: [],
  tag: 'outdoor',
  scene: 'wall',
  pose: 'climb',
  props: [],
  light: 'soft',
  captions: ['A', 'B', 'C'],
  safety: 'safe',
};
const root = await mkdtemp(join(tmpdir(), 'fishx-contract-test-'));
try {
  const env = {
    dataDir: root,
    config: { fishxDrawTool: '' },
    sports: [sport],
    pickCaption: () => 'A',
    buildPrompt: () => 'prompt',
  };
  const receipt = await fishxGo({ sport: 'climb', dryRun: true }, env);
  assert.deepEqual(Object.keys(receipt).sort(), ['caption', 'draw', 'dryRun', 'note', 'ok', 'sport', 'storyContext'].sort());
  assert.equal(receipt.draw, null);
  assert.deepEqual(Object.keys(receipt.storyContext).sort(), ['domain', 'domainLevel', 'gear', 'leveledUp', 'outcome', 'souvenir', 'sportCount', 'totalPlays', 'weather', 'dailyCompleted', 'streak', 'newAchievements', 'personality'].sort());
  assert.deepEqual(Object.keys(receipt.sport).sort(), ['id', 'name', 'tag'].sort());
  assert.equal(receipt.sport.id, sport.id);
  assert.equal('scene' in receipt, false);

  const missing = await fishxGo({ sport: 'unknown', dryRun: true }, env);
  assert.deepEqual(missing, { ok: false, error: '未找到该运动', available: ['climb'] });
  assert.deepEqual(await readdir(root), []);
} finally {
  await rm(root, { recursive: true, force: true });
}

console.log('contract tests passed');
