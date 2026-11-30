// Build campuses/iisc/campus.json from campuses/iisc/raw/* (Overpass "out geom" results + Overture footprints).
// Schema is fixed by CONTRACT.md; this script only improves the contents and adds fields.
//
//   node tools/build-data.mjs            (from anywhere; paths are relative to the repo root)
//
// v1 adds: geometry cleaning, Overture gap fill (source:'overture'), height estimates
// (heightSource:'estimate'), reviewed kinds, short/depts labels, data/overrides.json,
// merged roads with bridge/tunnel/layer flags, clipped context, data.labels.
// v2 adds: every campus gate as a poi (named from the 2019 and Open Day 2026 maps, with
// priority / closed / minor / aliases), tenants from the official map indexes (depts, places,
// aliases, map2019 numbers), construction:true, Overture pieces of one roof joined (merge),
// outer road labels placed along the campus edge.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const F = (p) => path.join(ROOT, p);
const readJSON = (p) => JSON.parse(fs.readFileSync(F(p), 'utf8'));

const raw = readJSON('campuses/iisc/raw/osm_campus.json');
const ctxRaw = readJSON('campuses/iisc/raw/osm_context.json');
const CAMPUS_REL = 9676004;
const CONTEXT_MARGIN = 1200; // metres around the campus bbox kept in data.context
const warnings = [];
const warn = (m) => warnings.push(m);
// data/overrides.json (hand-checked corrections): read once here, applied in stages below
let OVR = null;
if (fs.existsSync(F('campuses/iisc/overrides.json'))) { try { OVR = readJSON('campuses/iisc/overrides.json'); } catch (e) { warn(`data/overrides.json is not valid JSON (${e.message}): ignored`); } }

// ---------- projection (local metres, x = east, y = north) ----------
const campusRel = raw.elements.find(e => e.type === 'relation' && e.id === CAMPUS_REL);
const lat0 = (campusRel.bounds.minlat + campusRel.bounds.maxlat) / 2;
const lon0 = (campusRel.bounds.minlon + campusRel.bounds.maxlon) / 2;
const KX = 111320 * Math.cos(lat0 * Math.PI / 180), KY = 110574;
const round = (v) => Math.round(v * 100) / 100;
const r1 = (v) => Math.round(v * 10) / 10;
const P = (pt) => [round((pt.lon - lon0) * KX), round((pt.lat - lat0) * KY)];
const PLL = ([lon, lat]) => [round((lon - lon0) * KX), round((lat - lat0) * KY)];

