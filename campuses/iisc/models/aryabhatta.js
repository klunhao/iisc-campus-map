// Aryabhatta Hostel, the tower (OSM w1286609386): the tall new hostel at the west of the campus.
// Thirteen storeys of 3.2 m from OSM's height of 42 m.
// The aerial (looked at, not traced) shows a long spine with four wings set at a slant on its
// south side, as the OSM outline has it (the roofs lean about 10 m south-east of the outline,
// as a tall building does): flat pale concrete roofs with parapets, solar panels on the wings,
// roof structures (lift and stair heads) along the spine, and a shadow far longer than any
// neighbour's.
// No photo of its faces was found: off-white walls, a grey ground floor and bands of windows
// between piers are assumed; where the lift heads stand is read roughly from the aerial.
// Not in the map yet: models.html?m=aryabhatta.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, shell, solar } from './parts.js';

const A = { id: 'w1286609386', origin: [-655.2, -209] };
const FLOORS = 13, FL = 3.2;
const HEADS = [[-668, -207], [-648, -196], [-628, -186]];          // lift and stair heads on the spine

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  const fp = b.footprint.map(toLocal);
  const top = shell(k, fp, [], { fl: FL, floors: FLOORS, wall: C.modern, base: C.concrete, trim: C.trim, roof: C.whiteRoof, par: 1.1 });
  // each face: a band of glass per floor, piers between the rooms, a slab line every third floor
  k.edges(fp, (len) => {
    if (len < 3) return;
    for (let f = 0; f < FLOORS; f++) k.box(0.5, len - 0.5, -0.02, 0.05, f * FL + 1.0, f * FL + 2.3, C.glass);
    if (!k.lod) return;
    const n = Math.max(1, Math.round(len / 3.4)), p = len / n;
    for (let j = 1; j < n; j++) k.box(j * p - 0.3, j * p + 0.3, 0, 0.12, FL, top, C.modern);
    if (k.lod > 1) for (let f = 1; f < FLOORS; f += 3) k.box(0, len, 0, 0.18, f * FL - 0.12, f * FL + 0.12, C.trim);
  });
  solar(k, fp, [], top, C.solar);
  for (const h of HEADS) {
    const [u, v] = toLocal(h);
    k.frame(u, v, -29.5, () => { k.box(-4, 4, -2.5, 2.5, top, top + 3.4, C.modern); k.box(-4.15, 4.15, -2.65, 2.65, top + 3.4, top + 3.6, C.trim); });
  }
}

export default { basis: 'aerial', id: A.id, name: 'Aryabhatta Hostel', origin: A.origin, deg: 0, build };
