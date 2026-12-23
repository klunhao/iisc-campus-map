// The engine's frame pacing and dynamic pixel ratio (src/world3d/pace.js), played against model
// devices: a screen that refreshes at `hz`, a processor that needs cpu(t) ms a frame and a graphics
// chip that needs gpu(t) ms a frame at pixel ratio 1 (times the pixel ratio squared). `strict`: a
// frame late for a refresh waits for the next one; else frames queue one deep and the rate is the
// slower of the two. PACE_TABLE=1 prints what each device ended up with.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createPacer} from 'campus-map-engine/src/world3d/pace.js';

export function play(ctl, dev, secs, {dpr = 1, floor = 0.8, cap = 1.5, keen = true, walking = true} = {}) {
  const P = 1000 / dev.hz, frames = [], changes = [];
  let cpuFree = 0, gpuFree = 0, lastDraw = null, locked = 0, rnd = 7;
  const jitter = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647 - 0.5) * 0.6;
  for (let k = 0; k * P < secs * 1000; k++) {
    const T = k * P;
    if (T < cpuFree - 0.01 || (dev.strict ? gpuFree > T + 0.01 : gpuFree - T > P)) continue;   // no callback this refresh
    if (!ctl.due(T + jitter(), 0)) continue;
    const t = T / 1000, spike = (dev.spikes || []).find((s) => Math.abs(s.at - t) < P / 2000)?.ms || 0;
    const cpu = dev.cpu(t) + spike;
    cpuFree = T + cpu; gpuFree = Math.max(gpuFree, cpuFree) + dev.gpu(t) * dpr * dpr;
    if (lastDraw != null) {
      const ms = T - lastDraw; frames.push({t, ms, dpr});
      if (ctl.locked) locked += ms;
      const to = ctl.counted ? ctl.drawn(T, ms, {dpr, floor, cap, keen, walking: typeof walking === 'function' ? walking(t) : walking}) : 0;
      if (to) { dpr = to; changes.push([Math.round(t), to]); cpuFree += 25; }       // new buffers: a hitch
    }
    lastDraw = T;
  }
  // the outcome: over the whole run, and over its last fifth (where it settled)
  const tail = frames.filter((f) => f.t > secs * 0.8), mean = (a, k) => a.reduce((s, f) => s + f[k], 0) / Math.max(1, a.length);
  const ms = tail.map((f) => f.ms).sort((a, b) => a - b), med = ms[ms.length >> 1];
  return {
    fps: Math.round(1000 / mean(tail, 'ms')), dpr: Math.round(mean(tail, 'dpr') * 100) / 100, changes: changes.length,
    lateChanges: changes.filter(([t]) => t > secs * 0.3).length, locked: Math.round(locked / (secs * 10)),          // % of the time
    uneven: Math.round(100 * tail.filter((f) => Math.abs(f.ms - med) > P * 0.5).length / Math.max(1, tail.length)),   // % of frames off the pace
    log: changes,
  };
}
const c = (v) => () => v;
export const devices = {
  // a phone that holds 60 with room to spare
  quick: {hz: 60, cpu: c(4), gpu: c(5)},
  // holds 60 at pixel ratio 1.25, not at 1.375 (about 45 a second at the cap)
  'mid 45': {hz: 60, cpu: c(4), gpu: c(9.8)},
  'mid 45, strict': {hz: 60, cpu: c(3), gpu: c(8.2), strict: true},
  // about 35 a second at the cap: 60 only near pixel ratio 1
  'slow 35': {hz: 60, cpu: c(4), gpu: c(12.7)},
  // 25 a second even at the floor
  'weak 25': {hz: 60, cpu: c(6), gpu: c(60)},
  // the processor is the limit (35 a second whatever the pixels)
  'cpu 35': {hz: 60, cpu: c(28), gpu: c(3)},
  // quick, with a 300 ms hitch every 20 s and a second of them at 30 s
  spiky: {hz: 60, cpu: c(4), gpu: c(5), spikes: [...Array.from({length: 30}, (_, i) => ({at: 20 * (i + 1) + 0.5, ms: 300})), ...Array.from({length: 5}, (_, i) => ({at: 30 + i * 0.2, ms: 150}))]},
  // quick for a minute, then the phone warms up and the chip slows to half over the next minute
  warming: {hz: 60, cpu: c(4), gpu: (t) => 5 * (1 + Math.min(1, Math.max(0, (t - 60) / 60)))},
  // slow at the start (the processor busy), quick from 60 s on
  'cpu, then free': {hz: 60, cpu: (t) => (t < 60 ? 21 : 6), gpu: c(3)},
  '90 Hz': {hz: 90, cpu: c(4), gpu: c(5)},
  '90 Hz, slow 35': {hz: 90, cpu: c(4), gpu: c(12.7)},
  '120 Hz': {hz: 120, cpu: c(4), gpu: c(5)},
  '144 Hz': {hz: 144, cpu: c(3), gpu: c(3)},
};
const run = (name, secs = 600, o) => play(createPacer(), devices[name], secs, o);

