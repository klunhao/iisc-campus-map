// Centre for Sustainable Technologies (formerly ASTRA, OSM w37974374), at the south edge.
// The OSM outline runs 40 m south into what the aerial shows as trees and grass; only its north
// end shows roofs. The plan here is redrawn from the aerial (looked at, not traced, good to
// about 3 m) to the roofs that are seen: a block under a white frame of panels at the north, a
// terracotta roof south-west of it and a small pale-roofed block at the south-east. The rest
// may be hidden under the trees. No photo of its faces was found: buff walls and two storeys
// (the map's estimate, a guess) are assumed.
// Not in the map yet: models.html?m=cst.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const V = { id: 'w37974374', origin: [419.3, -902.7] };
const RING = [[416, -882], [430, -882], [430, -891], [429, -902], [424, -902], [424, -896], [410, -896], [410, -890], [416, -890]];
const PANELS = [[417, -880], [432, -880], [432, -890], [417, -890]];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: RING, floors: 2, wall: 'buff', parapet: 'trim', roof: 'tile', door: [423, -882] });
  k.flat([[424.5, -893], [428.5, -893], [428.5, -901.5], [424.5, -901.5]].map(toLocal), top + 0.26, C.concrete);
  solar(k, PANELS.map(toLocal), [], top, C.solar);
}

export default { basis: 'aerial', id: V.id, name: 'Centre for Sustainable Technologies (formerly ASTRA)', origin: V.origin, deg: 0, build };
