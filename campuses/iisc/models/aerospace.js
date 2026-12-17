// Department of Aerospace Engineering (OSM w358378471).
// The OSM outline is one loose ring round several buildings; the plan here is redrawn from the
// aerial (looked at, not traced, good to about 3 m) as four parts: two roofed blocks touching at
// a corner, a south block of flat roofs round two narrow courts with an arm up the west side,
// and a north block of flat roofs turned about 25 degrees with a white roof at its west end.
// The outline's southern tab (y 540 to 557) is trees and paving on the aerial and is left out.
//
// Seen in pictures (look-only, nothing kept):
// - aero.iisc.ac.in home page, drone still (video-poster.jpg, 2023) and the history page banner
//   (slide-01, 2017), and the YouTube short Wcjs1tu6EDU "Aerospace building | IISc Bangalore"
//   (2021): the two big roofs are not hangar halls. Each is a butterfly canopy of grey ribbed
//   sheet, wings up, with a rust-red valley gutter along the diagonal, standing on slender white
//   posts over the terracotta roof terrace of a two-storey block: red-brown stone ground floor
//   with narrow slit openings in threes, pale cream plaster above with a few square windows, a
//   low cream parapet. The two canopies meet tip to tip over an open first-floor bridge
//   (terracotta tiles, cream parapet walls) between the two blocks, with a brown A-frame
//   standing beside the bridge under the tips. At the east block's far end a second, lower
//   canopy of the same kind stands over a dark glazed front.
// - the same drone still: the flat-roofed blocks are pale cream with ochre bands along the roof
//   edges and plain windows with sunshades; three rows of windows at the north block's east end.
// Assumed: the plan of the two blocks under the canopies (the canopy inset, with the ends cut
// square), all heights (the map's 16 m is an override for the whole outline: terrace at about
// 8 m, canopy valley at 12 m, wing tips near 15.5 m), three storeys for the south block (two rows
// seen above the trees), window spacing, the south block's doorway and board (not seen), which
// way the short's views face (east, by the road on the banner's right).
// Not in the map yet: models.html?m=aerospace.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, stone, shell, windows, doorway, offsetRing } from './parts.js';

const A = { id: 'w358378471', origin: [-277.4, 608.4] };
// canopies: ring, and the corners the valley runs between (tail -> tip); body: the block under
// it; tipFace / tailFace: the body edges facing the bridge and the lower canopy
const HALLS = [
  { roof: [[-310, 598.5], [-266, 598.5], [-262, 603], [-283, 645], [-310, 631]], tail: 4, tip: 2,
    body: [[-309.5, 599], [-274, 599], [-267.8, 611], [-284, 641], [-309.5, 628]], tipFace: 1 },
  { roof: [[-262, 602], [-254, 573], [-224, 578], [-235, 609]], tail: 2, tip: 0,
    body: [[-257.6, 592.1], [-251.9, 576.6], [-233.5, 578.1], [-228.1, 586.5], [-236.8, 605.2], [-250.9, 602.7]], tipFace: 5, tailFace: 2 },
];
const LOW = { roof: [[-230.8, 582.3], [-236.5, 574.5], [-220.5, 575.8], [-225.5, 589.5]], tail: 0, tip: 2 };   // the lower canopy
const SOUTH = [[-318, 615], [-318, 560], [-309, 560], [-309, 557], [-290, 557], [-290, 565], [-277, 565], [-277, 597.5], [-311, 597.5], [-311, 615]];
const COURTS = [[[-306, 579], [-299, 579], [-299, 594], [-306, 594]], [[-297, 581], [-292, 581], [-292, 594], [-297, 594]]];
const NORTH = [[-286, 655], [-255, 669], [-241, 645], [-247, 642], [-238, 628], [-262, 616], [-268, 627], [-252, 636], [-262, 649], [-280, 641]];
const WHITE = [[-285, 655], [-268, 662.5], [-262.5, 650], [-279.5, 642]];
const P0 = 0.3, FLH = 3.8, TERR = P0 + 2 * FLH, PAR = 0.9;      // plinth, the blocks' storey, terrace floor
const VALLEY = 12, SLOPE = 0.13, TH = 0.35;                    // canopy: valley height, rise per metre off it, edge depth
const FL = 3.0, FLOORS = 3;                                    // the flat-roofed blocks
const CREAM = '#eadfae', OCHRE = '#d9a84e', STONE = '#9b6f62', SHEET = '#bdb9ad', UNDER = '#77736b', RUST = '#8f4a3a', SLIT = '#c9793f';

