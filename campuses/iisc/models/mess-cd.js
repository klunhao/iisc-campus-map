// Mess C and Mess D (OSM w696136995), west of the New Girls Hostel. The aerial (looked at, not
// traced) agrees with the OSM outline to about 3 m: a wide low hall under a flat terracotta roof
// at the north, and across the south a taller block (it throws a shadow on the hall roof) with
// solar panels, water tanks and a pale stair head. The strip on the west side of the outline is
// an open pergola on the aerial (left as the outline has it). Two storeys from OSM levels; the
// one extra storey on the south block is judged from its shadow. Cream walls and the window
// bays are assumed.
// Not in the map yet: models.html?m=mess-cd.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, shell, windows, solar } from './parts.js';

const M = { id: 'w696136995', origin: [-242.5, -513.04] };
const FRAME = [-278, -552, -208, -470];
const SOUTH = [[-258, -535.5], [-224.5, -537.2], [-223.5, -516], [-257, -514.5]];   // the taller block (aerial)

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 2, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'tile', pitch: 3.6, door: [-222, -505], frame: FRAME, seed: 307 });
  const s = SOUTH.map(toLocal), o = { fl: 3.4, h0: top, floors: 1, wall: C.cream, parapet: C.trim, trim: C.trim, roof: C.tile, glass: C.glass, frame: C.frame, pitch: 3.6 };
  const t2 = shell(k, s, [], o);
  windows(k, s, o);
  solar(k, s, [], t2, C.solar);
}

export default { id: M.id, name: 'Mess C and Mess D', origin: M.origin, deg: 0, build };
