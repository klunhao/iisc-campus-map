// Prakruti (footprint from Overture, o38c3d22032), the small canteen south of CPDM.
// The aerial (looked at, not traced) shows a pale concrete slab or roof about 25 by 15 m in a
// clearing here, with the outline on its west part and a blue-roofed shed east of it; what is
// roof and what is paving cannot be told apart. The outline is a plausible small block, so it
// is used as it is. One storey (the map's estimate, a guess). No photo of its faces was found:
// cream walls and the window bays are assumed.
// Not in the map yet: models.html?m=prakruti.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'o38c3d22032', origin: [322.3, -676.2] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.5, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [322, -671.5] }); };

export default { basis: 'aerial', id: V.id, name: 'Prakruti', origin: V.origin, deg: 0, build };
