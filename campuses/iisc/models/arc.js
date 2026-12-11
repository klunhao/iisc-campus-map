// Animal Research Complex (OSM w699694051).
// The OSM outline is one loose C that takes in a road edge and a lawn; the aerial (looked at,
// not traced, good to about 3 m) shows separate blocks, redrawn here: a north block with
// terracotta roofs and roof tanks, a long south block with a terracotta roof and a white roof
// at its south end, and a plant yard with rows of cooling units to the west. No photo of
// their faces was found: cream walls, two storeys (a guess: the map height is an estimate)
// and the window bays are assumed; the plant is a low block with plain boxes on it.
// Not in the map yet: models.html?m=arc.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w699694051', origin: [662.2, -396.8] };
const NORTH = [[663, -352], [684, -352], [684, -367], [663, -367]];
const SOUTH = [[661, -386], [681, -386], [681, -427], [661, -427]];
const PLANT = [[641, -405], [652, -405], [652, -424], [641, -424]];
const UNITS = [[642.5, -410, 650.5, -407], [642.5, -416.5, 650.5, -413.5], [642.5, -423, 650.5, -420]];
// A flat patch of another roof colour, just above the roof: box = [x0, y0, x1, y1] campus metres.
const patch = (k, toLocal, [x0, y0, x1, y1], top, colour) => { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0 + 0.4, a1 - 0.4, b0 + 0.4, b1 - 0.4, top + 0.23, top + 0.3, colour); };

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { ring: NORTH, floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile' });
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: SOUTH, floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', door: [661, -400] });
  patch(k, toLocal, [661, -427, 677, -413], top, C.whiteRoof);
  const p = plainHostel(k, C0, b, toLocal, { ring: PLANT, floors: 1, wall: 'concrete', parapet: 'trim', roof: 'concrete' });
  if (k.lod) for (const [x0, y0, x1, y1] of UNITS) { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0, a1, b0, b1, p.top + 0.2, p.top + 1.8, C.modern); }
}

export default { basis: 'aerial', id: P.id, name: 'Animal Research Complex', origin: P.origin, deg: 0, build };
