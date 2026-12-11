// Hostel Office (OSM w1293934506): a fan-shaped building, curved on its west and east ends. The
// aerial (looked at, not traced) agrees with the OSM outline to about 3 m and shows dark red
// tiled roofs: a large pitched roof over the middle and lower tiled roofs over the curved ends
// and the small north-east wing. Modelled as the outline under a flat tile-coloured roof with a
// pitched tile roof raised over the middle. One storey is a guess (wide low roofs, short
// shadows; the map's two is an estimate). Cream walls and the window bays are assumed.
// Not in the map yet: models.html?m=hostel-office.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const H = { id: 'w1293934506', origin: [-70.9, -498.77] };
const FRAME = [-102, -522, -38, -476];
const MID = [-72.5, -498.5], DEG = -9;     // centre and turn of the middle roof (aerial)

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.8, wall: 'cream', parapet: 'cream', roof: 'tile', door: [-72, -506], frame: FRAME, seed: 357 });
  const [u, v] = toLocal(MID);
  k.frame(u, v, DEG, () => {
    k.box(-12, 12, -5.2, 5.2, top, top + 1.2, C.cream);
    k.roof(-12, 12, -5.2, 5.2, top + 1.2, top + 4.2, 'u', C.tile, { gable: C.cream, over: 0.6 });
  });
}

export default { id: H.id, name: 'Hostel Office', origin: H.origin, deg: 0, build };
