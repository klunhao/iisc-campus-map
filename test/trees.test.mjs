import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pack } from 'campus-map-engine/src/pack.js';
import { treeRules, SPECIES } from 'campus-map-engine/src/world3d/nature/species.js';
import { placeNature } from 'campus-map-engine/src/world3d/nature/place.js';
import { packPlaced, unpackPlaced } from 'campus-map-engine/src/world3d/nature/place-pack.js';
import { makeGeometries } from 'campus-map-engine/src/world3d/nature/geom.js';

const load = name => JSON.parse(readFileSync(new URL('../campuses/iisc/' + name + '.json', import.meta.url)));
Object.assign(pack, { id: 'iisc', style: load('style'), config: load('config') });
const data = load('campus');
const rules = treeRules(data);

test('documented avenues match actual campus road names', () => {
  for (const [name, species] of Object.entries({
    Gulmohar: 'gulmoharAvenue', Tala: 'copperpodAvenue', Amra: 'hogPlum',
    Nilagiri: 'eucalyptus', Mandhara: 'bauhiniaAvenue', 'Silver Oak': 'silveroak',
  })) {
    const road = data.roads.find(r => r.name === name + ' Marg');
    assert.equal(rules.avenueOf(road.name), species);
  }
  assert.equal(rules.avenueOf('Mirinji Marg'), null);
});

test('stands respect the CSA frontage, area holes and explicit species', () => {
  const area = data.areas.find(a => a.id === 'w49320521');
  assert.ok(area);
  const { trees } = placeNature({ ...data, trees: [
    [515,-600], [514,-600,{ species: 'Delonix regia' }], [420,-612],
  ] });
  const mapped = trees.filter(t => t.src === 'osm');
  assert.deepEqual(mapped.slice(0, 2).map(t => t.sp), ['ashoka','gulmohar']);
  assert.notEqual(mapped[2].sp, 'ashoka');
  assert.ok(trees.some(t => t.sp === 'earleafAcacia'));
  const ring = [[0,0],[100,0],[100,100],[0,100]];
  const sample = { meta: {bbox:[0,0,100,100]}, boundary:[ring], areas:[{ ...area, ring, holes:[[[10,10],[10,90],[90,90],[90,10]]] }], trees:[[50,50]] };
  assert.notEqual(placeNature(sample).trees[0].sp, 'earleafAcacia');
});

test('measured height affects scale, empty cells stay clear and worker preserves canopy source', () => {
  const grow = metres => placeNature({ ...data, trees: [], canopy: {
    cell: 10, x0: -1000, yTop: 1000, w: 200, h: 200, px: new Uint8Array(40000).fill(metres),
  } });
  const small = grow(5), big = grow(16);
  assert.equal(grow(0).stats.canopy, 0);
  const row = result => result.trees.find(t => t.sp === 'gulmoharAvenue' && t.src === 'avenue');
  assert.ok(row(small).h < row(big).h);
  assert.ok(big.trees.some(t => t.sp === 'ashoka' && t.x > 473 && t.x < 569 && t.src === 'avenue'));
  assert.deepEqual(unpackPlaced(packPlaced(big).msg).trees, big.trees.map(t => ({ alt: false, ...t })));
});

test('tree models exist at every detail level and have finite geometry', () => {
  const models = makeGeometries();
  for (const key of new Set(Object.values(SPECIES).map(s => s.model))) {
    for (const level of ['near','mid','far','tiny']) {
      const geometry = models[level][key];
      assert.ok(geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(geometry.boundingSphere.radius > 0);
    }
  }
});
