// NIAS Guest House (x_nias_guest), the long block along the south side of the NIAS grounds.
// Seen on the aerial (looked at, not traced): the map's outline, a 120 m x 13 m bar, matches a
// flat concrete roof edged with terracotta tile, with solar panels over the western 50 m and
// small roof huts on the eastern half. Assumed: two storeys (the map's 7.8 m is an estimate),
// cream walls, the window bays, the door in the middle of the north side.
// Not in the map yet: models.html?m=nias-guest.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const G = { id: 'x_nias_guest', origin: [-244.3, 906.1] };
const PANELS = [[-299, 899.5], [-247, 899.5], [-247, 912.5], [-299, 912.5]];
const HUTS = [[-214, 906], [-205, 906], [-197, 906]];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'tile', roof: 'concrete', door: [-244, 912.5] });
  solar(k, PANELS.map(toLocal), [], top, C.solar);
  if (k.lod) for (const h of HUTS) { const [u, v] = toLocal(h); k.box(u - 2, u + 2, v - 2, v + 2, top, top + 2.2, C.cream); }
}

export default { basis: 'aerial', id: G.id, name: 'NIAS Guest House', origin: G.origin, deg: 0, build };