// ---------- geometry helpers ----------
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const closed = (r) => r.length > 2 && same(r[0], r[r.length - 1]);
const open = (r) => (closed(r) ? r.slice(0, -1) : r);
const area = (r) => { let a = 0; for (let i = 0, n = r.length; i < n; i++) { const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % n]; a += x1 * y2 - x2 * y1; } return a / 2; };
const ccw = (r) => (area(r) < 0 ? r.slice().reverse() : r);
const cw = (r) => (area(r) > 0 ? r.slice().reverse() : r);
const polyArea = (ring, holes = []) => Math.abs(area(ring)) - holes.reduce((s, h) => s + Math.abs(area(h)), 0);
const centroid = (r) => { let x = 0, y = 0, a = 0; for (let i = 0, n = r.length; i < n; i++) { const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % n]; const f = x1 * y2 - x2 * y1; a += f; x += (x1 + x2) * f; y += (y1 + y2) * f; } a *= 3; return a ? [round(x / a), round(y / a)] : r[0]; };
const bboxOf = (r) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
const bboxHit = (p, q, m = 0) => p[0] <= q[2] + m && q[0] <= p[2] + m && p[1] <= q[3] + m && q[1] <= p[3] + m;
function inside([x, y], r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
const insidePoly = (p, ring, holes = []) => inside(p, ring) && !holes.some(h => inside(p, h));
function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy; let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function segX(a, b, c, d) { // proper intersection parameter t on a-b, or null
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1]; const den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9 ? t : null;
}
function selfIntersects(r) { const n = r.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segX(r[i], r[(i + 1) % n], r[j], r[(j + 1) % n]) != null) return true; } return false; }
function hull(pts) { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
// Remove duplicate nodes, sub-jitter collinear points and zero-width spikes from a ring (not closed).
function cleanRing(ring, { eps = 0.05, jitter = 0.04, minArea = 1 } = {}) {
  let r = open(ring).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1]));
  let changed = true, guard = 0;
  while (changed && guard++ < 20) {
    changed = false; const o = [];
    for (let i = 0; i < r.length; i++) { const p = r[i], prev = o.length ? o[o.length - 1] : null; if (prev && dist(p, prev) < eps) { changed = true; continue; } o.push(p); }
    while (o.length > 1 && dist(o[0], o[o.length - 1]) < eps) { o.pop(); changed = true; }
    r = o; if (r.length < 3) return null;
    const k = [];
    for (let i = 0, n = r.length; i < n; i++) { const a = r[(i + n - 1) % n], p = r[i], b = r[(i + 1) % n]; if (dist(a, b) < eps || segDist(p, a, b) < jitter) { changed = true; continue; } k.push(p); }
    if (k.length < 3) return null; r = k;
  }
  if (Math.abs(area(r)) < minArea) return null;
  return r;
}
function dp(line, tol) { // Douglas-Peucker on an open line
  if (line.length < 3) return line; const keep = new Uint8Array(line.length); keep[0] = keep[line.length - 1] = 1; const st = [[0, line.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = -1, md = tol; for (let i = a + 1; i < b; i++) { const d = segDist(line[i], line[a], line[b]); if (d > md) { md = d; m = i; } } if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  return line.filter((_, i) => keep[i]);
}
function dpRing(r, tol) { // simplify a ring, anchored at its two most distant-ish points
  if (r.length < 5) return r; let far = 0, fd = 0; for (let i = 1; i < r.length; i++) { const d = dist(r[0], r[i]); if (d > fd) { fd = d; far = i; } }
  const a = dp(r.slice(0, far + 1), tol), b = dp(r.slice(far).concat([r[0]]), tol); const o = a.concat(b.slice(1, -1)); return o.length >= 3 ? o : r;
}
function fixRing(ring, what, opts) { // clean + make simple; returns ring or null
  let r = cleanRing(ring, opts); if (!r) return null;
  if (selfIntersects(r)) {
    const s = cleanRing(dpRing(r, 0.3), opts);
    if (s && !selfIntersects(s)) { warn(`${what}: self-intersection removed by simplifying`); r = s; }
    else { warn(`${what}: self-intersecting ring replaced by its convex hull`); r = hull(r); }
  }
  return r;
}
function fixPoly(poly, what, opts) { // {ring, holes} -> cleaned, CCW outer, CW holes, or null
  const ring = fixRing(poly.ring, what, opts); if (!ring) return null;
  const holes = []; for (const h of poly.holes || []) { const c = fixRing(h, `${what} hole`, { ...opts, minArea: 2 }); if (c && c.every(p => inside(p, ring) || ring.some(q => dist(p, q) < 0.2))) holes.push(cw(c)); }
  return { ring: ccw(ring), holes };
}
function joinWays(ways) { // ways: arrays of [x,y]; returns closed rings (without repeated last point)
  const rings = []; const pool = ways.map(w => w.slice());
  while (pool.length) {
    let cur = pool.shift(); let guard = 0;
    while (!closed(cur) && guard++ < 1000) {
      const end = cur[cur.length - 1];
      const i = pool.findIndex(w => same(w[0], end) || same(w[w.length - 1], end));
      if (i < 0) break;
      let w = pool.splice(i, 1)[0]; if (!same(w[0], end)) w = w.slice().reverse();
      cur = cur.concat(w.slice(1));
    }
    if (cur.length >= 4) rings.push(open(cur));
  }
  return rings;
}
function polygonsOf(e) { // -> [{ring, holes}] (raw, uncleaned)
  if (e.type === 'way' && e.geometry) { const r = e.geometry.map(P); return closed(r) ? [{ ring: open(r), holes: [] }] : []; }
  if (e.type === 'relation' && e.members) {
    const outers = joinWays(e.members.filter(m => m.type === 'way' && m.role !== 'inner' && m.geometry).map(m => m.geometry.map(P)));
    const inners = joinWays(e.members.filter(m => m.type === 'way' && m.role === 'inner' && m.geometry).map(m => m.geometry.map(P)));
    return outers.map(o => ({ ring: o, holes: inners.filter(h => inside(h[0], o)) }));
  }
  return [];
}
// Share of polygon A's area covered by any polygon in `others` (grid sampling, good to a few %).
function coveredShare(A, others) {
  const bb = bboxOf(A.ring); const cand = others.filter(o => bboxHit(bb, o.bb)); if (!cand.length) return 0;
  const step = Math.max(0.4, Math.min(2, Math.sqrt(Math.abs(area(A.ring))) / 14)); let n = 0, hit = 0;
  for (let x = bb[0] + step / 2; x < bb[2]; x += step) for (let y = bb[1] + step / 2; y < bb[3]; y += step) {
    if (!insidePoly([x, y], A.ring, A.holes)) continue; n++;
    if (cand.some(o => insidePoly([x, y], o.ring, o.holes))) hit++;
  }
  return n ? hit / n : 1;
}
// Union of footprints that touch or overlap (Overture splits some roofs into pieces): rasterised
// on an s-metre grid (pieces grown by 6 cm so hairline seams close), traced along cell edges
// with the filled side on the left (outer ring CCW, holes CW), then simplified. Good to about s.
function unionRings(rings, s = 0.25) {
  const bb = rings.map(bboxOf).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const x0 = bb[0] - 2 * s, y0 = bb[1] - 2 * s, W = Math.ceil((bb[2] - x0) / s) + 3, H = Math.ceil((bb[3] - y0) / s) + 3;
  const g = new Uint8Array(W * H);
  const filled = (p) => rings.some(r => inside(p, r)) || rings.some(r => r.some((q, i) => segDist(p, q, r[(i + 1) % r.length]) < 0.06));
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (filled([x0 + (i + 0.5) * s, y0 + (j + 0.5) * s])) g[j * W + i] = 1;
  const at = (i, j) => (i >= 0 && j >= 0 && i < W && j < H ? g[j * W + i] : 0);
  const out = new Map(); const K = (i, j) => i * 100003 + j;
  const add = (a, b) => { const k = K(a[0], a[1]); if (!out.has(k)) out.set(k, []); out.get(k).push({ a, b, used: false }); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    if (!at(i, j)) continue;
    if (!at(i, j - 1)) add([i, j], [i + 1, j]);
    if (!at(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
    if (!at(i, j + 1)) add([i + 1, j + 1], [i, j + 1]);
    if (!at(i - 1, j)) add([i, j + 1], [i, j]);
  }
  const loops = [];
  for (const list of out.values()) for (const e0 of list) {
    if (e0.used) continue; e0.used = true; const loop = [e0.a]; let e = e0, guard = 0;
    while (guard++ < W * H * 4) {
      const cand = (out.get(K(e.b[0], e.b[1])) || []).filter(c => !c.used); if (!cand.length) break;
      const dx = e.b[0] - e.a[0], dy = e.b[1] - e.a[1];   // at a pinch take the leftmost turn: loops stay simple
      cand.sort((p, q) => { const t = (c) => { const ex = c.b[0] - c.a[0], ey = c.b[1] - c.a[1]; const cr = dx * ey - dy * ex; return cr > 0 ? 0 : cr === 0 ? 1 : 2; }; return t(p) - t(q); });
      e = cand[0]; e.used = true; loop.push(e.a);
    }
    if (loop.length >= 4) loops.push(loop.map(([i, j]) => [x0 + i * s, y0 + j * s]));
  }
  const simple = loops.map(l => cleanRing(dpRing(cleanRing(l, { eps: 0.01, jitter: 0.01, minArea: 0.5 }) || l, s * 1.4), { minArea: 2 })).filter(Boolean);
  const outer = simple.filter(r => area(r) > 0).sort((a, b) => area(b) - area(a));
  if (!outer.length) return null;
  if (outer.length > 1) warn(`union: ${outer.length} separate islands, kept the largest (${Math.round(area(outer[0]))} m2)`);
  const holes = simple.filter(r => area(r) < 0 && Math.abs(area(r)) > 2 && inside(r[0], outer[0]));
  return { ring: outer[0], holes };
}
function lineLen(l) { let s = 0; for (let i = 1; i < l.length; i++) s += dist(l[i - 1], l[i]); return s; }
function pointAlong(l, f) { const tot = lineLen(l); let t = tot * f; for (let i = 1; i < l.length; i++) { const d = dist(l[i - 1], l[i]); if (t <= d && d > 0) { const k = t / d; return { at: [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k], angle: Math.atan2(l[i][1] - l[i - 1][1], l[i][0] - l[i - 1][0]) }; } t -= d; } return { at: l[l.length - 1], angle: 0 }; }
// A point well inside a polygon (for labels): centroid if inside, else the best of a coarse grid.
function labelPoint(ring, holes = []) {
  const c = centroid(ring); const dEdge = (p) => { let m = Infinity; for (const r of [ring, ...holes]) for (let i = 0; i < r.length; i++) m = Math.min(m, segDist(p, r[i], r[(i + 1) % r.length])); return m; };
  if (insidePoly(c, ring, holes) && dEdge(c) > 2) return c;
  const bb = bboxOf(ring); let best = c, bd = -1; const n = 16;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = [bb[0] + (bb[2] - bb[0]) * (i + 0.5) / n, bb[1] + (bb[3] - bb[1]) * (j + 0.5) / n]; if (!insidePoly(p, ring, holes)) continue; const d = dEdge(p); if (d > bd) { bd = d; best = p; } }
  return [round(best[0]), round(best[1])];
}

// ---------- classify ----------
// Reviewed against every named building in the extract (see the printed table with --list).
function buildingKind(t, name) {
  const b = t.building || '', n = (name || '').toLowerCase(), am = t.amenity || '';
  if (/auditorium|seminar hall|library|convention|seminar complex/.test(n) || /^(library|theatre|auditorium|conference_centre)$/.test(am)) return 'hall';
  if (/canteen|\bmess\b|cafe|coffee|restaurant|nesara|\bclub\b|gymkhana|bazaar|\bbank\b|post office|health centre|hospital|temple|little elly|vidyalaya|sarvam|bsnl|xerox|pharma|amenit|children care|high school/.test(n)) return 'amenity';
  if (/^(restaurant|fast_food|food_court|cafe|hospital|clinic|kindergarten|school|place_of_worship|bank|post_office|pharmacy|toilets|shelter|community_centre)$/.test(am)) return 'amenity';
  if (/main building|administ|\boffice\b|archives|estate|campus management|consultancy|purchase|security/.test(n)) return 'admin';
  if (/guest house|visitors house|hostel|quarters|apartments|bungl|president's house|\bblock\b/.test(n) || /guest_house|hostel/.test(t.tourism || '') || t.guest_house) return 'residential';
  if (/power station|gas and steam|pump|substation|hangar|workshop|sewage|water tank|garage|transformer/.test(n) || t.power || t.man_made) return 'utility';
  if (/department|centre|center|\blab|laborator|\bunit\b|school|institute|engineering|science|physics|chemistry|biolog|research|facility|studies|mathematics|complex|cell\b|programme/.test(n)) return 'academic';
  if (/^(residential|dormitory|apartments|house|detached|hostel|bungalow|terrace)$/.test(b)) return 'residential';
  if (/^(industrial|warehouse|service|garage|garages|shed|hangar|roof|carport|transformer_tower|hut|toilets)$/.test(b)) return 'utility';
  if (/^(university|college|school)$/.test(b)) return 'academic';
  if (/^(retail|commercial|kiosk|supermarket)$/.test(b)) return 'amenity';
  if (/^(office|government|public)$/.test(b)) return 'admin';
  return 'other';
}
// short labels: OSM short_name first, then a bracketed acronym in the name, then a few
// abbreviations that are in everyday use on campus (road names like "CAOS Road" confirm them).
const SHORT = [
  [/^department of aerospace engineering$/i, 'AE'], [/^mechanical engineering$/i, 'ME'], [/^centre for atmospheric and oceanic sciences$/i, 'CAOS'],
  [/^centre for sustainable technologies/i, 'CST'], [/^centre for contemporary studies$/i, 'CCS'], [/^jrd tata memorial library$/i, 'Library'],
  [/^department of management studies$/i, 'DoMS'], [/^combustion, gasification and propulsion laboratory$/i, 'CGPL'], [/^kendriya vidyalaya iisc$/i, 'KV'],
  [/^centre for infectious disease/i, 'CIDR'], [/^post doctoral \(pd\) block$/i, 'PD Block'],
];
function shortOf(t, name) {
  if (t.short_name) return t.short_name; if (!name) return null;
  for (const [re, s] of SHORT) if (re.test(name)) return s;
  const m = name.match(/\(([A-Za-z-]{2,8})(?:-Block)?\)\s*$/); if (m && /[A-Z]{2}/.test(m[1])) return m[1];
  const blk = name.match(/\(([A-Z]{1,3}-Block)\)/); if (blk) return blk[1];
  return null;
}
// A compact display label for maps: drops "Department of", bracketed asides etc. Never invents words.
function labelText(name) {
  return name.replace(/\s*\((formerly[^)]*|[A-Za-z]{2,8})\)\s*$/i, '').replace(/^Department of /i, '').replace(/,\s*IISc$/i, '').replace(/\s+IISc$/i, '').replace(/\s*-\s*Department of .*$/i, '').trim();
}

// ---------- heights ----------
const FLOOR = { academic: 3.8, admin: 3.8, hall: 4.2, residential: 3.1, amenity: 3.5, utility: 4.5, other: 3.3 };
const heightFromLevels = (levels, kind) => round(levels * FLOOR[kind] + 0.8);
function tagHeight(t) {
  const h = parseFloat(t.height); const l = parseFloat(t['building:levels']);
  // tagged height wins; if the tagged levels cannot fit in it (< 2.7 m a storey) the level count is re-derived
  if (h > 0) return { height: h, levels: l > 0 && h / l >= 2.7 ? l : Math.max(1, Math.round(h / 3.3)), heightSource: 'osm-height' };
  if (l > 0) return { height: round(l * 3.6 + 1), levels: l, heightSource: 'osm-levels' };
  return null;
}
function baseLevels(b) { // from footprint area + kind; IISc academic blocks are mostly 2-4 storeys, hostels 3-6
  const A = b.area, bt = b.tags.building || '';
  switch (b.kind) {
    case 'academic': { const lv = A < 120 ? 1 : A < 900 ? 2 : A < 6000 ? 3 : 4; return /\blab\b|laborator|facility|hangar|workshop/i.test(b.name || '') ? Math.min(lv, 2) : lv; } // old department blocks and lab sheds are 2 storeys
    case 'admin': return A < 250 ? 1 : A < 900 ? 2 : 3;
    case 'hall': return A < 600 ? 1 : 2;                       // tall storeys (FLOOR.hall)
    case 'amenity': return A < 300 ? 1 : 2;
    case 'utility': return 1;
    case 'residential':
      if (bt === 'house' || bt === 'detached' || bt === 'bungalow') return A < 220 ? 1 : 2;
      if (bt === 'dormitory' || bt === 'hostel') return A < 500 ? 2 : A < 2600 ? 3 : 4;
      if (bt === 'apartments') return A < 400 ? 3 : 4;
      return A < 110 ? 1 : A < 700 ? 2 : 3;                    // staff quarters rows, guest houses
    default: return bt === 'construction' ? 2 : A < 150 ? 1 : 2;
  }
}

// ---------- roads ----------
const ROAD_WIDTH = { motorway: 14, trunk: 12, primary: 11, secondary: 9, tertiary: 8, residential: 6, unclassified: 6, service: 4.5, living_street: 5, track: 3, footway: 2, path: 1.6, pedestrian: 4, steps: 2, cycleway: 2, motorway_link: 7, trunk_link: 7, primary_link: 6.5, secondary_link: 6, tertiary_link: 5.5 };
function roadOf(e, id, isContext) {
  const t = e.tags || {}; const kind = t.highway;
  let width = ROAD_WIDTH[kind] || (isContext ? 6 : 3);
  const w = parseFloat(t.width); const lanes = parseInt(t.lanes, 10);
  if (w > 0 && w < 30) width = w;
  else if (kind === 'service') { if (/driveway|parking_aisle|alley/.test(t.service || '')) width = 3.5; else if (t.name) width = 6; if (lanes === 1) width = Math.min(width, 4); }
  const r = { id, kind, name: t.name || null, width, line: e.geometry.map(P) };
  if (t.bridge && t.bridge !== 'no') r.bridge = true;
  if (t.tunnel && t.tunnel !== 'no') r.tunnel = true;
  if (t.covered === 'yes') r.covered = true;
  const layer = parseInt(t.layer, 10); if (layer) r.layer = layer; else if (r.bridge) r.layer = 1; else if (r.tunnel) r.layer = -1;
  if (!isContext && /^(unpaved|dirt|sand|ground|earth|gravel|grass|rock)$/.test(t.surface || '')) r.unpaved = true;
  if (t.oneway === 'yes') r.oneway = true;
  return r;
}
// Join ways that continue each other (same kind/name/width/flags, meeting at a node where no
// third way ends) so each street is one polyline; shared nodes keep the network connected.
function mergeRoads(roads) {
  const key = (p) => p[0] + ',' + p[1];
  const sig = (r) => [r.kind, r.name, r.width, r.bridge, r.tunnel, r.covered, r.layer, r.unpaved, r.oneway].join('|');
  const ends = new Map(); // node -> count of way ends
  const touch = new Map(); // node -> count of ways passing (any vertex)
  for (const r of roads) { for (const p of [r.line[0], r.line[r.line.length - 1]]) ends.set(key(p), (ends.get(key(p)) || 0) + 1); for (const p of new Set(r.line.slice(1, -1).map(key))) touch.set(p, (touch.get(p) || 0) + 1); }
  const live = roads.map(r => ({ ...r, line: r.line.slice() })); let merged = true;
  const bySig = new Map(); for (const r of live) { const s = sig(r); if (!bySig.has(s)) bySig.set(s, []); bySig.get(s).push(r); }
  const out = [];
  for (const group of bySig.values()) {
    merged = true;
    while (merged) {
      merged = false;
      outer: for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
        const a = group[i], b = group[j]; if (a.oneway || closed(a.line) || closed(b.line)) { if (a.oneway && !same(a.line[a.line.length - 1], b.line[0]) && !same(b.line[b.line.length - 1], a.line[0])) continue; if (closed(a.line) || closed(b.line)) continue; }
        const A0 = a.line[0], A1 = a.line[a.line.length - 1], B0 = b.line[0], B1 = b.line[b.line.length - 1];
        const ok = (p) => ends.get(key(p)) === 2 && !touch.get(key(p));
        let line = null;
        if (same(A1, B0) && ok(A1)) line = a.line.concat(b.line.slice(1));
        else if (same(B1, A0) && ok(A0)) line = b.line.concat(a.line.slice(1));
        else if (!a.oneway && same(A1, B1) && ok(A1)) line = a.line.concat(b.line.slice(0, -1).reverse());
        else if (!a.oneway && same(A0, B0) && ok(A0)) line = b.line.slice().reverse().concat(a.line.slice(1));
        if (!line) continue;
        a.line = line; group.splice(j, 1); merged = true; break outer;
      }
    }
    out.push(...group);
  }
  return out;
}
function cleanLine(line) { const o = []; for (const p of line) if (!o.length || !same(p, o[o.length - 1])) o.push(p); return o; }
// Simplify a line but never drop a vertex that another way also uses (junctions keep the network connected).
function dpKeep(line, tol, isShared) {
  if (!tol || line.length < 3) return line; const o = [line[0]]; let a = 0;
  for (let i = 1; i < line.length; i++) if (i === line.length - 1 || isShared(line[i])) { o.push(...dp(line.slice(a, i + 1), tol).slice(1)); a = i; }
  return o;
}
function sharedNodes(roads) { const c = new Map(); for (const r of roads) for (const k of new Set(r.line.map(p => p[0] + ',' + p[1]))) c.set(k, (c.get(k) || 0) + 1); return (p) => c.get(p[0] + ',' + p[1]) > 1; }
function components(roads) { // connected components by shared vertices
  const parent = new Map(); const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
  for (const r of roads) { const ks = r.line.map(p => p[0] + ',' + p[1]); for (const k of ks) if (!parent.has(k)) parent.set(k, k); for (let i = 1; i < ks.length; i++) parent.set(find(ks[i]), find(ks[0])); }
  const comp = new Map(); for (const r of roads) { const c = find(r.line[0][0] + ',' + r.line[0][1]); comp.set(c, (comp.get(c) || 0) + lineLen(r.line)); }
  return [...comp.values()].sort((a, b) => b - a);
}
// Cut a polyline into the pieces for which keep(midpoint) is true, splitting at crossings of `edges`.
function cutLine(line, edges, keep) {
  const pieces = []; let cur = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i]; const ts = [0, 1];
    for (const [c, d] of edges) { const t = segX(a, b, c, d); if (t != null) ts.push(t); }
    ts.sort((x, y) => x - y);
    for (let k = 1; k < ts.length; k++) {
      if (ts[k] - ts[k - 1] < 1e-9) continue;
      const p = [a[0] + (b[0] - a[0]) * ts[k - 1], a[1] + (b[1] - a[1]) * ts[k - 1]], q = [a[0] + (b[0] - a[0]) * ts[k], a[1] + (b[1] - a[1]) * ts[k]];
      if (keep([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) { if (!cur.length) cur.push(p); cur.push(q); } else if (cur.length) { pieces.push(cur); cur = []; }
    }
  }
  if (cur.length) pieces.push(cur);
  return pieces.filter(p => p.length > 1 && lineLen(p) > 3);
}
function clipRingRect(ring, [x0, y0, x1, y1]) { // Sutherland-Hodgman against a rectangle
  const edges = [[(p) => p[0] >= x0, (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])]], [(p) => p[1] >= y0, (a, b) => [a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1]]];
  let r = ring;
  for (const [inF, cut] of edges) { const o = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; const ia = inF(a), ib = inF(b); if (ia) o.push(a); if (ia !== ib) o.push(cut(a, b)); } r = o; if (r.length < 3) return null; }
  return r;
}