test('a quick phone reaches the cap and stays there at 60', () => {
  const r = run('quick');
  assert.equal(r.fps, 60); assert.equal(r.dpr, 1.5); assert.equal(r.locked, 0);
  assert.ok(r.changes <= 4 && r.lateChanges === 0, JSON.stringify(r));
});
test('a phone that holds 60 only below the cap settles there, and tries higher less and less often', () => {
  for (const name of ['mid 45', 'mid 45, strict', 'slow 35']) {
    const r = run(name);
    assert.ok(r.fps >= 57, name + ' ' + JSON.stringify(r));
    assert.ok(r.dpr >= (name === 'slow 35' ? 1 : 1.2) && r.dpr < 1.4, name + ' ' + JSON.stringify(r));
    assert.ok(r.lateChanges <= 8 && r.uneven <= 3, name + ' ' + JSON.stringify(r));    // (it was a step up and down every minute)
  }
});
test('too weak for 60 at the floor: the floor, and an even 30 at street level', () => {
  const r = run('weak 25');
  assert.equal(r.dpr, 0.8); assert.ok(r.locked > 85 && r.fps >= 24, JSON.stringify(r));
  const map = run('weak 25', 600, {walking: false});
  assert.equal(map.locked, 0); assert.equal(map.dpr, 0.8);
});
test('the processor is the limit: the pixels come back, and street level locks to 30', () => {
  const r = run('cpu 35');
  assert.ok(r.dpr >= 1 && r.locked > 85 && r.fps === 30 && r.uneven <= 3, JSON.stringify(r));
  assert.ok(r.changes <= 6, JSON.stringify(r));
});
test('the lock lets go when the device can hold the full pace again', () => {
  const r = run('cpu, then free');
  assert.equal(r.fps, 60); assert.ok(r.locked > 3 && r.locked < 25, JSON.stringify(r));
});
test('hitches do not cost pixels', () => {
  const r = run('spiky');
  assert.equal(r.dpr, 1.5); assert.ok(r.changes <= 5, JSON.stringify(r));
});
test('a phone that warms up gives pixels back, in few steps', () => {
  const r = run('warming');
  assert.ok(r.fps >= 57 && r.dpr >= 1 && r.dpr <= 1.3 && r.changes <= 16, JSON.stringify(r));
});
test('fast screens: 45 on 90 Hz, 60 on 120 Hz, 72 on 144 Hz, and the pixels still go up', () => {
  for (const [name, fps] of [['90 Hz', 45], ['120 Hz', 60], ['144 Hz', 72]]) {
    const r = run(name);
    assert.equal(r.fps, fps, name); assert.equal(r.dpr, 1.5, name); assert.equal(r.locked, 0, name); assert.ok(r.uneven <= 2, name + ' ' + JSON.stringify(r));
  }
  const r = run('90 Hz, slow 35');
  assert.ok(r.fps === 45 && r.dpr > 1.2 && r.locked === 0, JSON.stringify(r));
});
test('the desk (sharp before smooth) keeps its pixels at 40 a second', () => {
  const r = play(createPacer(), devices['mid 45'], 300, {dpr: 2, floor: 1, cap: 2, keen: false, walking: false});
  assert.equal(r.dpr, 2); assert.equal(r.changes, 0);
});

if (process.env.PACE_TABLE) for (const name of Object.keys(devices)) { const r = run(name); console.log(name.padEnd(16), JSON.stringify({...r, log: undefined}), r.log.slice(0, 14).map(([t, d]) => t + 's ' + d).join(', ')); }
