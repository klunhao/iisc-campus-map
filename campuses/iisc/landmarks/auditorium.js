// J.N. Tata Auditorium / National Science Seminar Complex (OSM w103539128), modelled on the
// exact OSM outline and the photos ref/photos/maps-local/iiscweb-NSSC-JN-Tata-Auditorium.jpg,
// commons "Entrance to Tata Auditorium IISc" and ref/landmarks.md §4 (owner: landmarks).
//
// Low and horizontal. Walls of pinkish-brown rough stone in long courses, each topped by a
// white coping band. Behind the coping, set back about a metre, the thick white edge of the
// flat concrete roof slab; the slab runs out over the north tip of the outline as the entrance
// canopy, on plain white square columns, with the dark glazed foyer, red carpeted steps and a
// terracotta-tiled terrace under it. Red block letters "NATIONAL SCIENCE SEMINAR COMPLEX"
// stand on the coping of the stone wall east of the canopy, against the white slab edge (as in
// the photo), behind a bed of coleus and marigolds in pots.
// The 750-seat raked hall is the square of the outline turned 45 degrees at the south (its S, E
// and N corners are OSM vertices); it rises above the low parts as a taller stone volume with
// its own white fascia. Heights are estimates: low parts 5.8 m, hall 12.4 m.
//
// Local frame: world-aligned (u = east, v = north), origin at the building centroid.
import { PAT, offsetRing } from '../../../src/world3d/landmarks/kit.js';

export const AUDITORIUM = { id: 'w103539128', origin: [262.22, -834.53] };

// OSM vertices (Nov 2026), world metres
const CANOPY = [[269.4, -797.8], [276.6, -797.8], [291.8, -813.1], [285.0, -819.0], [269.0, -804.1]];   // north tip: open, under the slab
const TIP = CANOPY.slice(0, 3);                                   // its outer corners, dropped from the walls
const HALL = [[282.0, -879.7], [294.9, -866.0], [303.4, -856.5], [292.9, -846.0], [283.7, -835.6], [259.6, -859.8]];
const SIGN = [[285.0, -819.0], [294.3, -826.1]];                  // the stone face the letters stand on

const WALL = 3.9, CAP = 4.4, SLAB = 5.8;   // stone wall top, its white coping, the roof slab's edge
const OVER = 1.0;                          // the slab edge overhangs the stone face by this much (ref §4: "deep overhang")
const HH = 11.2, HF = 1.2;                 // hall wall top, hall fascia

// Per-vertex miter offset: each vertex moves out (d > 0) or in (d < 0) by its own distance.
function mixedOffset(ring, dist) {
  const unit = offsetRing(ring, 1);
  return ring.map((p, i) => { const d = dist(p, i); return [p[0] + (unit[i][0] - p[0]) * d, p[1] + (unit[i][1] - p[1]) * d]; });
}

