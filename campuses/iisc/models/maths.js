// Department of Mathematics (OSM w37947768).
// The OSM outline is an L turned 45 degrees and wider than the roofs; trees hide its south-west
// half. The plan here is redrawn from the aerial (looked at, not traced, good to about 3 m)
// where roofs show: pitched Mangalore-tile roofs about 10 m wide, a long wing running
// north-east to south-west and a wing off it to the north-west; the hidden south-west half
// follows the outline. Two storeys (OSM levels).
//
// Seen in a picture (look-only, nothing kept): the department's own photo on math.iisc.ac.in
// (home page department.jpg, also on its "Mathematics at IISc" poster; undated, old), taken from
// inside the angle of two wings: white plaster walls, the long faces in groups of three bays
// between broad white piers, each bay a maroon panel with a dark window over it, maroon
// sunshade bands over the ground-floor and first-floor windows, a dark strip under the tiled
// eaves. Where the wings meet, a cream two-storey gallery with white posts and a white
// balustrade, and a broad flight of steps with white balustrades up to a door on the first
// floor; a round fountain on the lawn in front.
// Assumed: that the photo's angle is the north one (between the north-west wing and the long
// wing's north-east half: the only angle the aerial shows open), so where exactly the gallery,
// steps and fountain sit; the same bays on the faces the photo does not show; bay widths; the
// gable ends; storey heights.
// Not in the map yet: models.html?m=maths.
// Local frame: world-aligned (u east, v north), origin at the building centroid; the wings are
// drawn in a frame turned 45 degrees about the long wing's centre.
import { hostelColours } from './parts.js';

const P = { id: 'w37947768', origin: [474.2, -274] };
const CENTRE = [478, -276.4];                       // middle of the long wing, campus metres
const LONG = [-34, -7.5, 34, 3.5];                  // u0 v0 u1 v1 in the turned frame (u north-east)
const ARM = [-2, 3, 8, 31];
const LINK = [8, 18];                               // the gallery, along the long wing's north-west face
const P0 = 0.3, FL = 3.6, TOP = 2 * FL, GAL = 2.2, RUN = 9;
const MAROON = '#9a3038', CREAM = '#f0e4c0', WATER = '#4a6670';

// Bay groups along a face: u from 0 to len, +v out of the wall.
function bays(k, len, C) {
  const E = 1.2, PIER = 2.4, ng = Math.max(1, Math.round((len - E) / 10.2));
  const bw = Math.min(3.2, (len - 2 * E - (ng - 1) * PIER) / (3 * ng)), e = (len - ng * 3 * bw - (ng - 1) * PIER) / 2;
  for (let g = 0; g < ng; g++) {
    const u0 = e + g * (3 * bw + PIER), u1 = u0 + 3 * bw;
    if (!k.lod) {
      k.box(u0 + 0.15, u1 - 0.15, -0.02, 0.05, 0.3, 4.6, MAROON);
      k.box(u0 + 0.15, u1 - 0.15, -0.02, 0.05, 4.6, TOP - 0.15, C.glass);
      continue;
    }
    for (const h of [2.6, 6.42]) k.box(u0 - 0.15, u1 + 0.15, 0, 0.38, h, h + 0.2, MAROON);      // sunshade bands
    for (let j = 0; j < 3; j++) {
      const a = u0 + j * bw + 0.15, b = a + bw - 0.3;
      k.box(a, b, -0.02, 0.05, 0.3, 2.6, MAROON);
      if (k.lod > 1) k.box(a + 0.35, b - 0.35, 0.05, 0.08, 1.1, 2.3, C.glass);
      k.box(a, b, -0.02, 0.05, 2.8, 4.6, MAROON);
      k.box(a, b, -0.02, 0.05, 4.6, 6.42, C.glass);
      k.box(a, b, -0.02, 0.05, 6.62, TOP - 0.12, C.glass);
    }
  }
}

