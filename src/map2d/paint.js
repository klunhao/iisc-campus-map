// Canvas painting for the 2D map (owner: map2d).
//
// The world is a display list: layers painted in order, each one style (fill and/or stroke,
// widths in metres that may depend on the zoom) plus its geometry as Path2D chunks. Geometry is
// grouped by the 200 m cell its centre falls in and every chunk keeps its bounding box, so a
// zoomed-in view only paints the few chunks it can see. Coordinates are campus metres (x east,
// y north); the caller sets the canvas transform.
//
//   const layers = [];
//   const L = layer(layers, { fill: '#cfe3a8', stroke: '#3d3a35', width: (k) => 1 / k, minK: 0.5 });
//   addRing(L, ring, holes); addLine(L, line); addCircle(L, x, y, r); addSweep(L, ring, dx, dy);
//   paint(ctx2d, layers, k, [x0, y0, x1, y1]);
//
// Layer options: fill, stroke, fillAlpha, strokeAlpha, rule ('nonzero' | 'evenodd'),
// width (m or k => m), dash (k => [on, off] in m), cap, join, minK / maxK (zoom range, px per m),
// draw (g, k, rect) for a custom painter, pad (m added to every chunk box when culling),
// cell (chunk size in m: bigger for many tiny shapes, fewer draw calls when zoomed out),
// off (true: skipped; group names a set of layers switched together, e.g. 'use').

const CELL = 200;
const NO_DASH = [];
const vis = [];

export function layer(list, o) {
  const L = { fill: null, stroke: null, fillAlpha: 1, strokeAlpha: 1, rule: 'nonzero', width: 1, dash: null, cap: 'round', join: 'round', minK: 0, maxK: Infinity, pad: 0, draw: null, ...o, chunks: new Map(), n: 0 };
  list.push(L);
  return L;
}

function chunk(L, x, y) {
  const cell = L.cell || CELL;
  const key = Math.floor(x / cell) * 65536 + Math.floor(y / cell);
  let c = L.chunks.get(key);
  if (!c) { c = { p: new Path2D(), bb: [Infinity, Infinity, -Infinity, -Infinity] }; L.chunks.set(key, c); }
  L.n++;
  return c;
}
function grow(bb, x0, y0, x1, y1) {
  if (x0 < bb[0]) bb[0] = x0; if (y0 < bb[1]) bb[1] = y0;
  if (x1 > bb[2]) bb[2] = x1; if (y1 > bb[3]) bb[3] = y1;
}
function box(pts, dx = 0, dy = 0) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  return [x0 + dx, y0 + dy, x1 + dx, y1 + dy];
}
function ringTo(p, r, dx, dy) {
  p.moveTo(r[0][0] + dx, r[0][1] + dy);
  for (let i = 1; i < r.length; i++) p.lineTo(r[i][0] + dx, r[i][1] + dy);
  p.closePath();
}