const AREA_KIND = (t) => {
  if (t.natural === 'water' || t.water || t.leisure === 'swimming_pool' || t.amenity === 'fountain') return t.amenity === 'fountain' ? 'fountain' : 'water';
  if (t.natural === 'wood' || t.landuse === 'forest') return 'wood';
  if (t.natural === 'scrub' || t.natural === 'grassland' || t.natural === 'heath') return 'scrub';
  if (t.leisure === 'pitch' || t.leisure === 'track') return 'pitch';
  if (t.leisure === 'playground') return 'playground';
  if (t.leisure === 'garden' || t.landuse === 'plant_nursery') return 'garden';
  if (t.leisure === 'park' || t.leisure === 'sports_centre' || t.leisure === 'stadium' || t.landuse === 'recreation_ground' || t.landuse === 'village_green' || t.leisure === 'recreation_ground') return 'park';
  if (t.landuse === 'grass' || t.landuse === 'meadow') return 'grass';
  if (t.amenity === 'parking' || t.landuse === 'garages') return 'parking';
  if (t.landuse === 'construction') return 'construction';
  if (t.landuse === 'residential') return 'residential';
  if (t.landuse === 'commercial' || t.landuse === 'retail') return 'commercial';
  return null;
};
const pick = (t, ks) => { const o = {}; for (const k of ks) if (t[k]) o[k] = t[k]; return o; };
const TAG_KEEP = ['building', 'amenity', 'tourism', 'operator', 'addr:housenumber', 'addr:street', 'alt_name', 'short_name', 'website', 'opening_hours', 'wheelchair', 'construction', 'description', 'name:kn'];

