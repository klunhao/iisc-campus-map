// Plane geometry on local metres (x = east, y = north): rings, lines, cleaning, clipping.
// A ring is [[x, y], ...], not closed. Functions that repair something say so through onNote.
let note = () => {};
export const onNote = (f) => { note = f; };
const warn = (m) => note(m);
export const round = (v) => Math.round(v * 100) / 100;
export const r1 = (v) => Math.round(v * 10) / 10;
export const same = (a, b) => a[0] === b[0] && a[1] === b[1];
export const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const closed = (r) => r.length > 2 && same(r[0], r[r.length - 1]);
export const open = (r) => (closed(r) ? r.slice(0, -1) : r);
export const area = (r) => { let a = 0; for (let i = 0, n = r.length; i < n; i++) { const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % n]; a += x1 * y2 - x2 * y1; } return a / 2; };
export const ccw = (r) => (area(r) < 0 ? r.slice().reverse() : r);
export const cw = (r) => (area(r) > 0 ? r.slice().reverse() : r);
export const polyArea = (ring, holes = []) => Math.abs(area(ring)) - holes.reduce((s, h) => s + Math.abs(area(h)), 0);
export const centroid = (r) => { let x = 0, y = 0, a = 0; for (let i = 0, n = r.length; i < n; i++) { const [x1, y1] = r[i], [x2, y2] = r[(i + 1) % n]; const f = x1 * y2 - x2 * y1; a += f; x += (x1 + x2) * f; y += (y1 + y2) * f; } a *= 3; return a ? [round(x / a), round(y / a)] : r[0]; };
export const bboxOf = (r) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
export const bboxHit = (p, q, m = 0) => p[0] <= q[2] + m && q[0] <= p[2] + m && p[1] <= q[3] + m && q[1] <= p[3] + m;
export function inside([x, y], r) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; }
export const insidePoly = (p, ring, holes = []) => inside(p, ring) && !holes.some(h => inside(p, h));
export function segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy; let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
export function segX(a, b, c, d) { // proper intersection parameter t on a-b, or null
  const rx = b[0] - a[0], ry = b[1] - a[1], sx = d[0] - c[0], sy = d[1] - c[1]; const den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null;
  const t = ((c[0] - a[0]) * sy - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * ry - (c[1] - a[1]) * rx) / den;
  return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9 ? t : null;
}
export function selfIntersects(r) { const n = r.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) { if (i === 0 && j === n - 1) continue; if (segX(r[i], r[(i + 1) % n], r[j], r[(j + 1) % n]) != null) return true; } return false; }
export function hull(pts) { const p = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const q of p) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); } for (const q of p.reverse()) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], q) <= 0) up.pop(); up.push(q); } return lo.slice(0, -1).concat(up.slice(0, -1)); }
// Remove duplicate nodes, sub-jitter collinear points and zero-width spikes from a ring (not closed).
export function cleanRing(ring, { eps = 0.05, jitter = 0.04, minArea = 1 } = {}) {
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
export function dp(line, tol) { // Douglas-Peucker on an open line
  if (line.length < 3) return line; const keep = new Uint8Array(line.length); keep[0] = keep[line.length - 1] = 1; const st = [[0, line.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let m = -1, md = tol; for (let i = a + 1; i < b; i++) { const d = segDist(line[i], line[a], line[b]); if (d > md) { md = d; m = i; } } if (m > 0) { keep[m] = 1; st.push([a, m], [m, b]); } }
  return line.filter((_, i) => keep[i]);
}
export function dpRing(r, tol) { // simplify a ring, anchored at its two most distant-ish points
  if (r.length < 5) return r; let far = 0, fd = 0; for (let i = 1; i < r.length; i++) { const d = dist(r[0], r[i]); if (d > fd) { fd = d; far = i; } }
  const a = dp(r.slice(0, far + 1), tol), b = dp(r.slice(far).concat([r[0]]), tol); const o = a.concat(b.slice(1, -1)); return o.length >= 3 ? o : r;
}
export function fixRing(ring, what, opts) { // clean + make simple; returns ring or null
  let r = cleanRing(ring, opts); if (!r) return null;
  if (selfIntersects(r)) {
    const s = cleanRing(dpRing(r, 0.3), opts);
    if (s && !selfIntersects(s)) { warn(`${what}: self-intersection removed by simplifying`); r = s; }
    else { warn(`${what}: self-intersecting ring replaced by its convex hull`); r = hull(r); }
  }
  return r;
}
export function fixPoly(poly, what, opts) { // {ring, holes} -> cleaned, CCW outer, CW holes, or null
  const ring = fixRing(poly.ring, what, opts); if (!ring) return null;
  const holes = []; for (const h of poly.holes || []) { const c = fixRing(h, `${what} hole`, { ...opts, minArea: 2 }); if (c && c.every(p => inside(p, ring) || ring.some(q => dist(p, q) < 0.2))) holes.push(cw(c)); }
  return { ring: ccw(ring), holes };
}
export function joinWays(ways) { // ways: arrays of [x,y]; returns closed rings (without repeated last point)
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
// Share of polygon A's area covered by any polygon in `others` (grid sampling, good to a few %).
export function coveredShare(A, others) {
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
export function unionRings(rings, s = 0.25) {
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
export function lineLen(l) { let s = 0; for (let i = 1; i < l.length; i++) s += dist(l[i - 1], l[i]); return s; }
export function pointAlong(l, f) { const tot = lineLen(l); let t = tot * f; for (let i = 1; i < l.length; i++) { const d = dist(l[i - 1], l[i]); if (t <= d && d > 0) { const k = t / d; return { at: [l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k, l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k], angle: Math.atan2(l[i][1] - l[i - 1][1], l[i][0] - l[i - 1][0]) }; } t -= d; } return { at: l[l.length - 1], angle: 0 }; }
// A point well inside a polygon (for labels): centroid if inside, else the best of a coarse grid.
export function labelPoint(ring, holes = []) {
  const c = centroid(ring); const dEdge = (p) => { let m = Infinity; for (const r of [ring, ...holes]) for (let i = 0; i < r.length; i++) m = Math.min(m, segDist(p, r[i], r[(i + 1) % r.length])); return m; };
  if (insidePoly(c, ring, holes) && dEdge(c) > 2) return c;
  const bb = bboxOf(ring); let best = c, bd = -1; const n = 16;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = [bb[0] + (bb[2] - bb[0]) * (i + 0.5) / n, bb[1] + (bb[3] - bb[1]) * (j + 0.5) / n]; if (!insidePoly(p, ring, holes)) continue; const d = dEdge(p); if (d > bd) { bd = d; best = p; } }
  return [round(best[0]), round(best[1])];
}
export function cleanLine(line) { const o = []; for (const p of line) if (!o.length || !same(p, o[o.length - 1])) o.push(p); return o; }
export function clipRingRect(ring, [x0, y0, x1, y1]) { // Sutherland-Hodgman against a rectangle
  const edges = [[(p) => p[0] >= x0, (a, b) => [x0, a[1] + (b[1] - a[1]) * (x0 - a[0]) / (b[0] - a[0])]], [(p) => p[0] <= x1, (a, b) => [x1, a[1] + (b[1] - a[1]) * (x1 - a[0]) / (b[0] - a[0])]], [(p) => p[1] >= y0, (a, b) => [a[0] + (b[0] - a[0]) * (y0 - a[1]) / (b[1] - a[1]), y0]], [(p) => p[1] <= y1, (a, b) => [a[0] + (b[0] - a[0]) * (y1 - a[1]) / (b[1] - a[1]), y1]]];
  let r = ring;
  for (const [inF, cut] of edges) { const o = []; for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; const ia = inF(a), ib = inF(b); if (ia) o.push(a); if (ia !== ib) o.push(cut(a, b)); } r = o; if (r.length < 3) return null; }
  return r;
}
