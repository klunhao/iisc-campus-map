// Where the street furniture stands (owner: props). Pure data in, plain arrays out: no
// three.js here, so it also runs in node. Everything is seeded: same campus on every load.
//
// Two kinds of placement, kept apart on purpose:
//   mapped   things OpenStreetMap has as a point (bench, waste_basket, bicycle_parking,
//            parking, motorcycle_parking, water_tower, fountain, shelter, post_box, atm,
//            flagpole, bus_stop, food) stand exactly on that point; only their facing is a
//            rule (towards the nearest path or road). Gates are where a way crosses the
//            compound wall, with the same opening ground.js cuts.
//   rule     lamps every ~35 m along the roads on alternating verges, benches where a
//            footway runs beside a lawn, bollards where a footpath meets a road, the cars
//            around a parking point, name boards on the verge in front of named buildings.
// Rule-placed things never stand in a building, on a carriageway or path, in water, on a
// pitch or inside a tree trunk (and a lamp never under a crown lower than its lantern, when
// opts.trees says how low each crown hangs); mapped things are left where the map says.
//
// opts: { quality, trees: [[x, y, crownRadius, crownUnderside?], ...] }
//
// Angles: `rot` is the direction of the thing's local +X axis, counter-clockwise from east,
// in campus metres (x east, y north). Its front (+Z) therefore faces rot - 90 degrees.

