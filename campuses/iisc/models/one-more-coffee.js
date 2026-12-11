// One more coffee (OSM w1319188520), a small cafe. The aerial (looked at, not traced) shows low
// pale structures and paving on the outline, part under trees; no clear single roof. The
// outline (12.6 x 8 m, turned 30 degrees) is kept. One storey (the map's estimate), white walls
// and a flat concrete roof are assumed.
// Not in the map yet: models.html?m=one-more-coffee.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, wall: 'white', parapet: 'trim', roof: 'concrete', pitch: 3 }); };

export default { id: 'w1319188520', name: 'One more coffee', origin: [-366.37, -544.49], deg: 0, build };
