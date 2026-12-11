// Centre for Contemporary Studies (OSM w37976778). The aerial (looked at, not traced) shows a
// pitched Mangalore-tile roof, hipped, running north-south along the east side of the outline,
// with a short arm to the west at its north end; the west half of the outline is under trees.
// The model is those two tiled wings (good to about 3 m), not the outline's 20 x 26 m box. One
// tall storey is a guess (the map's two is an estimate; old tiled bungalow form). Cream walls
// and the window bays are assumed.
// Not in the map yet: models.html?m=ccs.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, gableWing, wood } from './parts.js';

const S = { id: 'w37976778', origin: [-122.49, -578.32] };
const FRAME = [-146, -604, -100, -553];
const MAIN = [-126, -588, -114, -567], ARM = [-132.5, -576, -126, -567.5];   // x0 y0 x1 y1

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), o = { floors: 1, fl: 4, wall: C.cream, roof: C.tile, trim: C.trim, glass: C.glass, frame: C.frame, hip: true };
  const box = ([x0, y0, x1, y1]) => [...toLocal([x0, y0]), ...toLocal([x1, y1])];
  gableWing(k, box(MAIN), o);
  gableWing(k, box(ARM), o);
  const [u0, v0, u1, v1] = box(FRAME), m = box(MAIN);
  wood(k, [u0, v0, u1, v1], [[[m[0] - 7, m[1]], [m[2], m[1]], [m[2], m[3]], [m[0] - 7, m[3]]]], [], C, { seed: 351 });
}

export default { id: S.id, name: 'Centre for Contemporary Studies', origin: S.origin, deg: 0, build };
