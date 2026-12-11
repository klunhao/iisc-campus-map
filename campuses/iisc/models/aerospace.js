// Department of Aerospace Engineering (OSM w358378471).
// The OSM outline is one loose ring round several buildings; the plan here is redrawn from the
// aerial (looked at, not traced, good to about 3 m) as four parts:
// - two big hangar halls under tan sheet roofs, each folded along one diagonal ridge: a
//   five-sided one (about 48 m x 45 m) and a four-sided one east of it, touching at a corner;
// - a south block of flat concrete roofs round two narrow courts, with an arm up the west side
//   of the big hall;
// - a north block of flat concrete roofs, turned about 25 degrees, with a white roof at its
//   west end.
// The outline's southern tab (y 540 to 557) is trees and paving on the aerial and is left out.
// Assumed: heights (the map's 16 m is an override for the whole outline: the halls are drawn
// with 10 m eaves and a 3.5 m fold, the blocks as three storeys), concrete-grey hall walls,
// cream blocks, all windows and doors.
// Not in the map yet: models.html?m=aerospace.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { hostelColours, plainHostel, offsetRing } from './parts.js';

const A = { id: 'w358378471', origin: [-277.4, 608.4] };
// halls: ring, and the two corners the ridge runs between
const HALLS = [
  { ring: [[-310, 598.5], [-266, 598.5], [-262, 603], [-283, 645], [-310, 631]], ridge: [4, 2], door: 3 },
  { ring: [[-262, 602], [-254, 573], [-224, 578], [-235, 609]], ridge: [0, 2], door: 1 },
];
const SOUTH = [[-318, 615], [-318, 560], [-309, 560], [-309, 557], [-290, 557], [-290, 565], [-277, 565], [-277, 597.5], [-311, 597.5], [-311, 615]];
const COURTS = [[[-306, 579], [-299, 579], [-299, 594], [-306, 594]], [[-297, 581], [-292, 581], [-292, 594], [-297, 594]]];
const NORTH = [[-286, 655], [-255, 669], [-241, 645], [-247, 642], [-238, 628], [-262, 616], [-268, 627], [-252, 636], [-262, 649], [-280, 641]];
const WHITE = [[-285, 655], [-268, 662.5], [-262.5, 650], [-279.5, 642]];
const EAVES = 10, FOLD = 3.5;

// A hall: walls to the eaves, the roof folded up along the ridge between two corners.
function hall(k, C, ring, [ia, ib], door) {
  const n = ring.length, A3 = [...ring[ia], EAVES + FOLD], B3 = [...ring[ib], EAVES + FOLD];
  const cu = ring.reduce((s, p) => s + p[0], 0) / n, cv = ring.reduce((s, p) => s + p[1], 0) / n, inside = [cu, cv, EAVES - 1];
  k.prism(offsetRing(ring, 0.3), 0, 0.3, C.granite);
  k.prism(ring, 0, EAVES, C.concrete);
  for (const [from, to] of [[ia, ib], [ib, ia]]) {
    const chain = [];
    for (let i = (from + 1) % n; i !== to; i = (i + 1) % n) chain.push([...ring[i], EAVES]);
    const F = from === ia ? A3 : B3, T = from === ia ? B3 : A3, pts = [F, ...chain, T];
    for (let i = 1; i < pts.length - 1; i++) k.poly([pts[0], pts[i], pts[i + 1]], C.flatRoof, inside);
    k.poly([[F[0], F[1], EAVES], F, chain[0]], C.concrete, inside);                      // the wall under the raised corners
    k.poly([[T[0], T[1], EAVES], T, chain[chain.length - 1]], C.concrete, inside);
  }
  k.edges(ring, (len, i) => {
    if (len < 8) return;
    if (!k.lod) { k.box(1, len - 1, -0.02, 0.04, EAVES - 2.4, EAVES - 1.0, C.glass); return; }
    const m = Math.max(1, Math.round(len / 6)), p = len / m;
    for (let j = 0; j < m; j++) k.box(j * p + 0.8, (j + 1) * p - 0.8, -0.02, 0.05, EAVES - 2.4, EAVES - 1.0, C.glass);
    if (i === door) k.box(len / 2 - 6, len / 2 + 6, -0.02, 0.08, 0.3, 6.5, C.shutter);
  });
}

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0);
  for (const h of HALLS) hall(k, C, h.ring.map(toLocal), h.ridge, h.door);
  plainHostel(k, C0, b, toLocal, { ring: SOUTH, holes: COURTS, floors: 3, wall: 'cream', parapet: 'trim', roof: 'concrete', door: [-300, 557] });
  const { top } = plainHostel(k, C0, b, toLocal, { ring: NORTH, floors: 3, wall: 'cream', parapet: 'trim', roof: 'concrete' });
  k.flat(WHITE.map(toLocal), top + 0.26, C.whiteRoof);
}

export default { id: A.id, name: 'Department of Aerospace Engineering', origin: A.origin, deg: 0, build };
