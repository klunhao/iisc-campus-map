// High Voltage Engineering (OSM w37974512), east of the Entrepreneurship Centre.
// The OSM outline is a loose envelope of the whole yard; the plan here is redrawn from the
// aerial (looked at, not traced, good to about 3 m): a big hall about 41 by 30 m under a grey
// hipped sheet roof (the high-voltage hall, casting the longest shadow here), a long low wing
// with flat terracotta roofs along the north, partly under trees, and two small flat-roofed
// blocks to the south-west and east. No photo of its faces was found: cream walls, the hall's
// 12 m eaves (a guess from its shadow), two storeys on the north wing and the windows are assumed.
// Not in the map yet: models.html?m=hv.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w37974512', origin: [602.7, -748.5] };
const HALL = { at: [611.5, -746.5], deg: 4, w: 41, d: 30, eaves: 12, rise: 5 };
const NORTH = [[538, -728], [590, -724], [638, -721], [639, -733], [539, -739]];
const SW = [[569, -761], [585, -760], [586, -771], [570, -772]];
const EAST = [[642, -755], [660, -754], [660, -760], [642, -761]];

function build(k, C0, b, toLocal) {
  const { C } = plainHostel(k, C0, b, toLocal, { ring: NORTH, floors: 2, wall: 'cream', parapet: 'trim', roof: 'tile' });
  plainHostel(k, C0, b, toLocal, { ring: SW, floors: 1, wall: 'cream', roof: 'concrete' });
  plainHostel(k, C0, b, toLocal, { ring: EAST, floors: 1, wall: 'cream', roof: 'concrete' });
  const [cu, cv] = toLocal(HALL.at), a = HALL.w / 2, d = HALL.d / 2, ring = [[-a, -d], [a, -d], [a, d], [-a, d]];
  k.frame(cu, cv, HALL.deg, () => {
    k.prism(ring, 0, 0.4, C.granite);
    k.prism(ring, 0.4, HALL.eaves, C.cream);
    k.edges(ring, (len) => {                                   // a band of high windows, a tall door on each short side
      if (k.lod) for (let u = 3; u < len - 2; u += 4.5) k.box(u - 0.9, u + 0.9, -0.02, 0.05, 8, 10.5, C.glass);
      else k.box(2, len - 2, -0.02, 0.04, 8, 10.5, C.glass);
      if (len < 35) k.box(len / 2 - 3, len / 2 + 3, -0.02, 0.08, 0.4, 6.5, C.shutter);
    });
    k.roof(-a, a, -d, d, HALL.eaves, HALL.eaves + HALL.rise, 'u', C.shutter, { hipA: d, hipB: d, over: 0.8 });
  });
}

export default { basis: 'aerial', id: V.id, name: 'High Voltage Engineering', origin: V.origin, deg: 0, build };
