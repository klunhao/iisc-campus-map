// Government High School, the north building of two (OSM w1319188523), in the woods at the west
// edge of the campus.
// The aerial (looked at, not traced) shows it under trees: only a small tan and terracotta roof at its north corner
// can be seen. The OSM outline (a neat square) is kept. One storey of 3.6 m from the map's
// estimate of 4.3 m; the terracotta roof is drawn flat. No photo of its faces was found: cream
// walls and the window bays are assumed.
// Not in the map yet: models.html?m=ghs-n.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const S = { id: 'w1319188523', origin: [-725, -365.2] };

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.6, wall: 'cream', parapet: 'trim', roof: 'tile', frame: [S.origin[0] - 22, S.origin[1] - 22, S.origin[0] + 22, S.origin[1] + 22], seed: 239 }); };

export default { basis: 'aerial', id: S.id, name: 'Government High School', origin: S.origin, deg: 0, build };
