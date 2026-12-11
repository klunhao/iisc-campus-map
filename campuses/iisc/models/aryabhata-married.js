// Aryabhata Married Apartments (OSM w1391861756): the long slab east of the Aryabhatta Hostel
// tower.
// The aerial (looked at, not traced) matches the OSM outline: a flat pale roof almost covered
// with solar panels, a row of small roof structures along the middle, and a shadow about as
// long as a four-storey block casts. Four storeys is a guess from that shadow and the map's
// estimate of 13.2 m. No photo of its faces was found: off-white walls, a grey ground floor and
// the window bays are assumed.
// Not in the map yet: models.html?m=aryabhata-married.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const M = { id: 'w1391861756', origin: [-571.6, -211.7] };

function build(k, C0, b, toLocal) {
  const { C, fp, top } = plainHostel(k, C0, b, toLocal, { floors: 4, wall: 'modern', base: 'concrete', small: false, parapet: 'trim', roof: 'whiteRoof', pitch: 3.6 });
  solar(k, fp, [], top, C.solar);
}

export default { basis: 'aerial', id: M.id, name: 'Aryabhata Married Apartments', origin: M.origin, deg: 0, build };
