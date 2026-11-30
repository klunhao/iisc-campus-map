// Where campus life happens (owner: life). Pure data: everything is looked up in
// data/campus.json by kind or name, nothing is placed by hand. If a name is missing from
// the data the thing that needs it is simply left out.
//
//   hotspots       where people are: hostels, messes and canteens, the Main Building, the library,
//                  departments (weighted by floor area). Drives how densely walkers spawn.
//   lines          the five Transvahan e-rickshaw lines with their stops in order, as printed on
//                  the route board (ref/photos/commons-Transvahan_Map_..._2025_.jpg). The stops are
//                  located from building / POI / area names; the roads between two stops are the
//                  shortest way on the vehicle roads (an inference, the board is only a sketch).
//   gatherings     small standing groups: outside every food court, cafe, canteen and kiosk POI,
//                  in front of the J.N. Tata statue, at the bus stop, a guard at each gate.
//   pitches        sports grounds and playgrounds by name (cricket, football, hockey, tennis...)
//   lawns          grass, gardens and parks, for dozing dogs
import { inRing, boxGrid, ROAD, DRIVE } from './graph.js';

const FOOD = new Set(['food_court', 'cafe', 'restaurant', 'fast_food']);

// Transvahan lines, stops in board order. Keys refer to STOPS below.
export const TRANSVAHAN = [
  { id: 'red', stops: ['mainGate', 'library', 'nesara', 'newHostels', 'sarvam', 'facultyClub', 'bioSci', 'dGate'] },
  { id: 'green', stops: ['mainGate', 'library', 'health', 'nesara', 'council', 'ece', 'bazaar', 'facQuarters', 'heQuarters', 'cvh', 'cvhGate'] },
  { id: 'blue', stops: ['maramma', 'dhawan', 'iap', 'civil', 'serc', 'mbu', 'ipc', 'library', 'council', 'ece', 'bioSci', 'dGate'] },
  { id: 'orange', stops: ['underpass', 'civil', 'mech', 'serc', 'cgpl', 'ipc', 'icer', 'library', 'newHostels', 'nBlock', 'sarvam'] },
  { id: 'purple', stops: ['securityGate', 'ipc', 'mainGuest', 'jncGuest', 'ece', 'bazaar', 'heQuarters', 'cvhGate'] },
];
// How each stop is found in the data: b = building name, p = POI name, a = area name,
// gate = campus road end on a public road of that name, tunnelNear = end of the vehicle underpass
// nearest to that building.
const STOPS = {
  mainGate: { p: /^IISc Main Gate$/i, end: true },
  securityGate: { p: /^Security Gate$/i, end: true },
  dGate: { p: /^D Gate$/i, end: true },
  cvhGate: { gate: /New BEL Road/i, nearB: /Centenary Visitors House/i, end: true },
  maramma: { gate: /Maramma/i, end: true },
  underpass: { tunnelNear: /Society for Innovation and Development/i, end: true },
  library: { b: /JRD Tata Memorial Library/i },
  nesara: { b: /^Nesara/i },
  newHostels: { b: /^New Hostel Complex/i },
  sarvam: { b: /^Sarvam Complex/i },
  facultyClub: { b: /^Faculty Club/i },
  bioSci: { b: /^Division of Biological Sciences/i },
  health: { b: /^Health Centre/i },
  council: { b: /^Student Council Office/i },
  ece: { b: /^Department of Electrical Communication Engineering/i },
  bazaar: { b: /^Janata Bazaar/i },
  facQuarters: { a: /^IISc NE Quarters/i },
  heQuarters: { a: /^IISc HE Quarters/i },
  cvh: { b: /^Centenary Visitors House/i },
  dhawan: { p: /^Satish Dhawan Auditorium/i },
  iap: { b: /^Instrumentation and Applied Physics/i },
  civil: { b: /^Civil Engineering/i },
  serc: { b: /^Supercomputer Education and Research Centre/i },
  mbu: { b: /^Molecular Biophysics/i },
  ipc: { b: /^Inorganic and Physical Chemistry/i },
  mech: { b: /^Mechanical Engineering/i },
  cgpl: { b: /^Combustion, Gasification/i },
  icer: { b: /^Interdisciplinary Centre for Energy Research/i },
  nBlock: { b: /^N-Block/i },
  mainGuest: { b: /^Main Guest House/i },
  jncGuest: { b: /^JNC Guest House/i },
};