// ================= build =================
const out = { meta: {}, boundary: [], buildings: [], roads: [], areas: [], trees: [], pois: [], minorGates: [], labels: [], context: { roads: [], areas: [] } };
out.boundary = polygonsOf(campusRel).map(p => fixRing(p.ring, 'boundary', { minArea: 100 })).filter(Boolean).map(ccw);
const inCampus = (p) => out.boundary.some(r => inside(p, r));
const boundaryEdges = out.boundary.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]]));
const xs = out.boundary.flat().map(p => p[0]), ys = out.boundary.flat().map(p => p[1]);
const bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];

const stats = { droppedRings: 0, dedupBuildings: 0 };
const seen = new Set();
let rawRoads = [];
const gateNodes = new Map(); // every barrier=gate node: id -> { at, t }
for (const e of raw.elements) {
  const t = e.tags || {}; const id = `${e.type[0]}${e.id}`;
  if (seen.has(id) || e.id === CAMPUS_REL) continue; seen.add(id);
  if (t.building && t.building !== 'no' && (e.type === 'way' || e.type === 'relation')) {
    const polys = polygonsOf(e); if (!polys.length) warn(`building ${id} (${t.name || 'unnamed'}): no closed footprint, skipped`);
    let i = 0;
    for (const poly of polys) {
      const p = fixPoly(poly, `building ${id}`, { minArea: 6 }); if (!p) { stats.droppedRings++; continue; }
      out.buildings.push({ id: i ? `${id}_${i}` : id, name: t.name || null, kind: 'other', height: 0, levels: 0, heightSource: 'default', roof: t['roof:shape'] || null, footprint: p.ring, holes: p.holes, centroid: centroid(p.ring), tags: pick(t, TAG_KEEP), source: 'osm', _t: t });
      i++;
    }
    continue;
  }
  if (e.type === 'way' && t.highway && e.geometry) {
    if (t.highway === 'proposed' || t.highway === 'construction' || e.geometry.length < 2) continue;
    rawRoads.push(roadOf(e, id, false));
    continue;
  }
  if (e.type === 'node') {
    if (t.natural === 'tree') { out.trees.push(P(e)); continue; }
    if (t.barrier === 'gate') { gateNodes.set(id, { at: P(e), t }); continue; }
    const kind = t.amenity || t.leisure || t.man_made || t.tourism || t.historic || t.highway || t.shop || t.office || null;
    if (kind && kind !== 'surveillance' && kind !== 'manhole' && kind !== 'street_lamp') out.pois.push({ id, kind, name: t.name || null, at: P(e) });
    continue;
  }
  const ak = AREA_KIND(t);
  if (ak) { let i = 0; for (const poly of polygonsOf(e)) { const p = fixPoly(poly, `area ${id}`, { minArea: 2, jitter: 0.08 }); if (!p) { stats.droppedRings++; continue; } out.areas.push({ id: i ? `${id}_${i}` : id, kind: ak, name: t.name || null, ring: p.ring.map(q => [r1(q[0]), r1(q[1])]), holes: p.holes.map(h => h.map(q => [r1(q[0]), r1(q[1])])) }); i++; } }
}

// ---------- gates ----------
// The curated list in overrides.gates (every entrance on the campus edge, named from the 2019
// and Open Day 2026 maps, most important first), then any other named OSM gate node. Unnamed
// gate nodes inside the campus are left out (hostel and lab compound gates).
const gateStats = { named: 0, minor: 0, closed: 0, fromMap: 0 };
{
  const listed = new Set();
  for (const g of Array.isArray(OVR?.gates) ? OVR.gates : []) {
    const node = gateNodes.get(g.id); const at = Array.isArray(g.at) ? g.at : node ? node.at : null;
    if (!at) { warn(`gate ${g.id} (${g.name || 'unnamed'}): no OSM node and no 'at', skipped`); continue; }
    const p = { id: g.id, kind: 'gate', name: g.name || null, at: [round(at[0]), round(at[1])], priority: g.priority || (g.minor ? 3 : 2) };
    for (const k of ['aliases', 'closed', 'minor', 'access', 'map2019', 'note']) if (g[k] != null && g[k] !== false && !(Array.isArray(g[k]) && !g[k].length)) p[k] = g[k];
    if (!node) { p.source = 'map'; gateStats.fromMap++; }
    if (node?.t.name && node.t.name !== p.name && !(p.aliases || []).includes(node.t.name)) (p.aliases ||= []).push(node.t.name);
    if (!inCampus(p.at) && !p.closed && !boundaryEdges.some(([a, b]) => segDist(p.at, a, b) < 25)) warn(`gate ${p.id} (${p.name}) is ${Math.round(Math.min(...boundaryEdges.map(([a, b]) => segDist(p.at, a, b))))} m outside the campus edge`);
    // unnamed side gates go to data.minorGates, not pois: kept out of search lists and gate naming
    // (the router names its own crossings), still there for wall openings and gate posts
    if (p.minor && !p.name) { const { name: _n, priority: _p, ...m } = p; out.minorGates.push(m); gateStats.minor++; listed.add(g.id); continue; }
    out.pois.push(p); listed.add(g.id);
    if (p.name) gateStats.named++; if (p.closed) gateStats.closed++;
  }
  for (const [id, n] of gateNodes) if (n.t.name && !listed.has(id)) { out.pois.push({ id, kind: 'gate', name: n.t.name, at: n.at, priority: 2 }); gateStats.named++; warn(`gate ${id} "${n.t.name}" is not in overrides.gates`); }
}

// ---------- OSM buildings: duplicates, names from POIs, kinds ----------
for (const b of out.buildings) { b.area = Math.round(polyArea(b.footprint, b.holes)); b.bb = bboxOf(b.footprint); }
// exact duplicates / a building drawn fully on top of another one (would z-fight): keep the tagged or larger one
{
  const drop = new Set();
  for (let i = 0; i < out.buildings.length; i++) for (let j = 0; j < out.buildings.length; j++) {
    if (i === j) continue; const a = out.buildings[i], b = out.buildings[j]; if (drop.has(a.id) || drop.has(b.id) || !bboxHit(a.bb, b.bb) || a.area > b.area) continue;
    const share = coveredShare({ ring: a.footprint, holes: a.holes }, [{ ring: b.footprint, holes: b.holes, bb: b.bb }]);
    if (share > 0.9) {
      if (a.name && !b.name) { warn(`building ${a.id} "${a.name}" lies inside unnamed ${b.id}: kept both (part)`); a.partOf = b.id; }
      else if (a.area > 0.8 * b.area) { drop.add(a.name && !b.name ? b.id : a.id); stats.dedupBuildings++; }
      else { a.partOf = b.id; }
    } else if (share > 0.2) warn(`buildings ${a.id} and ${b.id} overlap by ${(share * 100).toFixed(0)}% of the smaller`);
  }
  out.buildings = out.buildings.filter(b => !drop.has(b.id));
}
// POIs inside footprints: department names for buildings that host several, names for unnamed ones
const DEPT_POI = /^(college|research|educational_institution|university|library|theatre|hostel|food_court|restaurant|cafe|fast_food|bank|post_office|kindergarten|government|association|company|ngo|pharmacy|books|copyshop|stationery|hairdresser)$/;
const NAME_POI = ['college', 'hostel', 'theatre', 'library', 'food_court', 'research', 'educational_institution', 'restaurant', 'kindergarten', 'post_office'];
for (const p of out.pois) {
  if (!p.name) continue;
  const b = out.buildings.filter(b => p.at[0] >= b.bb[0] && p.at[0] <= b.bb[2] && p.at[1] >= b.bb[1] && p.at[1] <= b.bb[3] && insidePoly(p.at, b.footprint, b.holes)).sort((a, c) => a.area - c.area)[0];
  if (!b) continue; p.building = b.id;
  if (DEPT_POI.test(p.kind) && p.name !== b.name) (b._pois ||= []).push(p);
}
for (const b of out.buildings) {
  const t = b._t; const ps = b._pois || [];
  if (!b.name && ps.length) {
    const best = ps.slice().sort((a, c) => (NAME_POI.indexOf(a.kind) + 99) % 99 - (NAME_POI.indexOf(c.kind) + 99) % 99)[0];
    // a department/hostel node names its building; a hall, mess or shop only names a small building it fills
    const colleges = ps.filter(p => p.kind === 'college');
    if (NAME_POI.includes(best.kind) && (/^(college|hostel)$/.test(best.kind) ? colleges.length <= 3 : b.area < 900)) { b.name = best.name; b.nameSource = 'poi'; b._poiKind = best.kind; }
  }
  const tt = b._poiKind && !t.amenity && /^(library|theatre|food_court|restaurant|kindergarten|post_office)$/.test(b._poiKind) ? { ...t, amenity: b._poiKind } : t;
  b.kind = buildingKind(tt, b.name);
  const depts = [...new Set(ps.filter(p => /^(college|research|educational_institution)$/.test(p.kind)).map(p => p.name))].filter(n => n !== b.name);
  if (depts.length) b.depts = depts;
  const others = [...new Set(ps.filter(p => !/^(college|research|educational_institution)$/.test(p.kind)).map(p => p.name))].filter(n => n !== b.name);
  if (others.length) b.places = others;
  const s = shortOf(t, b.name); if (s) b.short = s;
  if (b.name) b.label = labelText(b.name);
}
// unnamed "yes" buildings inside a residential landuse are quarters
const resAreas = out.areas.filter(a => a.kind === 'residential');
for (const b of out.buildings) if (b.kind === 'other' && !b.name && b._t.building === 'yes' && resAreas.some(a => insidePoly(b.centroid, a.ring, a.holes))) b.kind = 'residential';

