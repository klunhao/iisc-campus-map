// Department of Electrical Communication Engineering (OSM w37947999). Evidence in ref/models.md.
// The aerial (looked at, not traced) matches the OSM outline: an E-shaped block opening west,
// white flat roof with solar panels over the spine and the southern arm.
// Two storeys are from the OSM height (8 m); pale walls and the window bays are assumed.
// Not in the map yet: models.html?m=ece.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 2, fl: 3.9, wall: 'modern', parapet: 'trim', roof: 'whiteRoof', door: [40, 236], frame: [-8, 190, 62, 284], seed: 241 });
  solar(k, [[26, 208], [38, 208], [38, 250], [26, 250]].map(toLocal), [], top, C.solar);
}

export default { id: 'w37947999', name: 'Department of Electrical Communication Engineering', origin: [24.8, 235.4], deg: 0, build };
