// New Boys Hostel (NBH, OSM w314078092), the first ordinary building modelled from photos
// rather than left to the engine's generic block (issue #1). Built on the OSM outline, with the
// parts OSM leaves out added from the aerial view (ref/models.md).
// Not in the map yet: open it alone in the engine's dev/model.html?m=nbh for review.
//
// What it looks like: seven storeys (about 22 m: Google Open Buildings 2.5D, 2023, median 22.5 m,
// p90 26 m, CC BY 4.0) of warm cream plaster. The long faces are deep recessed balconies: cream
// piers and floor slabs on the outer line, steel railings between them (solid granite parapets
// on the two lowest floors), the rooms' doors and windows 1.2 m back in the shade. The stair and
// lift towers, the short jogs of the outline, are clad full height in grey granite slabs with
// small square vents, and rise above the roof. Granite ground floor. Inside, a paved courtyard
// of trees ringed by the same open galleries. On the north, between the two front wings, the
// entrance court: a raised granite plaza with broad steps up from Mandhara Marg under a big
// white concrete pergola, a grid of deep beams with louvres on piers banded grey and cream.
// Along the east side of the middle block a lower wing with a ribbed sloping roof. Flat roofs,
// weathered terracotta, rows of solar panels, yellow water tanks on the towers.
//
// Local frame: world-aligned (u = east, v = north), origin at the building centroid.
import { offsetRing } from '../../../src/world3d/landmarks/kit.js';

const NBH = { id: 'w314078092', origin: [-307.91, -480.05] };

const FL = 3.1, N = 7, H = FL * N;            // storey, storeys, roof
const PAR = 0.9, TOWER = 1.8;                // parapet; towers stand this much above it
const REC = 1.2;                             // balcony depth: the rooms' wall stands this far in
const BAY = 3.6;                             // balcony bay (one room)
const PLAZA = 1.2, PERG = 7.0;               // entrance plaza height; pergola beams' underside above it
// world metres, from the aerial view (look only; ref/models.md)
const SLIVER = [[[-309.6, -458.9], [-313.5, -458.8]], [[-309.8, -462.4], [-313.5, -462.3]]];   // OSM's 0.2 m joint, widened to the real link
const COURT = [[-319, -465], [-302.5, -465], [-302.5, -481], [-319, -481]];
const NE_WEST = [[-284.5, -444.8], [-275, -444.8], [-275, -459.5], [-284.5, -459.5]];      // the north-east wing's west half, missing in OSM
const EAST_LOW = [[-292.2, -464], [-285.2, -464], [-285.2, -508.5], [-292.2, -508.5]];     // the low wing with the ribbed roof
const PERGOLA = [-309.0, -284.5, -459.3, -443.8];                                            // u0 u1 v0 v1

const inPoly = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };

