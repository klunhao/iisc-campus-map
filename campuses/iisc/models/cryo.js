// Centre for Cryogenic Technology (map id o8737f151fa, joined Overture pieces), south of
// Central Purchase and Stores. The aerial (looked at, not traced) matches the map's outline
// well: flat terracotta terraces with parapet lines on the east wing and the middle bar, yards
// in the notches, and pitched tile roofs over the two northern parts. Walls cannot be seen:
// cream plaster, two storeys (a guess; the map's 12.2 m is an estimate) and the window bays
// are assumed.
// Not in the map yet: models.html?m=cryo.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const FRAME = [-34, -462, 54, -384];
const PITCHED = [[-6.5, -400.5, 10, -390.5], [11, -402.5, 25, -393]];      // x0 y0 x1 y1: the tiled ridges on the aerial

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', door: [42.5, -424], frame: FRAME, seed: 511 });
  for (const [x0, y0, x1, y1] of PITCHED) {
    const [u0, v0] = toLocal([x0, y0]), [u1, v1] = toLocal([x1, y1]);
    k.roof(u0, u1, v0, v1, top + 0.3, top + 0.3 + (v1 - v0) * 0.28, 'u', C.tile, { gable: C.cream, over: 0.3 });
  }
}

export default { basis: 'aerial', id: 'o8737f151fa', name: 'Centre for Cryogenic Technology', origin: [17.8, -417], deg: 0, build };
