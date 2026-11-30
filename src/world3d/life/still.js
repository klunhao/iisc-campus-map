// Life that stays put (owner: life): dogs dozing on the lawns, people standing about.
// Pure data. Everything is placed from data/campus.json through places.js, seeded.
import { inRing } from './graph.js';

/** n dogs on lawns, weighted to where people are (they live off the canteens). */
export function placeDogs(P, S, rand, n) {
  const dogs = [];
  const lawns = P.lawns.filter(l => l.area > 150).map(l => ({ ...l, w: Math.sqrt(l.area) * Math.pow(P.density(l.mid[0], l.mid[1]), 1.3) }));
  if (!lawns.length) return dogs;
  let tot = 0; const cum = lawns.map(l => (tot += l.w));
  const pickLawn = () => { const r = rand() * tot; return lawns[cum.findIndex(c => c >= r)] || lawns[0]; };
  const box = (r) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of r) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };
  const ok = (x, y, l) => inRing(l.ring, x, y) && !l.holes.some(h => inRing(h, x, y)) && S.standable(x, y, 1.0) && S.roadClear(x, y) > 1.6;
  // one dog (or a pair) per lawn, and well apart: a few here and there, never a pack
  const taken = new Set();
  for (let tries = 0; dogs.length < n && tries < n * 60; tries++) {
    const l = pickLawn(); if (taken.has(l.id) && taken.size < lawns.length) continue;
    const b = box(l.ring);
    const x = b[0] + rand() * (b[2] - b[0]), y = b[1] + rand() * (b[3] - b[1]);
    if (!ok(x, y, l) || dogs.some(d => Math.hypot(d.x - x, d.y - y) < 70)) continue;
    taken.add(l.id);
    dogs.push({ x, y, a: rand() * Math.PI * 2, size: 0.9 + rand() * 0.22, wake: rand() < 0.2 ? 0.6 : 0, seed: rand() * 10 });
    // street dogs often doze in pairs
    if (dogs.length < n && rand() < 0.35) {
      for (let k = 0; k < 8; k++) {
        const a = rand() * Math.PI * 2, r = 1.3 + rand() * 1.2, x2 = x + Math.cos(a) * r, y2 = y + Math.sin(a) * r;
        if (ok(x2, y2, l)) { dogs.push({ x: x2, y: y2, a: rand() * Math.PI * 2, size: 0.88 + rand() * 0.2, wake: 0, seed: rand() * 10 }); break; }
      }
    }
  }
  return dogs;
}

/**
 * People standing about (places.gatherings): chatting outside canteens and messes, looking
 * at the J.N. Tata statue, waiting at the bus stop, a guard at each gate.
 * -> [{ x, y, a (facing, radians campus: 0 = east, CCW), mode (1 chat, 2 look, 3 guard, 0 wait) }]
 */
export function placeGroups(P, S, rand) {
  const out = [];
  for (const g of P.gatherings) {
    let cx = g.x, cy = g.y;
    if (g.seek) { const c = P.clearSpot(g.x, g.y, rand); if (!c) continue; cx = c[0]; cy = c[1]; }
    else if (!S.standable(cx, cy, 0.4)) continue;
    if (g.kind === 'guard') {
      const [lx, ly] = g.lookAt || [cx + 1, cy];
      out.push({ x: cx, y: cy, a: Math.atan2(ly - cy, lx - cx), mode: 3, guard: true, group: out.length });
      continue;
    }
    const n = g.n, first = out.length;
    if (g.kind === 'chat') {
      const r = 0.42 + 0.13 * n, a0 = rand() * 6.283;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * 6.283 + (rand() - 0.5) * 0.5, rr = r * (0.85 + rand() * 0.3);
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (!S.standable(x, y, 0.3)) continue;
        out.push({ x, y, a: a + Math.PI + (rand() - 0.5) * 0.5, mode: rand() < 0.6 ? 1 : 0, group: first });
      }
    } else {
      // look / wait: a loose row facing what they look at
      const [lx, ly] = g.lookAt || [cx, cy + 1];
      const fa = Math.atan2(ly - cy, lx - cx), sx = -Math.sin(fa), sy = Math.cos(fa);
      for (let i = 0; i < n; i++) {
        const o = (i - (n - 1) / 2) * (0.75 + rand() * 0.35), b = (rand() - 0.5) * 0.8;
        const x = cx + sx * o + Math.cos(fa) * b, y = cy + sy * o + Math.sin(fa) * b;
        if (!S.standable(x, y, 0.3)) continue;
        const a = Math.atan2(ly - y, lx - x) + (rand() - 0.5) * 0.3;
        out.push({ x, y, a, mode: g.kind === 'look' ? (rand() < 0.5 ? 2 : 1) : 0, group: first });
      }
    }
  }
  return out;
}
