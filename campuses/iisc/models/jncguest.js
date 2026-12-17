// JNC Guest House (OSM w346811784). The aerial shows a strip of pale flat roof inside the
// outline, the rest under trees; the OSM outline is used as it is. Walls cannot be seen: white
// plaster, one storey (the map's 3.9 m is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=jncguest.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { floors: 1, wall: 'white', parapet: 'trim', roof: 'concrete', frame: [0, -112, 34, -84], seed: 481 });
}

export default { basis: 'aerial', id: 'w346811784', name: 'JNC Guest House', origin: [16.9,-94], deg: 0, build };
