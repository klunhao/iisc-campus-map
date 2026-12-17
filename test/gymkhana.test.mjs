import test from 'node:test';
import assert from 'node:assert/strict';
import { enrich } from '../campuses/iisc/data.mjs';
import { GYM, gymkhanaInPlace } from '../campuses/iisc/landmarks/gymkhana.js';

function ground(offset) {
  const [x, y] = GYM.origin;
  return { id: GYM.cricket, ring: [[-65, 0], [0, 75], [65, 0], [0, -75]]
    .map(([dx, dy]) => [x + dx + offset, y + dy]) };
}

for (const [name, areas] of [['missing', []], ['moved', [ground(13)]], ['invalid', [{ id: GYM.cricket, ring: [] }]]]) {
  test(name + ' cricket ground leaves the source geometry intact', () => {
    const data = { areas: [...areas, { id: GYM.football, ring: [] }], roads: [{ id: 'w37930010', line: [[-512, -615]] }] };
    const before = structuredClone(data);
    const warnings = [];
    enrich(data, { warn: msg => warnings.push(msg) });
    assert.deepEqual(data, before);
    assert.equal(gymkhanaInPlace(data.areas), false);
    assert.equal(warnings.length, 1);
  });
}

test('a ground within 12 metres gets the model and stays visible', () => {
  const data = { areas: [ground(12)], roads: [] };
  enrich(data);
  assert.equal(data.areas[0].ring.length, 96);
  assert.ok(gymkhanaInPlace(data.areas));
});