const ringArea = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; };
const ringMid = (r) => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
const bname = (b) => [b.name, b.short, b.label].filter(Boolean).join(' / ');

// distance from p to segment a-b, and the closest point
function segNear(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 > 1e-12 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const x = ax + dx * t, y = ay + dy * t;
  return [Math.hypot(px - x, py - y), x, y];
}
// the same, distance only (no garbage: these run in the hot loops)
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 > 1e-12 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
  const ex = px - ax - dx * t, ey = py - ay - dy * t;
  return Math.sqrt(ex * ex + ey * ey);
}

/** Spatial tests shared by the placement rules: buildings, water, pitches, roads, the boundary. */
export function makeSpace(data, G) {
  const box = (ring) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };
  const blds = (data.buildings || []).filter(b => b.footprint?.length > 2).map(b => ({ b, bb: box(b.footprint) }));
  const areas = (data.areas || []).filter(a => a.ring?.length > 2).map(a => ({ a, bb: box(a.ring), size: Math.abs(ringArea(a.ring)) }));
  const rings = data.boundary || [];
  const inB = (q, x, y, pad = 0) => x >= q.bb[0] - pad && x <= q.bb[2] + pad && y >= q.bb[1] - pad && y <= q.bb[3] + pad;
  // grids, so each test only looks at what is near
  const bGrid = boxGrid(32), aGrid = boxGrid(48), sGrid = boxGrid(16);
  blds.forEach((q, i) => bGrid.add(q.bb[0], q.bb[1], q.bb[2], q.bb[3], i));
  areas.forEach((q, i) => aGrid.add(q.bb[0], q.bb[1], q.bb[2], q.bb[3], i));
  // road and path segments, flat: ends, half width + margin, vehicle road or not
  const seg = { ax: [], ay: [], bx: [], by: [], hw: [], road: [] };
  let hwMax = 0;
  if (G) for (let e = 0; e < G.nEdges; e++) {
    const E = G.edges[e], hw = E.width / 2 + (E.cls === ROAD ? 0.8 : 0.45);
    hwMax = Math.max(hwMax, hw);
    for (let i = 0; i + 1 < E.pts.length; i++) {
      const a = E.pts[i], b = E.pts[i + 1], id = seg.ax.length;
      seg.ax.push(a[0]); seg.ay.push(a[1]); seg.bx.push(b[0]); seg.by.push(b[1]); seg.hw.push(hw); seg.road.push(E.cls === ROAD ? 1 : 0);
      sGrid.add(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), id);
    }
  }
  // scratch for the grid callbacks
  let qx = 0, qy = 0, qd = 0, qOnly = false, qHit = null;
  const bTest = (i) => { const q = blds[i]; if (!qHit && inB(q, qx, qy) && inRing(q.b.footprint, qx, qy) && !(q.b.holes || []).some(h => inRing(h, qx, qy))) qHit = q.b; };
  const wTest = (i) => {
    const q = blds[i]; if (!inB(q, qx, qy, qd)) return;
    const f = q.b.footprint;
    for (let k = 0; k < f.length; k++) { const a = f[k], b = f[(k + 1) % f.length]; const d = segDist(qx, qy, a[0], a[1], b[0], b[1]); if (d < qd) qd = d; }
  };
  const sTest = (i) => { if (qOnly && !seg.road[i]) return; const d = segDist(qx, qy, seg.ax[i], seg.ay[i], seg.bx[i], seg.by[i]) - seg.hw[i]; if (d < qd) qd = d; };
  let aKinds = null, aHit = null, aSize = 0;
  const aTest = (i) => {
    const q = areas[i];
    if (aKinds && !aKinds.includes(q.a.kind)) return;
    if (aHit === q.a || !inB(q, qx, qy) || (aHit && q.size >= aSize)) return;
    if (inRing(q.a.ring, qx, qy) && !(q.a.holes || []).some(h => inRing(h, qx, qy))) { aHit = q.a; aSize = q.size; }
  };
  const S = {
    /** the building whose footprint holds (x, y), or null */
    building(x, y) { qx = x; qy = y; qHit = null; bGrid.each(x, y, x, y, bTest); return qHit; },
    /** distance to the nearest building wall (capped at `max`) */
    wallDist(x, y, max = 6) { qx = x; qy = y; qd = max; bGrid.each(x - max, y - max, x + max, y + max, wTest); return qd; },
    /** nearest point on the wall of building b to (x, y): [px, py, outward nx, ny] */
    wallPoint(b, x, y) {
      const f = b.footprint; let best = null;
      for (let i = 0; i < f.length; i++) { const a = f[i], c = f[(i + 1) % f.length]; const r = segNear(x, y, a[0], a[1], c[0], c[1]); if (!best || r[0] < best[0]) best = [r[0], r[1], r[2], c[0] - a[0], c[1] - a[1]]; }
      const l = Math.hypot(best[3], best[4]) || 1, sgn = ringArea(f) > 0 ? 1 : -1;      // outward = right of a CCW edge
      return [best[1], best[2], (best[4] / l) * sgn, (-best[3] / l) * sgn];
    },
    /** kind of the landuse area at (x, y): the most specific (smallest) one wins, or null */
    area(x, y, kinds) { qx = x; qy = y; aKinds = kinds || null; aHit = null; aSize = 0; aGrid.each(x, y, x, y, aTest); return aHit; },
    inCampus(x, y) { for (const r of rings) if (inRing(r, x, y)) return true; return false; },
    /** clear distance to the edge of the nearest road or path ribbon (negative = on it), capped at `max` */
    roadClear(x, y, onlyRoads = false, max = 40) {
      if (!G) return max;
      qx = x; qy = y; qOnly = onlyRoads;
      // look close first; only widen the search when nothing that near was found
      for (const r of [6, 18, max]) {
        qd = r; const R = r + hwMax;
        sGrid.each(x - R, y - R, x + R, y + R, sTest);
        if (qd < r) return qd;
      }
      return max;
    },
    /** can a person stand here? off the roads, outside walls, not in water, a pitch or a works site */
    standable(x, y, clear = 0.5) {
      if (!S.inCampus(x, y) || S.building(x, y)) return false;
      if (S.wallDist(x, y, clear + 0.4) < clear) return false;
      if (S.area(x, y, ['water', 'fountain', 'pitch', 'construction'])) return false;
      return S.roadClear(x, y, true) > 0.2;
    },
  };
  return S;
}

