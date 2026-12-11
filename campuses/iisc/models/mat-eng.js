// Department of Materials Engineering (OSM w37945490), south-east of campus.
// The OSM outline is a loose four-corner box round the whole compound; the plan here is redrawn
// from the aerial (looked at, not traced, good to about 3 m): wings with flat terracotta roofs on
// the west, north, east and south round a wooded court, a pale-roofed hall reaching into the
// court from the north wing, a block with solar panels at the north-east and a white roof at the
// south-west corner. No photo of its faces was found: cream walls, two storeys (a guess from the
// shadows; the map's 12.2 m is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=mat-eng.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const M = { id: 'w37945490', origin: [414.4, -650.1] };
const WEST = [[374, -618], [389, -618], [389, -662], [374, -662]];
const NORTH = [[389, -620], [438, -618], [438, -631], [389, -632]];
const HALL = [[408, -632], [424, -632], [422, -643], [417, -647], [411, -647], [409, -643]];
const NE = [[438, -614], [455, -613], [455, -630], [438, -630]];
const EAST = [[444, -630], [453, -630], [455, -657], [446, -657]];
const SOUTH = [[378, -662], [440, -663], [440, -672], [392, -673], [392, -677], [378, -677]];
const WHITE = [[[378.5, -663], [391, -663], [391, -676.5], [378.5, -676.5]], [[410, -620], [419, -620], [419, -630], [410, -630]]];   // white parts of the roofs
const PANELS = [[444, -613], [457, -613], [457, -628], [444, -628]];

function build(k, C0, b, toLocal) {
  const o = { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile' };
  const { C, top } = plainHostel(k, C0, b, toLocal, { ...o, ring: WEST, door: [374, -640] });
  for (const ring of [NORTH, NE, EAST, SOUTH]) plainHostel(k, C0, b, toLocal, { ...o, ring });
  plainHostel(k, C0, b, toLocal, { ring: HALL, floors: 1, fl: 5, wall: 'cream', parapet: 'trim', roof: 'whiteRoof' });
  for (const r of WHITE) k.flat(r.map(toLocal), top + 0.26, C.whiteRoof);
  solar(k, PANELS.map(toLocal), [], top, C.solar);
}

export default { basis: 'aerial', id: M.id, name: 'Department of Materials Engineering', origin: M.origin, deg: 0, build };
