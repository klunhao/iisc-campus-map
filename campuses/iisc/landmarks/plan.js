// IISc's landmarks from above, for the 2D map (called by src/map2d/world.js, PACKS.md):
//
//   plan.buildings(data, t)  per building id: { wall, roof, holes, detail }: the colours the map
//                            paints it in, and how much of the roof detail the engine leaves to
//                            paint() ('none': nothing after the roof fill; 'edge': the parapet
//                            and the outline, no fascia or coping)
//   plan.landuse(data, t)    ground details, painted over the landuse (t.list is that section)
//   plan.paint(data, t)      the landmarks' own plan details, over the roofs (t.list)
//
// t: the map's paint tools: { P (palette), layer, addRing, addLine, addCircle, addSweep, addShape,
// offsetRing, minRect, mix, inPoly, ink, paper, thin, edge, byId, list }.
import { gymkhanaInPlace, paintGymkhana } from './gymkhana.js';

const MAIN_ID = 'w93585381', LIB_ID = 'w37931109', AUD_ID = 'w103539128';
const LIB_COURT = 'w700172523', FORECOURT = 'w1319188507', STATUE = 'n445607292';
// the auditorium's raised hall: the square of the outline turned 45 degrees at the south (OSM
// vertices, the same ones auditorium.js builds it on)
const AUD_HALL = [[282.0, -879.7], [294.9, -866.0], [303.4, -856.5], [292.9, -846.0], [283.7, -835.6], [259.6, -859.8]];

// the library's garden court, when it lies inside the outline: a hole in its roof
function libCourt(data, lib, inPoly) {
  const court = data.areas.find((a) => a.id === LIB_COURT);
  return court && court.ring.every(([x, y]) => inPoly(x, y, lib.footprint, lib.holes)) ? court.ring : null;
}

function buildings(data, { P, byId, inPoly }) {
  const LM = P.landmarksRefiner || {}, out = {};
  const lib = byId.get(LIB_ID);
  if (lib) {
    const court = libCourt(data, lib, inPoly);
    out[LIB_ID] = { wall: LM.libWall, roof: LM.libRoof, holes: court ? [...(lib.holes || []), court] : null, detail: 'edge' };
  }
  if (byId.has(AUD_ID)) out[AUD_ID] = { wall: LM.audStone, roof: LM.audRoof || LM.audSlab, detail: 'edge' };
  if (byId.has(MAIN_ID)) out[MAIN_ID] = { wall: LM.granite || P.stone, roof: LM.mainTile || (P.roofTile && P.roofTile[0]) || P.roof.academic, detail: 'none' };
  return out;
}

// the Main Building's forecourt is bare tan sand (ref/landmarks.md §1), not lawn
function landuse(data, t) {
  const { P, list, layer, addRing } = t;
  const LM = P.landmarksRefiner || {};
  const fc = data.areas.find((a) => a.id === FORECOURT);
  if (fc) addRing(layer(list, { fill: LM.forecourt || P.path, fillAlpha: 0.5, rule: 'evenodd' }), fc.ring, fc.holes);
  // the Gymkhana's track, turf and courts (gymkhana.js), while the cricket ground is in the data
  if (gymkhanaInPlace(data.areas)) paintGymkhana(data, t);
}