export function findPlaces(data, G, space) {
  const S = space || makeSpace(data, G);
  const blds = data.buildings || [], pois = data.pois || [], areas = data.areas || [];
  const out = { hotspots: [], lines: [], stops: {}, gatherings: [], pitches: [], lawns: [], gates: [] };

  // ---- hotspots ----------------------------------------------------------------------------
  const spot = (x, y, a, sig) => out.hotspots.push({ x, y, a, sig });
  for (const b of blds) {
    const area = b.area || Math.abs(ringArea(b.footprint)); if (area < 120) continue;
    const size = Math.min(1.6, Math.max(0.5, Math.sqrt(area) / 40)), n = bname(b);
    let a = 0;
    if (/main building/i.test(n)) a = 4.5;
    else if (/library/i.test(n)) a = 3.2;
    else if (b.kind === 'residential' && /hostel|block|mess|apartment/i.test(n)) a = 2.6 * size;
    else if (b.kind === 'amenity') a = 2.4;
    else if (b.kind === 'academic') a = 1.1 * size;
    else if (b.kind === 'admin' || b.kind === 'hall') a = 1.3;
    else if (b.kind === 'residential') a = 0.5 * size;
    if (a) spot(b.centroid[0], b.centroid[1], a, 55 + 20 * size);
  }
  for (const p of pois) {
    if (FOOD.has(p.kind)) spot(p.at[0], p.at[1], 3, 42);
    else if (p.kind === 'gate' || p.kind === 'bus_stop') spot(p.at[0], p.at[1], 1.2, 40);
  }
  /** people density at a point: 1 in the woods, up to ~9 between the hostels */
  out.density = (x, y) => {
    let v = 1;
    for (const h of out.hotspots) { const dx = x - h.x, dy = y - h.y, d2 = dx * dx + dy * dy, s2 = h.sig * h.sig; if (d2 < 9 * s2) v += h.a * Math.exp(-d2 / (2 * s2)); }
    return Math.min(9, v);
  };

  // ---- gates: where a campus vehicle road meets a public road -----------------------------
  const ctxRoads = (data.context?.roads || []).filter(c => c.line?.length > 1);
  const cGrid = boxGrid(32), cSeg = [];
  ctxRoads.forEach((c, ci) => { for (let i = 1; i < c.line.length; i++) { const a = c.line[i - 1], b = c.line[i]; cGrid.add(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), cSeg.length); cSeg.push([ci, a, b]); } });
  for (const r of data.roads || []) {
    if (!['service', 'residential', 'unclassified', 'tertiary'].includes(r.kind) || !r.line || r.line.length < 2) continue;
    for (const end of [0, r.line.length - 1]) {
      const p = r.line[end], q = r.line[end ? end - 1 : 1];
      let best = null;
      cGrid.each(p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3, (k) => { const [ci, a, b] = cSeg[k]; const d = segDist(p[0], p[1], a[0], a[1], b[0], b[1]); if (d < 3 && (!best || d < best.d)) best = { d, name: ctxRoads[ci].name || '' }; });
      if (!best) continue;
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      out.gates.push({ x: p[0], y: p[1], inx: (q[0] - p[0]) / l, iny: (q[1] - p[1]) / l, road: best.name, width: r.width || 4.5 });
    }
  }

  // ---- Transvahan stops ---------------------------------------------------------------------
  const findB = (re) => blds.filter(b => re.test(bname(b)));
  const locate = (def) => {
    if (def.b) { const l = findB(def.b); if (!l.length) return null; return [l.reduce((s, b) => s + b.centroid[0], 0) / l.length, l.reduce((s, b) => s + b.centroid[1], 0) / l.length]; }
    if (def.p) { const p = pois.find(q => def.p.test(q.name || '')); return p ? [p.at[0], p.at[1]] : null; }
    if (def.a) { const a = areas.find(q => def.a.test(q.name || '')); return a ? ringMid(a.ring) : null; }
    if (def.gate) {
      const l = out.gates.filter(g => def.gate.test(g.road)); if (!l.length) return null;
      const near = def.nearB ? findB(def.nearB)[0]?.centroid : null;
      if (near) l.sort((p, q) => Math.hypot(p.x - near[0], p.y - near[1]) - Math.hypot(q.x - near[0], q.y - near[1]));
      return [l[0].x + l[0].inx * 6, l[0].y + l[0].iny * 6];
    }
    if (def.tunnelNear && G) {
      const b = findB(def.tunnelNear)[0]; let best = null;
      for (const E of G.edges) {
        if (!E.tunnel || E.cls !== ROAD) continue;
        for (const p of [E.pts[0], E.pts[E.pts.length - 1]]) { const d = b ? Math.hypot(p[0] - b.centroid[0], p[1] - b.centroid[1]) : 0; if (!best || d < best.d) best = { d, p }; }
      }
      return best ? [best.p[0], best.p[1]] : null;
    }
    return null;
  };
  for (const [k, def] of Object.entries(STOPS)) { const at = locate(def); if (at) out.stops[k] = { key: k, x: at[0], y: at[1], end: !!def.end }; }
  // put each stop on the vehicle road network: a through road if one is near, else any road
  if (G) {
    const comp = G.components(DRIVE), core = G.core(DRIVE);
    const inMain = (e) => (G.dMask[e * 2] & DRIVE) && comp[G.edges[e].a] === comp.main;
    for (const s of Object.values(out.stops)) {
      let hit = s.end ? null : G.nearest(s.x, s.y, (e) => inMain(e) && core[e] && !G.edges[e].tunnel);
      if (!hit || hit.d > 110) { const any = G.nearest(s.x, s.y, (e) => inMain(e) && !G.edges[e].tunnel); if (any && (!hit || any.d < hit.d - 40)) hit = any; }
      if (!hit || hit.d > 160) { s.off = true; continue; }
      s.rx = hit.x; s.ry = hit.y; s.ri = G.edges[hit.e].road; s.dist = hit.d;
    }
  }
  for (const L of TRANSVAHAN) {
    const stops = L.stops.map(k => out.stops[k]).filter(s => s && !s.off);
    if (stops.length >= 2) out.lines.push({ id: L.id, stops });
  }

  // ---- gatherings ---------------------------------------------------------------------------
  // a clear spot near an anchor: outside the building the anchor sits in, off the road
  const clearSpot = (x, y, rand) => {
    const b = S.building(x, y);
    let cx = x, cy = y;
    if (b) { const w = S.wallPoint(b, x, y); cx = w[0] + w[2] * 3.2; cy = w[1] + w[3] * 3.2; }
    for (let k = 0; k < 28; k++) {
      const r = k === 0 ? 0 : 1.5 + k * 0.45, a = rand() * 6.283;
      const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
      if (S.standable(px, py, 1.6) && S.roadClear(px, py) > 0.9) return [px, py];
    }
    return null;
  };
  const gather = (x, y, n, kind, opt = {}) => out.gatherings.push({ x, y, n, kind, ...opt });
  out.clearSpot = clearSpot;
  for (const p of pois) {
    if (FOOD.has(p.kind)) gather(p.at[0], p.at[1], p.kind === 'food_court' || p.kind === 'restaurant' ? 5 : 4, 'chat', { seek: true });
    else if (p.kind === 'kiosk') gather(p.at[0], p.at[1], 3, 'chat', { seek: true });
    else if (p.kind === 'bus_stop') gather(p.at[0], p.at[1], 3, 'wait', { seek: true });
    else if (p.kind === 'memorial' && /statue/i.test(p.name || '')) {
      // the J.N. Tata statue faces the Main Building: visitors stand on that side, looking at it
      const mb = blds.find(b => /^main building/i.test(b.name || ''));
      if (mb) { const dx = mb.centroid[0] - p.at[0], dy = mb.centroid[1] - p.at[1], l = Math.hypot(dx, dy) || 1; gather(p.at[0] + (dx / l) * 9, p.at[1] + (dy / l) * 9, 4, 'look', { lookAt: [p.at[0], p.at[1]] }); }
    }
  }
  for (const g of out.gates) {
    // a guard beside the road, a few metres inside the gate
    const side = 1, off = g.width / 2 + 1.7;
    gather(g.x + g.inx * 5 - g.iny * off * side, g.y + g.iny * 5 + g.inx * off * side, 1, 'guard', { lookAt: [g.x + g.inx * 5, g.y + g.iny * 5] });
  }

  // ---- pitches and playgrounds ----------------------------------------------------------------
  for (const a of areas) {
    if (a.kind !== 'pitch' && a.kind !== 'playground') continue;
    const n = a.name || '', area = Math.abs(ringArea(a.ring));
    let sport = 'play';
    if (/cricket/i.test(n)) sport = 'cricket';
    else if (/football|soccer/i.test(n)) sport = 'football';
    else if (/hockey/i.test(n)) sport = 'hockey';
    else if (/tennis|badminton/i.test(n)) sport = 'tennis';
    else if (/basket|volley/i.test(n)) sport = 'court';
    else if (a.kind === 'playground') sport = 'kids';
    out.pitches.push({ id: a.id, name: n, sport, ring: a.ring, area, mid: ringMid(a.ring) });
  }

  // ---- lawns ------------------------------------------------------------------------------------
  for (const a of areas) if (['grass', 'garden', 'park'].includes(a.kind)) out.lawns.push({ id: a.id, ring: a.ring, holes: a.holes || [], area: Math.abs(ringArea(a.ring)), mid: ringMid(a.ring) });
  return out;
}
