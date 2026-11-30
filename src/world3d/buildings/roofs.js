// Roofs for the buildings module (owner: buildings): Mangalore-tile pitched roofs, flat
// terraces with parapets, fascias and a soft shadow along the parapet, and rooftop clutter
// that differs by generation (stair heads, lift rooms, overhead tanks, rows of plastic tanks,
// solar arrays where OSM tags them). No AC units: from above they were specks of dirt.

import { offsetRing, inside, distToRings, toWorld } from './geom.js';

const PITCH = Math.tan((29 * Math.PI) / 180);
export const roofRise = (w) => Math.min((w / 2 + 0.55) * PITCH, 5.2);

// Hipped or gabled tile roof over a rectangle given in an (ax, ay) frame. Returns the ridge height.
export function pitchedRoof(W, ax, ay, s0, t0, s1, t1, eave, gable, roofCol, fasciaCol, wallCol) {
  let fx = ax, fy = ay, a0 = s0, a1 = s1, b0 = t0, b1 = t1;
  if (t1 - t0 > s1 - s0) { fx = -ay; fy = ax; a0 = t0; a1 = t1; b0 = -s1; b1 = -s0; } // long axis first
  const cs = (a0 + a1) / 2, ct = (b0 + b1) / 2; const cx = fx * cs - fy * ct, cy = fy * cs + fx * ct;
  const o = 0.55, a = (a1 - a0) / 2 + o, b = (b1 - b0) / 2 + o, th = 0.24;
  const r = Math.min(b * PITCH, 5.2);
  const e = gable ? a : Math.max(0, a - b);
  const pt = (s, t, h) => [cx + fx * s - fy * t, h, cy + fy * s + fx * t];
  const h0 = eave, h1 = eave + th, h2 = eave + th + r;
  const c = [[-a, -b], [a, -b], [a, b], [-a, b]];
  const cur = W.cur;
  // underside + fascia board
  W.mode(0); W.col(fasciaCol);
  W.quad(pt(-a, -b, h0), pt(a, -b, h0), pt(a, b, h0), pt(-a, b, h0), [0, -1, 0]);
  for (let i = 0; i < 4; i++) {
    const p = c[i], q = c[(i + 1) % 4]; const m = pt((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0); const hint = [m[0] - cx, 0, m[2] - cy];
    W.quad(pt(p[0], p[1], h0), pt(q[0], q[1], h0), pt(q[0], q[1], h1), pt(p[0], p[1], h1), hint);
    W.line(pt(p[0], p[1], h1), pt(q[0], q[1], h1));
  }
  // slopes (tile rows in the shader: v = distance up the slope, H = slope length)
  W.col(roofCol); W.mode(-1);
  const sl = Math.hypot(b, r), up = [0, 1, 0];
  cur.len = 1; cur.H = sl;
  W.quad(pt(-a, -b, h1), pt(a, -b, h1), pt(e, 0, h2), pt(-e, 0, h2), up, [-a, 0], [a, 0], [e, sl], [-e, sl]);
  W.quad(pt(a, b, h1), pt(-a, b, h1), pt(-e, 0, h2), pt(e, 0, h2), up, [a, 0], [-a, 0], [-e, sl], [e, sl]);
  W.line(pt(-e, 0, h2), pt(e, 0, h2));
  if (!gable) {
    const sh = Math.hypot(a - e, r); cur.H = sh;
    W.tri(pt(a, -b, h1), pt(a, b, h1), pt(e, 0, h2), up, [-b, 0], [b, 0], [0, sh]);
    W.tri(pt(-a, b, h1), pt(-a, -b, h1), pt(-e, 0, h2), up, [b, 0], [-b, 0], [0, sh]);
    for (const [s, t] of c) W.line(pt(s, t, h1), pt(Math.sign(s) * e, 0, h2));
  } else {
    // gable end walls on the wall plane, and the barge boards closing the overhang
    W.mode(0); W.col(wallCol);
    const w = b - o, aw = a - o, top = h1 + r * (w / b);
    for (const s of [aw, -aw]) {
      W.tri(pt(s, -w, h0), pt(s, w, h0), pt(s, 0, top), [fx * s, 0, fy * s]);
      W.line(pt(s < 0 ? -a : a, -b, h1), pt(s < 0 ? -a : a, 0, h2)); W.line(pt(s < 0 ? -a : a, b, h1), pt(s < 0 ? -a : a, 0, h2));
    }
    W.col(fasciaCol);
    W.quad(pt(-a, -b, h1), pt(a, -b, h1), pt(a, 0, h2), pt(-a, 0, h2), [0, -1, 0]);
    W.quad(pt(a, b, h1), pt(-a, b, h1), pt(-a, 0, h2), pt(a, 0, h2), [0, -1, 0]);
  }
  W.mode(0); cur.len = 0; cur.H = 0;
  return h2;
}

// Flat roof: parapet (flush, or an overhanging coloured fascia), coping, the parapet's inner
// face, a soft shadow band inside it and the terrace. Returns what the clutter needs.
//   o = { ring, holes, H, par, overhang, frame, ao, cols: { fascia, soffit, coping, inner, terrace, ao } }
export function flatRoof(W, o) {
  const { ring, holes, H, par, frame } = o, c = o.cols;
  const floorH = H + 0.14, pt = H + par;
  const res = { floorH, top: pt, ring: null, holes: [] };
  let edge = ring;
  const fasciaOf = (r) => {
    const f = o.overhang > 0 ? offsetRing(r, -o.overhang) : null;
    if (!f) return r;
    W.mode(0); W.col(c.fascia); W.walls(f, H - 0.34, pt, 0, 0);
    W.col(c.soffit); W.band(r, f, H - 0.34, false);
    W.ringLines(f, H - 0.34);
    return f;
  };
  edge = fasciaOf(ring);
  const inner = offsetRing(ring, 0.32);
  if (!inner) {                                         // too slim for a parapet: a plain slab top
    W.mode(-2); W.col(c.terrace); W.cap(edge, holes, pt, true, frame); W.mode(0);
    W.ringLines(edge, pt);
    res.ring = edge; res.holes = holes; res.floorH = pt;
    return res;
  }
  W.mode(0); W.col(c.coping); W.band(edge, inner, pt, true);
  W.col(c.inner); W.walls(inner, floorH, pt, 0, 0, true);
  W.ringLines(edge, pt); W.ringLines(inner, pt);
  const capHoles = [];
  for (const h of holes) {
    const he = fasciaOf(h);
    const hi = offsetRing(h, 0.32);
    if (!hi) { capHoles.push([h, false]); continue; }
    W.mode(0); W.col(c.coping); W.band(he, hi, pt, true);
    W.col(c.inner); W.walls(hi, floorH, pt, 0, 0, true);
    W.ringLines(hi, pt); W.ringLines(he, pt);
    capHoles.push([hi, true]);
  }
  // terrace, with a shadow band that fades out from the foot of the parapet
  W.mode(-2);
  const ao = o.ao ?? 1.5;
  let tRing = inner; const tHoles = [];
  // the band shrinks where a narrow wing or a short return would fold a wide one over itself
  const shrink = (r) => { for (const d of [ao, ao * 0.6, ao * 0.35]) { const x = d > 0.2 ? offsetRing(r, d) : null; if (x) return x; } return null; };
  const i2 = shrink(inner);
  if (i2) { W.band(inner, i2, floorH, true, c.ao, c.terrace, frame); tRing = i2; }
  for (const [hr, par2] of capHoles) {
    const h2 = par2 ? shrink(hr) : null;
    if (h2) { W.band(hr, h2, floorH, true, c.ao, c.terrace, frame); tHoles.push(h2); } else tHoles.push(hr);
  }
  W.col(c.terrace); W.cap(tRing, tHoles, floorH, true, frame);
  W.mode(0);
  res.ring = inner; res.holes = capHoles.map(x => x[0]);
  return res;
}

// Rooftop clutter on a terrace. o = { ring, holes, floorH, obb, area, gen, facade, levels, rand,
// low, cols: { wall, wallLight, coping, ohTank, tankDark, tankLight, tankBlue, ac, solar, solarFrame, terrace } }
// Returns the highest point.
export function rooftop(W, o) {
  const { rand, obb, ring, holes, floorH } = o, c = o.cols;
  const oL = obb.s1 - obb.s0, oW = obb.t1 - obb.t0;
  const used = [];                                       // [x, y, radius]
  let top = floorH;
  const free = (p, r) => used.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) >= r + q[2] + 0.5);
  const place = (clear, r, margin = 0.1) => {
    for (let k = 0; k < 40; k++) {
      const s = obb.s0 + (margin + (1 - 2 * margin) * rand()) * oL, t = obb.t0 + (margin + (1 - 2 * margin) * rand()) * oW;
      const p = toWorld(s, t, obb);
      if (!inside(p, ring, holes) || distToRings(p, ring, holes) < clear || !free(p, r)) continue;
      used.push([p[0], p[1], r]); return p;
    }
    return null;
  };
  const { ax, ay } = obb;
  const modern = o.gen === 'modern', mid = o.gen === 'midcentury';
  if (o.area < 160 || o.levels < 1) return top;

  // 1. stair heads ("mumty"), lift rooms on new blocks; some old ones carry the RCC water tank
  const nHeads = o.area < 500 ? (o.levels >= 2 && rand() < 0.6 ? 1 : 0) : o.area < 2200 ? 1 : o.area < 5000 ? 2 : 3;
  for (let k = 0; k < nHeads + (modern && o.area > 900 ? 1 : 0); k++) {
    const hs = 1.9 + rand() * 0.8, ht = 1.5 + rand() * 0.5, hgt = modern ? 3.3 + rand() * 0.6 : 2.6;
    const p = place(Math.max(hs, ht) + 0.4, Math.hypot(hs, ht)); if (!p) break;
    W.box(p[0], p[1], ax, ay, hs, ht, floorH, floorH + hgt, c.wallLight, null);
    W.box(p[0], p[1], ax, ay, hs + 0.12, ht + 0.12, floorH + hgt, floorH + hgt + 0.18, c.coping, c.coping);
    let h = floorH + hgt + 0.18;
    if (mid && rand() < 0.45) {
      W.box(p[0], p[1], ax, ay, hs + 0.25, ht + 0.15, h, h + 1.5, c.ohTank, c.coping);
      h += 1.5;
    }
    top = Math.max(top, h);
  }
  // 2. rows of plastic water tanks on a low plinth (black ones most of all); not on the low
  //    tier (dark specks from afar: noise, not information)
  const nGroups = o.low ? 0 : modern && rand() < 0.5 ? 0 : Math.min(3, 1 + Math.floor(o.area / 1700));
  for (let g = 0; g < nGroups; g++) {
    const n = 1 + Math.floor(rand() * (o.area > 900 ? 4 : 2));
    const r = 0.75 + rand() * 0.15, sp = r * 2 + 0.45;
    const p = place(n * sp * 0.5 + 0.6, n * sp * 0.5 + 0.3, 0.14); if (!p) break;
    const roll = rand(), tc = roll < 0.62 ? c.tankDark : roll < 0.84 ? c.tankLight : c.tankBlue;
    const hs = (n * sp) / 2 + 0.15;
    W.box(p[0], p[1], ax, ay, hs, r + 0.25, floorH, floorH + 0.4, c.coping, c.coping, false);
    for (let i = 0; i < n; i++) {
      const s = -((n - 1) * sp) / 2 + i * sp;
      const q = [p[0] + ax * s, p[1] + ay * s];
      const hh = 1.25 + rand() * 0.35;
      W.cylinder(q[0], q[1], r, floorH + 0.4, floorH + 0.4 + hh, tc, tc.clone().lerp(c.coping, 0.28), o.low ? 6 : 10, !o.low);
      if (!o.low) W.cylinder(q[0], q[1], r * 0.32, floorH + 0.4 + hh, floorH + 0.52 + hh, tc, tc, 6, false);
      top = Math.max(top, floorH + 0.52 + hh);
    }
  }
  // 3. solar arrays on the big modern roofs and some older ones: rows tilted to the south
  //    (not on the low tier)
  if (o.solar && !o.low) top = Math.max(top, solarRows(W, o, used));
  return top;
}