const VEHICLE = new Set(['service', 'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'living_street', 'trunk']);
const FOOT = new Set(['footway', 'cycleway', 'pedestrian', 'path', 'track', 'bridleway', 'steps', 'corridor']);
const LAWN = new Set(['garden', 'park', 'grass']);
const NO_GO = new Set(['water', 'fountain', 'pitch', 'construction', 'playground']);
const FOOD = new Set(['cafe', 'fast_food', 'restaurant', 'food_court', 'kiosk', 'ice_cream', 'juice']);

// Gate names from the official 2019 campus map index (nos. 169-179) and the Open Day 2026
// map, with the spot where the mapped road crosses the wall; used only where data/campus.json
// has no named gate poi within 45 m. Names as the data spells them (2026 names first). No. 178,
// the NIAS gate, is left out: it is outside the mapped boundary, on NIAS Road, and closed.
const OFFICIAL_GATES = [
  ['Main Gate', 18, -725], ['Security Gate', 229, -715], ['D Gate', -315, 375], ['Gymkhana Gate', -337, -554],
  ['JN Tata Auditorium Gate', 268, -733], ['KV Gate', -468, -246], ['Management Studies Gate', 491, -717],
  ['Mattikere Road Gate', -458, -247], ['Maramma Circle Gate', 368, -940], ['CVH Gate', 628, 739],
  ['Substation Gate', 747, -424],
];

const hyp = Math.hypot, TAU = Math.PI * 2;
const PIER_W = { main: 1.5, gate: 1.1, minor: 0.8 };      // pier widths, as assets.js PIER
const LAMP_TOP = 4.6;                                       // lamp height (assets.js LAMP) and a little
export function mulberry(a) {
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function pip(x, y, ring) {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
const lineLen = (l) => { let s = 0; for (let i = 1; i < l.length; i++) s += hyp(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
// the same corner rounding ground.js draws its ribbons with, so "off the road" means off the drawn road
function fillet(line, r) {
  const n = line.length; if (n < 3) return line;
  const out = [line[0]];
  for (let i = 1; i < n - 1; i++) {
    const a = line[i - 1], p = line[i], b = line[i + 1];
    const la = hyp(p[0] - a[0], p[1] - a[1]), lb = hyp(b[0] - p[0], b[1] - p[1]);
    if (la < 1e-3 || lb < 1e-3) continue;
    const ux = (p[0] - a[0]) / la, uy = (p[1] - a[1]) / la, vx = (b[0] - p[0]) / lb, vy = (b[1] - p[1]) / lb;
    const dot = ux * vx + uy * vy;
    if (dot > 0.985) { out.push(p); continue; }
    const d = Math.min(r, la * 0.45, lb * 0.45);
    const s = [p[0] - ux * d, p[1] - uy * d], e = [p[0] + vx * d, p[1] + vy * d];
    const steps = dot < 0.5 ? 5 : 3;
    for (let k = 0; k <= steps; k++) { const t = k / steps, m = 1 - t; out.push([m * m * s[0] + 2 * m * t * p[0] + t * t * e[0], m * m * s[1] + 2 * m * t * p[1] + t * t * e[1]]); }
  }
  out.push(line[n - 1]);
  return out;
}
// point and unit tangent at arc length s along a polyline (cum = running lengths)
function pointAt(line, cum, s) {
  const n = line.length; if (s <= 0) s = 0; const total = cum[n - 1]; if (s >= total) s = total;
  let i = 1; while (i < n - 1 && cum[i] < s) i++;
  const a = line[i - 1], b = line[i], l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, ux: (b[0] - a[0]) / l, uy: (b[1] - a[1]) / l };
}
const cumLen = (line) => { const c = [0]; for (let i = 1; i < line.length; i++) c.push(c[i - 1] + hyp(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); return c; };
// rot so that the front (+Z) faces direction (fx, fy)
const faceRot = (fx, fy) => Math.atan2(fy, fx) + Math.PI / 2;

// ---- spatial indexes -------------------------------------------------------------------------
class SegGrid {
  constructor(cell = 24) { this.c = cell; this.m = new Map(); this.items = []; }
  key(i, j) { return (i + 4096) * 8192 + (j + 4096); }
  add(ax, ay, bx, by, hw, ref) {
    const id = this.items.length; this.items.push({ ax, ay, bx, by, hw, ref });
    const c = this.c, i0 = Math.floor((Math.min(ax, bx) - hw) / c), i1 = Math.floor((Math.max(ax, bx) + hw) / c), j0 = Math.floor((Math.min(ay, by) - hw) / c), j1 = Math.floor((Math.max(ay, by) + hw) / c);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = this.key(i, j); const l = this.m.get(k); if (l) l.push(id); else this.m.set(k, [id]); }
  }
  // every item whose centre line passes within R: fn(item, distance), each item once
  near(x, y, R, fn) {
    const c = this.c, i0 = Math.floor((x - R) / c), i1 = Math.floor((x + R) / c), j0 = Math.floor((y - R) / c), j1 = Math.floor((y + R) / c);
    const seen = new Set();
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const l = this.m.get(this.key(i, j)); if (!l) continue;
      for (const id of l) {
        if (seen.has(id)) continue; seen.add(id);
        const it = this.items[id], dx = it.bx - it.ax, dy = it.by - it.ay, l2 = dx * dx + dy * dy || 1e-9;
        let t = ((x - it.ax) * dx + (y - it.ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = hyp(x - it.ax - dx * t, y - it.ay - dy * t);
        if (d <= R) fn(it, d, t);
      }
    }
  }
  // nearest centre line within R -> { d, it, t, px, py } or null
  nearest(x, y, R, filter = null) {
    const c = this.c, i0 = Math.floor((x - R) / c), i1 = Math.floor((x + R) / c), j0 = Math.floor((y - R) / c), j1 = Math.floor((y + R) / c);
    let best = null, bd = R;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const l = this.m.get(this.key(i, j)); if (!l) continue;
      for (const id of l) {
        const it = this.items[id]; if (filter && !filter(it)) continue;
        const dx = it.bx - it.ax, dy = it.by - it.ay, l2 = dx * dx + dy * dy || 1e-9;
        let t = ((x - it.ax) * dx + (y - it.ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const px = it.ax + dx * t, py = it.ay + dy * t, d = hyp(x - px, y - py);
        if (d < bd) { bd = d; best = { d, it, t, px, py }; }
      }
    }
    return best;
  }
  // smallest (distance to centre line - half width) of anything within reach R; Infinity if nothing
  clearance(x, y, R) {
    const c = this.c, i0 = Math.floor((x - R) / c), i1 = Math.floor((x + R) / c), j0 = Math.floor((y - R) / c), j1 = Math.floor((y + R) / c);
    let best = Infinity;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const l = this.m.get(this.key(i, j)); if (!l) continue;
      for (const id of l) {
        const it = this.items[id];
        const dx = it.bx - it.ax, dy = it.by - it.ay, l2 = dx * dx + dy * dy || 1e-9;
        let t = ((x - it.ax) * dx + (y - it.ay) * dy) / l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = hyp(x - it.ax - dx * t, y - it.ay - dy * t) - it.hw;
        if (d < best) best = d;
      }
    }
    return best;
  }
}
class PointGrid {
  constructor(cell = 6) { this.c = cell; this.m = new Map(); }
  key(i, j) { return (i + 8192) * 16384 + (j + 8192); }
  add(x, y, r, tag = 0) { const k = this.key(Math.floor(x / this.c), Math.floor(y / this.c)); const e = [x, y, r, tag]; const l = this.m.get(k); if (l) l.push(e); else this.m.set(k, [e]); }
  // is there a point p with distance < pad + k * p.r ?
  hit(x, y, pad, k = 1, reach = 3, tag = -1) {
    const c = this.c, n = Math.ceil((pad + reach) / c), ci = Math.floor(x / c), cj = Math.floor(y / c);
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
      const l = this.m.get(this.key(i, j)); if (!l) continue;
      for (const e of l) { if (tag >= 0 && e[3] !== tag) continue; const d = pad + k * e[2]; if ((e[0] - x) * (e[0] - x) + (e[1] - y) * (e[1] - y) < d * d) return true; }
    }
    return false;
  }
  // the first point within reach for which fn(point, squared distance) holds, or null
  find(x, y, reach, fn) {
    const c = this.c, n = Math.ceil(reach / c), ci = Math.floor(x / c), cj = Math.floor(y / c);
    for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) {
      const l = this.m.get(this.key(i, j)); if (!l) continue;
      for (const e of l) if (fn(e, (e[0] - x) * (e[0] - x) + (e[1] - y) * (e[1] - y))) return e;
    }
    return null;
  }
}

// the footprint under a water_tower node that is really the tank (small, satellite-traced), or null
function tankFootprint(p, buildings) {
  for (const b of buildings) {
    if (b.source !== 'overture' || b.name || !(b.area > 0) || b.area > 260) continue;
    if (Math.abs(b.centroid[0] - p.at[0]) > 14 || Math.abs(b.centroid[1] - p.at[1]) > 14) continue;
    if (pip(p.at[0], p.at[1], b.footprint)) return b;
  }
  return null;
}
/** ids of building footprints the props module draws itself (water tanks traced as buildings) */
export function propClaims(data) {
  const out = [];
  for (const p of data.pois || []) if (p.kind === 'water_tower' && Array.isArray(p.at)) { const b = tankFootprint(p, data.buildings || []); if (b) out.push(b.id); }
  return out;
}

/**
 * -> plan (see the end of the function). opts: { seed, quality: 'high' | 'low', trees: [[x, y, crownRadius], ...] }
 */
export function placeProps(data, opts = {}) {
  const it = placePropsSteps(data, opts);
  let r;
  while (!(r = it.next()).done);
  return r.value;
}
// The same plan in steps: a generator that yields between its sections (indexing, the wall and
// gates, mapped points, vehicles, boards, lamps, benches, bollards, finger posts), for a caller
// that lets the page breathe between them (props.js buildPropsAsync). Each yield hands out the
// plan filled so far (sections 1-2 hold every big fixture); the return value is the finished plan.
export function* placePropsSteps(data, opts = {}) {
  const seed = opts.seed ?? 19091909, low = opts.quality === 'low';
  const rand = mulberry(seed);
  const R = (id) => mulberry(seed ^ hashStr(String(id)));
  const bbox = data.meta?.bbox || [-760, -950, 760, 950];
  const rings = data.boundary || [], buildings = data.buildings || [], areas = data.areas || [], pois = data.pois || [];

  // ---------------------------------------------------------------- index the campus
  const gVeh = new SegGrid(24), gFoot = new SegGrid(24), gCtx = new SegGrid(40), gWall = new SegGrid(40), gBld = new SegGrid(24);
  const veh = [], foot = [];
  for (const r of data.roads || []) {
    if (!r.line || r.line.length < 2) continue;
    const cls = VEHICLE.has(r.kind) ? 0 : FOOT.has(r.kind) ? 1 : -1; if (cls < 0) continue;
    const hw = (r.width || (cls ? 2 : 4.5)) / 2, line = fillet(r.line, cls ? 2.5 : 7), cum = cumLen(line);
    const o = { r, cls, hw, line, cum, len: cum[cum.length - 1], flat: !(r.tunnel || r.bridge || (r.layer && Number(r.layer) !== 0)) };
    (cls ? foot : veh).push(o);
    const g = cls ? gFoot : gVeh;
    for (let i = 1; i < line.length; i++) g.add(line[i - 1][0], line[i - 1][1], line[i][0], line[i][1], hw, o);
  }
  for (const r of data.context?.roads || []) {
    if (!r.line) continue; const hw = (r.width || 6) / 2 + 0.8;
    for (let i = 1; i < r.line.length; i++) {
      const a = r.line[i - 1], b = r.line[i];
      if (Math.max(a[0], b[0]) < bbox[0] - 60 || Math.min(a[0], b[0]) > bbox[2] + 60 || Math.max(a[1], b[1]) < bbox[1] - 60 || Math.min(a[1], b[1]) > bbox[3] + 60) continue;
      gCtx.add(a[0], a[1], b[0], b[1], hw, r);
    }
  }
  rings.forEach((ring, ri) => { for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; gWall.add(a[0], a[1], b[0], b[1], 0.4, ri); } });
  buildings.forEach((b) => { const f = b.footprint; for (let i = 0; i < f.length; i++) { const a = f[i], q = f[(i + 1) % f.length]; gBld.add(a[0], a[1], q[0], q[1], 0, b); } });
  // buildings by cell, for point-in-footprint
  const bCell = 32, bMap = new Map(), bKey = (i, j) => (i + 4096) * 8192 + (j + 4096);
  for (const b of buildings) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of b.footprint) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    for (let j = Math.floor(y0 / bCell); j <= Math.floor(y1 / bCell); j++) for (let i = Math.floor(x0 / bCell); i <= Math.floor(x1 / bCell); i++) { const k = bKey(i, j); const l = bMap.get(k); if (l) l.push(b); else bMap.set(k, [b]); }
  }
  const buildingAt = (x, y) => {
    const l = bMap.get(bKey(Math.floor(x / bCell), Math.floor(y / bCell))); if (!l) return null;
    for (const b of l) if (pip(x, y, b.footprint) && !(b.holes || []).some(h => pip(x, y, h))) return b;
    return null;
  };
  const inBuilding = (x, y, pad) => !!buildingAt(x, y) || (pad > 0 && gBld.clearance(x, y, pad + 1) < pad);
  const aBox = areas.map((a) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of a.ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; });
  const areaHit = (x, y, set, pad = 0) => {
    for (let i = 0; i < areas.length; i++) {
      const a = areas[i]; if (!set.has(a.kind)) continue; const b = aBox[i];
      if (x < b[0] - pad || x > b[2] + pad || y < b[1] - pad || y > b[3] + pad) continue;
      if (pip(x, y, a.ring) && !(a.holes || []).some(h => pip(x, y, h))) return a;
      if (pad > 0) { const r = a.ring; for (let k = 0; k < r.length; k++) { const p = r[k], q = r[(k + 1) % r.length], dx = q[0] - p[0], dy = q[1] - p[1]; let t = ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1e-9); t = t < 0 ? 0 : t > 1 ? 1 : t; if (hyp(x - p[0] - dx * t, y - p[1] - dy * t) < pad) return a; } }
    }
    return null;
  };
  const ringOf = (x, y) => { for (let i = 0; i < rings.length; i++) if (pip(x, y, rings[i])) return i; return -1; };
  const inCampus = (x, y) => ringOf(x, y) >= 0;
  const trees = new PointGrid(8);
  for (const t of opts.trees || []) trees.add(t[0], t[1], t[2] || 3);
  for (const t of data.trees || []) if (!(opts.trees && opts.trees.length)) trees.add(t[0], t[1], 4);
  const treeHit = (x, y, pad) => trees.hit(x, y, pad + 0.12, 0.15, 2);     // trunk radius ~ 0.15 x crown radius
  // crowns, when the caller says how low each hangs ([x, y, r, underside m]): would a thing of
  // height h at (x, y) reach into one?
  const crowns = new PointGrid(12);
  for (const t of opts.trees || []) if (t[3] > 0) crowns.add(t[0], t[1], t[2] || 3, t[3]);
  const inCrown = (x, y, h) => !!crowns.find(x, y, 14, (e, d2) => e[3] < h && d2 < 0.72 * e[2] * e[2]);   // within 0.85 r
  const occ = new PointGrid(6);                                          // everything already placed: [x, y, r]
  const keepOut = [];

  // Can a thing of radius r stand at (x, y)?  o: { onPath, outside, noTree, noOcc, bpad }
  function ok(x, y, r, o = {}) {
    if (!o.outside && !inCampus(x, y)) return false;
    if (gVeh.clearance(x, y, r + 9) < r + 0.8) return false;             // 0.8 = the kerb ground.js draws
    if (!o.onPath && gFoot.clearance(x, y, r + 5) < r + 0.45) return false;
    if (gCtx.clearance(x, y, r + 12) < r + 0.3) return false;
    if (!o.outside && gWall.clearance(x, y, r + 3) < r + 0.45) return false;
    if (inBuilding(x, y, r + (o.bpad ?? 0.35))) return false;
    if (areaHit(x, y, NO_GO, r + 0.3)) return false;
    if (!o.noTree && treeHit(x, y, r)) return false;
    if (!o.noOcc && occ.hit(x, y, r, 1, 4)) return false;
    return true;
  }
  // a box: half length hl along (ux, uy), half width hw across
  function okBox(x, y, ux, uy, hl, hw, o) {
    const n = Math.max(1, Math.ceil(hl / Math.max(hw, 0.3)));
    for (let k = -n; k <= n; k++) { const t = (k / n) * (hl - hw); if (!ok(x + ux * t, y + uy * t, hw, o)) return false; }
    return true;
  }
  function claimBox(x, y, ux, uy, hl, hw) {
    const n = Math.max(1, Math.ceil(hl / Math.max(hw, 0.3)));
    for (let k = -n; k <= n; k++) { const t = (k / n) * (hl - hw); occ.add(x + ux * t, y + uy * t, hw); }
  }
  // nearest path or road (drawn edge) -> { x, y (on its centre line), ux, uy (its direction), d, hw, cls }
  function nearestWay(x, y, reach, { roads = true, paths = true } = {}) {
    const a = roads ? gVeh.nearest(x, y, reach) : null, b = paths ? gFoot.nearest(x, y, reach, (it) => it.ref.r.kind !== 'steps') : null;
    let h = a; if (b && (!a || b.d - b.it.hw < a.d - a.it.hw)) h = b;
    if (!h) return null;
    const dx = h.it.bx - h.it.ax, dy = h.it.by - h.it.ay, l = hyp(dx, dy) || 1;
    return { x: h.px, y: h.py, ux: dx / l, uy: dy / l, d: h.d, hw: h.it.hw, cls: h.it.ref.cls, o: h.it.ref };
  }
  function nearestWall(x, y, reach) {                                    // nearest building wall
    const h = gBld.nearest(x, y, reach); if (!h) return null;
    const dx = h.it.bx - h.it.ax, dy = h.it.by - h.it.ay, l = hyp(dx, dy) || 1;
    return { x: h.px, y: h.py, ux: dx / l, uy: dy / l, d: h.d, b: h.it.ref };
  }
  // which way should a thing at (x, y) face?  -> unit vector, or null
  function facing(x, y, reach = 22) {
    const w = nearestWay(x, y, reach);
    if (w && w.d > 0.3) return [(w.x - x) / w.d, (w.y - y) / w.d];
    const b = nearestWall(x, y, 12);
    if (b && b.d > 0.3) return [(x - b.x) / b.d, (y - b.y) / b.d];     // away from the wall behind it
    return null;
  }
  // move a mapped point that sits inside a footprint to just outside the nearest wall
  function outOfBuilding(x, y, gap) {
    if (!buildingAt(x, y)) return [x, y];
    const b = nearestWall(x, y, 40); if (!b || b.d < 1e-3) return [x, y];
    const k = (b.d + gap) / b.d; return [x + (b.x - x) * k, y + (b.y - y) * k];
  }
  // a mapped point on the drawn carriageway goes to the nearer verge (a bench is never in the road)
  function offRoad(x, y, r) {
    for (let k = 0; k < 3; k++) {
      const w = gVeh.nearest(x, y, 14); if (!w) break;
      const need = w.it.hw + 0.8 + r + 0.08; if (w.d >= need) break;
      let ox = x - w.px, oy = y - w.py; const d = hyp(ox, oy);
      if (d < 0.05) { const dx = w.it.bx - w.it.ax, dy = w.it.by - w.it.ay, l = hyp(dx, dy) || 1; ox = -dy / l; oy = dx / l; } else { ox /= d; oy /= d; }
      x = w.px + ox * need; y = w.py + oy * need;
    }
    return [x, y];
  }

  const plan = {
    lamps: [], benches: [], bins: [], bollards: [], postBoxes: [], racks: [], bikes: [], cars: [], scooters: [],
    towers: [], fountains: [], flagpoles: [], gazebos: [], kiosks: [], parasols: [], atms: [], busStops: [],
    gates: [], cornerPiers: [], wallPiers: [], boards: [], fingerPosts: [], keepOut, stats: {},
  };
  // the drawn road surface (centre line + half width + kerb): nothing rule-placed may stand on it
  const onCarriageway = (x, y, r = 0) => gVeh.clearance(x, y, r + 9) < r + 0.8;

  yield plan;
  // ================================================================ 1. the wall and its gates
  // The same cut as ground.js: every way that crosses a boundary edge opens (width + 2.5) / sin.
  {
    const segs = [];
    const addSegs = (list, min, ctx) => { for (const r of list || []) { if (r.kind === 'steps' || !r.line) continue; const w = Math.max(min, (r.width || 3) + 2.5); for (let i = 1; i < r.line.length; i++) segs.push({ a: r.line[i - 1], b: r.line[i], w, r, ctx }); } };
    addSegs(data.roads, 4, false); addSegs(data.context?.roads, 8, true);
    const cross = (p, q, a, b) => {
      const rx = q[0] - p[0], ry = q[1] - p[1], sx = b[0] - a[0], sy = b[1] - a[1], den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-9) return -1;
      const t = ((a[0] - p[0]) * sy - (a[1] - p[1]) * sx) / den, u = ((a[0] - p[0]) * ry - (a[1] - p[1]) * rx) / den;
      return t >= 0 && t <= 1 && u >= -0.02 && u <= 1.02 ? t : -1;
    };
    const gatePois = pois.filter(p => p.kind === 'gate' && p.name);
    const allGates = [];
    rings.forEach((ring, ri) => {
      const n = ring.length, S = [0];
      for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; S.push(S[i] + hyp(q[0] - p[0], q[1] - p[1])); }
      const total = S[n], sgn = ringArea(ring) >= 0 ? 1 : -1;
      const at = (s) => { s = ((s % total) + total) % total; let i = 0; while (i < n - 1 && S[i + 1] < s) i++; const p = ring[i], q = ring[(i + 1) % n], L = S[i + 1] - S[i] || 1, t = (s - S[i]) / L; return { x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, ux: (q[0] - p[0]) / L, uy: (q[1] - p[1]) / L, edge: i, s0: S[i], s1: S[i + 1] }; };
      const covered = [], crossings = [];
      for (let i = 0; i < n; i++) {
        const p = ring[i], q = ring[(i + 1) % n], L = S[i + 1] - S[i]; if (L < 0.5) continue;
        const minx = Math.min(p[0], q[0]) - 1, maxx = Math.max(p[0], q[0]) + 1, miny = Math.min(p[1], q[1]) - 1, maxy = Math.max(p[1], q[1]) + 1;
        const gaps = [];
        for (const sg of segs) {
          const a = sg.a, b = sg.b;
          if (Math.max(a[0], b[0]) < minx || Math.min(a[0], b[0]) > maxx || Math.max(a[1], b[1]) < miny || Math.min(a[1], b[1]) > maxy) continue;
          const t = cross(p, q, a, b); if (t < 0) continue;
          const sl = hyp(b[0] - a[0], b[1] - a[1]) || 1;
          const sin = Math.abs(((q[0] - p[0]) * (b[1] - a[1]) - (q[1] - p[1]) * (b[0] - a[0])) / (L * sl));
          if (sin < 0.25) continue;
          const half = Math.min(sg.w / 2 / sin, 14) / L;
          gaps.push([t - half, t + half]);
          crossings.push({ s: S[i] + t * L, x: p[0] + (q[0] - p[0]) * t, y: p[1] + (q[1] - p[1]) * t, r: sg.r, ctx: sg.ctx, dx: (b[0] - a[0]) / sl, dy: (b[1] - a[1]) / sl, sin });
        }
        gaps.sort((g1, g2) => g1[0] - g2[0]);
        let t0 = 0;
        const piece = (ta, tb) => { if ((tb - ta) * L >= 0.4) covered.push([S[i] + ta * L, S[i] + tb * L]); };
        for (const [g0, g1] of gaps) { if (g0 > t0) piece(t0, Math.min(1, g0)); t0 = Math.max(t0, g1); if (t0 >= 1) break; }
        if (t0 < 1) piece(t0, 1);
      }
      if (!covered.length) return;
      // join touching pieces, then the gaps are what lies between
      const runs = [covered[0].slice()];
      for (let k = 1; k < covered.length; k++) { const last = runs[runs.length - 1]; if (covered[k][0] - last[1] < 0.05) last[1] = covered[k][1]; else runs.push(covered[k].slice()); }
      const wraps = runs.length > 1 && runs[0][0] < 0.05 && total - runs[runs.length - 1][1] < 0.05;
      for (let k = 0; k < runs.length; k++) {
        const cur = runs[k], nxt = runs[(k + 1) % runs.length];
        if (k === runs.length - 1 && wraps) continue;
        if (runs.length === 1 && cur[0] < 0.05 && total - cur[1] < 0.05) continue;       // a closed wall
        let g0 = cur[1], g1 = nxt[0] + (k === runs.length - 1 ? total : 0);
        if (k === runs.length - 1 && !wraps && runs.length === 1) g1 = cur[0] + total;
        const members = [];
        for (const c of crossings) { let s = c.s; if (s < g0 - 0.5) s += total; if (s >= g0 - 0.5 && s <= g1 + 0.5 && !members.some(m => m.r === c.r && hyp(m.x - c.x, m.y - c.y) < 1.5)) members.push(c); }
        if (!members.length) continue;
        const A = at(g0), B = at(g1);
        // how far the wall runs straight beyond each end (to the next corner or the next opening)
        const prevRun = cur, nextRun = nxt;
        const run0 = Math.min(g0 - A.s0 > 0.05 ? g0 - A.s0 : (S[(A.edge + n - 1) % n + 1] - S[(A.edge + n - 1) % n]), g0 - prevRun[0]);
        const g1m = ((g1 % total) + total) % total;
        const nextEdge = (B.edge + 1) % n, run1 = Math.min(B.s1 - g1m > 0.05 ? B.s1 - g1m : S[nextEdge + 1] - S[nextEdge], (nextRun[1] + (nextRun[1] < g1m ? total : 0)) - g1m);
        allGates.push({ ring: ri, sgn, a: A, b: B, members, run0, run1 });
      }
      // plain piers on the real corners of an unbroken wall: a turn of 20 degrees or more, the
      // sharpest first, never two within 7 m (a curve traced in short steps gets one or two)
      const corners = [], cand = [];
      for (let i = 0; i < n; i++) {
        const s = S[i]; if (!runs.some(r => s > r[0] + 1.6 && s < r[1] - 1.6) && !(wraps && (s < 0.05 || total - s < 0.05))) continue;
        const a = ring[(i + n - 1) % n], p = ring[i], b = ring[(i + 1) % n];
        const l1 = hyp(p[0] - a[0], p[1] - a[1]), l2 = hyp(b[0] - p[0], b[1] - p[1]); if (l1 < 3 || l2 < 3) continue;
        const dot = ((p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])) / (l1 * l2);
        if (dot > 0.94) continue;
        // the bisector, so a square pier sits square on a bent wall
        const ang = Math.atan2(p[1] - a[1], p[0] - a[0]), ang2 = Math.atan2(b[1] - p[1], b[0] - p[0]);
        cand.push({ x: p[0], y: p[1], rot: ang + Math.atan2(Math.sin(ang2 - ang), Math.cos(ang2 - ang)) / 2, s, dot });
      }
      cand.sort((c1, c2) => c1.dot - c2.dot);
      for (const c of cand) {
        if (plan.cornerPiers.some(q => hyp(q.x - c.x, q.y - c.y) < 7)) continue;
        plan.cornerPiers.push({ x: c.x, y: c.y, rot: c.rot }); corners.push(c.s);
      }
      // pilasters along the long straight runs: a compound wall reads as one by its rhythm
      const SP = 27;
      for (const [r0, r1] of runs) {
        const len = r1 - r0; if (len < SP * 1.4) continue;
        const k = Math.round(len / SP), step = len / k;
        for (let j = 1; j < k; j++) {
          const s = r0 + j * step;
          if (corners.some(c => Math.abs(c - s) < 6 || Math.abs(c + total - s) < 6 || Math.abs(c - total - s) < 6)) continue;
          const q = at(s);
          if (onCarriageway(q.x, q.y, 0.5)) continue;
          plan.wallPiers.push({ x: q.x, y: q.y, rot: Math.atan2(q.uy, q.ux) });
        }
      }
    });

    // name them: OSM gate nodes first, then the official list (nearest pairs first, one name each)
    const pairs = [];
    for (const g of allGates) {
      g.cx = (g.a.x + g.b.x) / 2; g.cy = (g.a.y + g.b.y) / 2;
      for (const p of gatePois) { const d = Math.min(...g.members.map(m => hyp(m.x - p.at[0], m.y - p.at[1]))); if (d <= 45) pairs.push([d, g, p.name.replace(/^IISc\s+/i, ''), 'osm']); }
      for (const [name, x, y] of OFFICIAL_GATES) { const d = Math.min(...g.members.map(m => hyp(m.x - x, m.y - y))); if (d <= 45) pairs.push([d + 1000, g, name, 'map']); }
    }
    pairs.sort((p, q) => p[0] - q[0]);
    const taken = new Set();
    for (const [, g, name, src] of pairs) { if (g.name || taken.has(name)) continue; g.name = name; g.nameSource = src; taken.add(name); }

    for (const g of allGates) {
      // the way that stands for this gate: a flat road first, then a named one, then the widest
      const rank = (m) => (VEHICLE.has(m.r.kind) ? 4 : 0) + (flatWay(m.r) ? 2 : 0) + (m.r.name ? 1 : 0) + (m.r.width || 2) / 100;
      g.members.sort((p, q) => rank(q) - rank(p));
      const lead = g.members[0], vehicle = VEHICLE.has(lead.r.kind) && !lead.ctx, flat = flatWay(lead.r);
      const chord = hyp(g.b.x - g.a.x, g.b.y - g.a.y); if (chord < 2.5) continue;
      const wx = (g.b.x - g.a.x) / chord, wy = (g.b.y - g.a.y) / chord;      // along the wall, a -> b
      let nx = -wy, ny = wx; if (!pip(g.cx + nx * 2.5, g.cy + ny * 2.5, rings[g.ring])) { nx = -nx; ny = -ny; }   // inward
      let dx = lead.dx, dy = lead.dy; if (dx * nx + dy * ny < 0) { dx = -dx; dy = -dy; }                            // the road, heading in
      const cls = vehicle ? (flat ? (/^main gate$/i.test(g.name || '') ? 'main' : 'gate') : 'portal') : (flat ? 'ped' : 'pedPortal');
      const gate = {
        cls, name: g.name || null, nameSource: g.nameSource || null, ring: g.ring,
        p0: [g.a.x, g.a.y], p1: [g.b.x, g.b.y], d0: [g.a.ux, g.a.uy], d1: [g.b.ux, g.b.uy], run0: g.run0, run1: g.run1,
        at: [lead.x, lead.y], wall: [wx, wy], inward: [nx, ny], road: [dx, dy], roadHW: (lead.r.width || 3) / 2, chord,
        roadName: lead.r.name || null, cabin: null, boom: null, piers: [], leaves: [], walls: [],
      };
      // piers stand on the wall ends, flush with the opening. The wall runs on from p0 along
      // -d0 and from p1 along +d1; where it does not (another opening right there) the pier
      // stands free if the ground is clear of ways.
      const kind = cls === 'main' ? 'main' : cls === 'gate' || cls === 'portal' ? 'gate' : 'minor';
      const pw = PIER_W[kind];
      for (const [p, d, run] of [[gate.p0, [-g.a.ux, -g.a.uy], g.run0], [gate.p1, [g.b.ux, g.b.uy], g.run1]]) {
        const x = p[0] + d[0] * pw / 2, y = p[1] + d[1] * pw / 2;
        if (run < pw * 0.6 && (gVeh.clearance(x, y, pw + 9) < pw / 2 + 0.3 || gFoot.clearance(x, y, pw + 5) < pw / 2 + 0.15)) continue;
        gate.piers.push({ x, y, rot: Math.atan2(d[1], d[0]), kind, d, run });
      }
      // gates stand open: iron leaves swung in, resting a little past square to the wall
      if (flat && gate.piers.length === 2 && chord < 14) {
        const two = cls === 'main' || cls === 'gate', L = two ? Math.min(5.2, chord / 2 - 0.1) : Math.min(2.6, chord - 0.25), phi = 1.88;
        const ends = two ? [[gate.p0, 1], [gate.p1, -1]] : [[gate.p0, 1]];
        for (const [p, s] of ends) {
          const hx = p[0] + nx * 0.32 + wx * s * 0.05, hy = p[1] + ny * 0.32 + wy * s * 0.05;
          const ex = wx * s * Math.cos(phi) + nx * Math.sin(phi), ey = wy * s * Math.cos(phi) + ny * Math.sin(phi);
          gate.leaves.push({ x: hx, y: hy, rot: Math.atan2(ey, ex), len: L, h: two ? (cls === 'main' ? 2.3 : 2.0) : 1.5 });
          claimBox(hx + ex * L / 2, hy + ey * L / 2, ex, ey, L / 2, 0.35);
        }
      }
      // the Main Gate: a granite name wall over the compound wall on both sides
      if (cls === 'main') {
        for (const pr of gate.piers) {
          let len = Math.min(7.5, pr.run - pw - 0.3);
          for (let s = pw / 2 + 0.3; s < pw / 2 + len; s += 0.25) {     // it stops short of a tree on the wall line
            if (treeHit(pr.x + pr.d[0] * s, pr.y + pr.d[1] * s, 0.7)) { len = Math.min(len, s - pw / 2 - 0.5); break; }
          }
          if (len < 3.2) continue;
          const c = pw / 2 + len / 2;
          gate.walls.push({ x: pr.x + pr.d[0] * c, y: pr.y + pr.d[1] * c, rot: faceRot(-nx, -ny), len });
        }
      }
      plan.gates.push(gate);
      occ.add(g.a.x, g.a.y, 1.2); occ.add(g.b.x, g.b.y, 1.2);
      for (const pr of gate.piers) occ.add(pr.x, pr.y, pw * 0.75);
    }
    plan.gates.sort((p, q) => (p.cls === 'main' ? 0 : 1) - (q.cls === 'main' ? 0 : 1));
    // keep the gateway itself clear of rule-placed things
    for (const g of plan.gates) for (let k = 0; k <= 4; k++) occ.add(g.p0[0] + (g.p1[0] - g.p0[0]) * k / 4 + g.inward[0] * 1.5, g.p0[1] + (g.p1[1] - g.p0[1]) * k / 4 + g.inward[1] * 1.5, 1.6);
    // a guard cabin and a raised boom at the named road gates
    for (const g of plan.gates) {
      if (!(g.cls === 'main' || (g.cls === 'gate' && g.name))) continue;
      const [dx, dy] = g.road, off = g.roadHW + 0.8 + 1.75;
      for (const side of [1, -1]) {                                    // +1 = left of traffic coming in
        const lx = -dy * side, ly = dx * side;
        for (const along of [5.5, 7.5, 4, 9.5]) {
          const x = g.at[0] + dx * along + lx * off, y = g.at[1] + dy * along + ly * off;
          if (!ok(x, y, 1.6, { noTree: true })) continue;
          g.cabin = { x, y, rot: faceRot(-lx, -ly) };
          occ.add(x, y, 1.9); keepOut.push({ x, y, r: 2.6 });
          const bx = g.at[0] + dx * (along - 2.6) + lx * (g.roadHW + 0.55), by = g.at[1] + dy * (along - 2.6) + ly * (g.roadHW + 0.55);
          g.boom = { x: bx, y: by, rot: Math.atan2(-ly, -lx), len: Math.min(5, g.roadHW * 2 + 0.6) };
          occ.add(bx, by, 0.5);
          break;
        }
        if (g.cabin) break;
      }
    }
  }
  function flatWay(r) { return !(r.tunnel || r.bridge || (r.layer && Number(r.layer) !== 0)); }

  yield plan;
  // ================================================================ 2. things the map has as a point
  const P = (kind) => pois.filter(p => p.kind === kind && Array.isArray(p.at));
  // water towers: exactly on the node. Slimmer where a building is close.
  // A small satellite-traced footprint right under the node is the tank itself seen from
  // above (Overture / Google Open Buildings): the tower replaces it (claimed) and takes its size.
  for (const p of P('water_tower')) {
    const [x, y] = p.at, rr = R(p.id), b = gBld.nearest(x, y, 12, (it) => !pip(x, y, it.ref.footprint));
    const own = tankFootprint(p, buildings);
    const room = b ? b.d : 12, s = Math.max(0.74, Math.min(1.06, (room + 0.4) / 4.6)) * (0.96 + rr() * 0.08);
    const R0 = own ? Math.max(3.2, Math.min(5.2, Math.sqrt(own.area) * 0.46)) / s : 3.3;
    plan.towers.push({ x: own ? own.centroid[0] : x, y: own ? own.centroid[1] : y, s, R: R0, rot: rr() * TAU, height: 12.5 + rr() * 3, id: p.id, claim: own ? own.id : null });
    occ.add(x, y, (R0 + 0.9) * s); keepOut.push({ x, y, r: (R0 + 1.9) * s });
  }
  const fountainAreas = areas.filter(a => a.kind === 'fountain');
  for (const p of P('fountain')) {
    const [x, y] = p.at; if (fountainAreas.some(a => pip(x, y, a.ring) || hyp(a.ring[0][0] - x, a.ring[0][1] - y) < 12)) continue;   // nature draws mapped basins
    const w = nearestWay(x, y, 12), room = w ? w.d - w.hw - 1.1 : 3;
    const r = Math.max(1.5, Math.min(2.4, room - 0.3));
    plan.fountains.push({ x, y, r, id: p.id }); occ.add(x, y, r + 0.5); keepOut.push({ x, y, r: r + 2.2 });
  }
  for (const p of P('flagpole')) { const [x, y] = p.at; plan.flagpoles.push({ x, y, rot: 0, id: p.id }); occ.add(x, y, 1.4); keepOut.push({ x, y, r: 3.2 }); }
  for (const p of P('shelter')) {
    const [x, y] = p.at, f = facing(x, y, 16) || [0, -1];
    plan.gazebos.push({ x, y, rot: faceRot(f[0], f[1]), id: p.id }); occ.add(x, y, 2.9); keepOut.push({ x, y, r: 4.4 });
  }
  // bus stops: a shallow shelter backing onto the compound wall, on the street side
  for (const p of P('bus_stop')) {
    let [x, y] = p.at; const w = gWall.nearest(x, y, 8), c = gCtx.nearest(x, y, 30);
    if (!c) continue;
    let fx = (c.px - x) / (c.d || 1), fy = (c.py - y) / (c.d || 1);
    if (w) {                                                           // stand it against the outer face of the wall
      const wl = hyp(w.it.bx - w.it.ax, w.it.by - w.it.ay) || 1, ux = (w.it.bx - w.it.ax) / wl, uy = (w.it.by - w.it.ay) / wl;
      let ox = -uy, oy = ux; if ((c.px - w.px) * ox + (c.py - w.py) * oy < 0) { ox = -ox; oy = -oy; }
      x = w.px + ox * 1.0; y = w.py + oy * 1.0; fx = ox; fy = oy;
    }
    plan.busStops.push({ x, y, rot: faceRot(fx, fy), name: p.name || null, id: p.id, moved: [x - p.at[0], y - p.at[1]] });
    occ.add(x, y, 3);
  }
  for (const p of P('post_box')) {
    let [x, y] = offRoad(...outOfBuilding(p.at[0], p.at[1], 0.6), 0.3);
    const w = nearestWay(x, y, 10); let f = w && w.d > 0.2 ? [(w.x - x) / w.d, (w.y - y) / w.d] : (facing(x, y) || [0, -1]);
    if (w && w.d < w.hw + (w.cls ? 0.45 : 0.8) + 0.35) { const k = w.hw + (w.cls ? 0.45 : 0.8) + 0.4; x = w.x - f[0] * k; y = w.y - f[1] * k; }   // off the paving
    plan.postBoxes.push({ x, y, rot: faceRot(f[0], f[1]), id: p.id }); occ.add(x, y, 0.5);
  }
  for (const p of P('atm')) {
    if (buildingAt(p.at[0], p.at[1])) continue;                        // an ATM inside a mapped building needs no booth
    const [x, y] = p.at, f = facing(x, y) || [0, -1];
    plan.atms.push({ x, y, rot: faceRot(f[0], f[1]), id: p.id }); occ.add(x, y, 1.5); keepOut.push({ x, y, r: 2.4 });
  }
  // food: a stall where the map has a café or canteen with no building of its own; a couple
  // of parasol tables outside one that is inside a building
  let stallN = 0;
  for (const p of pois) {
    if (!FOOD.has(p.kind) && p.kind !== 'bicycle') continue;
    const b = buildingAt(p.at[0], p.at[1]), rr = R(p.id);
    const [px, py] = b ? p.at : offRoad(p.at[0], p.at[1], 1.9);
    if (!b) {
      const f = facing(px, py) || [0, -1];
      const variant = p.kind === 'bicycle' ? 2 : p.kind === 'cafe' ? 1 : 0;
      plan.kiosks.push({ x: px, y: py, rot: faceRot(f[0], f[1]), variant, c: (stallN++ * 0.37 + rr() * 0.2) % 1, name: p.name || null, id: p.id });
      occ.add(px, py, 2.3); keepOut.push({ x: px, y: py, r: 3.4 });
      const sx = -f[1], sy = f[0];                                    // along the stall front
      if (variant === 2) {                                            // cycles waiting for repair
        for (let k = 0; k < 3; k++) { const x = px + f[0] * (2.3 + rr() * 0.4) + sx * (k - 1) * 0.75, y = py + f[1] * (2.3 + rr() * 0.4) + sy * (k - 1) * 0.75; if (ok(x, y, 0.35)) { plan.bikes.push({ x, y, rot: Math.atan2(f[1], f[0]) + (rr() - 0.5) * 0.5, lean: 0.12, c: rr() }); occ.add(x, y, 0.5); } }
      } else {
        let made = 0;
        for (const [a, b2] of [[3.6, -2.6], [3.9, 2.4], [1.2, -4.2], [1.2, 4.2]]) {
          if (made >= 2) break;
          const x = px + f[0] * a + sx * b2, y = py + f[1] * a + sy * b2;
          if (!ok(x, y, 1.25, { noTree: true })) continue;
          plan.parasols.push({ x, y, rot: rr() * TAU, c: rr() }); occ.add(x, y, 1.5); made++;
        }
        const bx = px - sx * 2.4 + f[0] * 0.6, by = py - sy * 2.4 + f[1] * 0.6;
        if (ok(bx, by, 0.5)) { plan.bins.push({ x: bx, y: by, rot: faceRot(f[0], f[1]) }); occ.add(bx, by, 0.7); }
      }
    } else if (p.kind === 'cafe' || p.kind === 'fast_food' || p.kind === 'restaurant') {
      const w = nearestWall(px, py, 40); if (!w || w.b !== b && !pip(px, py, w.b.footprint)) continue;
      let ox = w.x - px, oy = w.y - py; const l = hyp(ox, oy) || 1; ox /= l; oy /= l;                // outwards through the nearest wall
      let made = 0;
      for (const [a, b2] of [[2.6, -1.9], [2.6, 1.9], [2.8, -5.2], [2.8, 5.2]]) {
        if (made >= 2) break;
        const x = w.x + ox * a - oy * b2, y = w.y + oy * a + ox * b2;
        if (!ok(x, y, 1.25, { noTree: true })) continue;
        plan.parasols.push({ x, y, rot: rr() * TAU, c: rr() }); occ.add(x, y, 1.5); made++;
      }
    }
  }
  // mapped benches. Close neighbours are a seating group (stone seats in a row); a bench on
  // its own is a slatted one. Each faces the nearest path, or looks out from the group.
  {
    const list = P('bench');
    for (const p of list) {
      let nn = null, dn = 1e9;
      for (const q of list) { if (q === p) continue; const d = hyp(q.at[0] - p.at[0], q.at[1] - p.at[1]); if (d < dn) { dn = d; nn = q; } }
      const [x, y] = offRoad(p.at[0], p.at[1], 0.45), group = dn < 5, w = nearestWay(x, y, 16);
      let fx = 0, fy = -1, s = 1;
      if (dn < 2.6) {                                                 // end to end in a row
        const ax = (nn.at[0] - x) / dn, ay = (nn.at[1] - y) / dn; fx = -ay; fy = ax; s = Math.min(1, dn / 1.78);
        if (w ? (w.x - x) * fx + (w.y - y) * fy < 0 : fy > 0) { fx = -fx; fy = -fy; }
      } else if (w && w.d > 0.3) { fx = (w.x - x) / w.d; fy = (w.y - y) / w.d; }
      else { const f = facing(x, y); if (f) { fx = f[0]; fy = f[1]; } }
      plan.benches.push({ x, y, rot: faceRot(fx, fy), type: group ? 'stone' : 'wood', s, mapped: true });
      occ.add(x, y, 0.9, 1);
    }
  }
  for (const p of P('waste_basket')) {
    let [x, y] = offRoad(...outOfBuilding(p.at[0], p.at[1], 0.6), 0.5);
    const bs = plan.busStops.find(b => hyp(b.x - b.moved[0] - x, b.y - b.moved[1] - y) < 12);
    if (bs) { x += bs.moved[0]; y += bs.moved[1]; }                    // it belongs to the bus stop: move with it
    const f = facing(x, y) || [0, -1];
    plan.bins.push({ x, y, rot: faceRot(f[0], f[1]), mapped: true }); occ.add(x, y, 0.7);
  }
  // bicycle stands: hoops along the nearest wall or way, cycles leaning on them
  const bikeAt = (x, y, ux, uy, n, rr, fleet = -1) => {
    plan.racks.push({ x, y, rot: Math.atan2(uy, ux), n }); claimBox(x, y, ux, uy, n * 0.3 + 0.5, 0.95);
    // front wheels into the hoops, mostly all one way (a tidy comb seen from above)
    const way = rr() < 0.5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      if (rr() > (fleet >= 0 ? 0.9 : 0.72)) continue;
      const t = (i - (n - 1) / 2) * 0.6 + 0.13, side = rr() < 0.12 ? -way : way;
      plan.bikes.push({ x: x + ux * t - uy * side * 0.12, y: y + uy * t + ux * side * 0.12, rot: Math.atan2(ux * side, -uy * side) + (rr() - 0.5) * 0.08, lean: 0.03 + rr() * 0.05, c: fleet >= 0 ? fleet : rr(), fleet: fleet >= 0 });
    }
  };
  for (const p of [...P('bicycle_parking'), ...P('bicycle_rental')]) {
    const rr = R(p.id); let [x, y] = outOfBuilding(p.at[0], p.at[1], 1.3);
    const wl = nearestWall(x, y, 9), wy = nearestWay(x, y, 14);
    let ux = 1, uy = 0;
    if (wl && (!wy || wl.d < wy.d)) { ux = wl.ux; uy = wl.uy; } else if (wy) { ux = wy.ux; uy = wy.uy; }
    if (wy && wy.d < wy.hw + (wy.cls ? 0.45 : 0.8) + 1.0) {            // mapped on the paving: stand it on the verge
      const k = wy.hw + (wy.cls ? 0.45 : 0.8) + 1.1, d = wy.d || 1; let ox = (x - wy.x) / d, oy = (y - wy.y) / d;
      if (wy.d < 0.3) { ox = -wy.uy; oy = wy.ux; if (!ok(wy.x + ox * k, wy.y + oy * k, 0.9, { noOcc: true })) { ox = -ox; oy = -oy; } }
      x = wy.x + ox * k; y = wy.y + oy * k; ux = wy.ux; uy = wy.uy;
    }
    for (const sl of [0, 1.6, -1.6, 3.2, -3.2]) { if (!treeHit(x + ux * sl, y + uy * sl, 1.0) && !inBuilding(x + ux * sl, y + uy * sl, 0.9)) { x += ux * sl; y += uy * sl; break; } }
    bikeAt(x, y, ux, uy, 4 + Math.floor(rr() * 3), rr, p.kind === 'bicycle_rental' ? 0.62 : -1);
  }

  yield plan;
  // ================================================================ 3. parked cars and two-wheelers
  // a row along (ux, uy), noses towards (nx, ny), centred on (cx, cy)
  function parkRow(cx, cy, ux, uy, nx, ny, nCars, nTwo, rr, inside = null) {
    const slots = []; let made = 0;
    for (let k = 0; k < nCars + 3 && made < nCars; k++) {
      const off = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 2.6;
      const x = cx + ux * off + (rr() - 0.5) * 0.2, y = cy + uy * off + (rr() - 0.5) * 0.2;
      slots.push(off);
      if (rr() < 0.22) continue;                                      // an empty bay
      if (inside && !(pip(x + nx * 1.8, y + ny * 1.8, inside) && pip(x - nx * 1.8, y - ny * 1.8, inside))) continue;
      if (!okBox(x, y, nx, ny, 1.95, 0.9)) continue;
      const flip = rr() < 0.18 ? Math.PI : 0;
      plan.cars.push({ x, y, rot: Math.atan2(ny, nx) + flip + (rr() - 0.5) * 0.07, sx: 0.92 + rr() * 0.2, sy: 0.94 + rr() * 0.16, c: rr() });
      claimBox(x, y, nx, ny, 1.95, 0.9); made++;
    }
    // two-wheelers: a tight angled rank beside the cars
    const edge = slots.length ? Math.max(...slots.map(Math.abs)) + 1.9 : 0, dir = rr() < 0.5 ? 1 : -1;
    let two = 0;
    for (let k = 0; k < nTwo + 4 && two < nTwo; k++) {
      const off = dir * (edge + 0.5 + k * 0.82);
      const x = cx + ux * off + nx * 0.5, y = cy + uy * off + ny * 0.5;
      if (rr() < 0.12) continue;
      if (inside && !pip(x, y, inside)) continue;
      const a = Math.atan2(ny, nx) + 0.5 * dir;
      if (!okBox(x, y, Math.cos(a), Math.sin(a), 0.9, 0.36)) continue;
      plan.scooters.push({ x, y, rot: a + (rr() - 0.5) * 0.12, lean: 0.14 + rr() * 0.05, c: rr() });
      claimBox(x, y, Math.cos(a), Math.sin(a), 0.9, 0.36); two++;
    }
    return made + two;
  }
  // a row beside the nearest road, or along the nearest wall when the road is far
  function parkAround(px, py, nCars, nTwo, rr) {
    const w = gVeh.nearest(px, py, 26), wl = nearestWall(px, py, 14);
    let ux = 1, uy = 0, cx = px, cy = py, nx = 0, ny = 1;
    if (w) {
      const dx = w.it.bx - w.it.ax, dy = w.it.by - w.it.ay, l = hyp(dx, dy) || 1; ux = dx / l; uy = dy / l;
      const need = w.it.hw + 0.8 + 2.25;                               // kerb, then half a car length
      let sx = px - w.px, sy = py - w.py; const d = hyp(sx, sy);
      if (d < 0.6) {                                                  // mapped on the centre line: pick the freer verge
        const cnt = (s) => { let c = 0; for (let k = -3; k <= 3; k++) if (ok(w.px - uy * s * need + ux * k * 2.6, w.py + ux * s * need + uy * k * 2.6, 0.9, { noOcc: true })) c++; return c; };
        const s = cnt(1) >= cnt(-1) ? 1 : -1; sx = -uy * s; sy = ux * s;
      } else { sx /= d; sy /= d; }
      if (d < need) { cx = w.px + sx * need; cy = w.py + sy * need; }
      // noses point away from the road when the row hugs it, otherwise towards the nearest wall
      nx = -uy; ny = ux; if (nx * sx + ny * sy < 0) { nx = -nx; ny = -ny; }
      if (wl && wl.d < w.d && wl.d < 9) { ux = wl.ux; uy = wl.uy; nx = (wl.x - px) / (wl.d || 1); ny = (wl.y - py) / (wl.d || 1); const need2 = 2.6; if (wl.d < need2) { cx = wl.x - nx * need2; cy = wl.y - ny * need2; } }
    } else if (wl) { ux = wl.ux; uy = wl.uy; nx = (wl.x - px) / (wl.d || 1); ny = (wl.y - py) / (wl.d || 1); if (wl.d < 2.6) { cx = wl.x - nx * 2.6; cy = wl.y - ny * 2.6; } }
    return parkRow(cx, cy, ux, uy, nx, ny, nCars, nTwo, rr);
  }
  for (const a of areas) {
    if (a.kind !== 'parking' || a.ring.length < 3) continue;
    const rr = R(a.id);
    // longest edge gives the bay direction; rows along both long sides, noses out
    let best = 0, bi = 0; for (let i = 0; i < a.ring.length; i++) { const p = a.ring[i], q = a.ring[(i + 1) % a.ring.length], l = hyp(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; bi = i; } }
    const p = a.ring[bi], q = a.ring[(bi + 1) % a.ring.length], ux = (q[0] - p[0]) / best, uy = (q[1] - p[1]) / best;
    let t0 = 1e9, t1 = -1e9, s0 = 1e9, s1 = -1e9;
    for (const v of a.ring) { const s = v[0] * ux + v[1] * uy, t = -v[0] * uy + v[1] * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
    const depth = t1 - t0, len = s1 - s0, sm = (s0 + s1) / 2, n = Math.max(1, Math.floor((len - 3) / 2.6));
    // a row along each long side (noses to the kerb); a deep lot also gets back-to-back pairs
    // in between (5.2 m bays, 6 m aisles), which ground does not paint
    const rowsT = depth >= 14 ? [[t0 + 2.7, -1]] : depth >= 6 ? [[t0 + 2.7, -1]] : [[(t0 + t1) / 2, 1]];
    if (depth >= 14) {
      for (let t = t0 + 5.4 + 6; t + 10.4 + 6 + 5.4 <= t1 + 0.01; t += 10.4 + 6) rowsT.push([t + 2.6, 1], [t + 7.8, -1]);
      rowsT.push([t1 - 2.7, 1]);
    }
    if (depth < 6) { parkRow(sm * ux - ((t0 + t1) / 2) * uy, sm * uy + ((t0 + t1) / 2) * ux, ux, uy, -uy, ux, 0, Math.min(10, Math.floor(len / 0.85)), rr, a.ring); continue; }
    rowsT.forEach(([t, sg], i) => {                                  // the inner rows fill less
      const inner = i > 0 && i < rowsT.length - 1;
      parkRow(sm * ux - t * uy, sm * uy + t * ux, ux, uy, -uy * sg, ux * sg, Math.round(n * (inner ? 0.55 : 0.8)), inner ? 0 : 3 + Math.floor(rr() * 4), rr, a.ring);
    });
  }
  for (const p of P('parking')) { const rr = R(p.id); parkAround(p.at[0], p.at[1], 3 + Math.floor(rr() * 3.4), 3 + Math.floor(rr() * 5), rr); }
  for (const p of P('parking_space')) { const rr = R(p.id); parkAround(p.at[0], p.at[1], 1, 1 + Math.floor(rr() * 2), rr); }
  for (const p of P('motorcycle_parking')) { const rr = R(p.id), [x, y] = outOfBuilding(p.at[0], p.at[1], 1.4); parkAround(x, y, 0, 8 + Math.floor(rr() * 6), rr); }

  yield plan;
  // ================================================================ 4. name boards on the verge
  {
    const pri = new Map(); for (const l of data.labels || []) if (l.kind === 'building' && l.id) pri.set(l.id, l.priority || 3);
    const kinds = new Set(['academic', 'admin', 'hall', 'amenity']);
    const list = buildings.filter(b => b.name && (kinds.has(b.kind) || b.short) && !/^main building$/i.test(b.name) && !/construction/i.test(b.tags?.building || ''))
      .sort((p, q) => (pri.get(p.id) || 4) - (pri.get(q.id) || 4) || (q.area || 0) - (p.area || 0));
    const placed = new PointGrid(30), max = low ? 36 : 84, seenName = new Set();
    for (const b of list) {
      if (plan.boards.length >= max) break;
      const title = b.short || null, name = String(b.label || b.name).replace(/\s*\([^)]*\)\s*$/, '');
      const key = (title || name).toLowerCase(); if (seenName.has(key)) continue;
      // candidate spots: where the footprint comes closest to a road, then to a footway
      const f = b.footprint, cands = [];
      for (let i = 0; i < f.length; i++) {
        const p = f[i], q = f[(i + 1) % f.length];
        for (const t of [0, 0.5]) {
          const x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
          const w = gVeh.nearest(x, y, 34); if (w) cands.push({ d: w.d - w.it.hw, w, kerb: 0.8 });
          const fw = gFoot.nearest(x, y, 16, (it) => it.ref.r.kind !== 'steps'); if (fw) cands.push({ d: fw.d - fw.it.hw + 14, w: fw, kerb: 0.45 });
        }
      }
      cands.sort((p, q) => p.d - q.d);
      let done = false;
      for (const c of cands.slice(0, 6)) {
        if (done) break;
        const it = c.w.it, dx = it.bx - it.ax, dy = it.by - it.ay, l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l;
        // which side of the way is the building on?
        let sx = -uy, sy = ux; if ((b.centroid[0] - c.w.px) * sx + (b.centroid[1] - c.w.py) * sy < 0) { sx = -sx; sy = -sy; }
        for (const sl of [0, 3, -3, 6, -6]) {
          const off = it.hw + c.kerb + 0.75;
          const x = c.w.px + ux * sl + sx * off, y = c.w.py + uy * sl + sy * off;
          if (placed.hit(x, y, 24, 0, 30) || !okBox(x, y, ux, uy, 1.3, 0.3)) continue;
          plan.boards.push({ x, y, rot: faceRot(-sx, -sy), title, name, id: b.id });
          placed.add(x, y, 0); claimBox(x, y, ux, uy, 1.3, 0.45); seenName.add(key); done = true; break;
        }
      }
    }
  }

  yield plan;
  // ================================================================ 5. lamps along the roads
  {
    const lamps = new PointGrid(20);
    const isMain = (o) => !!o.r.name || o.hw >= 3 || o.r.kind !== 'service';
    // main roads every ~35 m; an unnamed service road only when it is a real through road
    // (long), and sparser; driveways and parking aisles get none
    const order = veh.filter(o => o.len >= (isMain(o) ? 48 : 140)).sort((p, q) => (isMain(q) ? 1 : 0) - (isMain(p) ? 1 : 0) || q.len - p.len);
    for (const o of order) {
      const main = isMain(o); if (low && !main) continue;
      const rr = R(o.r.id), spacing = main ? 35 : 58, off = o.hw + 0.8 + 0.65;   // on the grass verge, clear of the kerb
      let s = spacing * (0.25 + 0.4 * rr()), k = rr() < 0.5 ? 0 : 1;
      for (; s < o.len - 5; s += spacing, k++) {
        const side0 = k % 2 ? 1 : -1; let done = false;
        for (const side of [side0, -side0]) {
          if (done) break;
          for (const ds of [0, 3.5, -3.5, 7, -7]) {
            const q = pointAt(o.line, o.cum, s + ds);
            const x = q.x - q.uy * off * side, y = q.y + q.ux * off * side;
            if (lamps.hit(x, y, main ? 18 : 22, 0, 24) || !ok(x, y, 0.45) || inCrown(x, y, LAMP_TOP)) continue;
            plan.lamps.push({ x, y, rot: Math.atan2(q.uy, q.ux), main });
            lamps.add(x, y, 0); occ.add(x, y, 0.45); done = true; break;
          }
        }
      }
    }
  }

  yield plan;
  // ================================================================ 6. benches where a footway runs beside a lawn
  {
    const benches = new PointGrid(20); for (const b of plan.benches) benches.add(b.x, b.y, 0);
    let n = 0;
    for (const o of foot) {
      if (o.r.kind === 'steps' || !o.flat || o.len < 18) continue;
      const rr = R(o.r.id);
      for (let s = 6 + rr() * 12; s < o.len - 5; s += 22 + rr() * 12) {
        const q = pointAt(o.line, o.cum, s), off = o.hw + 0.45 + 0.5;
        const sides = rr() < 0.5 ? [1, -1] : [-1, 1];
        for (const side of sides) {
          const x = q.x - q.uy * off * side, y = q.y + q.ux * off * side;
          if (!areaHit(x - q.uy * 2.2 * side, y + q.ux * 2.2 * side, LAWN) && !areaHit(x, y, LAWN)) continue;
          if (benches.hit(x, y, 15, 0, 20) || !okBox(x, y, q.ux, q.uy, 0.9, 0.34)) continue;
          plan.benches.push({ x, y, rot: faceRot(q.uy * side, -q.ux * side), type: 'wood', s: 1 });
          benches.add(x, y, 0); claimBox(x, y, q.ux, q.uy, 0.9, 0.4);
          if (n++ % 3 === 0) {                                       // a litter bin by every third bench
            const bx = x + q.ux * 1.75, by = y + q.uy * 1.75;
            if (ok(bx, by, 0.5)) { plan.bins.push({ x: bx, y: by, rot: faceRot(q.uy * side, -q.ux * side) }); occ.add(bx, by, 0.7); }
          }
          break;
        }
      }
    }
    // and one by each gazebo and bus stop that has none yet
    for (const g of plan.gazebos) { if (plan.bins.some(b => hyp(b.x - g.x, b.y - g.y) < 12)) continue; const a = g.rot; const x = g.x + Math.cos(a) * 3.2, y = g.y + Math.sin(a) * 3.2; if (ok(x, y, 0.5)) { plan.bins.push({ x, y, rot: g.rot }); occ.add(x, y, 0.7); } }
  }

  yield plan;
  // ================================================================ 7. bollards where a footpath meets a road
  {
    const done = new PointGrid(6);
    for (const o of foot) {
      if (o.r.kind === 'steps' || o.r.kind === 'track' || !o.flat || o.len < 10 || o.hw > 1.3) continue;
      for (const end of [0, 1]) {
        const e = end ? o.line[o.line.length - 1] : o.line[0];
        if (gVeh.clearance(e[0], e[1], 8) > 1.4) continue;             // this end is not at a road
        // walk in from the road until we are just past its kerb
        let q = null;
        for (let s = 0.5; s < Math.min(9, o.len * 0.5); s += 0.5) { const c = pointAt(o.line, o.cum, end ? o.len - s : s); if (gVeh.clearance(c.x, c.y, 8) >= 0.8 + 0.7) { q = c; break; } }
        if (!q) continue;
        const off = o.hw + 0.45 + 0.22;
        for (const side of [1, -1]) {
          const x = q.x - q.uy * off * side, y = q.y + q.ux * off * side;
          if (done.hit(x, y, 1.2, 0, 2) || !ok(x, y, 0.16)) continue;
          plan.bollards.push({ x, y }); done.add(x, y, 0); occ.add(x, y, 0.3);
        }
      }
    }
  }

  yield plan;
  // ================================================================ 8. finger posts where named roads meet
  // A junction is the end of one named road on (or at the end of) another named road. The
  // post stands in the widest corner between the arms, one arm per road leaving the junction.
  {
    const named = veh.filter(o => o.r.name && o.len >= 30);
    const posts = new PointGrid(40), max = low ? 14 : 34;
    const cands = [];
    for (const o of named) for (const end of [0, 1]) {
      const e = end ? o.line[o.line.length - 1] : o.line[0];
      const arms = [], names = new Set([o.r.name]);
      // this road leaves the junction along its first / last segment
      const q = pointAt(o.line, o.cum, end ? o.len - 6 : 6);
      arms.push({ ux: q.x - e[0], uy: q.y - e[1], name: o.r.name, hw: o.hw });
      gVeh.near(e[0], e[1], 3.5, (it, d, t) => {
        const r = it.ref; if (r === o || !r.r.name) return;
        const dx = it.bx - it.ax, dy = it.by - it.ay, l = hyp(dx, dy) || 1;
        // which ways does the other road run from here?  both, unless this is its end
        const s = (r.cum[r.line.findIndex(p => p[0] === it.ax && p[1] === it.ay)] || 0) + t * l;
        if (s > 5) arms.push({ ux: -dx, uy: -dy, name: r.r.name, hw: r.hw });
        if (s < r.len - 5) arms.push({ ux: dx, uy: dy, name: r.r.name, hw: r.hw });
        names.add(r.r.name);
      });
      if (names.size < 2) continue;
      for (const a of arms) { const l = hyp(a.ux, a.uy) || 1; a.ux /= l; a.uy /= l; a.ang = Math.atan2(a.uy, a.ux); }
      // one arm per direction
      const uniq = [];
      for (const a of arms) if (!uniq.some(b => Math.abs(Math.atan2(Math.sin(a.ang - b.ang), Math.cos(a.ang - b.ang))) < 0.45)) uniq.push(a);
      if (uniq.length < 3) continue;                                    // a bend, not a junction
      cands.push({ x: e[0], y: e[1], arms: uniq, rank: names.size * 10 + uniq.length });
    }
    cands.sort((p, q) => q.rank - p.rank);
    for (const c of cands) {
      if (plan.fingerPosts.length >= max || posts.hit(c.x, c.y, 85, 0, 90)) continue;
      const arms = c.arms.slice().sort((p, q) => p.ang - q.ang);
      // corners between neighbouring arms, widest first
      const gaps = arms.map((a, i) => { const b = arms[(i + 1) % arms.length]; let g = b.ang - a.ang; if (g <= 0) g += TAU; return { a, b, g }; }).sort((p, q) => q.g - p.g);
      let done = false;
      for (const { a, g } of gaps) {
        if (done || g < 0.9) break;
        const mid = a.ang + g / 2, mx = Math.cos(mid), my = Math.sin(mid), hw = Math.max(...arms.map(r => r.hw));
        for (const dist of [hw + 2.4, hw + 3.4, hw + 4.6]) {
          const x = c.x + mx * dist, y = c.y + my * dist;
          if (!ok(x, y, 0.5)) continue;
          // arms point along the roads away from the junction, shown from a little way along
          const fingers = arms.slice(0, 4).map((r, i) => ({ angle: r.ang, y: 2.78 - i * 0.3, name: r.name }));
          plan.fingerPosts.push({ x, y, fingers });
          posts.add(x, y, 0); occ.add(x, y, 0.5); done = true; break;
        }
      }
    }
  }

  plan.stats = {
    fingerPosts: plan.fingerPosts.length, wallPiers: plan.wallPiers.length,
    lamps: plan.lamps.length, lampsMain: plan.lamps.filter(l => l.main).length, benches: plan.benches.length, benchesMapped: plan.benches.filter(b => b.mapped).length,
    bins: plan.bins.length, bollards: plan.bollards.length, racks: plan.racks.length, bikes: plan.bikes.length, cars: plan.cars.length, scooters: plan.scooters.length,
    towers: plan.towers.length, fountains: plan.fountains.length, gazebos: plan.gazebos.length, kiosks: plan.kiosks.length, parasols: plan.parasols.length, atms: plan.atms.length,
    postBoxes: plan.postBoxes.length, flagpoles: plan.flagpoles.length, busStops: plan.busStops.length, boards: plan.boards.length,
    gates: plan.gates.length, gatesNamed: plan.gates.filter(g => g.name).length, cornerPiers: plan.cornerPiers.length,
  };
  return plan;
}
