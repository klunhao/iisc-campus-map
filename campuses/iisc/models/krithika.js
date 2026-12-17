// Krithika (LK-Block, OSM w700366986): a crescent of rooms, two storeys. The aerial (looked at,
// not traced) shows a curved flat roof, part terracotta and part tan, opening east; the OSM
// outline follows it as a faceted C. White plaster like the other L blocks (hostel tour video).
// Open Buildings: median 4 m with 57% of the roof seen, so two low storeys is a weak reading.
// Not in the map yet: dev/model.html?m=krithika.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const K = { id: 'w700366986', origin: [-261.59, -338.02] };
const FRAME = [-292, -372, -232, -304];
const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'white', roof: 'tile', door: [-246, -323], frame: FRAME, seed: 21 }); };

export default { basis: 'aerial', id: K.id, name: 'Krithika (LK-Block)', origin: K.origin, deg: 0, build };
