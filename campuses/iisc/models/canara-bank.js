// Canara Bank (OSM w691764378). The aerial (looked at, not traced) shows a grey flat roof
// filling most of the outline, part under trees. The outline is kept. One storey is a guess
// (the map's two is an estimate; the neighbouring trees overtop it). Cream walls assumed.
// Not in the map yet: models.html?m=canara-bank.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 1, fl: 3.8, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [-113.5, -433], frame: [-146, -455, -101, -411], seed: 319 }); };

export default { basis: 'aerial', id: 'w691764378', name: 'Canara Bank', origin: [-123.48, -432.92], deg: 0, build };
