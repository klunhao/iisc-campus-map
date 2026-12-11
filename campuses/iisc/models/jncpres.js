// JNC President's House (OSM w346811775). The OSM outline is a loose square; the plan here is
// redrawn from the aerial (looked at, not traced, good to about 3 m): an L of pale flat
// concrete roofs with low parapet lines, the rest of the square being trees. Walls cannot be
// seen: white plaster, two storeys (a guess; the map's 7 m is an estimate) and the window
// bays are assumed.
// Not in the map yet: models.html?m=jncpres.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { ring: [[45, -83], [63, -83], [63, -101], [51, -101], [51, -91], [45, -91]], floors: 2, wall: 'white', parapet: 'trim', roof: 'concrete', frame: [30, -116, 76, -72], seed: 471 });
}

export default { basis: 'aerial', id: 'w346811775', name: 'JNC President\'s House', origin: [53.1,-93.7], deg: 0, build };
