// Office of International Relations (OSM w346811783). The OSM outline is a loose box; the plan
// here is redrawn from the aerial (looked at, not traced, good to about 3 m): a stepped block of
// flat tan roofs with pale parapet lines in the box's north-east, the rest being trees. Walls
// cannot be seen: cream plaster, two storeys (a guess; the map's 8.4 m is an estimate) and the
// window bays are assumed.
// Not in the map yet: models.html?m=oir.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { ring: [[37.5, -245], [55.5, -245], [55.5, -255], [54, -255], [54, -264.5], [42, -264.5], [42, -257], [37.5, -257]], floors: 2, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [48, -264.5], frame: [22, -278, 68, -236], seed: 491 });
}

export default { basis: 'aerial', id: 'w346811783', name: 'Office of International Relations', origin: [42.5,-257.8], deg: 0, build };