// A polygon (outer ring and holes), optionally moved by (dx, dy).
export function addRing(L, ring, holes, dx = 0, dy = 0) {
  if (!ring || ring.length < 3) return;
  const b = box(ring, dx, dy), c = chunk(L, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
  ringTo(c.p, ring, dx, dy);
  if (holes) for (const h of holes) if (h && h.length > 2) ringTo(c.p, h, dx, dy);
  grow(c.bb, b[0], b[1], b[2], b[3]);
}

// An open polyline.
export function addLine(L, line) {
  if (!line || line.length < 2) return;
  const b = box(line), c = chunk(L, (b[0] + b[2]) / 2, (b[1] + b[3]) / 2);
  c.p.moveTo(line[0][0], line[0][1]);
  for (let i = 1; i < line.length; i++) c.p.lineTo(line[i][0], line[i][1]);
  grow(c.bb, b[0], b[1], b[2], b[3]);
}

export function addCircle(L, x, y, r) {
  const c = chunk(L, x, y);
  c.p.moveTo(x + r, y);
  c.p.arc(x, y, r, 0, Math.PI * 2);
  grow(c.bb, x - r, y - r, x + r, y + r);
}

// The area a ring covers when moved along (dx, dy): the moved ring plus one quad per edge, all
// wound the same way, so a nonzero fill paints their union (cast shadows, wall strips). Holes
// (courtyards) are cut out where they have moved to, so a court shows its floor, with the strip
// its own walls cover or shade along the side the sweep comes from.
const area2 = (r) => { let a = 0; for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; } return a; };
export function addSweep(L, ring, dx, dy, holes) {
  if (!ring || ring.length < 3) return;
  const r = area2(ring) > 0 ? ring : ring.slice().reverse();
  const b = box(r), c = chunk(L, (b[0] + b[2]) / 2 + dx / 2, (b[1] + b[3]) / 2 + dy / 2), p = c.p;
  ringTo(p, r, dx, dy);
  for (let i = 0, n = r.length; i < n; i++) {
    const s = r[i], e = r[(i + 1) % n];
    // quad s, e, e+d, s+d is counter-clockwise when the edge's outward side faces along d
    const cross = (e[0] - s[0]) * dy - (e[1] - s[1]) * dx;
    if (cross >= 0) { p.moveTo(s[0], s[1]); p.lineTo(e[0], e[1]); p.lineTo(e[0] + dx, e[1] + dy); p.lineTo(s[0] + dx, s[1] + dy); }
    else { p.moveTo(s[0], s[1]); p.lineTo(s[0] + dx, s[1] + dy); p.lineTo(e[0] + dx, e[1] + dy); p.lineTo(e[0], e[1]); }
    p.closePath();
  }
  if (holes) for (const h of holes) if (h && h.length > 2) ringTo(p, area2(h) > 0 ? h.slice().reverse() : h, dx, dy);
  grow(c.bb, Math.min(b[0], b[0] + dx), Math.min(b[1], b[1] + dy), Math.max(b[2], b[2] + dx), Math.max(b[3], b[3] + dy));
}

// Free-form geometry: fn(path) draws into the chunk at (x, y); bb is its box in metres.
export function addShape(L, x, y, bb, fn) {
  const c = chunk(L, x, y);
  fn(c.p);
  grow(c.bb, bb[0], bb[1], bb[2], bb[3]);
}

// Paint every layer that is on at zoom k and every chunk that meets rect (world metres).
// Returns the number of fill / stroke calls made.
export function paint(g, layers, k, rect) {
  let calls = 0;
  for (const L of layers) {
    if (L.off || k < L.minK || k >= L.maxK || !L.n && !L.draw) continue;
    if (L.draw) { L.draw(g, k, rect); calls++; continue; }
    const w = L.stroke ? (typeof L.width === 'function' ? L.width(k) : L.width) : 0;
    const pad = w / 2 + L.pad;
    vis.length = 0;
    for (const c of L.chunks.values()) {
      const b = c.bb;
      if (b[0] - pad > rect[2] || b[2] + pad < rect[0] || b[1] - pad > rect[3] || b[3] + pad < rect[1]) continue;
      vis.push(c.p);
    }
    if (!vis.length) continue;
    if (L.fill) {
      g.globalAlpha = L.fillAlpha; g.fillStyle = L.fill;
      for (const p of vis) g.fill(p, L.rule);
      calls += vis.length;
    }
    if (L.stroke) {
      g.globalAlpha = L.strokeAlpha; g.strokeStyle = L.stroke;
      g.lineWidth = w; g.lineCap = L.cap; g.lineJoin = L.join;
      g.setLineDash(L.dash ? L.dash(k) : NO_DASH);
      for (const p of vis) g.stroke(p);
      calls += vis.length;
    }
  }
  g.globalAlpha = 1; g.setLineDash(NO_DASH);
  vis.length = 0;
  return calls;
}
