// Footprint geometry helpers for the buildings module (owner: buildings). Plain JS, no three.js,
// so the 2D map can share the roof decisions through styleOf(b).
// Rings are [[x, y], ...] in data metres (x east, y north), not closed.

export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function signedArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }

// drop repeated points, keep the winding asked for (outer rings CCW, holes CW)
export function cleanRing(ring, ccw) {
  const out = [];
  for (const p of ring) { const l = out[out.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.05) out.push([p[0], p[1]]); }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) <= 0.05) out.pop();
  // drop collinear points and hair-thin jogs (an edge under 0.7 m whose corner cuts off less than
  // 0.6 m2): they fold parapet and shadow-band offsets over themselves and add nothing visible
  const cut = (a, p, c) => Math.abs((p[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (p[1] - a[1])) / 2;
  for (let again = true; again && out.length > 3;) {
    again = false;
    for (let i = 0; i < out.length && out.length > 3; i++) {
      const n = out.length, a = out[(i + n - 1) % n], p = out[i], c = out[(i + 1) % n];
      const short = Math.min(Math.hypot(p[0] - a[0], p[1] - a[1]), Math.hypot(c[0] - p[0], c[1] - p[1]));
      const t = cut(a, p, c);
      if (t < 0.02 || (short < 0.7 && t < 0.6)) { out.splice(i, 1); i--; again = true; }
    }
  }
  if (out.length < 3) return null;
  if ((signedArea(out) > 0) !== ccw) out.reverse();
  return out;
}
export function pip(p, ring) { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const a = ring[i], b = ring[j]; if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
export function inside(p, ring, holes) { if (!pip(p, ring)) return false; for (const h of holes) if (pip(p, h)) return false; return true; }
export function distToRing(p, ring) {
  let d = Infinity;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]; const dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
    d = Math.min(d, Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy));
  }
  return d;
}
export function distToRings(p, ring, holes) { let d = distToRing(p, ring); for (const h of holes) d = Math.min(d, distToRing(p, h)); return d; }

// Oriented bounding box: tries every edge direction, keeps the smallest rectangle. s is the long axis.
export function fitObb(ring) {
  let best = null;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.5) continue;
    const ax = (b[0] - a[0]) / l, ay = (b[1] - a[1]) / l;
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
    for (const p of ring) { const s = p[0] * ax + p[1] * ay, t = -p[0] * ay + p[1] * ax; if (s < s0) s0 = s; if (s > s1) s1 = s; if (t < t0) t0 = t; if (t > t1) t1 = t; }
    const area = (s1 - s0) * (t1 - t0);
    if (!best || area < best.area - 1e-6) best = { ax, ay, s0, s1, t0, t1, area };
  }
  if (!best) return null;
  if (best.t1 - best.t0 > best.s1 - best.s0) best = { ax: -best.ay, ay: best.ax, s0: best.t0, s1: best.t1, t0: -best.s1, t1: -best.s0, area: best.area };
  return best;
}
export const toLocal = (p, o) => [p[0] * o.ax + p[1] * o.ay, -p[0] * o.ay + p[1] * o.ax];
export const toWorld = (s, t, o) => [o.ax * s - o.ay * t, o.ay * s + o.ax * t];

// Offset a ring sideways by d metres: positive d moves to the left of the direction of travel,
// which is into the solid for both a CCW outer ring and a CW courtyard ring. Mitred corners,
// with the spike at very sharp corners clamped. Returns null when an edge would flip over.
export function offsetRing(ring, d) {
  const n = ring.length, out = new Array(n);
  for (let i = 0; i < n; i++) {
    const p0 = ring[(i + n - 1) % n], p = ring[i], p1 = ring[(i + 1) % n];
    let ax = p[0] - p0[0], ay = p[1] - p0[1], bx = p1[0] - p[0], by = p1[1] - p[1];
    const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1; ax /= la; ay /= la; bx /= lb; by /= lb;
    const nx = -ay - by, ny = ax + bx; const k = Math.max(0.25, 1 + (ax * bx + ay * by));
    out[i] = [p[0] + (d * nx) / k, p[1] + (d * ny) / k];
  }
  const s0 = signedArea(ring), a0 = Math.abs(s0), a1 = Math.abs(signedArea(out));
  if ((signedArea(out) > 0) !== (s0 > 0)) return null;
  const shrinks = (d > 0) === (s0 > 0);
  if (shrinks ? !(a1 > 0.3 * a0 && a1 < a0) : !(a1 > a0)) return null;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], c = out[i], e = out[(i + 1) % n];
    const dot = (b[0] - a[0]) * (e[0] - c[0]) + (b[1] - a[1]) * (e[1] - c[1]);
    const l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(e[0] - c[0], e[1] - c[1]);
    if (dot <= 0 || (l0 > 0.3 && l1 > 4 * l0 + 2 * Math.abs(d))) return null;
  }
  return out;
}