const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
const centre = (r) => [r.reduce((s, p) => s + p[0], 0) / r.length, r.reduce((s, p) => s + p[1], 0) / r.length];

// A butterfly canopy over a ring: low along the valley from ring[tail] to ring[tip], rising to
// the corners either side. Returns its height at a point.
function canopy(k, ring, tail, tip, zv) {
  const T = ring[tail], P = ring[tip], L = Math.hypot(P[0] - T[0], P[1] - T[1]), d = [(P[0] - T[0]) / L, (P[1] - T[1]) / L];
  const z = (p) => zv + SLOPE * Math.abs((p[0] - T[0]) * d[1] - (p[1] - T[1]) * d[0]);
  const n = ring.length, c = centre(ring);
  for (const [from, to] of [[tail, tip], [tip, tail]]) {
    const pts = [];
    for (let i = from; ; i = (i + 1) % n) { pts.push(ring[i]); if (i === to) break; }
    if (pts.length < 3) continue;
    const m = centre(pts);
    k.poly(pts.map((p) => [p[0], p[1], z(p)]), SHEET, [m[0], m[1], z(m) - 5]);
    k.poly(pts.map((p) => [p[0], p[1], z(p) - TH]), UNDER, [m[0], m[1], z(m) + 5]);
  }
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    k.poly([[a[0], a[1], z(a)], [b[0], b[1], z(b)], [b[0], b[1], z(b) - TH], [a[0], a[1], z(a) - TH]], SHEET, [c[0], c[1], zv]);
  }
  // the valley gutter: widest a fifth of the way up from the tail
  const w = Math.min(1.6, L * 0.06), M = [T[0] + d[0] * L * 0.2, T[1] + d[1] * L * 0.2];
  for (const s of [1, -1]) {
    const q = [M[0] - d[1] * w * s, M[1] + d[0] * w * s];
    k.poly([[P[0], P[1], zv + 0.07], [q[0], q[1], z(q) + 0.07], [T[0], T[1], zv + 0.07]], RUST, [M[0], M[1], zv - 5]);
  }
  return z;
}

// A slender straight member between two points [u, v, h].
function strut(k, a, b, w, colour) {
  const du = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(du, dv) || 1, e = [du / l * w / 2, dv / l * w / 2], f = [-e[1], e[0]];
  const cs = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => [e[0] * s + f[0] * t, e[1] * s + f[1] * t]);
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  for (let i = 0; i < 4; i++) {
    const p = cs[i], q = cs[(i + 1) % 4];
    k.poly([[a[0] + p[0], a[1] + p[1], a[2]], [a[0] + q[0], a[1] + q[1], a[2]], [b[0] + q[0], b[1] + q[1], b[2]], [b[0] + p[0], b[1] + p[1], b[2]]], colour, m);
  }
}

