// Kendriya Vidyalaya IISc (OSM r18765506): the school south of the Aryabhatta Hostel.
// The aerial (looked at, not traced) matches the OSM outline and its court fairly well: a ring
// of flat terracotta roofs round the bare playground court, a curved wing with a concrete roof
// at the north-west, a terracotta block at the south-west, and one small white shed roof on the
// court's west side. The south-east corner of the outline looks like open ground on the aerial;
// it is kept as OSM has it. Two storeys is a guess (the map's 7.8 m is an estimate). No photo
// of its faces was found: cream walls and the window bays are assumed; the whole roof is drawn
// terracotta, the concrete roof of the north-west wing is not shown.
// Not in the map yet: models.html?m=kv.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const K = { id: 'r18765506', origin: [-623.6, -282.5] };

function build(k, C0, b, toLocal) {
  const { C, holes } = plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile', pitch: 3.6 });
  for (const h of holes) k.flat(h, 0.06, C.earth);                    // the playground
}

export default { basis: 'aerial', id: K.id, name: 'Kendriya Vidyalaya IISc', origin: K.origin, deg: 0, build };
