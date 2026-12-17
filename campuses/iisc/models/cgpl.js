// Combustion, Gasification and Propulsion Laboratory (OSM w49396563).
// The OSM outline takes in the wooded yard to the south-west; the plan here is redrawn from
// the aerial (looked at, not traced, good to about 3 m): sheds under one grey sheet roof with
// rows of roof lights, a wing across the north, one running south from its east end and a
// block at the south-east. The sheet roof's slope cannot be read from above; it is drawn
// flat. No photo of its faces was found: pale walls, the height (two storeys' worth, about
// the map's estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=cgpl.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w49396563', origin: [625.9, -369] };
const RING = [[607, -333], [638, -333], [638, -364], [657, -364], [657, -380], [636, -380], [636, -367], [626, -367], [626, -347], [607, -347]];
const LIGHTS = [[613, -336], [619, -336], [628, -336], [633, -336], [613, -342], [619, -342], [628, -342], [633, -342], [628, -349], [633, -349], [632, -355], [631, -362]];

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: RING, floors: 2, fl: 3.8, wall: 'modern', parapet: 'modern', roof: 'paver', pitch: 4.5, door: [647, -380] });
  if (k.lod) for (const p of LIGHTS) { const [u, v] = toLocal(p); k.box(u - 1.2, u + 1.2, v - 0.5, v + 0.5, top + 0.23, top + 0.32, C.shutter); }
}

export default { basis: 'aerial', id: P.id, name: 'Combustion, Gasification and Propulsion Laboratory', origin: P.origin, deg: 0, build };