function paint(data, t) {
  const { P, list, layer, addRing, addCircle, addSweep, addShape, offsetRing, mix, inPoly, ink, paper, edge, byId } = t;
  const LM = P.landmarksRefiner || {};
  const lib = byId.get(LIB_ID);
  if (lib) {
    const inner = libCourt(data, lib, inPoly);
    const fas = layer(list, { stroke: LM.libFascia || P.hedge, width: (k) => Math.max(1.1, Math.min(2.4, 2.8 / k)) });
    addRing(fas, lib.footprint); if (inner) addRing(fas, inner);
    const e = layer(list, { stroke: mix(LM.libFascia || P.hedge, ink, 0.55), width: edge });
    addRing(e, lib.footprint); if (inner) addRing(e, inner);
  }
  const aud = byId.get(AUD_ID);
  if (aud) {
    // the thick white edge of the flat roof slab, just inside the stone walls (ref/landmarks.md §4)
    const slabEdge = layer(list, { stroke: LM.audSlab || paper, width: (k) => Math.max(0.9, Math.min(1.6, 2.2 / k)) });
    addRing(slabEdge, offsetRing(aud.footprint, -0.55));
    const audEdge = mix(LM.audStone || P.stone, ink, 0.5);
    addRing(layer(list, { stroke: audEdge, width: edge }), aud.footprint, aud.holes);
    // the 750-seat hall rises above the low roof: its stone walls, its own white fascia, its shadow
    const near = (q) => aud.footprint.some((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1.5);
    if ([AUD_HALL[0], AUD_HALL[2], AUD_HALL[4]].every(near)) {
      const hall = offsetRing(AUD_HALL, -1.6);
      addSweep(layer(list, { fill: ink, fillAlpha: 0.15 }), hall, 3.3, -3.3);
      addSweep(layer(list, { fill: LM.audStone || P.stone, stroke: audEdge, width: edge }), hall, 0, -1.3);
      addRing(layer(list, { fill: LM.audRoof || P.roofFlat, stroke: LM.audSlab || paper, width: (k) => Math.max(0.6, Math.min(1.1, 1.8 / k)) }), hall);
      addRing(layer(list, { stroke: audEdge, width: edge, minK: 0.8 }), offsetRing(hall, 0.4));
    }
  }
  const main = byId.get(MAIN_ID);
  if (main) mainBuilding(list, main, t);
  const statue = (data.pois || []).find((p) => p.id === STATUE);
  if (statue) {
    const [sx, sy] = statue.at;
    // the curved stone wall is concave toward the Main Building (south of the figure)
    const arc = layer(list, { stroke: LM.memorialShade || P.stoneDark, width: (k) => Math.min(1.6, 2.2 / k), minK: 0.9 });
    const a0 = (200 * Math.PI) / 180, a1 = (340 * Math.PI) / 180, R = 8.2, oy = 4.2;
    addShape(arc, sx, sy, [sx - R, sy + oy - R, sx + R, sy + oy], (p) => { p.moveTo(sx + R * Math.cos(a0), sy + oy + R * Math.sin(a0)); p.arc(sx, sy + oy, R, a0, a1); });
    const ped = layer(list, { fill: LM.memorial || P.stone, stroke: ink, width: edge, minK: 0.9 });
    addRing(ped, [[sx - 1.7, sy - 1.7], [sx + 1.7, sy - 1.7], [sx + 1.7, sy + 1.7], [sx - 1.7, sy + 1.7]]);
    addCircle(layer(list, { fill: LM.bronze || ink, minK: 0.9 }), sx, sy, 0.95);
  }
}

// The Main Building from above (ref/landmarks.md §1): one long hipped roof of red Mangalore
// tiles, its north slope lit and its south slope shaded, the three north-facing pediments, the
// two cupola turrets either side of the centre bay, and the 46 m tower with its long shadow.
function mainBuilding(list, b, { P, layer, addRing, addLine, addCircle, addSweep, minRect, mix, ink, paper, thin }) {
  const LM = P.landmarksRefiner || {};
  const m = minRect(b.footprint); if (!m) return;
  const pt = (u, v) => [m.cx + m.ux * u - m.uy * v, m.cy + m.uy * u + m.ux * v];
  const uOf = (x, y) => (x - m.cx) * m.ux + (y - m.cy) * m.uy;
  const front = pt(0, 1)[1] > m.cy ? 1 : -1;               // the +v or -v side is north, the front
  const hl = m.L / 2, hw = m.W / 2;
  const tile = LM.mainTile || P.roofTile?.[0] || P.roof.admin, ridgeC = LM.mainRidge || mix(tile, ink, 0.4);
  const granite = LM.granite || P.stone, light = LM.graniteLight || P.trim, shade = LM.graniteShade || P.stoneDark;
  // the 21 m deep bar fills the south side of the footprint box; the porches stand out north
  const vb0 = -front * hw, vb1 = vb0 + front * Math.min(m.W, 21.5), vr = (vb0 + vb1) / 2, half = Math.abs(vb1 - vb0) / 2;
  const e0 = -hl + half, e1 = hl - half;
  const lit = layer(list, { fill: paper, fillAlpha: 0.17 }), dark = layer(list, { fill: ink, fillAlpha: 0.14 });
  addRing(lit, [pt(-hl, vb1), pt(hl, vb1), pt(e1, vr), pt(e0, vr)]);          // north slope
  addRing(dark, [pt(hl, vb0), pt(-hl, vb0), pt(e0, vr), pt(e1, vr)]);         // south slope
  const westIsNeg = pt(-hl, 0)[0] < pt(hl, 0)[0];
  addRing(westIsNeg ? lit : dark, [pt(-hl, vb0), pt(-hl, vb1), pt(e0, vr)]);
  addRing(westIsNeg ? dark : lit, [pt(hl, vb1), pt(hl, vb0), pt(e1, vr)]);
  const lines = layer(list, { stroke: ridgeC, strokeAlpha: 0.9, width: thin(0.9, 0.5), minK: 0.6 });
  addLine(lines, [pt(e0, vr), pt(e1, vr)]);
  addLine(lines, [pt(-hl, vb0), pt(e0, vr), pt(-hl, vb1)]);
  addLine(lines, [pt(hl, vb0), pt(e1, vr), pt(hl, vb1)]);
  // pediments over the west pavilion (x ≈ 124), the centre bay (x ≈ 162.5) and the east pavilion (x ≈ 204)
  const cyL = m.cy;
  const uc = uOf(162.5, cyL), uw = uOf(124, cyL), ue = uOf(204, cyL);
  const ped = layer(list, { fill: LM.mainTileNew || mix(tile, paper, 0.12), stroke: ridgeC, width: thin(0.8, 0.45), minK: 0.6 });
  for (const [u, w] of [[uw, 5.8], [uc, 5.5], [ue, 5.8]]) {
    const v1 = front * hw;
    addRing(ped, [pt(u - w, v1), pt(u, vr + (v1 - vr) * 0.3), pt(u + w, v1)]);
  }
  addRing(layer(list, { stroke: ink, width: thin(1.4, 1.2) }), b.footprint, b.holes);
  // the tower: square, on the centre line, about mid-depth of the bar
  const tu = uc, tv = vr + front * 1.2, s = 3.3;
  const sq = (r) => [pt(tu - r, tv - r), pt(tu + r, tv - r), pt(tu + r, tv + r), pt(tu - r, tv + r)];
  addSweep(layer(list, { fill: ink, fillAlpha: 0.2 }), sq(s), 23, -23);
  addRing(layer(list, { fill: granite, stroke: ink, width: thin(1.2, 0.6) }), sq(s));
  const oct = [];
  for (let i = 0; i < 8; i++) { const a = ((i + 0.5) * Math.PI) / 4; oct.push(pt(tu + Math.cos(a) * s * 0.95, tv + Math.sin(a) * s * 0.95)); }
  addRing(layer(list, { fill: light, stroke: mix(shade, ink, 0.5), width: thin(0.9, 0.4), minK: 0.5 }), oct);
  const [dx, dy] = pt(tu, tv);
  addCircle(layer(list, { fill: granite, stroke: mix(shade, ink, 0.5), width: thin(0.8, 0.3), minK: 0.8 }), dx, dy, 1.55);
  addCircle(layer(list, { fill: LM.graniteDeep || ink, minK: 1.4 }), dx, dy, 0.38);
  // cupola turrets flanking the centre bay
  const tur = layer(list, { fill: light, stroke: mix(shade, ink, 0.55), width: thin(0.8, 0.35), minK: 0.9 });
  for (const u of [tu - 6.6, tu + 6.6]) { const v = front * (hw - 3.2); addRing(tur, [pt(u - 1.5, v - 1.5), pt(u + 1.5, v - 1.5), pt(u + 1.5, v + 1.5), pt(u - 1.5, v + 1.5)]); }
}

export const plan = { buildings, landuse, paint };
