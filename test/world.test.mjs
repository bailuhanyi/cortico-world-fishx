import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fishxGo, fishxList } from '../src/tools.js';
import { loadRecent } from '../src/state.js';

const sport = {
  id: 'badminton',
  name: 'Badminton',
  aliases: ['羽毛球'],
  tag: 'racket',
  scene: 'court',
  pose: 'serve',
  props: ['racket'],
  light: 'daylight',
  captions: ['A', 'B', 'C'],
  safety: 'safe',
};
const root = await mkdtemp(join(tmpdir(), 'fishx-world-test-'));
try {
  const env = {
    dataDir: root,
    config: { fishxDrawTool: '', fishxRef: '' },
    sports: [sport],
    pickCaption: () => 'A',
    buildPrompt: () => 'prompt',
  };
  const dry = await fishxGo({ sport: '羽毛球', dryRun: true }, env);
  assert.equal(dry.ok, true);
  assert.equal(dry.sport.id, 'badminton');
  assert.equal('draw' in dry, false);
  assert.equal('scene' in dry, false);
  assert.deepEqual(await loadRecent(root), []);

  const listed = await fishxList({ view: 'sport', id: 'badminton' }, env);
  assert.deepEqual(listed.sport, { ...sport, locations: [] });
  assert.deepEqual(await readdir(root), []);
} finally {
  await rm(root, { recursive: true, force: true });
}

console.log('world tests passed');
