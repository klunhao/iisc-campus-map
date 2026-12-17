// Jindal Hostel (OSM r17743523): a low courtyard complex, girls' hostel (Dr Sitaram Jindal
// ladies' block, opened 2019: iisc.ac.in). The aerial (looked at, not traced) matches the OSM
// outline and its four courts: flat tan roofs with pale parapets, terracotta over the stairs.
// Three storeys (OSM height 10 m). Rooms are compact with small balconies (room tour video);
// the faces are drawn as plain window bays.
// Not in the map yet: dev/model.html?m=jindal.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const J = { id: 'r17743523', origin: [-194.01, -338.96] };
const FRAME = [-246, -372, -142, -300];
const build = (k, C0, b, toLocal) => { plainHostel(k, C0, b, toLocal, { floors: 3, wall: 'tan', parapet: 'trim', roof: 'flatRoof', door: [-197, -358], frame: FRAME, seed: 57 }); };

export default { basis: 'aerial', id: J.id, name: 'Jindal Hostel', origin: J.origin, deg: 0, build };