function buildNBH(k, C0, b, toLocal) {
  const C = {
    wall: C0.nbhWall || '#e8d29e', trim: C0.nbhTrim || '#f3e8c8', granite: C0.nbhGranite || '#8e9194',
    back: C0.nbhBack || '#d9c08a', door: C0.nbhDoor || '#7a5a3c', glass: C0.nbhGlass || '#56606a',
    rail: C0.nbhRail || '#4b4d50', vent: C0.nbhVent || '#3e3f42', roof: C0.nbhRoof || '#b98068',
    solar: C0.nbhSolar || '#3d4a63', tank: C0.nbhTank || '#e9b934', pave: C0.nbhPave || '#b8b2a6',
    court: C0.nbhCourt || '#b9765e', white: C0.nbhPergola || '#f1efe8', leaf: C0.nbhLeaf || '#6f9a4e',
    trunk: C0.nbhTrunk || '#7d6650', ribs: C0.nbhRibs || '#d3cec4',
  };
  // the outline, with OSM's sliver joint widened (only when the outline is still the one seen)
  const near = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.6;
  const fpW = b.footprint.map((p) => { const s = SLIVER.find(([from]) => near(p, from)); return s ? s[1] : p; });
  const fp = fpW.map(toLocal), court = COURT.map(toLocal);
  const L = (r) => r.map(toLocal);

  // ---- a block: ground floor, recessed balcony floors, towers, roof -------------------------------
  // ring: its outline (local); holes: courts (local); n: storeys; opts.roof: false for a block
  // whose roof another block's covers
  const block = (ring, holes, n, opts = {}) => {
    const top = FL * n;
    const inner = offsetRing(ring, -REC), innerHoles = holes.map((h) => offsetRing(h, REC));
    k.prism(ring, 0, FL, C.granite, holes);                            // granite ground floor
    k.prism(inner, FL, top, C.back, innerHoles);                       // the rooms, set back
    k.prism(ring, top - 0.05, top + 0.2, C.trim, holes);               // roof slab over the balconies
    k.prism(offsetRing(ring, 0.06), top + 0.2, top + PAR, C.trim, [offsetRing(ring, -0.3)]);
    for (const h of holes) k.prism(offsetRing(h, 0.3), top + 0.2, top + PAR, C.trim, [offsetRing(h, -0.06)]);   // round a court: grow outward, into the roof
    k.flat(offsetRing(ring, -0.3), top + 0.3, C.roof, holes.map((h) => offsetRing(h, 0.3)));
    const towers = [];
    const face = (len, i, inCourt) => {
      if (len < 7.5 && !inCourt) {                                     // stair / lift tower
        const th = top + PAR + TOWER;
        k.box(0, len, -REC - 1.2, 0.08, 0, th, C.granite);
        k.box(-0.1, len + 0.1, -REC - 1.3, 0.14, th, th + 0.25, C.trim);
        if (k.lod && len > 1.8) for (let f = 1; f < n; f++) k.box(len / 2 - 0.3, len / 2 + 0.3, 0.08, 0.1, f * FL + 1.2, f * FL + 1.8, C.vent);
        towers.push([len, i]);
        return;
      }
      const nb = Math.max(1, Math.round(len / BAY)), pitch = len / nb;
      for (let j = 0; j <= nb; j++) {                                  // piers, full height, on the outer line
        const u = j * pitch, w = j === 0 || j === nb ? 0.45 : 0.32;
        const u0 = j === 0 ? 0 : j === nb ? len - w : u - w / 2;
        k.box(u0, u0 + w, -REC, 0.04, FL, top, C.wall);
      }
      for (let f = 1; f <= n; f++) k.box(0, len, -REC, 0.06, f * FL - 0.12, f * FL + 0.16, C.trim);   // floor slab edges
      for (let f = 1; f < n; f++) {
        const h = f * FL;
        if (f <= 2) k.box(0.3, len - 0.3, -0.12, 0.03, h + 0.16, h + 1.0, C.granite);   // solid granite parapet low down
        else if (k.lod) {
          k.box(0.3, len - 0.3, -0.08, -0.02, h + 0.98, h + 1.05, C.rail);   // top rail
          k.box(0.3, len - 0.3, -0.08, -0.02, h + 0.5, h + 0.54, C.rail);    // mid rail
          for (let u = 0.6; u < len - 0.4; u += 0.9) k.box(u - 0.025, u + 0.025, -0.08, -0.02, h + 0.16, h + 1.0, C.rail);
        } else k.box(0.3, len - 0.3, -0.06, -0.02, h + 0.16, h + 1.0, C.rail);
        if (k.lod) for (let j = 0; j < nb; j++) {                      // in the shade: a door and a window per room
          const c = (j + 0.5) * pitch;
          k.box(c - pitch * 0.32, c - pitch * 0.32 + 0.9, -REC - 0.02, -REC + 0.02, h + 0.16, h + 2.3, C.door);
          k.box(c + pitch * 0.02, c + pitch * 0.32, -REC - 0.02, -REC + 0.02, h + 0.95, h + 2.2, C.glass);
        }
      }
      k.box(0, len, -0.02, 0.04, FL - 0.3, FL - 0.12, C.trim);        // the ground floor's lintel line
    };
    k.edges(ring, (len, i) => face(len, i, false));
    for (const h of holes) k.edges(h, (len, i) => face(len, i, true), { hole: true });
    return { towers, top, ring };
  };

  const main = block(fp, [court], N);
  const ne = block(L(NE_WEST), [], N);

  // ---- tanks on the tower tops ----
  if (k.lod) for (const bl of [main, ne]) k.edges(bl.ring, (len, i) => {
    if (len >= 7.5 || len < 2.6) return;
    const t = bl.top + PAR + TOWER + 0.25;
    for (const du of [-0.7, 0.7]) k.cyl(len / 2 + du, -REC - 0.6, t, t + 1.1, 0.55, 0.55, C.tank, 8);
  });

  // ---- solar panels in rows over the roofs, off the edges and the courtyard ----
  if (k.lod) for (const bl of [main, ne]) {
    const keep = offsetRing(bl.ring, -2.2), courtOut = offsetRing(court, 2.2);
    const us = keep.map((p) => p[0]), vs = keep.map((p) => p[1]);
    for (let v = Math.min(...vs) + 1; v < Math.max(...vs); v += 2.6) {
      for (let u = Math.min(...us) + 1; u < Math.max(...us); u += 1.9) {
        if (!inPoly([u, v], keep) || inPoly([u, v], courtOut)) continue;
        if (((Math.floor(u / 9) + Math.floor(v / 7)) & 3) === 3) continue;   // gaps between arrays
        k.taper(u, v, bl.top + 0.4, bl.top + 0.75, 1.7, 1.1, 1.7, 0.7, C.solar);
      }
    }
  }

  // ---- the courtyard: terracotta paving, planters and trees ----
  const [cu0, cv0] = court[3], [cu1, cv1] = court[1];
  k.box(cu0 + REC, cu1 - REC, cv0 + REC, cv1 - REC, 0, 0.05, C.court);
  for (const [tu, tv, s] of [[0.3, 0.35, 1], [0.7, 0.62, 0.85], [0.42, 0.75, 0.7]]) {
    const u = cu0 + (cu1 - cu0) * tu, v = cv0 + (cv1 - cv0) * tv;
    k.cyl(u, v, 0, 0.45, 1.3 * s, 1.3 * s, C.pave, 10);
    k.cyl(u, v, 0.45, 6 * s, 0.18, 0.13, C.trunk, 6);
    k.sphere(u, v, 7.5 * s, 3.2 * s, C.leaf, 8, 6);
    if (k.lod) k.sphere(u + 1.4 * s, v - 0.8 * s, 6.6 * s, 2.3 * s, C.leaf, 7, 5);
  }

  // ---- the low east wing: four storeys, cream, window bands, ribbed roof sloping east ----
  {
    const r = L(EAST_LOW), [u0, v0] = r[3], [u1, v1] = r[1], hW = 4 * FL + 1.4, hE = 4 * FL;
    k.box(u0, u1, v0, v1, 0, FL, C.granite);
    k.box(u0, u1, v0, v1, FL, hE, C.wall);
    for (let f = 1; f < 4; f++) {
      k.box(u1, u1 + 0.05, v0 + 1, v1 - 1, f * FL + 0.9, f * FL + 2.3, C.glass);
      k.box(u1, u1 + 0.5, v0 + 0.6, v1 - 0.6, f * FL + 2.4, f * FL + 2.55, C.trim);   // sunshade
    }
    k.poly([[u0, v0, hE], [u0, v1, hE], [u0, v1, hW], [u0, v0, hW]], C.wall, [u1, (v0 + v1) / 2, hE]);   // west gable strip
    k.poly([[u0 - 0.3, v0 - 0.3, hW + 0.1], [u1 + 0.4, v0 - 0.3, hE], [u1 + 0.4, v1 + 0.3, hE], [u0 - 0.3, v1 + 0.3, hW + 0.1]], C.ribs, [(u0 + u1) / 2, (v0 + v1) / 2, hE - 1]);
    if (k.lod) for (let v = v0; v <= v1; v += 1.1) {
      k.poly([[u0 - 0.3, v - 0.06, hW + 0.18], [u1 + 0.4, v - 0.06, hE + 0.08], [u1 + 0.4, v + 0.06, hE + 0.08], [u0 - 0.3, v + 0.06, hW + 0.18]], C.trim, [(u0 + u1) / 2, v, hE - 1]);
    }
  }

  // ---- entrance court: raised granite plaza, steps from the road, the white pergola ----
  const [u0, u1] = [PERGOLA[0] - NBH.origin[0], PERGOLA[1] - NBH.origin[0]];
  const [v0, v1] = [PERGOLA[2] - NBH.origin[1], PERGOLA[3] - NBH.origin[1]];
  k.box(u0, u1, v0, v1 - 3.0, 0, PLAZA, C.pave);
  for (let s = 0; s < 5; s++) k.box(u0 + 2, u1 - 2, v1 - 3.0 + s * 0.6, v1 - 2.4 + s * 0.6, 0, PLAZA * (1 - (s + 1) / 5) + 0.01, C.pave);
  const top = PLAZA + PERG, nu = 6, nv = 3;
  const us = Array.from({ length: nu + 1 }, (_, i) => u0 + 0.6 + (u1 - u0 - 1.2) * i / nu);
  const vs = Array.from({ length: nv + 1 }, (_, i) => v0 + 0.6 + (v1 - 2.0 - v0 - 0.6) * i / nv);
  for (const [i, u] of us.entries()) for (const [j, v] of vs.entries()) {
    if (!(i === 0 || i === nu || j === nv || (i % 2 === 0 && j % 2 === 1))) continue;   // piers round the edge and a few inside
    for (let h = PLAZA, s = 0; h < top - 0.01; h += 0.85, s++) k.box(u - 0.32, u + 0.32, v - 0.32, v + 0.32, h, Math.min(top, h + 0.85), s % 2 ? C.granite : C.trim);
  }
  for (const u of us) k.box(u - 0.2, u + 0.2, v0, v1 - 1.4, top, top + 1.1, C.white);           // deep beams N-S
  for (const v of vs) k.box(u0, u1, v - 0.2, v + 0.2, top, top + 1.1, C.white);                 // and E-W
  if (k.lod) for (let i = 0; i < nu; i++) for (let u = us[i] + 0.75; u < us[i + 1] - 0.3; u += 0.75) {
    k.box(u - 0.06, u + 0.06, v0 + 0.3, v1 - 1.6, top + 0.35, top + 1.05, C.white);            // louvres between the beams
  }
}

export default { basis: 'pictures', id: NBH.id, name: 'New Boys Hostel', origin: NBH.origin, deg: 0, build: buildNBH };
