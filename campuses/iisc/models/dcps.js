// Diesel Captive Power Station (OSM w102654158).
// The aerial (looked at, not traced) shows a flat tan roof over the middle and east of the OSM
// outline, the rest under trees; the outline is used as it is. No photo of its faces was
// found: one tall storey (about 5 m, the map's estimate), concrete-coloured walls and the
// windows are assumed.
// Not in the map yet: models.html?m=dcps.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w102654158', origin: [623, -506.2] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 5, wall: 'concrete', parapet: 'trim', roof: 'flatRoof', pitch: 4.5 }); };

export default { basis: 'aerial', id: P.id, name: 'Diesel Captive Power Station', origin: P.origin, deg: 0, build };
