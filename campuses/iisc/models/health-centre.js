// Health Centre (OSM w37976777). The aerial (looked at, not traced) shows only tree crowns over
// the outline, a plain 22 x 18 m box, so the model is that box. Nothing of the building was
// seen: two storeys (the map's estimate, a guess), cream walls, flat roof and window bays are
// all assumed. Pale roofs or paving show just east of the outline (x -192..-178, y -598..-558):
// the building may really stand there.
// Not in the map yet: models.html?m=health-centre.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', parapet: 'trim', roof: 'flatRoof', frame: [-226, -586, -176, -542], seed: 311 }); };

export default { id: 'w37976777', name: 'Health Centre', origin: [-200.74, -563.69], deg: 0, build };