export function cluster(vals, tol) {
  const s = [...vals].sort((a, b) => a - b), out = []; let grp = [s[0]];
  for (let i = 1; i < s.length; i++) { if (s[i] - grp[grp.length - 1] <= tol) grp.push(s[i]); else { out.push(grp.reduce((a, b) => a + b, 0) / grp.length); grp = [s[i]]; } }
  out.push(grp.reduce((a, b) => a + b, 0) / grp.length); return out;
}
// Cover a (near) rectilinear footprint, given in its OBB frame, with a few large rectangles.
// Returns [[s0,t0,s1,t1], ...] or null when the shape is not rectilinear enough.
export function rectCover(loc) {
  const n = loc.length;
  for (let i = 0; i < n; i++) {
    const a = loc[i], b = loc[(i + 1) % n]; const dx = Math.abs(b[0] - a[0]), dy = Math.abs(b[1] - a[1]);
    if (Math.hypot(dx, dy) < 0.8) continue;
    const ang = Math.atan2(dy, dx); if (Math.min(ang, Math.PI / 2 - ang) > 0.2) return null;
  }
  const xs = cluster(loc.map(p => p[0]), 0.7), ys = cluster(loc.map(p => p[1]), 0.7);
  const nx = xs.length - 1, ny = ys.length - 1; if (nx < 1 || ny < 1 || nx > 13 || ny > 13) return null;
  const ins = [], pre = [];
  for (let i = 0; i <= nx; i++) pre.push(new Array(ny + 1).fill(0));
  for (let i = 0; i < nx; i++) { ins.push([]); for (let j = 0; j < ny; j++) ins[i].push(pip([(xs[i] + xs[i + 1]) / 2, (ys[j] + ys[j + 1]) / 2], loc) ? 1 : 0); }
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) pre[i + 1][j + 1] = ins[i][j] + pre[i][j + 1] + pre[i + 1][j] - pre[i][j];
  const full = (i0, j0, i1, j1) => i0 >= 0 && j0 >= 0 && i1 < nx && j1 < ny && pre[i1 + 1][j1 + 1] - pre[i0][j1 + 1] - pre[i1 + 1][j0] + pre[i0][j0] === (i1 - i0 + 1) * (j1 - j0 + 1);
  const max = [];
  for (let i0 = 0; i0 < nx; i0++) for (let j0 = 0; j0 < ny; j0++) for (let i1 = i0; i1 < nx; i1++) for (let j1 = j0; j1 < ny; j1++) {
    if (!full(i0, j0, i1, j1)) break;
    if (full(i0 - 1, j0, i1, j1) || full(i0, j0 - 1, i1, j1) || full(i0, j0, i1 + 1, j1) || full(i0, j0, i1, j1 + 1)) continue;
    max.push([i0, j0, i1, j1]);
  }
  const covered = ins.map(c => c.map(() => 0)), picked = [];
  const cellA = (i, j) => (xs[i + 1] - xs[i]) * (ys[j + 1] - ys[j]);
  for (let guard = 0; guard < 8; guard++) {
    let best = null, bestGain = 3;
    for (const r of max) { let g = 0; for (let i = r[0]; i <= r[2]; i++) for (let j = r[1]; j <= r[3]; j++) if (!covered[i][j]) g += cellA(i, j); if (g > bestGain) { bestGain = g; best = r; } }
    if (!best) break;
    for (let i = best[0]; i <= best[2]; i++) for (let j = best[1]; j <= best[3]; j++) covered[i][j] = 1;
    picked.push([xs[best[0]], ys[best[1]], xs[best[2] + 1], ys[best[3] + 1]]);
  }
  return picked.length ? picked : null;
}

// Keep the part of a ring on the side n·p <= c (Sutherland-Hodgman against one line).
export function clipHalf(ring, nx, ny, c) {
  const out = [], n = ring.length;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    const da = a[0] * nx + a[1] * ny - c, db = b[0] * nx + b[1] * ny - c;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out.length >= 3 && Math.abs(signedArea(out)) > 4 ? out : null;
}
