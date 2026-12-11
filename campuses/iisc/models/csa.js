// Computer Science and Automation (CSA, OSM r8727294), west of Electrical Engineering.
// The aerial (looked at, not traced) matches the OSM outline along the north wing: its west
// two-thirds under a grey pitched sheet roof, its east third a flat terracotta roof. Of the
// west wing only a narrow tan strip shows between the trees; the outline is kept there. The
// wing along the south of the court (terracotta roof, solar panels) is drawn with Electrical
// Engineering, whose outline holds it (see ee.js). Three storeys from OSM levels. No photo of
// its faces was found: cream walls and the window bays are assumed.
// Not in the map yet: models.html?m=csa.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'r8727294', origin: [515.9, -627.5] };
const SHEET = { at: [511.5, -615.8], deg: 4, len: 54, w: 11 };          // the grey sheet roof

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 3, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'tile', door: [527, -619.5] });
  const [cu, cv] = toLocal(SHEET.at);
  k.frame(cu, cv, SHEET.deg, () => k.roof(-SHEET.len / 2, SHEET.len / 2, -SHEET.w / 2, SHEET.w / 2, top + 0.8, top + 2.6, 'u', C.shutter, { gable: C.cream, over: 0.4 }));
}

export default { id: V.id, name: 'Computer Science and Automation', origin: V.origin, deg: 0, build };
