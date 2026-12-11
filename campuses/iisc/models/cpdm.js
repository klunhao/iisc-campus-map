// Centre for Product Design and Manufacturing (CPDM, OSM w398078185).
// The aerial (looked at, not traced) matches the OSM outline: a long north-south wing on the
// west under a hipped red tile roof, an east-west wing with a flat roof (a white frame over its
// west half, terracotta on the east) and a strip of small roofs down the east side. One storey:
// the map's override, reported by a visitor who worked there. No photo of its faces was found:
// cream walls and the window bays are assumed.
// Not in the map yet: models.html?m=cpdm.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w398078185', origin: [295.2, -633.8] };
const WEST = { at: [268, -637.5], deg: -3.6, w: 14, len: 64 };          // the tiled wing
const FRAMED = [[277, -620], [305, -621.5], [304.5, -631], [276.5, -630]];   // the white frame on the roof

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.8, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [305, -634] });
  const [cu, cv] = toLocal(WEST.at);
  k.frame(cu, cv, WEST.deg, () => k.roof(-WEST.w / 2, WEST.w / 2, -WEST.len / 2, WEST.len / 2, top + 0.8, top + 4.2, 'v', C.tile, { hipA: 6, hipB: 6, over: 0.7 }));
  k.flat(FRAMED.map(toLocal), top + 0.26, C.whiteRoof);
}

export default { basis: 'aerial', id: V.id, name: 'Centre for Product Design and Manufacturing (CPDM)', origin: V.origin, deg: 0, build };
