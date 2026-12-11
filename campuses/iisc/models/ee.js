// Electrical Engineering (EE, OSM r8727295). The map's note, from a Commons photo: two storeys
// of pale buff stone blocks with a teal canopy (the canopy is not drawn: its side is not known).
// The aerial (looked at, not traced, good to about 3 m) matches the OSM outline and its court
// for the main quadrangle: flat terracotta roofs, a white roof on the north wing, solar panels
// on the west spine and the south block, trees in the court. The outline's long strip to the
// west is wrong: it lies about 10 m south of the wing that is there (terracotta roof with solar
// panels, along the south of the CSA court). That wing is redrawn here where the aerial shows
// it, and the strip and its small box at the west end are left out.
// Two storeys: the map's override (counted on the photo).
// Not in the map yet: models.html?m=ee.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';
import { PAT } from '../../../src/world3d/landmarks/kit.js';

const V = { id: 'r8727295', origin: [605.6, -638.3] };
const MAIN = [[570, -608], [656, -602], [660, -661], [593, -666], [593, -671], [580, -672], [580, -667], [573, -667], [572, -646]];
const WING = [[506, -651], [573, -648], [573, -662], [507, -665]];
const WHITE = [[597, -605.5], [641, -602.5], [641.5, -610.5], [597.5, -613.5]];
const PANELS = [[[578, -610], [596, -611], [597, -665], [579, -665]], [[608, -642], [643, -640], [644, -660], [609, -662]], [[516, -650], [560, -648], [561, -663], [517, -665]]];

function build(k, C0, b, toLocal) {
  const o = { floors: 2, fl: 3.6, wall: 'buff', parapet: 'buff', roof: 'tile' };
  const { C, top } = plainHostel(k, C0, b, toLocal, { ...o, ring: MAIN, holes: b.holes || [], door: [626, -663.5] });
  k.pattern(C.buff, PAT.blocks);
  plainHostel(k, C0, b, toLocal, { ...o, ring: WING });
  k.flat(WHITE.map(toLocal), top + 0.26, C.whiteRoof);
  for (const r of PANELS) solar(k, r.map(toLocal), [], top, C.solar);
  for (const h of (b.holes || [])) k.flat(h.map(toLocal), 0.06, C.lawn);
}

export default { id: V.id, name: 'Electrical Engineering', origin: V.origin, deg: 0, build };
