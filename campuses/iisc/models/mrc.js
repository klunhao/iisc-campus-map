// Materials Research Center (OSM w37974755).
// The OSM outline is a loose box; the plan here is redrawn from the aerial (looked at, not
// traced, good to about 3 m): a west block under a flat terracotta roof, a narrower link, and
// an east block of pale stepped concrete roofs with a tiled part at its north-east. No photo
// of its faces was found: cream walls, three storeys (a guess: the map height is an estimate)
// and the window bays are assumed.
// Not in the map yet: models.html?m=mrc.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const P = { id: 'w37974755', origin: [470.2, -482.8] };
const RING = [[443, -469], [459, -469], [459, -480], [476, -480], [476, -468], [503, -468], [503, -478], [512, -479], [512, -484], [499, -484], [499, -487], [492, -487], [492, -498], [476, -498], [476, -492], [459, -492], [459, -497], [443, -497]];
const TILE = [[443, -497, 459, -469], [492, -487, 503, -468]];
// A flat patch of another roof colour, just above the roof: box = [x0, y0, x1, y1] campus metres.
const patch = (k, toLocal, [x0, y0, x1, y1], top, colour) => { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0 + 0.4, a1 - 0.4, b0 + 0.4, b1 - 0.4, top + 0.23, top + 0.3, colour); };

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: RING, floors: 3, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [468, -492] });
  for (const t of TILE) patch(k, toLocal, t, top, C.tile);
}

export default { basis: 'aerial', id: P.id, name: 'Materials Research Center', origin: P.origin, deg: 0, build };
