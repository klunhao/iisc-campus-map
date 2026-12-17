// U Block (x_ublock): a long bar south of the Jindal and BPCL hostels. No outline in OSM: the
// map's is traced from the 2016 official map (good to about 10 m), and the whole block is under
// trees on the aerial, so its plan here is the least certain of these models.
// A 2021 room tour video (looked at, not kept) shows the outside: yellow-cream plaster, three
// storeys, small square windows in grey concrete frames, a curved stair wall with a ladder to the
// roof, concrete beams overhead, cycles and motorbikes parked along the wall.
// Where the stairs stand along the bar is assumed (thirds).
// Not in the map yet: dev/model.html?m=ublock.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, windows, wood, offsetRing } from './parts.js';

const U = { id: 'x_ublock', origin: [-186.6, -424.15] };
const FRAME = [-236, -446, -138, -402];
const FL = 3.1, FLOORS = 3;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const fp = b.footprint.map(toLocal), us = fp.map((p) => p[0]), vs = fp.map((p) => p[1]);
  const u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
  const o = { fl: FL, floors: FLOORS, wall: C.cream, trim: C.concrete, roof: C.flatRoof, glass: C.glass, frame: C.frame, pitch: 3.2, w: 1.1, hh: 1.1, sill: 1.1, shade: 0.35 };
  k.prism(offsetRing(fp, 0.4), 0, 0.25, C.concrete);
  let top = 0;
  k.lift(0.25, () => {
    top = shell(k, fp, [], o);
    windows(k, fp, o);
    // stair towers on the north face: a curved wall, a little above the roof, a ladder up it
    for (const t of [1 / 3, 2 / 3]) {
      const u = u0 + (u1 - u0) * t, r = 2.4, seg = k.lod > 1 ? 16 : 8;
      k.cyl(u, v1, 0, top + 1.6, r, r, C.cream, seg);
      k.cyl(u, v1, top + 1.6, top + 1.8, r + 0.15, r + 0.15, C.concrete, seg);
      k.box(u - 0.55, u + 0.55, v1 + r - 0.05, v1 + r + 0.08, 0, 2.2, C.frame);                    // the door
      if (k.lod) { for (let f = 1; f < FLOORS; f++) k.box(u - 0.4, u + 0.4, v1 + r - 0.05, v1 + r + 0.08, f * FL + 1.2, f * FL + 2.0, C.glass);
        k.box(u + 1.3, u + 1.36, v1 + r * 0.82, v1 + r * 0.82 + 0.06, top - 3, top + 1.6, C.rail); k.box(u + 1.7, u + 1.76, v1 + r * 0.68, v1 + r * 0.68 + 0.06, top - 3, top + 1.6, C.rail); }
      // concrete beams from the tower to the wall, overhead
      if (k.lod) for (const du of [-3.6, 3.6]) k.box(u + du - 0.12, u + du + 0.12, v1, v1 + 2.6, top - 0.5, top - 0.1, C.concrete);
      if (k.lod) k.box(u - 3.72, u + 3.72, v1 + 2.4, v1 + 2.64, top - 0.5, top - 0.1, C.concrete);
    }
  });
  // parking along the north wall
  k.box(u0 + 2, u1 - 2, v1 + 0.4, v1 + 3.4, 0, 0.04, C.paver);
  if (k.lod) for (let u = u0 + 4; u < u1 - 4; u += 1.1) { if (Math.abs(((u - u0) / (u1 - u0)) % (1 / 3) - 1 / 3) < 0.07 || ((u - u0) / (u1 - u0)) % (1 / 3) < 0.07) continue; k.box(u - 0.05, u + 0.05, v1 + 0.8, v1 + 2.4, 0.3, 0.9, C.rail); }
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [offsetRing(fp, 3)], [], C, { seed: 83, step: 11 });
  void v0;
}

export default { basis: 'pictures', id: U.id, name: 'U Block', origin: U.origin, deg: 0, build };
