// Vaayu Vihar Canteen (OSM w1314362194), west of Aerospace Engineering.
// Seen on the aerial (looked at, not traced, good to about 3 m): a round pale conical roof about
// 19 m across with a small cap at its top, among trees; the OSM outline is a turned rectangle
// that the round roof only half fills, so the plan here is a circle on the roof's centre.
// Assumed: one storey, cream walls with a band of openings, the door on the south side.
// Not in the map yet: models.html?m=vaayu-vihar.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours } from './parts.js';

const V = { id: 'w1314362194', origin: [-335.6, 629.7] };
const CENTRE = [-334.5, 630.5], R = 8.5;

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), [cu, cv] = toLocal(CENTRE), seg = k.lod > 1 ? 28 : k.lod ? 20 : 12;
  k.cyl(cu, cv, 0, 0.3, R + 0.6, R + 0.6, C.granite, seg);
  k.cyl(cu, cv, 0.3, 3.5, R, R, C.cream, seg);
  k.cyl(cu, cv, 3.4, 6.4, R + 1.2, 0.8, C.flatRoof, seg);
  k.cyl(cu, cv, 6.3, 6.9, 0.9, 0.7, C.trim, 8);
  const n = k.lod ? 12 : 6;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2;
    k.frame(cu + (R - 0.05) * Math.cos(a), cv + (R - 0.05) * Math.sin(a), a * 180 / Math.PI - 90, () => k.box(-1.1, 1.1, 0, 0.12, 1.2, 2.7, C.glass));
  }
  k.frame(cu, cv - R + 0.05, 180, () => k.box(-1.0, 1.0, 0, 0.2, 0.3, 2.6, C.door));
}

export default { basis: 'aerial', id: V.id, name: 'Vaayu Vihar Canteen', origin: V.origin, deg: 0, build };
