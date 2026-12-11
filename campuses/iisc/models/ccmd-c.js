// Centre for Campus Management and Development, north block (OSM r9675592, third outline): a
// workshop shed. The OSM outline is a 28 x 32 m box; on the aerial (looked at, not traced, good
// to about 3 m) the roof covers its north-east part only: a shed about 18 x 25 m under a grey
// pitched sheet roof with its ridge north-south, and a lower grey-roofed annexe on its west
// side; the south-west of the outline is trees and open ground. The model is the two sheds.
// One tall storey is a guess (the map's two is an estimate). Pale walls assumed.
// Not in the map yet: models.html?m=ccmd-c.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, gableWing } from './parts.js';

const D = { id: 'r9675592_2', origin: [-45.93, -628.89] };
const SHED = [-52, -640, -34, -615], ANNEXE = [-63, -632, -52, -621];   // x0 y0 x1 y1
const ROOF = '#9a9ea6';

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), o = { floors: 1, fl: 5.5, wall: C.modern, roof: ROOF, trim: C.trim, glass: C.glass, frame: C.frame, pitch: 4.5 };
  const box = ([x0, y0, x1, y1]) => [...toLocal([x0, y0]), ...toLocal([x1, y1])];
  gableWing(k, box(SHED), o);
  gableWing(k, box(ANNEXE), { ...o, fl: 4 });
}

export default { id: D.id, name: 'Centre for Campus Management and Development (north block)', origin: D.origin, deg: 0, build };
