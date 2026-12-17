// Staff Quarters (OSM w50524759), north of the New Hostel Complex.
// The OSM outline is one loose box, 145 m long, drawn round the whole colony: it is not a
// building. The aerial (looked at, not traced, good to about 3 m) shows a row of some twenty
// small houses along a lane inside it, among trees: some with hipped terracotta tile roofs,
// some with flat tan or white roofs. The houses here are placed from the aerial, one box each;
// their sizes are rounded and their turn is taken as the lane's (24 degrees).
// No photo of their faces was found: cream walls, one storey (two on the three larger
// flat-roofed ones) and the window bays are assumed. The map's 13.2 m is an estimate made for
// the big box and is not used.
// Not in the map yet: models.html?m=staff-quarters.
// Local frame: world-aligned (u east, v north), origin at the outline's centroid.
import { hostelColours, shell, windows, gableWing, wood } from './parts.js';

const Q = { id: 'w50524759', origin: [-265.3, -124.2] };
const FRAME = [-342, -170, -190, -78];
const DEG = -24;
// x, y (campus metres), width along the lane, depth, roof: t tile (hipped), f flat tan, w flat white, storeys
const HOUSES = [
  [-322, -88, 9, 8, 'w', 1], [-311, -95, 9, 8, 't', 1], [-331, -96, 8, 8, 'f', 1], [-323, -108, 10, 8, 't', 1],
  [-305, -107, 9, 9, 'f', 1], [-291, -103, 10, 8, 'w', 2], [-297, -120, 9, 8, 'f', 1], [-286, -122, 10, 9, 'w', 2],
  [-277, -110, 9, 8, 't', 1], [-267, -113, 9, 8, 't', 1], [-273, -129, 10, 8, 't', 1], [-262, -133, 9, 8, 'f', 1],
  [-254, -122, 9, 8, 't', 1], [-246, -116, 8, 8, 'f', 1], [-237, -128, 10, 8, 't', 1], [-249, -141, 8, 8, 'f', 1],
  [-234, -144, 10, 9, 't', 1], [-215, -140, 10, 8, 'f', 1], [-206, -152, 8, 8, 'w', 2],
];

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), a = DEG * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a), keep = [];
  for (const [x, y, w, d, roof, floors] of HOUSES) {
    const [u, v] = toLocal([x, y]);
    keep.push([[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(([p, q]) => [u + p * cs - q * sn, v + p * sn + q * cs]));
    k.frame(u, v, DEG, () => {
      const ring = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
      if (roof === 't') gableWing(k, [-w / 2, -d / 2, w / 2, d / 2], { floors: 1, fl: 3.2, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame, hip: true, pitch: 3 });
      else {
        const o = { fl: 3.1, floors, wall: C.cream, trim: C.trim, roof: roof === 'w' ? C.whiteRoof : C.flatRoof, glass: C.glass, frame: C.frame, par: 0.6, pitch: 3 };
        shell(k, ring, [], o);
        windows(k, ring, o);
      }
    });
  }
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], keep, [], C, { seed: 251, step: 14, gap: 3 });
}

export default { basis: 'aerial', id: Q.id, name: 'Staff Quarters', origin: Q.origin, deg: 0, build };
