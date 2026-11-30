// IISc swimming pool (OSM area w93585376 "Swimming Pool"), from ref/photos/commons-IISc_swimming_
// pool.jpg (owner: landmarks). The OSM ring is the water: a 56 x 21 m basin, a 50 m pool. The photo
// shows a turquoise-painted rim, a grey concrete coping, a deck of small pinkish-buff tiles and steel
// ladders with bent rails. The water is the ground module's (its fill sits 0.2 m below the coping).
// The pavilion with the blue lean-to and the small mosaic pool in the photo are not in the OSM data,
// so they are left out.
//
// Local frame: world-aligned (u = east, v = north), origin at the ring's centre.
import { offsetRing } from '../../../src/world3d/landmarks/kit.js';

export const POOL = { id: 'w93585376', origin: [528.25, -69.05] };

const Y = 0.26;          // deck level, above ground.js's flat fills
const DECK = 3.2;        // deck width all round

export function buildPool(k, C0, ring) {
  const C = {
    rim: C0.poolRim || '#5fb4c4', coping: C0.poolCoping || '#d8d4ca', deck: C0.poolDeck || '#d4bba5',
    edge: C0.poolDeckEdge || '#bfa68f', rail: C0.poolRail || '#b9bcbd',
  };
  const o = (d) => offsetRing(ring, d);
  k.prism(o(0.3), 0.04, Y + 0.02, C.rim, [ring]);                    // turquoise rim and the basin's inner wall
  k.prism(o(0.8), Y, Y + 0.07, C.coping, [o(0.3)]);                   // coping
  k.flat(o(DECK), Y + 0.01, C.deck, [o(0.8)]);                        // tiled deck
  k.prism(o(DECK + 0.25), 0, Y + 0.22, C.edge, [o(DECK)]);            // its raised edge
  if (!k.lod) return;
  // steel ladders on the long sides, a quarter of the way in from each end
  k.edges(ring, (len) => {
    if (len < 30) return;
    for (const f of [0.25, 0.75]) for (const s of [-0.3, 0.3]) {
      const u = len * f + s;
      k.box(u - 0.03, u + 0.03, 0.55, 0.61, Y, Y + 0.85, C.rail);      // post on the deck
      k.box(u - 0.03, u + 0.03, -0.25, 0.61, Y + 0.85, Y + 0.91, C.rail);   // over the edge
      k.box(u - 0.03, u + 0.03, -0.25, -0.19, 0.0, Y + 0.91, C.rail);  // down into the water
    }
  });
}
