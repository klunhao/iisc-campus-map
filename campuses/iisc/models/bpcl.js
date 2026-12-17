// BPCL Hostel (OSM w1037791889). The OSM outline is a 67 x 40 m box round the whole plot and is
// wrong; the plan here is redrawn from the aerial (looked at, not traced, good to about 3 m).
// Most of the hostel is under trees. What shows: small flat tan roofs with pale parapets,
// stepping: a block at the north-west, a larger one in the middle, a wing set at 45 degrees
// between them, a small block south of the middle one, and a narrow north-south wing on the
// east side with solar panels at its north end and a short piece further south. How the pieces
// join under the trees is not known, so they are drawn apart. Three storeys from OSM height
// (10 m), two on the angled wing (a guess). Cream walls and the window bays are assumed.
// Not in the map yet: models.html?m=bpcl.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const P = { id: 'w1037791889', origin: [-201.38, -390.81] };
const FRAME = [-246, -422, -160, -362];
const NW = [[-230, -383], [-215, -383], [-215, -374], [-230, -374]];
const MID = [[-204, -392], [-190, -392], [-190, -373], [-204, -373]];
const ANGLED = [[-214, -388], [-210, -384], [-204.5, -389.5], [-208.5, -393.5]];
const SOUTH = [[-198, -402], [-191, -402], [-191, -395], [-198, -395]];
const EAST = [[-177, -398], [-170.5, -398], [-170.5, -373], [-177, -373]];
const SE = [[-180, -408], [-171, -408], [-171, -401.5], [-180, -401.5]];

function build(k, C0, b, toLocal) {
  const spec = { floors: 3, wall: 'cream', parapet: 'trim', roof: 'flatRoof' };
  plainHostel(k, C0, b, toLocal, { ...spec, ring: MID, door: [-197, -373], frame: FRAME, seed: 309, open: [[-208, -386, 10], [-176, -390, 9], [-222, -378, 9]] });
  for (const ring of [NW, SOUTH, SE]) plainHostel(k, C0, b, toLocal, { ...spec, ring });
  plainHostel(k, C0, b, toLocal, { ...spec, ring: ANGLED, floors: 2 });
  const e = plainHostel(k, C0, b, toLocal, { ...spec, ring: EAST });
  solar(k, e.fp.map(([u, v]) => [u, Math.max(v, e.fp[2][1] - 9)]), [], e.top, e.C.solar);
}

export default { basis: 'aerial', id: P.id, name: 'BPCL Hostel', origin: P.origin, deg: 0, build };
