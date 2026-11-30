// Small geometry and colour helpers for the 2D map (owner: map2d).

export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const f1 = (v) => Math.round(v * 10) / 10;

export function ringArea(r) {
  let a = 0;
  for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}

export function bboxOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  return [x0, y0, x1, y1];
}

export function pip(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0], yi = ring[i][1], xj = ring[j][0], yj = ring[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function inPoly(x, y, ring, holes) {
  if (!pip(x, y, ring)) return false;
  if (holes) for (const h of holes) if (pip(x, y, h)) return false;
  return true;
}

export function ringPath(ring, dx = 0, dy = 0) {
  let s = '';
  for (let i = 0; i < ring.length; i++) s += (i ? 'L' : 'M') + f1(ring[i][0] + dx) + ' ' + f1(ring[i][1] + dy);
  return s + 'Z';
}

export function polyPath(ring, holes, dx = 0, dy = 0) {
  let s = ringPath(ring, dx, dy);
  if (holes) for (const h of holes) s += ringPath(h, dx, dy);
  return s;
}

export function linePath(line) {
  let s = '';
  for (let i = 0; i < line.length; i++) s += (i ? 'L' : 'M') + f1(line[i][0]) + ' ' + f1(line[i][1]);
  return s;
}

export function circlePath(x, y, r) {
  const R = f1(r), D = f1(r * 2);
  return `M${f1(x - r)} ${f1(y)}a${R} ${R} 0 1 0 ${D} 0a${R} ${R} 0 1 0 ${-D} 0`;
}

// Area swept by a ring moved along (dx, dy): the moved ring plus one quad per
// edge, all wound the same way so a nonzero fill gives the union.
export function sweepPath(ring, dx, dy) {
  const ccw = ringArea(ring) > 0;
  const r = ccw ? ring : ring.slice().reverse();
  let s = ringPath(r, dx, dy);
  for (let i = 0, n = r.length; i < n; i++) {
    const a = r[i], b = r[(i + 1) % n];
    const q = [a, b, [b[0] + dx, b[1] + dy], [a[0] + dx, a[1] + dy]];
    s += ringPath(ringArea(q) > 0 ? q : q.reverse());
  }
  return s;
}

export function lineLength(line) {
  let l = 0;
  for (let i = 1; i < line.length; i++) l += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
  return l;
}

// Point and direction at distance d along a line.
export function along(line, d) {
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (d <= l || i === line.length - 1) {
      const t = l ? Math.min(1, d / l) : 0;
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, ux: l ? (b[0] - a[0]) / l : 1, uy: l ? (b[1] - a[1]) / l : 0 };
    }
    d -= l;
  }
  return { x: line[0][0], y: line[0][1], ux: 1, uy: 0 };
}

// Smallest rectangle around a ring that lines up with one of its edges.
export function minRect(ring) {
  let best = null;
  for (let i = 0, n = ring.length; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l < 1) continue;
    const ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l;
    let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity;
    for (const p of ring) {
      const u = p[0] * ux + p[1] * uy, v = -p[0] * uy + p[1] * ux;
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const area = (u1 - u0) * (v1 - v0);
    if (!best || area < best.area) best = { area, ux, uy, u0, u1, v0, v1 };
  }
  if (!best) return null;
  let { ux, uy, u0, u1, v0, v1 } = best;
  const cu = (u0 + u1) / 2, cv = (v0 + v1) / 2;
  let L = u1 - u0, W = v1 - v0;
  const cx = cu * ux - cv * uy, cy = cu * uy + cv * ux;
  if (W > L) { [L, W] = [W, L]; [ux, uy] = [-uy, ux]; }
  return { cx, cy, ux, uy, L, W, fill: Math.abs(ringArea(ring)) / best.area };
}

// Uniform grid of line segments, to ask "how close is the nearest road".
export class SegGrid {
  constructor(cell = 40) { this.cell = cell; this.m = new Map(); }
  key(i, j) { return i * 100003 + j; }
  add(line, half) {
    const c = this.cell;
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], seg = [a[0], a[1], b[0], b[1], half];
      const i0 = Math.floor((Math.min(a[0], b[0]) - half - 12) / c), i1 = Math.floor((Math.max(a[0], b[0]) + half + 12) / c);
      const j0 = Math.floor((Math.min(a[1], b[1]) - half - 12) / c), j1 = Math.floor((Math.max(a[1], b[1]) + half + 12) / c);
      for (let ii = i0; ii <= i1; ii++) for (let jj = j0; jj <= j1; jj++) {
        const k = this.key(ii, jj); let l = this.m.get(k); if (!l) this.m.set(k, (l = [])); l.push(seg);
      }
    }
  }
  // true when (x, y) is within (half width + pad) of a segment
  near(x, y, pad) {
    const l = this.m.get(this.key(Math.floor(x / this.cell), Math.floor(y / this.cell)));
    if (!l) return false;
    for (const s of l) {
      const dx = s[2] - s[0], dy = s[3] - s[1], d2 = dx * dx + dy * dy;
      let t = d2 ? ((x - s[0]) * dx + (y - s[1]) * dy) / d2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const px = s[0] + dx * t - x, py = s[1] + dy * t - y, lim = s[4] + pad;
      if (px * px + py * py < lim * lim) return true;
    }
    return false;
  }
}

const hex = (c) => { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export function mix(a, b, t) {
  const A = hex(a), B = hex(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export function rgba(c, alpha) { const [r, g, b] = hex(c); return `rgba(${r},${g},${b},${alpha})`; }

// A ring moved out (d > 0) or in (d < 0) by d metres, mitred at the corners (miters capped at
// `limit` times d, so sharp corners do not spike). For the simple, mostly convex outlines of the
// landmarks and building sites.
export function offsetRing(r, d, limit = 2.5) {
  const n = r.length, s = ringArea(r) > 0 ? 1 : -1, out = [];
  const nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [(s * dy) / l, (-s * dx) / l]; };
  for (let i = 0; i < n; i++) {
    const a = r[(i - 1 + n) % n], b = r[i], c = r[(i + 1) % n];
    const n1 = nrm(a, b), n2 = nrm(b, c);
    let mx = n1[0] + n2[0], my = n1[1] + n2[1];
    const ml = Math.hypot(mx, my);
    if (ml < 1e-6) { out.push([b[0] + n1[0] * d, b[1] + n1[1] * d]); continue; }
    mx /= ml; my /= ml;
    const k = Math.min(limit, 1 / Math.max(0.2, mx * n1[0] + my * n1[1])) * d;
    out.push([b[0] + mx * k, b[1] + my * k]);
  }
  return out;
}
