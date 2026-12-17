// Sarvam Complex (OSM w700366989) and its grounds: the food court and shops by the hostels,
// opened 2019 (IISc Connect, "Food for thought"). Evidence in ref/models.md: visitor photos
// (looked at, not kept), the aerial view through geo-reference (looked at, not traced), Open
// Buildings heights, OSM points for the shops, and IISc's tenders for its shops (2019) and
// night canteen (2022).
// Not in the map yet: open it alone in the engine's dev/model.html?m=sarvam for review.
//
// Built at full detail (k.lod 2); the map's tiers drop parts: high (1) loses the small things
// (slats, paver joints, lamp heads, masonry courses), low (0) keeps the buildings, the gazebos'
// roofs and a few trees.
//
// The building: mostly one storey (Open Buildings 2.5D, 2023: median 4 m, p90 5.5 m; trees hide
// half the roof) of buff plaster on a low plinth, ringed by a terrace of red tiles with a low red
// wall coped in black granite. Along the ESE side the shop row behind a colonnade of round peach
// columns, a low granite ledge at its edge where people sit; its terracotta roof has six round
// skylights. Shop No. 1, the Campus Xerox Centre, is the NNE end of the row. The middle is the
// food court, a tall hall with a pale two-panel roof on a band of clerestory glass. The WNW half
// is one storey of big windows under deep stepped concrete sunshades, looking over the garden; at
// its NNE end the one upper room ("Sarvam hall above juice centre").
// Joined to the NNE end: a small block of rough grey granite masonry holding the Amul kiosk (red
// sign, yellow band, white counter) and more shutters, with a stair up beside it.
// Across a paved lane on the ESE: two small shops, the laundry (OSM w700366990) and Frank Ross
// Pharma (w700366991), about 5 m, each with one front facing Sarvam. From the lane's SSW end, steps down towards the C and D messes.
// The garden on the WNW: a grey paver path with a kerb and black lamp posts, lawn; to the NW an
// open clearing of red earth with a sheet-roofed shelter of red benches, facing a curved
// red-brick path and stone slab benches; north, under the trees, the two red-roofed gazebos
// (OSM's two shelters). The tall fluted water tank stands on its own clearing by Hostel Road,
// about 90 m ESE. All of it in thick wood.
//
// Local frame: u along the long sides (towards NNE), v across (towards WNW), origin at the
// building centroid. Heights are estimates except where ref/models.md says otherwise.
const SARVAM = { id: 'w700366989', origin: [-334.48, -366.28], deg: 57.4 };
const FRAME = [-386, -428, -232, -308];          // the grounds shown in dev/model.html (campus metres): out to the water tank

const HU = 12.15, HV = 12.6;           // half sizes of the outline in u and v
const PL = 0.45, F1 = 4.2, ROOF = 8.2, HALL = 6.0;
const SHOP = -HV + 6.0, MID = 1.4;     // the shop row: v < SHOP; the hall: SHOP..MID; garden half: v > MID
const COLV = -HV - 1.55;               // colonnade line
// the two small shops across the lane: OSM footprints (campus metres; ODbL), one shop each
export const SHOPS = [
  { id: 'w700366990', what: 'laundry', ring: [[-320.1, -379.5], [-313.8, -383.6], [-306.5, -372.9], [-312.8, -368.7]], sign: '#2f6db3' },
  { id: 'w700366991', what: 'Frank Ross Pharma', ring: [[-319.2, -392.1], [-314.3, -385.5], [-320.9, -380.7], [-325.8, -387.4]], sign: '#c8323a' },
];
// the water tank: the round top seen on the aerial by Hostel Road (OSM's water_tower point, at
// (-371, -341), is in the wrong place); about 13 m across
const WATER_TOWER = [-250.5, -413];
const SHELTERS = [[-360, -325], [-348, -317]];                       // OSM amenity=shelter: the two red gazebos
const BENCH = [-366, -342];                                         // OSM bench, in the open clearing
const CLEARING = [[-372, -342], [-355, -342], [-355, -356], [-372, -356]];   // open red earth on the aerial

