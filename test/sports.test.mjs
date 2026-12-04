import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const expectedIds = ['skydiving','wingsuit','bungee','surfing','downhill-ski','free-climbing','skate-halfpipe','ice-climbing','cave-diving','mtb-downhill','cliff-diving','paragliding','hang-gliding','kitesurfing','whitewater-kayaking','snowboarding','via-ferrata','bmx-freestyle'];
const sports = JSON.parse(await readFile(new URL('../src/data/sports.json', import.meta.url), 'utf8'));

test('sports data contains exactly the eighteen required unique entries', () => {
  assert.equal(sports.length, 18);
  assert.deepEqual(sports.map(({ id }) => id), expectedIds);
  assert.equal(new Set(sports.map(({ id }) => id)).size, sports.length);
});

test('each sport has complete fields and three to five captions', () => {
  const fields = ['id','name','aliases','tag','scene','pose','props','light','captions','safety'];
  for (const sport of sports) {
    for (const field of fields) assert.ok(Object.hasOwn(sport, field), `${sport.id}: missing ${field}`);
    assert.ok(sport.name.length > 0);
    assert.ok(sport.aliases.length >= 2);
    assert.ok(sport.aliases.every((alias) => /[\u4e00-\u9fff]/u.test(alias) || sport.id === 'bmx-freestyle' && alias === 'BMX'));
    assert.ok(sport.captions.length >= 3 && sport.captions.length <= 5);
    assert.ok(sport.captions.every((caption) => caption.length > 0));
  }
});

test('each sport belongs to a valid progression domain and has two unique souvenirs', () => {
  const domains = new Set(['air', 'water', 'snow', 'rock', 'park']);
  for (const sport of sports) {
    assert.ok(domains.has(sport.domain), `${sport.id}: invalid domain`);
    assert.equal(sport.souvenirs.length, 2, `${sport.id}: expected two souvenirs`);
    assert.equal(new Set(sport.souvenirs.map(item => item.id)).size, 2);
    for (const souvenir of sport.souvenirs) {
      assert.ok(souvenir.id && souvenir.name && souvenir.desc);
      assert.doesNotMatch(`${souvenir.name}${souvenir.desc}`, /\?\?|\ufffd/u, `${sport.id}/${souvenir.id}: mojibake`);
    }
  }
});

test('each built-in sport has three or four named, safe scenic locations', () => {
  for (const sport of sports) {
    assert.ok(sport.locations.length >= 3 && sport.locations.length <= 4, `${sport.id} location count`);
    assert.equal(new Set(sport.locations.map(location => location.id)).size, sport.locations.length);
    for (const location of sport.locations) {
      assert.match(location.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
      assert.ok(location.name && location.region && location.scenery);
      assert.ok(location.scenery.length <= 500);
      assert.ok(Number.isFinite(location.mapX) && location.mapX >= 0 && location.mapX <= 100, `${location.id}: invalid mapX`);
      assert.ok(Number.isFinite(location.mapY) && location.mapY >= 0 && location.mapY <= 100, `${location.id}: invalid mapY`);
      assert.equal(location.mapX, Math.round(location.mapX * 10) / 10);
      assert.equal(location.mapY, Math.round(location.mapY * 10) / 10);
    }
  }
  assert.equal(sports.reduce((sum, sport) => sum + sport.locations.length, 0), 54);
});
