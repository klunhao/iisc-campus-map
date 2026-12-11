// Nesara, the eating place by the hostels (OSM w407212192). The aerial (looked at, not traced)
// shows a pale flat concrete roof over the east 25 m of the outline; the west part is under
// trees. The outline is kept. One storey is a guess from the short shadows (the map's two is
// an estimate). White walls and window bays assumed.
// Not in the map yet: models.html?m=nesara.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.8, wall: 'white', parapet: 'trim', roof: 'concrete', door: [-56, -469], frame: [-110, -490, -44, -448], seed: 317 }); };

export default { id: 'w407212192', name: 'Nesara', origin: [-77.49, -468.52], deg: 0, build };
