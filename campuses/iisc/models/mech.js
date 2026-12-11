// Mechanical Engineering (OSM w50339429).
// The OSM outline is one loose C round a wooded yard; the aerial (looked at, not traced, good
// to about 3 m) shows a row of three blocks along the north and one big block at the south,
// redrawn here. North row: a west block (red tile and bare concrete roofs), a middle block
// (terracotta and a white roof) and an east block (terracotta). South: a wide block of flat
// terracotta roofs whose middle part stands a storey higher. The east side of the C is under
// trees and is left out. No photo of its faces was found: cream walls, two tall storeys with
// three on the raised part (guesses: the map height is an estimate) and the window bays are
// assumed.
// Not in the map yet: models.html?m=mech.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w50339429', origin: [692, -581.2] };
const NW = [[657, -546], [673, -546], [673, -566], [657, -566]];
const MID = [[673, -555], [696, -555], [696, -569], [673, -569]];
const NE = [[699, -553], [718, -553], [718, -565], [699, -565]];
const SOUTH = [[667, -584], [712, -582], [712, -590], [717, -590], [717, -603], [711, -603], [711, -609], [668, -611]];
const RAISED = [[677, -593], [711, -593], [711, -608], [677, -608]];
// A flat patch of another roof colour, just above the roof: box = [x0, y0, x1, y1] campus metres.
const patch = (k, toLocal, [x0, y0, x1, y1], top, colour) => { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0 + 0.4, a1 - 0.4, b0 + 0.4, b1 - 0.4, top + 0.23, top + 0.3, colour); };

function build(k, C0, b, toLocal) {
  const s = { floors: 2, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'tile', pitch: 3.6 };
  const { C, top } = plainHostel(k, C0, b, toLocal, { ...s, ring: NW, roof: 'concrete' });
  patch(k, toLocal, [657, -555, 673, -546], top, C.tile);
  plainHostel(k, C0, b, toLocal, { ...s, ring: MID });
  patch(k, toLocal, [684, -569, 696, -555], top, C.whiteRoof);
  plainHostel(k, C0, b, toLocal, { ...s, ring: NE });
  plainHostel(k, C0, b, toLocal, { ...s, ring: SOUTH, door: [690, -610] });
  plainHostel(k, C0, b, toLocal, { ...s, ring: RAISED, floors: 3 });
}

export default { basis: 'aerial', id: P.id, name: 'Mechanical Engineering', origin: P.origin, deg: 0, build };