// A two-storey block under a canopy: stone ground floor, cream above, a roof terrace, posts.
function hall(k, C, h) {
  const roof = h.roof, body = h.body;
  k.prism(offsetRing(body, 0.3), 0, P0, STONE);
  k.lift(P0, () => {
    shell(k, body, [], { fl: FLH, floors: 2, base: STONE, wall: CREAM, trim: CREAM, roof: C.pave, par: PAR });
    k.edges(body, (len, i) => {
      if (i === h.tipFace) {                                             // the door onto the bridge
        k.box(len / 2 - 1.3, len / 2 + 1.3, -0.02, 0.06, FLH, FLH + 2.5, C.door);
        if (k.lod) k.box(len / 2 - 1.5, len / 2 + 1.5, 0, 0.5, FLH + 2.6, FLH + 2.75, CREAM);
        return;
      }
      if (i === h.tailFace) { k.box(0.8, len - 0.8, -0.02, 0.08, 0.1, 2 * FLH - 0.9, C.darkGlass); return; }
      if (len < 6) return;
      const n = Math.max(1, Math.round(len / 7)), p = len / n;
      for (let j = 0; j < n; j++) {
        const c = (j + 0.5) * p;
        k.box(c - 0.8, c + 0.8, -0.02, 0.05, FLH + 1.2, FLH + 2.8, C.glass);
        if (k.lod) for (const s of [-0.7, 0, 0.7]) k.box(c + s - 0.15, c + s + 0.15, -0.02, 0.05, 1.1, 2.5, SLIT);
        else k.box(c - 0.85, c + 0.85, -0.02, 0.05, 1.1, 2.5, SLIT);
      }
    });
  });
  const z = canopy(k, roof, h.tail, h.tip, VALLEY);
  // posts round the terrace, up to the canopy
  const line = offsetRing(body, -1.1), post = (p) => {
    k.cyl(p[0], p[1], TERR, z(p) - TH, 0.13, 0.13, C.trim, 6);
    if (k.lod > 1) k.box(p[0] - 0.3, p[0] + 0.3, p[1] - 0.3, p[1] + 0.3, TERR, TERR + 0.7, C.trim);
  };
  for (let i = 0; i < line.length; i++) {
    const a = line[i], b = line[(i + 1) % line.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = k.lod ? Math.max(1, Math.round(len / 5.5)) : 1;
    for (let j = 0; j < m; j++) post([a[0] + (b[0] - a[0]) * j / m, a[1] + (b[1] - a[1]) * j / m]);
  }
  return z;
}

// A flat-roofed block: cream, an ochre band along the roof edge, window rows.
function block(k, C, ring, holes) {
  const o = { fl: FL, floors: FLOORS, wall: CREAM, trim: C.trim, roof: C.concrete, par: 0.35, parapet: OCHRE, glass: C.glass, frame: C.door, pitch: 3.4, w: 1.5, hh: 1.3, shade: 0.45 };
  k.prism(offsetRing(ring, 0.3), 0, P0, STONE, holes);
  k.lift(P0, () => {
    shell(k, ring, holes, o);
    k.prism(offsetRing(ring, 0.45), FL * FLOORS - 0.3, FL * FLOORS + 0.19, OCHRE, [offsetRing(ring, -0.05)]);
    windows(k, ring, o);
    for (const h of holes) windows(k, h, o, { hole: true });
  });
  for (const h of holes) k.flat(h, 0.05, C.pave);
}

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), L = (r) => r.map(toLocal);
  stone(k, STONE);
  const halls = HALLS.map((h) => ({ ...h, roof: L(h.roof), body: L(h.body) }));
  for (const h of halls) hall(k, C, h);

  // the bridge between the two blocks, at first-floor level, and the A-frame beside it
  const face = (h) => mid(h.body[h.tipFace], h.body[(h.tipFace + 1) % h.body.length]);
  const p = face(halls[0]), q = face(halls[1]), len = Math.hypot(q[0] - p[0], q[1] - p[1]), deck = P0 + FLH;
  k.frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, () => {
    k.box(0, len, -1.6, 1.6, deck - 0.35, deck, CREAM);
    k.box(0, len, -1.4, 1.4, deck, deck + 0.03, C.pave);
    for (const s of [-1, 1]) k.box(0, len, s * 1.6, s * 1.42, deck, deck + 1.0, CREAM);
    if (k.lod) for (const u of [len * 0.3, len * 0.7]) k.box(u - 0.3, u + 0.3, -0.3, 0.3, 0, deck - 0.35, CREAM);
  });
  if (k.lod) {
    const j = halls[0].roof[halls[0].tip], d = [(q[0] - p[0]) / len, (q[1] - p[1]) / len];
    for (const s of [-1, 1]) strut(k, [j[0] - d[1] * 3.4 * s, j[1] + d[0] * 3.4 * s, 0], [j[0] - d[1] * 0.4 * s, j[1] + d[0] * 0.4 * s, VALLEY - TH], 0.4, C.brownRail);
  }

  // the lower canopy at the east block's far end
  const low = L(LOW.roof), zl = canopy(k, low, LOW.tail, LOW.tip, P0 + 2 * FLH - 0.9);
  for (const i of [1, 3]) { const c = [low[0][0] + (low[i][0] - low[0][0]) * 0.85, low[0][1] + (low[i][1] - low[0][1]) * 0.85]; k.cyl(c[0], c[1], 0, zl(c) - TH, 0.13, 0.13, C.trim, 6); }

  const south = L(SOUTH);
  block(k, C, south, COURTS.map(L));
  doorway(k, south, toLocal([-300, 557]), C);
  block(k, C, L(NORTH), []);
  k.flat(L(WHITE), P0 + FL * FLOORS + 0.26, C.whiteRoof);
}

export default { basis: 'pictures', id: A.id, name: 'Department of Aerospace Engineering', origin: A.origin, deg: 0, build };
