import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const definition = readFileSync(new URL('../src/definition.js', import.meta.url), 'utf8');
assert.equal(pkg.name, 'cortico-world-fishx');
assert.equal(pkg.version, '0.9.1');
assert.equal(pkg.cortico?.kind, 'world');
assert.equal(pkg.cortico?.api, 6);
assert.equal(pkg.cortico?.displayName, '青空极限运动');
assert.equal(pkg.cortico?.locales?.zh?.displayName, '青空极限运动');
assert.equal(pkg.cortico?.locales?.en?.displayName, 'Azure Sky Extreme Sports');
assert.equal(pkg.cortico?.icon, 'assets/icon.png');
assert.equal(pkg.cortico?.describe, 'describe.json');
assert.match(definition, /ID\s*=\s*'fishx'/u);
assert.match(definition, /LABEL\s*=\s*'青空极限运动'/u);
for (const name of ['fishx_go', 'fishx_list', 'fishx_attach_image']) assert.ok(definition.includes(name), `Missing ${name}`);
assert.doesNotMatch(pkg.description, /小地图|map-world|cortico-world-map/u);
console.log('[check-name] OK: package and world identity are fishx / 青空极限运动');