function buildSarvam(k, C0, b, toLocal) {
  const C = {
    wall: C0.sarWall || '#e4c99c', col: C0.sarColumn || '#dfa982', trim: C0.sarTrim || '#efe3c8',
    tile: C0.sarTile || '#b8604e', roof: C0.sarRoof || '#b99d80', hallRoof: C0.sarHallRoof || '#d9d4ca',
    glass: C0.sarGlass || '#4c5862', shutter: C0.sarShutter || '#8c8678', granite: C0.sarGranite || '#2f3133',
    plinth: C0.sarPlinth || '#9c8f80', dome: C0.sarDome || '#f2f0ea', terraceWall: C0.sarTerraceWall || '#b5655a',
    masonry: C0.sarMasonry || '#8f8b84', joint: C0.sarJoint || '#77736d', annexRoof: C0.sarAnnexRoof || '#c97a4a',
    amul: C0.sarAmul || '#d9262c', amulBand: C0.sarAmulBand || '#f2c230', counter: C0.sarCounter || '#f4f2ee',
    freezer: C0.sarFreezer || '#4b3f8f', board: C0.sarBoard || '#f6f4ef', boardRed: C0.sarBoardRed || '#c8323a',
    pave: C0.sarPave || '#a9a69f', kerb: C0.sarKerb || '#8f8b84', brick: C0.sarBrick || '#a4553f',
    lawn: C0.sarLawn || '#8fae5a', earth: C0.sarEarth || '#b98a63', post: C0.sarPost || '#3a3632',
    gazebo: C0.sarGazeboRoof || '#c23b33', bench: C0.sarBench || '#b8352d', iron: C0.sarIron || '#26262a',
    slab: C0.sarSlab || '#a9a39a', sheet: C0.sarSheet || '#cfcac0', lamp: C0.sarLamp || '#f5f0dc',
    leaf: C0.sarLeaf || '#6f9a4e', leaf2: C0.sarLeaf2 || '#5f8a45', trunk: C0.sarTrunk || '#7d6650',
    tower: C0.sarTower || '#e6d3a6', towerStripe: C0.sarTowerStripe || '#b99a64',
  };
  const fine = k.lod > 1;

  // ================= the building =================
  // terrace of red tiles all round on a stone plinth; low red wall coped in black granite on the
  // garden side and the two ends
  k.box(-HU - 2.4, HU + 2.4, -HV - 2.8, HV + 2.4, 0, PL, C.plinth);
  k.box(-HU - 2.3, HU + 2.3, -HV - 2.7, HV + 2.3, PL - 0.02, PL + 0.02, C.tile);
  if (fine) for (let u = -HU - 2.3; u < HU + 2.3; u += 0.6) k.box(u, u + 0.02, HV + 0.2, HV + 2.3, PL + 0.02, PL + 0.025, C.plinth);   // tile joints
  if (k.study) {
    k.box(-HU-2.4,-HU-2.1,MID,HV+2.4,PL,PL+0.6,C.terraceWall);
    k.box(-HU-2.45,-HU-2.05,MID,HV+2.4,PL+0.6,PL+0.68,C.granite);
  }
  for (const [a, bb, c, d] of [[-HU - 2.4, HU + 2.4, HV + 2.1, HV + 2.4], [-HU - 2.4, -HU - 2.1, -HV + 1, k.study ? SHOP+0.2 : HV+2.4], [HU + 2.1, HU + 2.4, MID + 1, HV + 2.4]]) {
    k.box(a, bb, c, d, PL, PL + 0.6, C.terraceWall);
    k.box(a - 0.05, bb + 0.05, c - 0.05, d + 0.05, PL + 0.6, PL + 0.68, C.granite);
  }
  // the colonnade's edge: a low granite ledge, open at the ends and the middle
  for (const [a, bb] of [[-HU + 1.5, -1.5], [1.5, HU - 1.0]]) {
    k.box(a, bb, -HV - 2.75, -HV - 2.4, PL, PL + 0.45, C.terraceWall);
    k.box(a - 0.04, bb + 0.04, -HV - 2.8, -HV - 2.35, PL + 0.45, PL + 0.52, C.granite);
  }

  // The first study had six skylights. The reference notes record five.
  k.box(-HU, HU, -HV, SHOP, PL, F1, C.wall);
  k.box(-HU - 0.2, HU + 0.2, -HV - 2.0, SHOP, F1, F1 + 0.35, C.trim);          // roof slab, out over the colonnade
  k.box(-HU, HU, -HV - 1.8, SHOP - 0.2, F1 + 0.35, F1 + 0.4, C.tile);
  const bays = 7, bw = (2 * HU) / bays;
  for (let i = 0; i < bays; i++) {
    const u = -HU + bw * (i + 0.5), u0 = u - bw / 2 + 0.35, u1 = u + bw / 2 - 0.35;
    if (i === bays - 1) {                                           // Shop No. 1: the Xerox centre, open, with its board
      k.box(u0, u1, -HV - 0.03, -HV + 0.6, PL, F1 - 0.7, C.glass);
      k.box(u0 + 0.1, u1 - 0.1, -HV - 0.12, -HV - 0.04, F1 - 1.35, F1 - 0.75, C.board);
      if (k.lod) k.box(u0 + 0.1, u1 - 0.1, -HV - 0.14, -HV - 0.12, F1 - 1.1, F1 - 0.95, C.boardRed);
    } else {
      k.box(u0, u1, -HV - 0.05, -HV, PL, F1 - 0.6, i % 3 === 1 ? C.glass : C.shutter);
      if (fine && i % 3 !== 1) for (let h = PL + 0.15; h < F1 - 0.7; h += 0.18) k.box(u0, u1, -HV - 0.07, -HV - 0.05, h, h + 0.03, C.plinth);   // shutter ribs
    }
    if (fine) k.box(u0, u1, -HV - 0.06, -HV, F1 - 0.6, F1 - 0.45, C.trim);    // lintel
  }
  for (let i = 0, n = k.study ? 5 : 6; i < n; i++) if (k.lod) k.dome(-HU + (2 * HU) * (i + 0.5) / n, (-HV - 1.8 + SHOP - 0.2) / 2, F1 + 0.4, 0.55, C.dome, 0.7, fine ? 12 : 8);
  for (let i = 0; i <= bays; i++) {
    const u = -HU + bw * i;
    k.cyl(u, COLV, PL, F1, 0.28, 0.28, C.col, fine ? 16 : k.lod ? 10 : 6);
    if (fine) { k.cyl(u, COLV, PL, PL + 0.3, 0.36, 0.34, C.trim, 12); k.cyl(u, COLV, F1 - 0.25, F1, 0.32, 0.36, C.trim, 12); }
  }

  // the garden half: one storey of big windows under a stepped sunshade; the upper hall over its
  // NNE end (from u = UP to the end)
  const UP = 1.0;
  const floor = (ua, ub, h0, top) => {
    k.box(ua + 0.8, ub - 0.8, HV, HV + 0.04, h0 + 0.7, top - 0.9, C.glass);   // window band
    if (k.lod) for (let u = ua + 0.8, n = Math.max(2, Math.round((ub - ua) / (fine ? 1.5 : 3))); u <= ub - 0.8 + 0.01; u += (ub - ua - 1.6) / n) k.box(u - 0.1, u + 0.1, HV, HV + 0.12, h0 + 0.7, top - 0.9, C.trim);
    if (fine) k.box(ua + 0.8, ub - 0.8, HV, HV + 0.1, top - 1.7, top - 1.6, C.trim);     // transom
    if (fine) k.box(ua + 0.6, ub - 0.6, HV, HV + 0.3, h0 + 0.6, h0 + 0.7, C.trim);       // sill
    for (let s = 0; s < 3; s++) k.box(ua - 0.1, ub + 0.1, HV, HV + 0.45 * (s + 1), top - 0.9 + s * 0.3, top - 0.6 + s * 0.3, C.trim);   // stepped sunshade
  };
  k.box(-HU, HU, MID, HV, PL, F1, C.wall);
  floor(-HU, HU, PL, F1);
  k.box(-HU - 0.1, UP, MID - 0.1, HV + 0.1, F1, F1 + 0.4, C.trim);
  k.box(-HU + 0.3, UP - 0.3, MID + 0.3, HV - 0.3, F1 + 0.1, F1 + 0.45, C.roof);
  k.box(UP, HU, MID, HV, F1, ROOF, C.wall);
  floor(UP, HU, F1, ROOF);
  k.box(UP - 0.1, HU + 0.1, MID - 0.1, HV + 0.1, ROOF, ROOF + 0.5, C.trim);
  k.box(UP + 0.3, HU - 0.3, MID + 0.3, HV - 0.3, ROOF + 0.1, ROOF + 0.55, C.roof);
  if (k.lod) {                                             // the end walls: windows
    k.box(-HU - 0.04, -HU + 0.04, MID + 1.5, HV - 1.5, PL + 0.9, F1 - 0.6, C.glass);
    for (const [h0, h1] of [[PL + 0.9, F1 - 0.6], [F1 + 0.9, ROOF - 0.6]]) k.box(HU - 0.04, HU + 0.04, MID + 1.5, HV - 1.5, h0, h1, C.glass);
  }

  // the food court hall: tall, a pale two-panel roof above the rest, clerestory glass
  k.box(-HU, HU, SHOP, MID, PL, HALL - 1.4, C.wall);
  k.box(-HU + 0.4, HU - 0.4, SHOP + 0.4, MID - 0.4, HALL - 1.4, HALL - 0.3, C.glass);
  if (k.lod) for (let u = -HU + 0.4; u <= HU - 0.4 + 0.01; u += fine ? 0.8 : 1.6) k.box(u - 0.08, u + 0.08, SHOP + 0.35, MID - 0.35, HALL - 1.4, HALL - 0.3, C.trim);
  k.box(-HU - 0.1, HU + 0.1, SHOP - 0.1, MID + 0.1, HALL - 0.3, HALL, C.hallRoof);
  if (k.lod) k.box(-HU, HU, (SHOP + MID) / 2 - 0.12, (SHOP + MID) / 2 + 0.12, HALL, HALL + 0.12, C.trim);   // the ridge between the panels
  k.box(-HU - 0.05, -HU, SHOP + 1.4, MID - 1.4, PL, 3.0, C.glass);       // glazed doors, SSW end
  k.box(HU, HU + 0.05, SHOP + 1.8, MID - 1.8, 1.4, 3.6, C.glass);

  // entrance porch at the SSW end: square piers and a gabled tiled roof
  const pv0 = SHOP + 0.6, pv1 = MID - 0.6, pu = -HU - 3.2;
  for (const v of [pv0, pv1]) k.box(pu - 0.3, pu + 0.3, v - 0.3, v + 0.3, PL, 3.6, C.col);
  k.box(pu - 0.4, -HU, pv0 - 0.5, pv1 + 0.5, 3.6, 3.85, C.trim);
  k.roof(pu - 0.4, -HU + 0.2, pv0 - 0.5, pv1 + 0.5, 3.85, 5.8, 'u', C.tile, { gable: C.trim, over: 0.35 });

  // ---- the annex at the NNE end: granite masonry, the Amul kiosk, shutters ----
  const A = { u0: HU + 0.2, u1: HU + 7.2, v0: -HV - 2.0, v1: -HV + 8.0, h: 3.8 };
  k.box(A.u0, A.u1, A.v0 - 0.8, A.v1, 0, PL, C.plinth);
  k.box(A.u0, A.u1, A.v0, A.v1, PL, A.h, C.masonry);
  if (fine) for (let h = PL + 0.42; h < A.h; h += 0.42) {           // block courses
    k.box(A.u0 - 0.02, A.u1 + 0.02, A.v0 - 0.02, A.v0, h, h + 0.04, C.joint);
    k.box(A.u1, A.u1 + 0.02, A.v0, A.v1, h, h + 0.04, C.joint);
  }
  k.box(A.u0 - 0.1, A.u1 + 0.1, A.v0 - 0.4, A.v1 + 0.1, A.h, A.h + 0.25, C.trim);
  k.box(A.u0, A.u1, A.v0 - 0.3, A.v1, A.h + 0.25, A.h + 0.3, C.annexRoof);
  {                                                                   // the Amul kiosk, facing the colonnade's line
    const a0 = A.u0 + 0.5, a1 = A.u0 + 3.4, f = A.v0;
    k.box(a0, a1, f - 0.05, f + 0.4, PL, A.h - 1.2, C.glass);
    k.box(a0 - 0.1, a1 + 0.1, f - 0.35, f, A.h - 1.15, A.h - 0.2, C.amul);
    k.box(a0 - 0.1, a1 + 0.1, f - 0.37, f, A.h - 1.3, A.h - 1.15, C.amulBand);
    k.box(a0 + 0.1, a1 - 0.1, f - 0.6, f - 0.05, PL, PL + 1.05, C.counter);
    if (k.lod) k.box(a0 + 0.2, a0 + 1.3, f - 0.9, f - 0.6, PL, PL + 0.9, C.freezer);
    if (fine) { k.box(a0 + 1.6, a1 - 0.3, f - 0.63, f - 0.6, PL + 0.45, PL + 0.6, C.amul); k.box(a1 - 1.1, a1 - 0.2, f - 0.95, f - 0.6, PL, PL + 1.5, C.counter); }
    const s0 = a1 + 0.4, s1 = A.u1 - 0.3;                          // a shuttered unit beside it
    k.box(s0, s1, f - 0.05, f, PL, A.h - 0.9, C.shutter);
    if (fine) for (let h = PL + 0.15; h < A.h - 1.0; h += 0.18) k.box(s0, s1, f - 0.07, f - 0.05, h, h + 0.03, C.plinth);
  }
  // the stair beside the annex, up the NNE end to the upper hall (side assumed)
  {
    const u0 = HU + 0.3, u1 = HU + 1.6, va = A.v1 + 0.2, vb = MID + 1.6, n = 14;
    for (let i = 0; i < n; i++) {
      const v = va + (vb - va) * i / n, h = PL + (F1 - PL) * (i + 1) / n;
      k.box(u0, u1, v, v + (vb - va) / n + 0.01, h - 0.18, h, C.plinth);
    }
    k.box(u0, u1, vb, HV, F1 - 0.18, F1, C.plinth);                      // landing at the upper hall's door
    if (k.lod) k.box(u1 - 0.05, u1 + 0.05, va, HV, F1 + 0.1, F1 + 1.0, C.iron);   // rail (simplified: level)
    k.box(HU - 0.02, HU + 0.04, vb + 0.6, vb + 1.8, F1, F1 + 2.3, C.glass);       // the door
  }

  // ================= the grounds =================
  const L = (p) => toLocal(p);
  const offsetIn = (r) => { const cu = r.reduce((a, p) => a + p[0], 0) / r.length, cv = r.reduce((a, p) => a + p[1], 0) / r.length; return r.map(([u, v]) => [cu + (u - cu) * 0.9, cv + (v - cv) * 0.9]); };
  const path = (ua, va, ub, vb, w, color) => {
    const du = ub - ua, dv = vb - va, l = Math.hypot(du, dv), nu = -dv / l * w / 2, nv = du / l * w / 2;
    k.flat([[ua + nu, va + nv], [ua - nu, va - nv], [ub - nu, vb - nv], [ub + nu, vb + nv]], 0.03, color);
  };
  // the lane on the ESE between the colonnade and the shop blocks
  k.box(-HU - 4, HU + 8, -HV - 8.5, -HV - 2.8, 0, 0.03, C.pave);
  if (fine) for (let u = -HU - 4; u < HU + 8; u += 0.5) k.box(u, u + 0.03, -HV - 8.5, -HV - 2.8, 0.03, 0.035, C.kerb);
  // the laundry and the pharmacy across it: one small shop each (OSM outlines, about 5 m), the
  // front facing Sarvam
  // The main map gives each shop its own pickable mesh. In the viewer
  // both belong to the single Sarvam study.
  function shop(k, B, ring) {
    const r = ring.map(L), n = r.length;
    k.prism(r, 0, 3.9, C.wall);
    k.prism(r, 3.9, 4.25, C.trim);
    k.flat(offsetIn(r), 4.26, C.hallRoof);
    let front = 0, best = Infinity;
    for (let i = 0; i < n; i++) { const p = r[i], q = r[(i + 1) % n], d = Math.hypot((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); if (d < best) { best = d; front = i; } }
    k.edges(r, (len, i) => {
      if (i !== front) { if (k.lod && len > 4) k.box(len / 2 - 0.7, len / 2 + 0.7, -0.02, 0.04, 1.4, 2.4, C.glass); return; }
      k.box(0.5, len - 0.5, -0.03, 0.05, 0.1, 2.9, C.glass);                                  // the open shop front
      k.box(len * 0.55, len - 0.5, 0.05, 0.07, 1.6, 2.9, C.shutter);                          // a shutter half down
      if (fine) for (let h = 1.7; h < 2.85; h += 0.18) k.box(len * 0.55, len - 0.5, 0.07, 0.09, h, h + 0.03, C.plinth);
      k.box(0.2, len - 0.2, 0, 1.0, 3.0, 3.12, C.trim);                                      // sunshade
      k.box(len * 0.15, len * 0.85, 0.05, 0.14, 3.2, 3.85, B.sign);                           // the board
      if (k.study) {
        const pharmacy = B.id === 'w700366991';
        k.text(pharmacy ? 'PHARMACY' : 'LAUNDRY', len/2, 3.33, 0.38, 0.14, 0.03, '#fff8dc');
        for (let u = 0.55; u < len - 0.5; u += 1.4) k.box(u,u+0.09,0.09,0.16,0.1,2.95,C.trim);
        if (pharmacy) {
          k.box(0.12,1.02,0,0.2,2.99,3.89,'#237146');
          k.box(0.46,0.68,0.2,0.23,3.11,3.77,C.trim);
          k.box(0.24,0.9,0.2,0.23,3.33,3.55,C.trim);
        }
      } else if (k.lod) k.box(len * 0.2, len * 0.8, 0.14, 0.16, 3.45, 3.6, C.board);
      if (fine) k.box(0.7, len * 0.45, -0.6, -0.05, 0.1, 1.0, C.counter);                    // the counter inside
    });
  }
  for (const B of SHOPS) {
    if (k.placeShop) k.placeShop(B, shop);
    else shop(k, B, B.ring);
  }
  // side steps at the lane's SSW end, down towards the C and D messes (place assumed)
  // (the side entrance: the colonnade's SSW end, down off the plinth, then a path away)
  {
    const v0 = -HV - 2.8, v1 = -HV + 0.2, n = 3;
    for (let i = 0; i < n; i++) k.box(-HU - 2.4 - (i + 1) * 0.4, -HU - 2.4 - i * 0.4, v0, v1, 0, PL * (n - i) / (n + 1), C.slab);
    if (k.lod) for (const v of [v0 - 0.05, v1 + 0.05]) k.box(-HU - 3.6, -HU - 2.4, v - 0.04, v + 0.04, PL, PL + 0.9, C.iron);
    path(-HU - 3.6, (v0 + v1) / 2, -HU - 12, -HV - 16, 1.8, C.pave);
  }

  // the garden on the WNW: paver path with a kerb, lamp posts, lawn
  k.box(-HU - 8, HU + 9, HV + 2.6, HV + 4.4, 0, 0.04, C.pave);
  if (fine) for (let u = -HU - 8; u < HU + 9; u += 0.45) k.box(u, u + 0.03, HV + 2.6, HV + 4.4, 0.04, 0.045, C.kerb);
  k.box(-HU - 8, HU + 9, HV + 4.4, HV + 4.6, 0, 0.18, C.kerb);
  k.box(-HU - 4, HU + 9, HV + 4.6, HV + 14, 0, 0.02, C.lawn);
  const lamp = (u, v) => {
    if (!k.lod) return;
    k.cyl(u, v, 0, 3.6, 0.08, 0.06, C.iron, fine ? 8 : 5);
    if (fine) { k.taper(u, v, 3.6, 3.95, 0.22, 0.22, 0.34, 0.34, C.lamp); k.taper(u, v, 3.95, 4.15, 0.4, 0.4, 0.08, 0.08, C.iron); }
    else k.sphere(u, v, 3.8, 0.2, C.lamp, 6, 4);
  };
  for (const u of [-14, -5, 4, 13]) lamp(u, HV + 5.1);

  // the open red earth of the clearing; paver paths out to it and on to the gazebos under the trees
  k.flat(CLEARING.map(L), 0.015, C.earth);
  const [g1, g2] = SHELTERS.map(L), [bu, bv] = L(BENCH);
  for (const g of [g1, g2]) k.cyl(g[0], g[1], 0, 0.012, 5.5, 5.5, C.earth, 12);
  path(-HU + 4, HV + 4.4, bu - 3, bv - 8, 2.0, C.pave);
  path(bu + 2, bv + 2, g1[0], g1[1], 1.6, C.pave);
  path(g1[0], g1[1], g2[0], g2[1], 1.6, C.pave);
  const gazebo = (u, v) => {
    const w = 4.2, hp = 2.6;
    k.box(u - w / 2, u + w / 2, v - w / 2, v + w / 2, 0, 0.15, C.slab);
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) k.box(u + su * (w / 2 - 0.3) - 0.1, u + su * (w / 2 - 0.3) + 0.1, v + sv * (w / 2 - 0.3) - 0.1, v + sv * (w / 2 - 0.3) + 0.1, 0.15, hp, C.post);
    k.box(u - w / 2 + 0.1, u + w / 2 - 0.1, v - w / 2 + 0.1, v + w / 2 - 0.1, hp - 0.12, hp, C.post);
    k.pyramid(u, v, hp, hp + 1.7, w + 1.0, w + 1.0, C.gazebo);
    if (fine) k.cyl(u, v, hp + 1.7, hp + 2.1, 0.05, 0.02, C.iron, 6);
    if (k.lod) {                                                         // red benches along two sides, a table
      for (const s of [-1, 1]) k.box(u - 1.3, u + 1.3, v + s * 1.45 - 0.22, v + s * 1.45 + 0.22, 0.55, 0.65, C.bench);
      k.box(u - 0.9, u + 0.9, v - 0.45, v + 0.45, 0.85, 0.95, C.bench);
      if (fine) for (const s of [-1, 1]) for (const du of [-1.1, 1.1]) k.box(u + du - 0.04, u + du + 0.04, v + s * 1.45 - 0.04, v + s * 1.45 + 0.04, 0.15, 0.55, C.iron);
    }
  };
  gazebo(...g1); gazebo(...g2);

  // the seating area: a sheet-roofed shelter with red benches, a curved red-brick path, stone benches
  {
    const u = bu, v = bv - 2, lu = 6, lv = 3.2;
    for (const su of [-1, 1]) for (const sv of [-1, 1]) k.cyl(u + su * (lu / 2 - 0.2), v + sv * (lv / 2 - 0.2), 0, 2.6, 0.07, 0.07, C.iron, 6);
    k.roof(u - lu / 2 - 0.4, u + lu / 2 + 0.4, v - lv / 2 - 0.5, v + lv / 2 + 0.5, 2.6, 3.4, 'u', C.sheet, { over: 0 });
    if (fine) for (let uu = u - lu / 2 - 0.3; uu < u + lu / 2 + 0.4; uu += 0.35) k.box(uu, uu + 0.05, v - lv / 2 - 0.5, v + lv / 2 + 0.5, 3.4, 3.45, C.trunk);
    if (k.lod) for (const du of [-1.4, 1.4]) {
      k.box(u + du - 0.8, u + du + 0.8, v - 0.9, v - 0.5, 0.42, 0.48, C.bench);        // seat
      k.box(u + du - 0.8, u + du + 0.8, v - 0.5, v - 0.44, 0.5, 0.9, C.bench);        // back
      if (fine) for (const e of [-0.7, 0.7]) k.box(u + du + e - 0.04, u + du + e + 0.04, v - 0.9, v - 0.44, 0, 0.9, C.iron);
    }
    // the curved brick path in front, towards the garden, and stone slab benches along it
    const R = 9, cu = u + 2, cv = v - 11;
    for (let a = 1.75; a < 2.85; a += fine ? 0.06 : 0.14) {
      const a2 = a + (fine ? 0.06 : 0.14);
      const p = (r, t) => [cu + r * Math.cos(t), cv + r * Math.sin(t)];
      k.flat([p(R - 0.9, a), p(R + 0.9, a), p(R + 0.9, a2), p(R - 0.9, a2)], 0.035, C.brick);
    }
    if (k.lod) for (const t of [1.95, 2.3, 2.65]) {
      const bu = cu + (R - 1.7) * Math.cos(t), bv = cv + (R - 1.7) * Math.sin(t);
      k.box(bu - 0.9, bu + 0.9, bv - 0.25, bv + 0.25, 0.4, 0.5, C.slab);
      for (const e of [-0.6, 0.6]) k.box(bu + e - 0.12, bu + e + 0.12, bv - 0.2, bv + 0.2, 0, 0.4, C.slab);
    }
    lamp(u - 4, v - 5); lamp(u + 6, v - 4);
  }

  if (k.sharedGround) return; // the old estimated tank intersects the Ashwini court
  // the water tank: a tall shaft and a fluted bowl, cream and tan, on its own clearing (height
  // assumed; the bowl's 13 m from the aerial)
  {
    const [u, v] = L(WATER_TOWER), H = 14, TOP = 19, RB = 6.3;
    k.cyl(u, v, 0, 0.012, 13, 13, C.earth, 16);
    k.cyl(u, v, 0, H, 2.3, 1.9, C.tower, fine ? 16 : 10);
    if (k.lod) k.box(u - 0.08, u + 0.08, v - 2.15, v - 1.95, 2, H - 1, C.towerStripe);       // the ladder strip
    k.cyl(u, v, H, TOP - 0.6, 1.9, RB, C.tower, fine ? 24 : k.lod ? 16 : 8);
    k.cyl(u, v, TOP - 0.6, TOP, RB, RB, C.lamp, fine ? 24 : 12);                       // the white rim
    k.cyl(u, v, TOP - 0.3, TOP + 0.05, RB - 0.4, RB - 0.4, C.leaf2, fine ? 24 : 12);  // the top, green on the aerial
    if (fine) for (let i = 0; i < 24; i += 2) {                     // the flutes: tan stripes down the bowl
      const t = i / 24 * Math.PI * 2;
      k.poly([[u + 1.92 * Math.cos(t), v + 1.92 * Math.sin(t), H + 0.02], [u + 1.92 * Math.cos(t + 0.13), v + 1.92 * Math.sin(t + 0.13), H + 0.02],
        [u + (RB + 0.02) * Math.cos(t + 0.13), v + (RB + 0.02) * Math.sin(t + 0.13), TOP - 0.6], [u + (RB + 0.02) * Math.cos(t), v + (RB + 0.02) * Math.sin(t), TOP - 0.6]], C.towerStripe, [u, v, H + 1]);
    }
  }

  // the wood: trees over the whole frame, kept off the building, the lane, the shops, the
  // clearings and the paths (the site sits in thick wood; places are a pattern, not surveyed)
  {
    const open = [];                                                   // [u, v, r]: circles kept clear
    for (let u = -HU - 4; u <= HU + 9; u += 4) for (let v = -HV - 9; v <= HV + 6; v += 4) open.push([u, v, 3.5]);
    for (const p of [...CLEARING, ...SHELTERS, BENCH, WATER_TOWER]) open.push([...L(p), p === WATER_TOWER ? 14 : 7]);
    for (const B of SHOPS) for (const p of B.ring) open.push([...L(p), 5]);
    const clear = (u, v) => open.every(([a, c, r]) => Math.hypot(u - a, v - c) > r + 3);
    const hash = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };
    const [fx0, fy0, fx1, fy1] = FRAME;
    let i = 0;
    for (let x = fx0; x <= fx1; x += 13) for (let y = fy0; y <= fy1; y += 13) {
      i++;
      const [u, v] = L([x + (hash(i) - 0.5) * 9, y + (hash(i + 99) - 0.5) * 9]), s = 0.85 + hash(i + 7) * 0.35;
      if (!clear(u, v) || (!k.lod && i % 3)) continue;
      k.cyl(u, v, 0, 7 * s, 0.35 * s, 0.22 * s, C.trunk, k.lod ? 7 : 5);
      k.sphere(u, v, 9 * s, 4.4 * s, i % 3 ? C.leaf : C.leaf2, fine ? 10 : k.lod ? 8 : 6, fine ? 7 : k.lod ? 6 : 4);
      if (k.lod) k.sphere(u + 2 * s, v - 1.2 * s, 7.8 * s, 3.1 * s, i % 2 ? C.leaf2 : C.leaf, fine ? 9 : 7, fine ? 6 : 5);
      if (fine) k.sphere(u - 1.6 * s, v + 1.5 * s, 10.5 * s, 2.7 * s, C.leaf, 8, 6);
    }
  }
}

export default { basis: 'pictures', id: SARVAM.id, name: 'Sarvam Complex', origin: SARVAM.origin, deg: SARVAM.deg, frame: FRAME, build: buildSarvam };
