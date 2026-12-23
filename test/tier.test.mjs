// The engine's start tier (src/world3d/tier.js) for the phones people here carry: the graphics
// chip's name as Chrome on Android gives it, the memory it reports (4 for a 4 or 6 GB phone, 8 for
// 8 GB and up) and the tier Auto starts on.
import {test} from 'node:test';
import assert from 'node:assert/strict';

const PHONES = [
  // name, WebGL renderer, navigator.deviceMemory, cores, tier
  ['Redmi 9A / 10A (Helio G25)', 'PowerVR Rogue GE8320', 2, 8, 'low'],
  ['Realme C-series (Unisoc T612)', 'Mali-G57', 4, 8, 'low'],
  ['Redmi 12 / 13C (Helio G88)', 'Mali-G52 MC2', 4, 8, 'low'],
  ['Redmi Note 12 5G class (Dimensity 6100+)', 'ANGLE (ARM, Mali-G57 MC2, OpenGL ES 3.2)', 8, 8, 'low'],
  ['Redmi Note 13 4G (Snapdragon 685)', 'Adreno (TM) 610', 8, 8, 'low'],
  ['Redmi 12 5G / Poco M6 Pro (4 Gen 2)', 'Adreno (TM) 613', 4, 8, 'low'],
  ['Nord CE 3 Lite (Snapdragon 695)', 'ANGLE (Qualcomm, Adreno (TM) 619, OpenGL ES 3.2)', 8, 8, 'low'],
  ['Galaxy M31 / A51 (Exynos 9611)', 'Mali-G72 MP3', 8, 8, 'low'],
  ['Moto G54 (Dimensity 7020)', 'PowerVR B-Series BXM-8-256', 8, 8, 'low'],
  ['Galaxy A34 6 GB (Dimensity 1080)', 'Mali-G68 MC4', 4, 8, 'low'],            // 6 GB reports 4: low whatever the chip
  ['Galaxy A54 8 GB (Exynos 1380)', 'Mali-G68 MP5', 8, 8, 'medium'],
  ['Redmi Note 13 Pro+ (Dimensity 7200)', 'Mali-G610 MC4', 8, 8, 'medium'],
  ['Poco X6 Pro (Dimensity 8300)', 'Mali-G615 MC6', 8, 8, 'medium'],
  ['Nord 3 (Dimensity 9000)', 'Mali-G710 MC10', 8, 8, 'medium'],
  ['Redmi Note 13 Pro (7s Gen 2)', 'Adreno (TM) 710', 8, 8, 'medium'],
  ['Nord CE 4 (7 Gen 3)', 'Adreno (TM) 720', 8, 8, 'medium'],
  ['OnePlus 12 (8 Gen 3)', 'Adreno (TM) 750', 8, 8, 'medium'],
  ['OnePlus 13 (8 Elite)', 'Adreno (TM) 830', 8, 8, 'medium'],
  ['Galaxy S24 (Exynos 2400)', 'ANGLE (Samsung Xclipse 940) on Vulkan 1.3', 8, 8, 'medium'],
  ['Dimensity 9400 phone', 'Mali-G925-Immortalis MC12', 8, 8, 'medium'],
  ['iPhone (Safari: no memory figure)', 'Apple GPU', null, 4, 'medium'],
  ['Adreno 830 where the browser hides the memory', 'Adreno (TM) 830', null, 8, 'medium'],
];

test('Auto starts common phones on a tier their chip can hold', async () => {
  for (const [name, gpu, memory, cores, want] of PHONES) {
    const store = new Map([['campus-map.gl.v1', null]]);
    globalThis.screen = {width: 360, height: 800};
    Object.defineProperty(globalThis, 'navigator', {value: {userAgent: 'test ' + name, deviceMemory: memory ?? undefined, hardwareConcurrency: cores}, configurable: true});
    globalThis.matchMedia = () => ({matches: true});
    globalThis.localStorage = {getItem: (k) => (k === 'campus-map.gl.v1' ? JSON.stringify({key: ['test ' + name, 360, 800, memory, cores].join('|'), webgl: true, gpu, soft: false}) : store.get(k) ?? null), setItem() {}, removeItem() {}};
    const {detectDevice} = await import('campus-map-engine/src/world3d/tier.js');
    const d = detectDevice({refresh: true});
    assert.equal(d.gpu, gpu, name);
    assert.equal(d.tier, want, `${name}: ${d.tier} (${d.reasons.join(', ')})`);
    assert.equal(d.weak, false, name);
  }
});
