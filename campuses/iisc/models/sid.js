// Society for Innovation and Development (SID, OSM w37974375), south of campus.
// The OSM outline is a loose shape taking in trees and a yard to the east; the plan here is
// redrawn from the aerial (looked at, not traced, good to about 3 m): a north block with a flat
// grey concrete roof and a lower strip along its north side, a south block with a terracotta
// roof, rows of solar panels and a small dome, and a narrow link between them. No photo of its
// faces was found: pale walls, three storeys (the map's estimate, a guess; two on the link) and
// the window bays are assumed.
// Not in the map yet: models.html?m=sid.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const S = { id: 'w37974375', origin: [359.7, -852.8] };
const NORTH = [[314, -833], [329, -833], [329, -829], [338, -829], [338, -833], [350, -833], [350, -855], [314, -855]];
const LINK = [[352, -850], [358, -850], [358, -863], [352, -863]];
const SOUTH = [[354, -863], [386, -863], [386, -883], [354, -883]];
const DOME = [372, -873];

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { ring: NORTH, floors: 3, wall: 'modern', parapet: 'trim', roof: 'concrete', door: [333.5, -829] });
  plainHostel(k, C0, b, toLocal, { ring: LINK, floors: 2, wall: 'modern', parapet: 'trim', roof: 'concrete' });
  const { C, fp, top } = plainHostel(k, C0, b, toLocal, { ring: SOUTH, floors: 3, wall: 'modern', parapet: 'trim', roof: 'tile', door: [365, -883] });
  const [du, dv] = toLocal(DOME);
  solar(k, fp, [[[du - 4, dv - 4], [du + 4, dv - 4], [du + 4, dv + 4], [du - 4, dv + 4]]], top, C.solar);
  k.sphere(du, dv, top + 0.2, 1.6, C.concrete, k.lod ? 10 : 6, k.lod ? 6 : 4);
}

export default { basis: 'aerial', id: S.id, name: 'Society for Innovation and Development (SID)', origin: S.origin, deg: 0, build };
