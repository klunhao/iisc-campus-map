// Signal Processing Lab, ECE (OSM w346811798). The OSM outline is a C about 6 m west of the
// roofs and opening the wrong way round the yard; the plan here is redrawn from the aerial
// (looked at, not traced, good to about 3 m): two long flat-roofed blocks joined at the east
// end, round a narrow yard that opens west; solar panels cover the north block's roof, and a
// pale sheet roof runs along the south block's north edge. Two storeys from the map (OSM
// levels). Walls cannot be seen: cream plaster and the window bays are assumed.
// Not in the map yet: models.html?m=spl.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel, solar } from './parts.js';

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: [[42, 165.5], [76.5, 160.5], [77, 132], [40.5, 134], [40.5, 145], [68, 144], [68, 151], [42, 152.5]], floors: 2, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [58, 132.5], frame: [24, 120, 90, 176], seed: 501 });
  const N = [[44, 153.5], [75.5, 152], [75.5, 161], [44, 164]].map(toLocal);
  solar(k, N, [], top + 0.22, C.solar);
  const [a0, b0] = toLocal([41, 140.5]), [a1, b1] = toLocal([67.5, 144]);
  k.box(a0, a1, b0, b1, top + 0.23, top + 0.3, C.whiteRoof);
}

export default { id: 'w346811798', name: 'Signal Processing Lab, ECE', origin: [54.7,145.9], deg: 0, build };
