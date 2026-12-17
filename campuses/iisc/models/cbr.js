// Centre for Brain Research (CBR, OSM w1034859476), the new building at the east edge.
// The OSM outline is a plain four-corner box; the aerial (looked at, not traced, good to about
// 3 m; a tall building, so it leans) shows the main block filling it with a flat concrete roof
// crowded with plant, a low wing at the north-east with a terracotta roof terrace and a rounded
// north end, and a lower block with a dark grey roof at the north. The plan is redrawn for
// those. Six storeys from OSM levels (main block); one storey on the terrace wing and two on
// the north block are guesses. No photo of its faces was found: pale modern walls and the
// window bays are assumed.
// Not in the map yet: models.html?m=cbr.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

const V = { id: 'w1034859476', origin: [688.2, -740.4] };
const MAIN = [[669, -722], [693, -721], [693, -730], [706, -730], [708, -762], [672, -765]];
const TERRACE = [[694, -730], [707, -730], [707, -722], [704.5, -718], [700.5, -716.5], [696.5, -718], [694, -722]];
const NORTH = [[675, -712], [686, -712], [686, -721.5], [675, -721.5]];
const PLANT = [[680, -735, 8, 5, 2.2], [690, -740, 5, 9, 2.6], [679, -745, 9, 5, 2], [698, -752, 6, 10, 2.4], [684, -758, 8, 5, 3]];   // x, y, w, d, height

function build(k, C0, b, toLocal) {
  const { C, top } = plainHostel(k, C0, b, toLocal, { ring: MAIN, floors: 6, fl: 3.6, wall: 'modern', parapet: 'trim', roof: 'concrete', door: [670.5, -743], pitch: 3.6 });
  plainHostel(k, C0, b, toLocal, { ring: TERRACE, floors: 1, fl: 4, wall: 'modern', parapet: 'trim', roof: 'tile' });
  plainHostel(k, C0, b, toLocal, { ring: NORTH, floors: 2, fl: 3.6, wall: 'modern', parapet: 'trim', roof: 'shutter' });
  if (k.lod) for (const [x, y, w, d, h] of PLANT) { const [u, v] = toLocal([x, y]); k.box(u - w / 2, u + w / 2, v - d / 2, v + d / 2, top + 0.22, top + 0.22 + h, C.modern); }
}

export default { basis: 'aerial', id: V.id, name: 'Centre for Brain Research', origin: V.origin, deg: 0, build };
