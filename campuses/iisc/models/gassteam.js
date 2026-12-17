// Gas and Steam House (OSM w37976442), east of Organic Chemistry. The aerial shows only tree
// canopy over the whole outline: nothing of the building was seen. A plain block on the OSM
// outline (an L, plausible for a plant house): one tall storey, concrete walls and a flat
// concrete roof are all assumed (the map's 5.3 m is an estimate).
// Not in the map yet: models.html?m=gassteam.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { plainHostel } from './parts.js';

function build(k, C0, b, toLocal) {
  plainHostel(k, C0, b, toLocal, { floors: 1, fl: 4.5, wall: 'concrete', roof: 'concrete', pitch: 4.5, frame: [346, -508, 394, -452], seed: 461 });
}

export default { basis: 'placeholder', id: 'w37976442', name: 'Gas and Steam House', origin: [371.7,-481.9], deg: 0, build };