// ---------- Overture gap fill ----------
const ovStats = { candidates: 0, outside: 0, overlapOsm: 0, overlapSelf: 0, lowConf: 0, tiny: 0, onRoad: 0, onPitch: 0, added: 0 };
if (fs.existsSync(F('campuses/iisc/raw/overture_bld.geojson'))) {
  const ov = readJSON('campuses/iisc/raw/overture_bld.geojson');
  const osmPolys = out.buildings.map(b => ({ ring: b.footprint, holes: b.holes, bb: b.bb }));
  const carRoads = rawRoads.filter(r => !/footway|path|steps|cycleway|track/.test(r.kind)).map(r => ({ line: r.line, bb: bboxOf(r.line) }));
  const noBuild = out.areas.filter(a => /pitch|water|fountain|playground/.test(a.kind)).map(a => ({ ring: a.ring, holes: a.holes, bb: bboxOf(a.ring) }));
  const cands = [];
  for (const f of ov.features) {
    const src = (f.properties.sources || [])[0] || {}; if (src.dataset === 'OpenStreetMap') continue; // OSM copies are older than our extract
    const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
    polys.forEach((rings, pi) => cands.push({ f, src, pi, rings }));
  }
  // most confident first so duplicates between Google and Microsoft resolve to the better one
  cands.sort((a, b) => (b.src.confidence ?? 0.75) - (a.src.confidence ?? 0.75));
  const accepted = [];
  for (const c of cands) {
    ovStats.candidates++;
    const ringRaw = open(c.rings[0].map(PLL)); const c0 = centroid(ringRaw);
    if (!inCampus(c0) || !ringRaw.every(inCampus)) { ovStats.outside++; continue; }
    if (c.src.confidence != null && c.src.confidence < 0.7) { ovStats.lowConf++; continue; }
    const poly = fixPoly({ ring: dpRing(ringRaw, 0.35), holes: c.rings.slice(1).map(h => open(h.map(PLL))) }, `overture ${c.f.id}`, { minArea: 25, jitter: 0.15 });
    if (!poly || polyArea(poly.ring, poly.holes) < 25) { ovStats.tiny++; continue; }
    const bb = bboxOf(poly.ring);
    if (coveredShare(poly, osmPolys) > 0.2 || osmPolys.some(o => bboxHit(bb, o.bb) && insidePoly(centroid(o.ring), poly.ring))) { ovStats.overlapOsm++; continue; }
    if (coveredShare(poly, accepted) > 0.2) { ovStats.overlapSelf++; continue; }
    if (carRoads.some(r => bboxHit(bb, r.bb) && r.line.some((p, i) => i && (insidePoly([(p[0] + r.line[i - 1][0]) / 2, (p[1] + r.line[i - 1][1]) / 2], poly.ring) || poly.ring.some((q, k) => segX(r.line[i - 1], p, q, poly.ring[(k + 1) % poly.ring.length]) != null))))) { ovStats.onRoad++; continue; }
    if (coveredShare(poly, noBuild) > 0.3) { ovStats.onPitch++; continue; }
    accepted.push({ ...poly, bb });
    const pr = c.f.properties; const h = parseFloat(pr.height), nf = parseInt(pr.num_floors, 10);
    const b = { id: 'o' + String(c.f.id).replace(/-/g, '').slice(0, 10) + (c.pi ? `_${c.pi}` : ''), name: pr.names?.primary || null, kind: 'other', height: 0, levels: 0, heightSource: 'default', roof: pr.roof_shape || null, footprint: poly.ring.map(p => [round(p[0]), round(p[1])]), holes: poly.holes, centroid: centroid(poly.ring), tags: {}, source: 'overture', overture: { dataset: c.src.dataset, confidence: c.src.confidence ?? null }, _t: {} };
    b.area = Math.round(polyArea(b.footprint, b.holes)); b.bb = bb;
    if (h > 0) { b.height = round(h); b.levels = nf > 0 ? nf : Math.max(1, Math.round(h / 3.5)); b.heightSource = 'overture'; }
    else if (nf > 0) { b.levels = nf; b.height = round(nf * 3.6 + 1); b.heightSource = 'overture'; }
    b.kind = buildingKind({ building: pr.class || 'yes' }, b.name);
    if (b.kind === 'other' && resAreas.some(a => insidePoly(b.centroid, a.ring, a.holes))) b.kind = 'residential';
    out.buildings.push(b); ovStats.added++;
  }
} else warn('campuses/iisc/raw/overture_bld.geojson missing: no Overture fill');

// ---------- overrides, stage 1: joined roofs, annexes, removals (before heights) ----------
const st1 = { merged: 0, annexed: 0, removed: 0 }; const overridesMissing = [];
if (OVR) {
  // patched kinds first, so the height estimates below use the right storey height
  const bp = OVR.buildings && typeof OVR.buildings === 'object' && !Array.isArray(OVR.buildings) ? OVR.buildings : {};
  for (const b of out.buildings) if (bp[b.id]?.kind) b.kind = bp[b.id].kind;
  for (const m of Array.isArray(OVR.merge) ? OVR.merge : []) {
    const B = new Map(out.buildings.map(b => [b.id, b])); const into = B.get(m.into); const parts = (m.ids || []).map(id => B.get(id));
    if (!into || parts.some(p => !p)) { overridesMissing.push(`merge:${m.into}`); continue; }
    const u = unionRings([into.footprint, ...parts.map(p => p.footprint)]);
    const fixed = u && fixPoly({ ring: u.ring, holes: u.holes }, `merged ${m.into}`, { minArea: 25 });
    if (!fixed) { warn(`merge into ${m.into}: union failed, pieces kept`); continue; }
    const before = [into, ...parts].reduce((s, b) => s + b.area, 0);
    into.footprint = fixed.ring.map(p => [round(p[0]), round(p[1])]); into.holes = fixed.holes.map(h => h.map(p => [round(p[0]), round(p[1])]));
    into.centroid = centroid(into.footprint); into.area = Math.round(polyArea(into.footprint, into.holes)); into.bb = bboxOf(into.footprint);
    into.mergedFrom = m.ids.slice();
    if (Math.abs(into.area - before) > 0.08 * before) warn(`merge into ${m.into}: area ${into.area} m2 vs ${before} m2 of the pieces`);
    const drop = new Set(m.ids); out.buildings = out.buildings.filter(b => !drop.has(b.id)); st1.merged += parts.length;
  }
  for (const a of Array.isArray(OVR.annex) ? OVR.annex : []) for (const id of a.ids || []) {
    const b = out.buildings.find(x => x.id === id); if (!b) { overridesMissing.push(id); continue; }
    b.partOf = a.parent; if (a.kind) b.kind = a.kind; st1.annexed++;
  }
  for (const id of Array.isArray(OVR.remove) ? OVR.remove : []) { const n = out.buildings.length; out.buildings = out.buildings.filter(b => b.id !== id); if (out.buildings.length === n) overridesMissing.push(id); else st1.removed++; }
}

// ---------- heights ----------
for (const b of out.buildings) { if (b.heightSource === 'overture') continue; const th = tagHeight(b._t); if (th) Object.assign(b, th); }
const tagged = out.buildings.filter(b => b.heightSource === 'osm-height' || b.heightSource === 'osm-levels');
const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : null; };
for (const b of out.buildings) {
  if (b.heightSource !== 'default') continue;
  // 1. another part of the same named building (or its container) that is tagged
  // (a same-named block of a very different size is a separate building: no copying a tower's height onto its annex)
  const twin = tagged.find(o => (b.name && o.name === b.name && dist(o.centroid, b.centroid) < 250 && b.area > o.area / 2.5 && b.area < o.area * 2.5) || o.id === b.partOf);
  if (twin) { b.levels = twin.levels; b.height = twin.height; b.heightSource = 'estimate'; b.heightFrom = `same building as ${twin.id}`; continue; }
  // 2. area + kind, nudged by at most one storey towards tagged neighbours of the same kind and similar size
  let lv = baseLevels(b);
  const near = tagged.filter(o => o.kind === b.kind && dist(o.centroid, b.centroid) < 140 && o.area > b.area / 3 && o.area < b.area * 3 && o.levels <= 8);
  if (near.length >= 2 && b.area >= 120) { const m = median(near.map(o => o.levels)); if (m > lv) lv += 1; else if (m < lv) lv -= 1; b.heightFrom = `area+kind, ${near.length} tagged neighbours (median ${m})`; }
  else b.heightFrom = 'area+kind';
  b.levels = Math.max(1, lv); b.height = heightFromLevels(b.levels, b.kind);
  if (b._t.building === 'roof') { b.levels = 1; b.height = 4; }
  b.heightSource = 'estimate';
}

