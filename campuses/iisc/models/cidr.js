// Centre for Infectious Disease Research (OSM w49396536).
// The OSM outline is one loose C round a wooded yard; the aerial (looked at, not traced, good
// to about 3 m) shows three separate blocks inside it, redrawn here: a north block with a
// terracotta roof, a south-east block under grey sheet and concrete roofs, and a small
// terracotta-roofed block at the south-west. No photo of their faces was found: cream walls,
// two storeys (one on the small block; guesses: the map height is an estimate) and the
// window bays are assumed.
// Not in the map yet: models.html?m=cidr.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w49396536', origin: [708.1, -383.3] };
const NORTH = [[698, -356], [726, -356], [726, -368.5], [698, -368.5]];
const EAST = [[720, -383], [731, -383], [731, -404], [710, -404], [710, -393], [720, -393]];
const SMALL = [[689, -399.5], [705, -399.5], [705, -409.5], [689, -409.5]];
// A flat patch of another roof colour, just above the roof: box = [x0, y0, x1, y1] campus metres.
const patch = (k, toLocal, [x0, y0, x1, y1], top, colour) => { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0 + 0.4, a1 - 0.4, b0 + 0.4, b1 - 0.4, top + 0.23, top + 0.3, colour); };

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: NORTH, floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile' });
  patch(k, toLocal, [698, -368.5, 709, -356], top, C.flatRoof);
  plainHostel(k, C0, b, toLocal, { ring: EAST, floors: 2, wall: 'cream', parapet: 'trim', roof: 'paver' });
  plainHostel(k, C0, b, toLocal, { ring: SMALL, floors: 1, wall: 'cream', parapet: 'trim', roof: 'tile' });
}

export default { basis: 'aerial', id: P.id, name: 'Centre for Infectious Disease Research', origin: P.origin, deg: 0, build };
