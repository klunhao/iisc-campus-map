// Centenary Visitors House (OSM w346807867): the big guest house in the north-east, a chain of
// stepped blocks. Evidence in ref/models.md.
// Visitor photos (Google Maps, 2023; looked at, not kept): salmon-peach plaster, four storeys,
// stair towers standing above the roof with small slit openings near the top, recessed
// balconies with brown railings beside pairs of dark windows, and a low entrance block with
// broad steps and a deep canopy, globe lamps on posts in front.
// The aerial (looked at, not traced) matches the OSM outline closely: flat tan roofs with pale
// parapets, stepped along the chain.
// Where the stair towers stand, and that the entrance is the north end of the middle wing (the
// side with the car park), are assumed.
// Not in the map yet: models.html?m=centenary.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, hostelColours } from './parts.js';

const CV = { id: 'w346807867', origin: [516, 704] };
const FRAME = [436, 660, 596, 752];
const TOWERS = [[470, 722], [487, 701], [506, 722], [521, 703], [534, 697], [549, 690], [569, 719], [567, 703]];
const DOOR = [509, 741];
const FL = 3.2, FLOORS = 4;

function build(k, C0, b, toLocal) {
  const { fp, top } = plainHostel(k, C0, b, toLocal, { floors: FLOORS, fl: FL, wall: 'salmon', parapet: 'salmon', roof: 'flatRoof', door: DOOR, boardColour: null, frame: FRAME, seed: 111, pitch: 3.6 });
  const C = hostelColours(C0);
  // recessed balconies on the middling faces: a dark recess and a brown railing on each upper floor
  if (k.lod) k.edges(fp, (len) => {
    if (len < 4.5 || len > 9) return;
    for (let f = 1; f < FLOORS; f++) { const h = 0.3 + f * FL; k.box(len / 2 - 1.3, len / 2 + 1.3, -0.02, 0.07, h + 0.1, h + 2.4, C.darkGlass); k.box(len / 2 - 1.4, len / 2 + 1.4, 0.07, 0.14, h + 0.1, h + 1.0, C.brownRail); }
  });
  // stair towers above the roof, slits near the top
  for (const t of TOWERS) {
    const [u, v] = toLocal(t), th = top + 3.4;
    k.box(u - 2, u + 2, v - 2, v + 2, top, th, C.salmon);
    k.box(u - 2.1, u + 2.1, v - 2.1, v + 2.1, th, th + 0.2, C.salmonDark);
    if (k.lod) for (const du of [-0.6, 0.6]) { k.box(u + du - 0.15, u + du + 0.15, v - 2.03, v + 2.03, th - 1.2, th - 0.5, C.vent); k.box(u - 2.03, u + 2.03, v + du - 0.15, v + du + 0.15, th - 1.2, th - 0.5, C.vent); }
  }
  // globe lamps by the entrance
  if (k.lod) for (const du of [-5, 5]) { const [u, v] = toLocal([DOOR[0] + du, DOOR[1] + 4]); k.cyl(u, v, 0, 3.2, 0.07, 0.06, C.rail, 6); k.sphere(u, v, 3.45, 0.32, C.trim, 8, 6); }
}

export default { basis: 'pictures', id: CV.id, name: 'Centenary Visitors House', origin: CV.origin, deg: 0, build };