// ---------- overrides (data/overrides.json, written by the reference agent) ----------
// Accepted shapes: { buildings: { "<id>": {...} } } or { "<id>": {...} } or [ { id, ... } ];
// also { remove: [ids] }, { labels: [...] }, { pois: [...] }. Building patches are shallow-merged
// (tags merged key by key); a patched height/levels sets heightSource:'override' unless given.
// depts / places / aliases in a patch replace the computed lists; addDepts / addPlaces /
// addAliases add to them. Stage 1 (merge, annex, remove) ran before the heights.
let overridesApplied = st1.merged + st1.annexed + st1.removed;
{
  const ovr = OVR;
  if (ovr) {
    const map = Array.isArray(ovr) ? Object.fromEntries(ovr.filter(o => o && o.id).map(o => [o.id, o])) : Array.isArray(ovr.buildings) ? Object.fromEntries(ovr.buildings.filter(o => o && o.id).map(o => [o.id, o])) : (ovr.buildings || Object.fromEntries(Object.entries(ovr).filter(([k, v]) => /^[wro]\w+$/.test(k) && v && typeof v === 'object' && !Array.isArray(v))));
    const byId = new Map(out.buildings.map(b => [b.id, b]));
    for (const [id, patchRaw] of Object.entries(map)) {
      const b = byId.get(id); if (!b) { overridesMissing.push(id); continue; }
      const { id: _i, footprint, holes, centroid: _c, tags, source: overrideSource, addDepts, addPlaces, addAliases, ...patch } = patchRaw;
      if (overrideSource) patch.overrideSource = overrideSource;   // b.source stays 'osm' | 'overture'
      if (tags && typeof tags === 'object') Object.assign(b.tags, tags);
      if ((patch.height != null || patch.levels != null) && !patch.heightSource) patch.heightSource = 'override';
      if (patch.levels != null && patch.height == null) patch.height = heightFromLevels(patch.levels, patch.kind || b.kind);
      if (patch.height != null && patch.levels == null) patch.levels = Math.max(1, Math.round(patch.height / 3.6));
      Object.assign(b, patch); b.overridden = true;
      for (const [k, add] of [['depts', addDepts], ['places', addPlaces], ['aliases', addAliases]]) if (Array.isArray(add)) b[k] = [...new Set([...(Array.isArray(b[k]) ? b[k] : []), ...add])];
      if (patch.name && !patch.label) b.label = labelText(patch.name);
      overridesApplied++;
    }
    if (Array.isArray(ovr.pois)) for (const p of ovr.pois) if (p && p.id && p.kind && Array.isArray(p.at)) { out.pois.push({ ...p, at: [round(p.at[0]), round(p.at[1])], source: p.source || 'map' }); overridesApplied++; }
    if (ovr.poiPatches && typeof ovr.poiPatches === 'object') for (const [id, patch] of Object.entries(ovr.poiPatches)) { const p = out.pois.find(q => q.id === id); if (!p) { overridesMissing.push(id); continue; } const { id: _i, at: _a, ...rest } = patch; Object.assign(p, rest); overridesApplied++; }
    out._overrideLabels = Array.isArray(ovr.labels) ? ovr.labels.filter(l => l && l.text && Array.isArray(l.at)) : [];
  }
}
// tidy the name lists: no repeats of the building's own name or short form, no empty lists
for (const b of out.buildings) {
  const own = new Set([b.name, b.short, b.label].filter(Boolean).map(s => s.toLowerCase()));
  for (const k of ['depts', 'places', 'aliases']) { if (!Array.isArray(b[k])) continue; const seenK = new Set(); b[k] = b[k].filter(s => { const n = String(s).trim().toLowerCase(); if (!n || own.has(n) || seenK.has(n)) return false; seenK.add(n); return true; }); if (!b[k].length) delete b[k]; }
  if (b.tags.building === 'construction') b.construction = true;   // a site, not a finished block
}