export function buildAuditorium(k, C0, b, data, toLocal) {
  const C = {
    stone: C0.audStone || '#b0918a', slab: C0.audSlab || '#f3f0e8', roof: C0.audRoof || '#d8d2c6',
    red: C0.audRed || '#c8323f', pave: C0.audPave || '#c99a80', glass: C0.audGlass || '#3f4c55',
    frame: C0.audFrame || '#6c6a66', carpet: C0.audCarpet || '#b8333a', hedge: C0.hedge, flowers: C0.flowers,
    pot: C0.tileDark || '#b4553f',
  };
  k.pattern(C.stone, PAT.courses);
  const near = (p, q, r = 1.5) => Math.hypot(p[0] - q[0], p[1] - q[1]) < r;
  const fp = b.footprint.map(toLocal);
  const tip = TIP.map(toLocal), canopy = CANOPY.map(toLocal);
  const hasTip = tip.every((t) => fp.some((p) => near(p, t)));
  const isTip = (p) => hasTip && tip.some((t) => near(p, t));
  const walls = fp.filter((p) => !isTip(p));

  // terracotta-tiled terrace under the canopy
  if (hasTip) k.flat(offsetRing(canopy, 1.2), 0.27, C.pave);

  // stone walls and their white coping
  k.prism(walls, 0, WALL, C.stone);
  k.prism(offsetRing(walls, 0.12), WALL, CAP, C.slab, [offsetRing(walls, -0.6)]);
  // the roof slab: its thick white edge out over the stone (from above a bright white rim), and
  // out over the tip as the canopy
  const slab = mixedOffset(fp, (p) => (isTip(p) ? 0.6 : OVER));
  k.prism(slab, CAP, SLAB, C.slab, [offsetRing(slab, -0.6)]);
  k.prism(offsetRing(slab, -0.62), CAP, SLAB - 0.16, C.roof);

  // the hall: the 45-degree square, set back from the outer walls, rising out of the low roof
  const hall = offsetRing(HALL.map(toLocal), -1.6);
  k.prism(hall, SLAB - 0.3, HH, C.stone);
  k.prism(offsetRing(hall, 0.4), HH, HH + HF, C.slab, [offsetRing(hall, -0.5)]);
  k.prism(offsetRing(hall, -0.52), HH, HH + HF - 0.16, C.roof);

  if (!hasTip) return;
  // canopy columns along the open edges (inset from the slab edge)
  const inner = offsetRing(canopy, -0.9), cols = [inner[0], inner[1]];
  for (let i = 1; i <= 2; i++) cols.push([inner[1][0] + (inner[2][0] - inner[1][0]) * i / 3, inner[1][1] + (inner[2][1] - inner[1][1]) * i / 3]);
  cols.push(inner[2]);
  for (const [u, v] of cols) k.box(u - 0.34, u + 0.34, v - 0.34, v + 0.34, 0.27, CAP, C.slab);

  // foyer: dark glass wall with stone piers on the line under the canopy, red steps in front
  const g0 = canopy[4], g1 = canopy[3];
  k.frame(g0[0], g0[1], Math.atan2(g1[1] - g0[1], g1[0] - g0[0]) * 180 / Math.PI, () => {
    const len = Math.hypot(g1[0] - g0[0], g1[1] - g0[1]);
    k.box(0.3, len - 0.3, 0, 0.12, 0.45, WALL - 0.05, C.glass);
    if (k.lod) for (let u = 1.6; u < len - 0.8; u += 1.8) k.box(u - 0.05, u + 0.05, 0.12, 0.2, 0.45, WALL - 0.05, C.frame);
    k.box(0.3, len - 0.3, 0.12, 0.2, 2.9, 3.0, C.frame);
    for (const u of [len * 0.3, len * 0.72]) k.box(u - 0.6, u + 0.6, 0, 0.5, 0, WALL, C.stone);
    k.box(0.6, len - 0.6, 0, 2.6, 0.27, 0.42, C.carpet);
    k.box(0.9, len - 0.9, 0, 1.75, 0.42, 0.57, C.carpet);
    k.box(1.2, len - 1.2, 0, 0.9, 0.57, 0.72, C.carpet);
  });

  // the sign: condensed red block letters standing on the coping of the stone face east of the
  // canopy, read from the drive; a bed of flowers in pots along the foot of the wall
  const s0 = toLocal(SIGN[0]), s1 = toLocal(SIGN[1]);
  k.frame(s0[0], s0[1], Math.atan2(s1[1] - s0[1], s1[0] - s0[0]) * 180 / Math.PI, () => {
    const len = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]);
    k.text('NATIONAL SCIENCE SEMINAR COMPLEX', len / 2 + 0.9, CAP, 0.64, -0.4, 0.12, C.red, 0.55);   // clear of the canopy corner
    k.box(0.5, len - 0.4, 0, 1.4, 0.27, 0.5, C.pot);                                   // kerb of the bed
    k.box(0.7, len - 0.6, 0.1, 1.25, 0.5, 0.95, C.hedge);
    if (k.lod) for (let u = 1.0, i = 0; u < len - 0.7; u += 0.85, i++) k.sphere(u, 0.95 + (i % 2) * 0.25, 1.05, 0.34, C.flowers[i % 3 ? 2 : 1], 6, 4);
  });
}
