// Mrigasira (LM-Block, OSM w51188043): three wings meeting in a Y, two storeys (OSM levels).
// Almost all of it is under trees on the aerial; the patches seen are flat roof, terracotta and
// tan. White plaster like the other L blocks (hostel tour video). Open Buildings sees a quarter
// of the roof (median 4 m): weak.
// Not in the map yet: dev/model.html?m=mrigasira.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const M = { id: 'w51188043', origin: [-305.2, -292.7] };
const FRAME = [-358, -342, -264, -248];
const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'white', roof: 'tile', door: [-302, -291], frame: FRAME, seed: 33 }); };

export default { basis: 'aerial', id: M.id, name: 'Mrigasira (LM-Block)', origin: M.origin, deg: 0, build };
