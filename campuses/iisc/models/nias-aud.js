// JRD Tata Auditorium, NIAS (x_nias_aud), north-west of the NIAS main building.
// The map's outline is a loose box that reaches 13 m too far north and west, over trees; the plan
// here is redrawn from the aerial (looked at, not traced, good to about 3 m): a 32 m x 27 m hall
// whose roof is terracotta tile round the edges with rows of solar panels over the middle.
// Assumed: a hall two storeys high (the map's 9.2 m is an estimate), cream walls, the window
// bays, the door on the south side facing the forecourt.
// Not in the map yet: models.html?m=nias-aud.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const A = { id: 'x_nias_aud', origin: [-198.2, 958.7] };
const RING = [[-204, 939], [-172, 939], [-172, 966], [-204, 966]];
const PANELS = [[-199, 941], [-176, 941], [-176, 966], [-199, 966]];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: RING, floors: 2, fl: 4.2, pitch: 4.5, wall: 'cream', parapet: 'tile', roof: 'tile', door: [-186, 939] });
  solar(k, PANELS.map(toLocal), [], top, C.solar);
}

export default { basis: 'aerial', id: A.id, name: 'JRD Tata Auditorium, NIAS', origin: A.origin, deg: 0, build };
