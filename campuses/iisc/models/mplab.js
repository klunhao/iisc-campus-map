// Microelectronics and Photonics Lab, ECE (OSM w749179605), the narrow building west of ECE.
// The aerial (looked at, not traced) matches the OSM outline: a chain of small stepped blocks
// running north-south, flat tan roofs, under trees.
// Three storeys (OSM says four levels; the shadows look shorter), cream walls and the window
// bays are assumed.
// Not in the map yet: models.html?m=mplab.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 3, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [-5, 238], frame: [-44, 190, 14, 284], seed: 251 }); };

export default { id: 'w749179605', name: 'Microelectronics and Photonics Lab, ECE', origin: [-13.4, 236.6], deg: 0, build };
