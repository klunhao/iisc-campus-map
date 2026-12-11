// Student Amenities Centre (SAC) (o8223f46250). The aerial (looked at, not traced) shows a
// grey-brown ribbed roof (sheeting, in several bays) on the outline, turned about 24 degrees,
// and more of the same ribbed surface running some 12 m further south-west, which the outline
// leaves out (roof or yard, not clear). The outline is kept. One tall storey is a guess (the
// map's two is an estimate). White walls assumed; the roof is drawn flat and grey.
// Not in the map yet: models.html?m=sac.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 4.5, wall: 'white', parapet: 'trim', roof: 'paver', frame: [-550, -722, -488, -672], seed: 347 }); };

export default { basis: 'aerial', id: 'o8223f46250', name: 'Student Amenities Centre (SAC)', origin: [-519.13, -696.05], deg: 0, build };