function wing(k, box, C) {
  const [u0, v0, u1, v1] = box, along = (u1 - u0) >= (v1 - v0), span = along ? v1 - v0 : u1 - u0;
  k.prism([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0, TOP, C.white);
  k.roof(u0, u1, v0, v1, TOP, TOP + span * 0.26, along ? 'u' : 'v', C.tile, { gable: C.white, over: 0.7 });
}

// A sloping balustrade wall beside the steps, at u, from [v0, h0] down to [v1, 0].
function rake(k, u, v0, v1, h0, colour) {
  const t = 0.14, q = (x) => [[x, v0, h0], [x, v1, 0], [x, v1, 0.95], [x, v0, h0 + 0.95]];
  k.poly(q(u - t), colour, [u + 1, (v0 + v1) / 2, 1]);
  k.poly(q(u + t), colour, [u - 1, (v0 + v1) / 2, 1]);
  k.poly([[u - t, v0, h0 + 0.95], [u + t, v0, h0 + 0.95], [u + t, v1, 0.95], [u - t, v1, 0.95]], colour, [u, (v0 + v1) / 2, 0]);
}

function build(k, C0, b, toLocal) {
  const C = hostelColours(C0), [cu, cv] = toLocal(CENTRE), white = C.white;
  k.frame(cu, cv, 45, () => {
    k.box(LONG[0] - 0.4, LONG[2] + 0.4, LONG[1] - 0.4, LONG[3] + 0.4, 0, P0, C.granite);
    k.box(ARM[0] - 0.4, ARM[2] + 0.4, ARM[1], ARM[3] + 0.4, 0, P0, C.granite);
    k.lift(P0, () => {
      wing(k, LONG, C); wing(k, ARM, C);
      // faces: frame at the start of each, +v out of the wall
      const face = (u, v, deg, len) => k.frame(u, v, deg, () => bays(k, len, C));
      face(LONG[0], LONG[3], 0, ARM[0] - LONG[0]);                    // long wing, north-west face, south-west half
      face(LINK[1], LONG[3], 0, LONG[2] - LINK[1]);                   // and its north-east half, past the gallery
      face(LONG[2], LONG[1], 180, LONG[2] - LONG[0]);                 // south-east face
      face(ARM[2], ARM[3], -90, ARM[3] - LONG[3]);                    // north-west wing, north-east face
      face(ARM[0], LONG[3], 90, ARM[3] - LONG[3]);                    // and its south-west face
      // gable ends: a window on each floor
      for (const [u, v, deg, len] of [[LONG[0], LONG[1], 90, LONG[3] - LONG[1]], [LONG[2], LONG[3], -90, LONG[3] - LONG[1]], [ARM[0], ARM[3], 0, ARM[2] - ARM[0]]]) {
        k.frame(u, v, deg, () => { for (const h of [1.1, FL + 1.1]) k.box(len / 2 - 0.8, len / 2 + 0.8, -0.02, 0.05, h, h + 1.4, C.glass); });
      }
      // the gallery where the wings meet
      const [g0, g1] = LINK, v = LONG[3], vo = v + GAL, s0 = (g0 + g1) / 2 - 2.6, s1 = (g0 + g1) / 2 + 2.6;
      k.box(g0, g1, v - 0.02, v + 0.04, 0, TOP, CREAM);
      k.box(g0, g1, v, vo, FL - 0.25, FL, white);
      k.box(g0, g1 + 0.2, v, vo + 0.4, TOP - 0.3, TOP, white);
      for (const u of [g0 + 0.25, s0 - 0.2, s1 + 0.2, g1 - 0.25]) k.box(u - 0.18, u + 0.18, vo - 0.36, vo, 0, TOP - 0.3, white);
      k.balustrade(g0 + 0.4, s0 - 0.4, vo - 0.18, FL, 0.95, white);
      k.balustrade(s1 + 0.4, g1 - 0.4, vo - 0.18, FL, 0.95, white);
      k.box((g0 + g1) / 2 - 0.7, (g0 + g1) / 2 + 0.7, v + 0.04, v + 0.08, FL, FL + 2.3, MAROON);
      if (k.lod) for (const u of [g0 + 1.6, g1 - 1.6]) { k.box(u - 0.6, u + 0.6, v + 0.04, v + 0.08, 0, 2.2, C.glass); k.box(u - 0.6, u + 0.6, v + 0.04, v + 0.08, FL + 1.0, FL + 2.3, C.glass); }
    });
    // the steps up to the gallery, and the fountain in front
    const v = LONG[3] + GAL, mu = (LINK[0] + LINK[1]) / 2, s0 = mu - 2.6, s1 = mu + 2.6, H = P0 + FL, n = k.lod ? 12 : 4;
    for (let j = 0; j < n; j++) k.box(s0, s1, v + j * RUN / n, v + (j + 1) * RUN / n, 0, H * (n - j) / n - 0.02, C.paver);
    for (const u of [s0, s1]) {
      rake(k, u, v, v + RUN, H, white);
      k.box(u - 0.35, u + 0.35, v + RUN - 0.1, v + RUN + 0.6, 0, 1.3, white);
      if (k.lod > 1) k.sphere(u, v + RUN + 0.25, 1.55, 0.28, white, 8, 6);
    }
    const fu = mu + 1, fv = v + RUN + 6.5, seg = k.lod > 1 ? 24 : 12;
    k.cyl(fu, fv, 0, 0.5, 3.6, 3.6, C.granite, seg);
    k.cyl(fu, fv, 0.5, 0.55, 3.2, 3.2, WATER, seg);
    if (k.lod) k.cyl(fu, fv, 0.55, 3.4, 0.22, 0.08, white, 6);
  });
}

export default { basis: 'pictures', id: P.id, name: 'Department of Mathematics', origin: P.origin, deg: 0, build };