// ---------- use: what a building is for, the categories of the official IISc map's index ----------
// The 2019 map (iisc.ac.in, ref/maps.md) numbers its places in groups; a building carrying
// map2019 numbers takes the group most of its numbers are in (ties: the first number). Academic
// numbers also give the division. Others go by name, tags and kind. An override's `use` wins.
const USE_RANGES = [   // [from, to, use, division]
  [1, 8, 'academic', 'Biological Sciences'], [9, 14, 'academic', 'Chemical Sciences'], [15, 18, 'academic', 'Electrical Sciences'],
  [19, 29, 'academic', 'Interdisciplinary Research'], [30, 40, 'academic', 'Mechanical Sciences'], [41, 46, 'academic', 'Physical and Mathematical Sciences'],
  [47, 53, 'office'], [54, 80, 'academic', 'Centres, labs and facilities'], [81, 91, 'hall'], [92, 100, 'office'], [101, 120, 'hostel'],
  [121, 126, 'club'], [127, 136, 'amenity'], [137, 139, 'bank'], [140, 149, 'food'], [150, 157, 'sports'], [158, 163, 'guest'], [164, 166, 'housing'],
];
const OFFICE_2019 = new Set([55, 58, 59, 71, 72, 75, 80]);   // offices among the centres and labs
function use2019(n) {
  if (OFFICE_2019.has(n)) return { use: 'office' };
  for (const [a, z, use, division] of USE_RANGES) if (n >= a && n <= z) return { use, division };
  return null;
}
function useOf(b) {
  const nums = (b.map2019 || []).map(Number).filter(Number.isFinite);
  if (nums.length) {
    const hits = nums.map(use2019).filter(Boolean), count = new Map();
    for (const h of hits) count.set(h.use, (count.get(h.use) || 0) + 1);
    let best = null;
    for (const h of hits) if (!best || count.get(h.use) > count.get(best.use)) best = h;
    if (best) {
      const divs = hits.filter(h => h.use === best.use && h.division).map(h => h.division);
      return { use: best.use, division: divs[0] || null };
    }
  }
  const n = `${b.name || ''} ${(b.places || []).join(' ')}`.toLowerCase(), t = b.tags || {}, am = t.amenity || '';
  if (/canteen|\bmess\b|cafe|coffee|restaurant|food|nesara|prakruti|nisarga|sarvam|snack|juice|bakery/.test(n) || /^(restaurant|fast_food|food_court|cafe)$/.test(am)) return { use: 'food' };
  if (/\bbank\b|\batm\b/.test(n) || /^(bank|atm)$/.test(am)) return { use: 'bank' };
  if (/guest house|visitors house|visitors' house/.test(n) || /guest_house|hotel/.test(t.tourism || '')) return { use: 'guest' };
  if (/\bclub\b|gymkhana|students' council|student council|alumni|amenities cent/.test(n)) return { use: 'club' };
  if (/hostel|\bblock\b|ashwini|bharani|krithika|mrigasira|rohini|married apartments|studio apartments/.test(n) || t.building === 'dormitory') return { use: 'hostel' };
  if (/stadium|swimming|pavilion|sports|court\b/.test(n) || t.leisure === 'sports_centre') return { use: 'sports' };
  switch (b.kind) {
    case 'academic': return { use: 'academic' };
    case 'hall': return { use: 'hall' };
    case 'admin': return { use: 'office' };
    case 'amenity': return { use: 'amenity' };
    case 'residential': return { use: 'housing' };
    default: return { use: 'other' };
  }
}
for (const b of out.buildings) {
  if (b.use) continue;                                   // set by an override
  const u = useOf(b);
  b.use = u.use;
  if (u.division) b.division = u.division;
}

// ---------- roads ----------
for (const r of rawRoads) r.line = cleanLine(r.line);
rawRoads = rawRoads.filter(r => r.line.length > 1);
const roadsBefore = rawRoads.length;
const campusRoadIds = new Set(rawRoads.map(r => r.id));
const ctxRoadsRaw = [];
for (const e of ctxRaw.elements) { const t = e.tags || {}; const id = `w${e.id}`; if (e.type === 'way' && t.highway && e.geometry && e.geometry.length > 1 && !campusRoadIds.has(id)) { const r = roadOf(e, id, true); r.line = cleanLine(r.line); if (r.line.length > 1) ctxRoadsRaw.push(r); } }
const isShared = sharedNodes([...rawRoads, ...ctxRoadsRaw]); // junction vertices, campus + context together
const finishLine = (line) => { const o = []; for (const p of line) { const q = [r1(p[0]), r1(p[1])]; if (!o.length || !same(q, o[o.length - 1])) o.push(q); } return o; };
out.roads = mergeRoads(rawRoads).map(r => ({ ...r, line: finishLine(dpKeep(r.line, r.kind === 'steps' ? 0 : 0.08, isShared)) })).filter(r => r.line.length > 1);

// ---------- context (outside the campus, clipped to CONTEXT_MARGIN) ----------
const clip = [bbox[0] - CONTEXT_MARGIN, bbox[1] - CONTEXT_MARGIN, bbox[2] + CONTEXT_MARGIN, bbox[3] + CONTEXT_MARGIN];
const clipEdges = [[[clip[0], clip[1]], [clip[2], clip[1]]], [[clip[2], clip[1]], [clip[2], clip[3]]], [[clip[2], clip[3]], [clip[0], clip[3]]], [[clip[0], clip[3]], [clip[0], clip[1]]]];
const inClip = (p) => p[0] >= clip[0] && p[0] <= clip[2] && p[1] >= clip[1] && p[1] <= clip[3];
const ctxStats = { roadsRaw: 0, roadsInside: 0, areasInside: 0 };
{
  let roads = ctxRoadsRaw; ctxStats.roadsRaw = ctxRoadsRaw.length;
  for (const e of ctxRaw.elements) {
    const t = e.tags || {}; const id = `${e.type[0]}${e.id}`;
    if (e.type === 'way' && t.highway) continue;
    if (seen.has(id)) continue;
    const ak = AREA_KIND(t); if (!ak) continue;
    let i = 0;
    for (const poly of polygonsOf(e)) {
      const p = fixPoly(poly, `context area ${id}`, { minArea: 30, jitter: 0.3 }); if (!p) continue;
      const c = labelPoint(p.ring, p.holes);
      if (inCampus(c) && coveredShare(p, out.boundary.map(r => ({ ring: r, holes: [], bb: bboxOf(r) }))) > 0.6) { ctxStats.areasInside++; continue; }
      let ring = clipRingRect(dpRing(p.ring, 1), clip); if (!ring) continue; ring = cleanRing(ring, { minArea: 30 }); if (!ring) continue;
      const holes = p.holes.filter(h => h.every(inClip) && Math.abs(area(h)) > 60).map(h => cw(dpRing(h, 1)).map(q => [r1(q[0]), r1(q[1])]));
      out.context.areas.push({ id: i ? `${id}_${i}` : id, kind: ak, name: t.name || null, ring: ccw(ring).map(q => [r1(q[0]), r1(q[1])]), holes }); i++;
    }
  }
  roads = mergeRoads(roads);
  for (const r of roads) {
    const tol = /trunk|primary|secondary/.test(r.kind) ? 0.6 : 1.2;
    const pieces = cutLine(r.line, boundaryEdges.concat(clipEdges), (m) => inClip(m) && !inCampus(m));
    if (!pieces.length) { ctxStats.roadsInside++; continue; }
    pieces.forEach((line, i) => { const l = finishLine(dpKeep(line, tol, isShared)); if (l.length > 1) out.context.roads.push({ ...r, id: i ? `${r.id}_${i}` : r.id, line: l }); });
  }
}
const comps = components(out.roads), compsAll = components([...out.roads, ...out.context.roads]);
const campusLen = out.roads.reduce((s, r) => s + lineLen(r.line), 0);
// campus road ends that touch nothing: real dead ends, or mapping gaps (reported, not "fixed")
const danglingNear = (() => { const all = [...out.roads, ...out.context.roads]; const cnt = new Map(); for (const r of all) for (const k of new Set(r.line.map(p => p[0] + ',' + p[1]))) cnt.set(k, (cnt.get(k) || 0) + 1); let n = 0; for (const r of out.roads) for (const p of [r.line[0], r.line[r.line.length - 1]]) { if (cnt.get(p[0] + ',' + p[1]) > 1) continue; if (all.some(o => o !== r && o.line.some((q, i) => i && segDist(p, o.line[i - 1], q) < 1))) n++; } return n; })();

// ---------- labels ----------
// priority 1 = always, 2 = when zoomed in a little, 3 = close up. `angle` (radians, x-east/y-north
// frame, kept within +-90 deg so text reads left to right) is given for roads.
{
  const L = [];
  const HERO = /^(main building|jrd tata memorial library|jn tata auditorium|centenary visitors house|iisc gymkhana|department of physics|division of biological sciences|department of aerospace engineering|new hostel complex|kendriya vidyalaya iisc|supercomputer education and research centre|centre for nano science and engineering)/i;
  const byName = new Map();
  for (const b of out.buildings) { if (!b.name || b.partOf) continue; const k = b.name.replace(/\s*-\s*Block \d+$/i, ''); const g = byName.get(k) || []; g.push(b); byName.set(k, g); }
  const named = [...byName.entries()].map(([name, g]) => { const big = g.slice().sort((a, b) => b.area - a.area)[0]; return { name, big, area: g.reduce((s, b) => s + b.area, 0), g }; }).sort((a, b) => b.area - a.area);
  named.forEach((n, i) => {
    const b = n.big; const hero = HERO.test(n.name);
    const priority = hero ? 1 : (b.kind === 'academic' || b.kind === 'hall' || b.kind === 'admin') && n.area > 1500 ? 2 : n.area > 2500 ? 2 : 3;
    const at = n.g.length > 1 && n.g.length < 4 && dist(n.g[0].centroid, n.g[1].centroid) < 120 ? [round(n.g.reduce((s, x) => s + x.centroid[0], 0) / n.g.length), round(n.g.reduce((s, x) => s + x.centroid[1], 0) / n.g.length)] : labelPoint(b.footprint, b.holes);
    if (priority === 3 && (n.area < 700 || b.nameSource === 'poi') && !/hall|amenity/.test(b.kind)) return; // small ones stay searchable via buildings[].name
    const l = { text: labelText(n.name), at, kind: 'building', priority, id: b.id }; if (b.short && b.short !== l.text) l.short = b.short; L.push(l);
  });
  const areaSeen = new Set();
  for (const a of out.areas.slice().sort((p, q) => Math.abs(area(q.ring)) - Math.abs(area(p.ring)))) {
    if (!a.name || areaSeen.has(a.name) || /quarters|bazaar/i.test(a.name)) continue; areaSeen.add(a.name);
    const A = Math.abs(area(a.ring)); if (L.some(l => l.text === a.name)) continue;
    L.push({ text: a.name, at: labelPoint(a.ring, a.holes), kind: 'area', priority: /jubilee garden|centenary pond|cricket ground/i.test(a.name) ? 1 : A > 4000 && a.kind !== 'construction' && a.name !== 'Bamboo' ? 2 : 3, id: a.id, areaKind: a.kind });
  }
  for (const p of out.pois) {
    if (p.kind === 'gate' && p.name) L.push({ text: p.closed && !/closed/i.test(p.name) ? `${p.name} (closed)` : p.name, at: p.at, kind: 'area', priority: p.closed ? 3 : Math.min(3, p.priority || 2), id: p.id, areaKind: 'gate' });
    else if (p.kind === 'memorial' && /tata/i.test(p.name || '')) L.push({ text: p.name, at: p.at, kind: 'area', priority: 2, id: p.id, areaKind: p.kind });
  }
  // A street's label goes on its longest stretch that runs along the campus edge (within 45 m),
  // so outer roads are named where they meet the campus, not far off in the city.
  const RANK = ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'track', 'pedestrian', 'cycleway', 'footway', 'path', 'steps'];
  const rank = (k) => { const i = RANK.indexOf(String(k).replace(/_link$/, '')); return i < 0 ? RANK.length : i; };
  const gateSpots = out.pois.filter(p => p.kind === 'gate' && p.name && (p.priority || 2) <= 2).map(p => p.at);
  const edgeRun = (lines) => {
    let best = null;
    for (const l of lines) {
      const tot = lineLen(l); if (tot < 20) continue; const n = Math.max(2, Math.ceil(tot / 6));
      const S = []; for (let k = 0; k <= n; k++) { const q = pointAlong(l, k / n); S.push({ ...q, near: boundaryEdges.some(([a, b]) => segDist(q.at, a, b) < 45) }); }
      let s0 = -1;
      for (let k = 0; k <= n + 1; k++) {
        const ok = k <= n && S[k].near;
        if (ok && s0 < 0) s0 = k;
        if (!ok && s0 >= 0) { const len = (k - 1 - s0) * tot / n; if (!best || len > best.len) best = { len, S: S.slice(s0, k) }; s0 = -1; }
      }
    }
    if (!best) return null;
    // the middle of the stretch, moved along it (within its middle 60%) to keep clear of gate names
    const clear = (q) => Math.min(Infinity, ...gateSpots.map(g => dist(g, q.at)));
    const m = best.S.length; let pick = best.S[Math.floor((m - 1) / 2)];
    if (clear(pick) < 90) for (let i = Math.floor(m * 0.2); i < Math.ceil(m * 0.8); i++) if (clear(best.S[i]) > clear(pick)) pick = best.S[i];
    return { len: best.len, at: pick.at, angle: pick.angle };
  };
  const roadLabel = (roads, prioFn, minLen, alongEdge) => {
    const g = new Map(); for (const r of roads) { if (!r.name || /^(subway|connects )/i.test(r.name)) continue; const x = g.get(r.name) || { len: 0, best: r, kind: r.kind, lines: [], tunnel: false }; const len = lineLen(r.line); x.len += len; x.lines.push(r.line); if (r.tunnel) x.tunnel = true; if (len > lineLen(x.best.line)) x.best = r; if (rank(r.kind) < rank(x.kind)) x.kind = r.kind; g.set(r.name, x); }
    for (const [name, x] of g) {
      const run = alongEdge ? edgeRun(x.lines) : null; x.edge = run && run.len >= 150 ? run : null;
      if (x.len < minLen && !x.edge) continue;
      const { at, angle } = x.edge || pointAlong(x.best.line, 0.5); let a = angle; if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
      const l = { text: name.replace(/\bRaod\b/, 'Road'), at: [r1(at[0]), r1(at[1])], kind: 'road', priority: prioFn(x), id: x.best.id, angle: Math.round(a * 1000) / 1000 };
      if (x.edge) l.edge = true;   // an outer road, named where it runs along the campus
      L.push(l);
    }
  };
  roadLabel(out.roads, (x) => (x.len > 500 ? 2 : 3), 120, false);
  roadLabel(out.context.roads.filter(r => /trunk|primary|secondary|tertiary/.test(r.kind)), (x) => (x.tunnel || /underpass|subway|flyover/i.test(x.best.name) ? 3 : x.edge || /trunk|primary/.test(x.kind) ? 2 : 3), 700, true);
  for (const l of out._overrideLabels || []) { const i = L.findIndex(x => x.text === l.text && x.kind === (l.kind || x.kind)); if (i >= 0) L[i] = { ...L[i], ...l }; else L.push({ kind: 'area', priority: 2, ...l }); }
  delete out._overrideLabels;
  out.labels = L.sort((a, b) => a.priority - b.priority || a.kind.localeCompare(b.kind));
}

// ---------- finish ----------
out.buildings.sort((a, b) => (a.source === b.source ? 0 : a.source === 'osm' ? -1 : 1));
const listRows = out.buildings.map(b => ({ ...b }));
for (const b of out.buildings) { for (const k of Object.keys(b)) if (k[0] === '_') delete b[k]; delete b.bb; delete b.heightFrom; b.levels = Math.round(b.levels * 10) / 10; }
out.meta = {
  name: 'Indian Institute of Science, Bengaluru', osmRelation: CAMPUS_REL,
  origin: { lat: lat0, lon: lon0 }, metresPerDegree: { x: round(KX), y: KY }, bbox,
  contextBbox: clip.map(round),
  sources: { osm: raw.osm3s.timestamp_osm_base, osmContext: ctxRaw.osm3s.timestamp_osm_base, overture: ovStats.added ? 'Overture Maps buildings (Google Open Buildings, Microsoft ML Buildings) for footprints missing in OSM' : null, overrides: overridesApplied || 0 },
  attribution: '© OpenStreetMap contributors (ODbL)' + (ovStats.added ? '; gap-fill footprints © Overture Maps Foundation (Google Open Buildings CC BY 4.0, Microsoft ODbL)' : ''),
  version: 2, built: new Date().toISOString().slice(0, 10),
};

// ---------- sanity checks ----------
const problems = [];
const badNum = (v) => typeof v !== 'number' || !Number.isFinite(v);
const checkRing = (r, what, wantCCW) => { if (!Array.isArray(r) || r.length < 3) { problems.push(`${what}: ring with ${r?.length} points`); return; } if (r.some(p => badNum(p[0]) || badNum(p[1]))) problems.push(`${what}: NaN coordinate`); const a = area(r); if (wantCCW ? a <= 0 : a >= 0) problems.push(`${what}: wrong winding`); for (let i = 0; i < r.length; i++) if (same(r[i], r[(i + 1) % r.length])) { problems.push(`${what}: duplicate node`); break; } if (selfIntersects(r)) problems.push(`${what}: self-intersection`); };
const ids = new Set();
for (const b of out.buildings) {
  if (ids.has(b.id)) problems.push(`duplicate building id ${b.id}`); ids.add(b.id);
  checkRing(b.footprint, `building ${b.id}`, true); b.holes.forEach(h => checkRing(h, `building ${b.id} hole`, false));
  if (badNum(b.height) || b.height <= 0 || b.height > 60) problems.push(`building ${b.id}: height ${b.height}`);
  if (badNum(b.levels) || b.levels <= 0) problems.push(`building ${b.id}: levels ${b.levels}`);
  if (badNum(b.centroid[0]) || badNum(b.centroid[1])) problems.push(`building ${b.id}: centroid`);
  if (!['academic', 'residential', 'hall', 'amenity', 'admin', 'utility', 'other'].includes(b.kind)) problems.push(`building ${b.id}: kind ${b.kind}`);
  if (b.heightSource === 'default') problems.push(`building ${b.id}: still default height`);
}
for (const a of [...out.areas, ...out.context.areas]) { checkRing(a.ring, `area ${a.id}`, true); a.holes.forEach(h => checkRing(h, `area ${a.id} hole`, false)); }
for (const r of [...out.roads, ...out.context.roads]) { if (r.line.length < 2) problems.push(`road ${r.id}: ${r.line.length} points`); if (r.line.some(p => badNum(p[0]) || badNum(p[1])) || badNum(r.width)) problems.push(`road ${r.id}: NaN`); }
out.boundary.forEach((r, i) => checkRing(r, `boundary ${i}`, true));
for (const l of out.labels) if (!l.text || badNum(l.at[0]) || badNum(l.at[1])) problems.push(`label ${l.text}: bad`);
for (const p of [...out.pois, ...out.minorGates]) if (badNum(p.at[0]) || badNum(p.at[1])) problems.push(`poi ${p.id}: NaN`);
const json = JSON.stringify(out);
if (/NaN|null,null|Infinity/.test(json.replace(/"[^"]*"/g, '""'))) problems.push('NaN/Infinity somewhere in the JSON');

// write to a temp file then rename: other agents load campus.json while this runs
const tmp = F(`campuses/iisc/.campus.json.${process.pid}.tmp`);
fs.writeFileSync(tmp, json); fs.renameSync(tmp, F('campuses/iisc/campus.json'));

// ---------- summary ----------
const count = (arr, f) => { const c = {}; for (const x of arr) { const k = f(x); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '); };
const kb = (fs.statSync(F('campuses/iisc/campus.json')).size / 1024).toFixed(0);
console.log(`campus.json v${out.meta.version}: ${kb} KB${kb > 700 ? '  (!! over the 700 KB budget)' : ''}`);
console.log(`  buildings ${out.buildings.length}  (source: ${count(out.buildings, b => b.source)})`);
console.log(`    kinds:   ${count(out.buildings, b => b.kind)}`);
console.log(`    heights: ${count(out.buildings, b => b.heightSource)}`);
console.log(`    named ${out.buildings.filter(b => b.name).length} (${out.buildings.filter(b => b.nameSource === 'poi').length} from a POI inside), short ${out.buildings.filter(b => b.short).length}, with depts ${out.buildings.filter(b => b.depts).length}, places ${out.buildings.filter(b => b.places).length}, aliases ${out.buildings.filter(b => b.aliases).length}, map2019 ${out.buildings.filter(b => b.map2019).length}, construction ${out.buildings.filter(b => b.construction).length}, with holes ${out.buildings.filter(b => b.holes.length).length}, parts ${out.buildings.filter(b => b.partOf).length}`);
console.log(`    overture: ${JSON.stringify(ovStats)}`);
console.log(`    cleaning: ${stats.droppedRings} degenerate rings dropped, ${stats.dedupBuildings} duplicate buildings dropped`);
console.log(`  roads ${out.roads.length} (from ${roadsBefore} ways; ${count(out.roads, r => r.kind)}); bridges ${out.roads.filter(r => r.bridge).length}, tunnels ${out.roads.filter(r => r.tunnel).length}, covered ${out.roads.filter(r => r.covered).length}`);
console.log(`    network: ${(campusLen / 1000).toFixed(1)} km on campus; alone ${comps.length} connected components (largest ${(comps[0] / 1000).toFixed(1)} km), together with the context roads ${compsAll.length} (largest ${(compsAll[0] / 1000).toFixed(1)} km); ${danglingNear} loose ends within 1 m of another way without a shared node`);
console.log(`  areas ${out.areas.length} (${count(out.areas, a => a.kind)})`);
console.log(`  trees ${out.trees.length}, pois ${out.pois.length} (${out.pois.filter(p => p.building).length} inside a building); gates ${out.pois.filter(p => p.kind === 'gate').length} in pois (named ${gateStats.named}) + ${out.minorGates.length} minor side gates (${gateStats.minor}), closed ${gateStats.closed}, placed from the maps ${gateStats.fromMap})`);
console.log(`  context: roads ${out.context.roads.length} (from ${ctxStats.roadsRaw} ways, ${ctxStats.roadsInside} inside campus dropped; ${count(out.context.roads, r => r.kind)}), areas ${out.context.areas.length} (${ctxStats.areasInside} inside campus dropped), clip ${clip.map(Math.round)}`);
console.log(`  labels ${out.labels.length} (${count(out.labels, l => `${l.kind} p${l.priority}`)})`);
console.log(`  overrides: ${fs.existsSync(F('campuses/iisc/overrides.json')) ? `${overridesApplied} applied${overridesMissing.length ? `, unknown ids: ${overridesMissing.join(' ')}` : ''}` : 'no data/overrides.json'}`);
if (warnings.length) { console.log(`  notes (${warnings.length}):`); for (const w of warnings.slice(0, 40)) console.log(`    - ${w}`); if (warnings.length > 40) console.log(`    … ${warnings.length - 40} more`); }
if (problems.length) { console.log(`  PROBLEMS (${problems.length}):`); for (const p of problems.slice(0, 60)) console.log(`    ! ${p}`); process.exitCode = 1; } else console.log('  sanity: no NaN, every building has a simple CCW footprint (holes CW), heights 0-60 m, ids unique');
if (process.argv.includes('--list')) {
  console.log('\nid | kind | levels height source | area | name [short] {depts}');
  for (const b of listRows) if (b.name || process.argv.includes('--all')) console.log(`${b.id} | ${b.kind} | ${b.levels} ${b.height} ${b.heightSource}${b.heightFrom ? ` (${b.heightFrom})` : ''} | ${b.area} | ${b.name || '-'}${b.nameSource ? ' (poi)' : ''}${b.short ? ` [${b.short}]` : ''}${b.depts ? ` {${b.depts.join('; ')}}` : ''}${b.places ? ` <${b.places.join('; ')}>` : ''}`);
}
