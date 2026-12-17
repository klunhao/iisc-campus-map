// Studio Apartments (pack outline x_studio), east of the Aryabhatta row.
// The aerial (looked at) shows a cleared, bare-earth site with what look like trenches: the
// building was not up yet when the picture was taken, so nothing but the pack's outline and its
// height estimate (7 m: two storeys) is known. A plain block on that outline: off-white walls,
// flat roof and window bays are all assumed.
// Not in the map yet: models.html?m=studio-apts.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const S = { id: 'x_studio', origin: [-467.6, -200.7] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'modern', parapet: 'trim', roof: 'flatRoof' }); };

export default { basis: 'placeholder', id: S.id, name: 'Studio Apartments', origin: S.origin, deg: 0, build };
