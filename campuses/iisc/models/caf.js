// Central Animal Facility (OSM w116902545).
// Trees hide nearly all of it on the aerial (looked at): only a corner of pale flat roof shows
// at the south-east, inside the OSM outline, so the outline is used as it is. Everything else
// is assumed: cream walls, a pale flat roof, two storeys (a guess: the map height is an
// estimate) and the window bays.
// Not in the map yet: models.html?m=caf.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w116902545', origin: [702.8, -290.4] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'concrete' }); };

export default { basis: 'aerial', id: P.id, name: 'Central Animal Facility', origin: P.origin, deg: 0, build };
