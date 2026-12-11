// E-Block (OSM w696136968): the oldest hostel still standing, one straight bar about 102 x 14 m,
// "a ruler on a map", a long middle corridor with rooms on both sides (IISc Connect, "Doors
// Wide Open", Sept 2025: connect.iisc.ac.in/2025/09/doors-wide-open/).
// Seen (looked at, nothing kept):
// - That article's photo "The entrance to E-Block hostel": an end wall of warm grey-brown stone
//   blocks, a cream door frame with a glazed panel over the door, the corridor running straight
//   in behind it, a concrete slab over the door, cream plaster above, a window each side.
// - Video "IISc Canteen | ... Sarvam-Nesara-Kabini" (youtube DpyfFHXyTLs, 2023), the walk from
//   the road to Kabini canteen, which shows the north face: stone ground floor, pale cream
//   upper floor, salmon-pink piers the full height between the bays, one upright barred window
//   per bay and floor, a red line along the roof edge, small tiled gable porches on pink
//   posts, cycles along the wall, and a stone-paved yard with round tree planters in front.
// - The aerial (not traced): matches the outline; flat terracotta roof with pale parapets, a
//   grey patch near the east end; small tiled roofs against the north face near x = -117, -99
//   and -42 (the porches).
// Two storeys (OSM levels, the article, the video).
// Assumed: the south face (under trees) looks like the north one, without porches; which end the
// photographed door is on (drawn on both: a middle corridor has two ends); the porches' exact
// places (good to about 3 m).
// Not in the map yet: models.html?m=eblock.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, stone, shell, windows, wood, offsetRing } from './parts.js';

const FRAME = [-142, -560, -16, -518];
const PORCH_X = [-117, -99, -42];       // campus x of the porches on the north face (aerial, video)
const FL = 3.3, FLOORS = 2, PITCH = 3.4;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const rock = C0.eblockStone || '#a39078', upper = C0.eblockWall || '#efe5d6', pier = C0.eblockPier || '#e3ac94';
  stone(k, rock);
  const fp = b.footprint.map(toLocal);
  const o = { fl: FL, floors: FLOORS, wall: upper, base: rock, trim: C.trim, roof: C.tile, parapet: upper, glass: C.glass, frame: C.frame, pitch: PITCH, w: 1.0, hh: 1.5, sill: 0.95, shade: false, minLen: 30 };
  const px = PORCH_X.map((x) => toLocal([x, 0])[0]);
  k.prism(offsetRing(fp, 0.4), 0, 0.25, C.paver);
  k.lift(0.25, () => {
    const top = shell(k, fp, [], o);
    k.prism(offsetRing(fp, 0.14), top + 0.8, top + 0.92, C.tile, [offsetRing(fp, -0.3)]);     // the red line along the roof edge
    windows(k, fp, o);
    k.edges(fp, (len) => {
      if (len > 30) {                                                   // a long face: piers between the bays, a band at the floor
        const n = Math.round(len / PITCH), p = len / n;
        const step = k.lod ? 1 : 3;
        for (let j = 0; j <= n; j += step) k.box(j * p - 0.24, j * p + 0.24, 0, 0.22, 0, top, pier);
        k.box(0, len, 0, 0.1, FL - 0.12, FL + 0.1, C.trim);
        return;
      }
      // an end: the corridor door (cream frame, glazed panel over it), a slab over it, a window each side
      const c = len / 2;
      k.box(c - 1.05, c + 1.05, -0.03, 0.08, 0, 2.95, C.trim);
      k.box(c - 0.85, c + 0.85, 0.02, 0.1, 0.05, 2.1, C.vent);          // the open door, the corridor dark behind
      k.box(c - 0.85, c + 0.85, 0.02, 0.1, 2.2, 2.85, C.glass);
      k.box(-0.15, len + 0.15, 0, 0.9, FL - 0.15, FL + 0.1, C.concrete);
      k.box(c - 2.4, c + 2.4, 0, 1.6, -0.25, 0, C.paver);
      for (const s of [-1, 1]) for (let f = 0; f < FLOORS; f++) if (f || k.lod) k.box(c + s * 4.2 - 0.6, c + s * 4.2 + 0.6, -0.02, 0.05, f * FL + 0.95, f * FL + 2.45, C.glass);
      if (k.lod) k.box(c - 3.1, c - 2.2, 0.02, 0.06, 1.3, 1.9, C.trim);  // the notice by the door
    });
  });
  // the tiled gable porches on the north face, each on two pink posts, a door behind
  const north = Math.max(fp[0][1], fp[3][1]);
  const yAt = (u) => { const [a, bb] = [fp[0], fp[3]]; return a[1] + (bb[1] - a[1]) * (u - a[0]) / (bb[0] - a[0]); };
  const tilt = Math.atan2(fp[3][1] - fp[0][1], fp[3][0] - fp[0][0]) * 180 / Math.PI;
  for (const u of px) k.frame(u, yAt(u), tilt, () => {
    k.box(-2.3, 2.3, 0, 3.6, 0, 0.25, C.paver);
    k.box(-0.8, 0.8, -0.02, 0.1, 0.25, 2.4, C.door);
    for (const s of [-1, 1]) k.box(s * 1.9 - 0.18, s * 1.9 + 0.18, 3.0, 3.36, 0.25, 2.9, pier);
    k.box(-2.1, 2.1, 0.2, 3.4, 2.9, 3.05, C.trim);
    k.roof(-2.1, 2.1, 0.2, 3.4, 3.05, 4.3, 'v', C.tile, { gable: C.trim, over: 0.4 });
  });
  // cycles along the north wall
  if (k.lod) for (let i = 0; i < 14; i++) { const u = fp[3][0] - 6 - i * 2.3; if (px.some((q) => Math.abs(q - u) < 3.5)) continue; k.frame(u, yAt(u), tilt, () => k.box(-0.05, 0.05, 0.5, 2.1, 0.3, 0.95, C.rail)); }
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [...px.map((u) => [u, north + 4, 8]), [fp[3][0] + 4, fp[3][1], 7], [fp[0][0] - 4, fp[0][1] - 6, 7]], C, { seed: 323 });
}

export default { basis: 'pictures', id: 'w696136968', name: 'E-Block', origin: [-79.22, -538.04], deg: 0, build };
