// Green House Facility (OSM w116902549).
// Trees hide all of it on the aerial (looked at): nothing but the OSM outline is known, a
// plausible 18 m square, so this is a plain stand-in on the outline. Everything is assumed:
// one tall storey, white walls with wide glazing and a white roof.
// Not in the map yet: models.html?m=greenhouse.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w116902549', origin: [633.1, -298.4] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 4.2, wall: 'white', parapet: 'trim', roof: 'whiteRoof', pitch: 2.6 }); };

export default { basis: 'placeholder', id: P.id, name: 'Green House Facility', origin: P.origin, deg: 0, build };