// Panel rows across the terrace: along the frame axis that runs nearest east-west, so each row
// tilts to face south. Rows are cut where they would leave the terrace or hit other clutter.
function solarRows(W, o, used) {
  const { obb, ring, holes, floorH, rand } = o, c = o.cols;
  const alongS = Math.abs(obb.ax) >= Math.abs(obb.ay);
  // unit vectors: d along the row, n across it pointing north
  let dx = alongS ? obb.ax : -obb.ay, dy = alongS ? obb.ay : obb.ax;
  let nx = -dy, ny = dx; if (ny < 0) { nx = -nx; ny = -ny; }
  const pts = ring;
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const p of pts) { const a = p[0] * dx + p[1] * dy, b = p[0] * nx + p[1] * ny; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const depth = 1.9, pitch = 3.3, step = 1.2, clear = 1.1;
  const fits = (a, b) => {
    for (const [ea, eb] of [[0, 0], [-step / 2, -depth / 2], [step / 2, -depth / 2], [-step / 2, depth / 2], [step / 2, depth / 2]]) {
      const p = [dx * (a + ea) + nx * (b + eb), dy * (a + ea) + ny * (b + eb)];
      if (!inside(p, ring, holes) || distToRings(p, ring, holes) < clear) return false;
      if (used.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < q[2] + 0.6)) return false;
    }
    return true;
  };
  let top = floorH, rows = 0;
  const maxRows = o.low ? 6 : 14;
  const lo = floorH + 0.35, hi = floorH + 1.0;
  for (let b = b0 + 2.2; b < b1 - 1.6 && rows < maxRows; b += pitch) {
    let start = null;
    const flush = (aEnd) => {
      if (start == null || aEnd - start < 2.4) { start = null; return; }
      row(start, aEnd, b); rows++; start = null;
    };
    for (let a = a0 + 1.2; a <= a1 - 0.6; a += step) {
      if (fits(a, b)) { if (start == null) start = a - step / 2; }
      else flush(a - step / 2);
    }
    flush(a1 - 0.6);
  }
  function row(aS, aE, b) {
    // corners: south edge low, north edge high
    const P = (a, bb, h) => [dx * a + nx * bb, h, dy * a + ny * bb];
    const s0 = P(aS, b - depth / 2, lo), s1 = P(aE, b - depth / 2, lo), n1 = P(aE, b + depth / 2, hi), n0 = P(aS, b + depth / 2, hi);
    const up = [-nx * 0.3, 1, -ny * 0.3];
    W.mode(-3); W.col(c.solar);
    const dep = Math.hypot(depth, hi - lo);
    W.quad(s0, s1, n1, n0, up, [0, 0], [aE - aS, 0], [aE - aS, dep], [0, dep]);
    W.mode(0); W.col(c.solarFrame);
    // back and sides down to the terrace
    const b0p = P(aS, b + depth / 2, floorH), b1p = P(aE, b + depth / 2, floorH);
    W.quad(n0, n1, b1p, b0p, [nx, 0, ny]);
    const f0 = P(aS, b - depth / 2, floorH), f1 = P(aE, b - depth / 2, floorH);
    W.quad(s0, s1, f1, f0, [-nx, 0, -ny]);
    W.quad(s0, n0, b0p, f0, [-dx, 0, -dy]); W.quad(s1, n1, b1p, f1, [dx, 0, dy]);
    W.line(s0, s1); W.line(n0, n1);
    top = Math.max(top, hi);
    used.push([dx * (aS + aE) / 2 + nx * b, dy * (aS + aE) / 2 + ny * b, 0.1]);
  }
  return top;
}
