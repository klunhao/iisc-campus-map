// N-Block (OSM w50978306): three wings meeting in a Y. Under trees on the aerial but for a
// stretch of flat terracotta roof on the north-west wing. Two storeys from Open Buildings
// (median 5 m, a third of the roof seen); the map's own figure was a three-storey estimate.
// Wall colour assumed: the yellow-cream plaster seen on U Block, the same series of hostels.
// Not in the map yet: dev/model.html?m=nblock.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const N = { id: 'w50978306', origin: [-390.39, -426.03] };
const FRAME = [-432, -474, -334, -378];
const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 2, wall: 'cream', roof: 'tile', door: [-398, -422], frame: FRAME, seed: 45 }); };

export default { basis: 'aerial', id: N.id, name: 'N-Block', origin: N.origin, deg: 0, build };
