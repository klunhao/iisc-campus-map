// Centre for Campus Management and Development, west block (OSM r9675592, first outline). The
// aerial (looked at, not traced) shows only trees over it and a path leading to its north
// corner. The outline (a turned rectangle with an entrance notch) looks like a building, so the
// model is that outline. One storey is a guess (wholly under the trees; the map's two is an
// estimate). Cream walls, flat roof and window bays are assumed.
// Not in the map yet: models.html?m=ccmd-a.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.8, wall: 'cream', parapet: 'trim', roof: 'flatRoof', frame: [-104, -678, -52, -630], seed: 331 }); };

export default { basis: 'placeholder', id: 'r9675592', name: 'Centre for Campus Management and Development (west block)', origin: [-76.24, -652.35], deg: 0, build };
