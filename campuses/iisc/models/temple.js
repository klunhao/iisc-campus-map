// Temple (OSM w1327255356), a small shrine in the trees at the east of campus. The aerial
// shows tree canopy over the outline (a 6 x 9 m rectangle, plausible) and nothing of the
// building itself. A plain shrine on the OSM outline: white walls, one storey and the small
// stepped tower are all assumed (the map's 4.3 m is an estimate).
// Not in the map yet: models.html?m=temple.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, offsetRing, tree } from './parts.js';

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), fp = b.footprint.map(toLocal);
  k.prism(offsetRing(fp, 0.5), 0, 0.3, C.granite);
  k.prism(fp, 0.3, 3.3, C.white);
  k.prism(offsetRing(fp, 0.25), 3.3, 3.5, C.trim);
  for (let s = 0; s < 3; s++) k.prism(offsetRing(fp, -0.6 - s * 0.55), 3.5 + s * 0.45, 3.95 + s * 0.45, s % 2 ? C.trim : C.white);   // the stepped tower
  k.cyl(0, 0, 4.85, 5.4, 0.35, 0.1, C.cream, 8);
  if (k.lod) k.edges(fp, (len, i) => { if (i === 0) k.box(len / 2 - 0.6, len / 2 + 0.6, -0.03, 0.05, 0.3, 2.4, C.door); });
  [[-8, 3], [7, 6], [8, -5], [-6, -8]].forEach(([u, v], i) => tree(k, u, v, 0.8, C, i));
}

export default { basis: 'placeholder', id: 'w1327255356', name: 'Temple', origin: [677.6, -79.2], deg: 0, build };
