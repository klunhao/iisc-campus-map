// Structures Lab (OSM w37974629).
// Trees hide almost all of it on the aerial (looked at): only a patch of pale flat roof shows
// near the middle, inside the OSM outline, so the outline is used as it is. Everything else is
// assumed: concrete-coloured walls, a pale flat roof, two storeys (a guess: the map height is
// an estimate) and the window bays.
// Not in the map yet: models.html?m=structlab.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37974629', origin: [572.1, -547.2] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, fl: 3.8, wall: 'concrete', parapet: 'trim', roof: 'concrete', pitch: 4.2 }); };

export default { basis: 'aerial', id: P.id, name: 'Structures Lab', origin: P.origin, deg: 0, build };
