// Molecular Biophysics (OSM w37947764).
// The OSM outline is a loose L, and trees hide much of the building; the plan here is redrawn
// from the aerial (looked at, not traced, good to about 3 m): a stepped block of flat tan
// roofs, a small red-tiled terrace on the west, a dark patch on the middle roof read as solar
// panels, and a wing across the south. No photo of its faces was found: cream walls, three
// storeys (a guess: the map height is an estimate) and the window bays are assumed.
// Not in the map yet: models.html?m=mbu.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

const P = { id: 'w37947764', origin: [435.4, -353.7] };
const FRAME = [404, -386, 470, -314];
const RING = [[427, -327], [446, -327], [446, -341], [450, -341], [450, -362], [455, -362], [455, -371], [419, -371], [419, -362], [423, -362], [423, -349], [427, -349]];
const TERRACE = [423, -359, 430, -350];
const PANELS = [[430, -361.5], [443.5, -361.5], [443.5, -349.5], [430, -349.5]];     // padded: solar() keeps 2.2 m off the edge
// A flat patch of another roof colour, just above the roof: box = [x0, y0, x1, y1] campus metres.
const patch = (k, toLocal, [x0, y0, x1, y1], top, colour) => { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0 + 0.4, a1 - 0.4, b0 + 0.4, b1 - 0.4, top + 0.23, top + 0.3, colour); };

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: RING, floors: 3, wall: 'cream', parapet: 'trim', roof: 'flatRoof', door: [437, -371], frame: FRAME, seed: 227 });
  patch(k, toLocal, TERRACE, top, C.tile);
  solar(k, PANELS.map(toLocal), [], top, C.solar);
}

export default { basis: 'aerial', id: P.id, name: 'Molecular Biophysics', origin: P.origin, deg: 0, build };
