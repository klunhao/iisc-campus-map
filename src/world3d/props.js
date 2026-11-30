// Street furniture and campus fixtures (owner: props). buildProps(data, ctx) -> THREE.Group.
//
//   heritage lamps along the roads, benches by footways and lawns, twin litter bins, bicycle
//   stands with cycles, parked cars and two-wheelers, post boxes, ATM booths, food kiosks and
//   café parasols, shelters, the bus stop, finger posts at named junctions, name boards for the
//   departments, the compound wall's piers, every gate (the Main Gate with its granite name
//   wall, lanterns, open iron leaves, guard cabin and boom), the five water towers, the
//   flagpole with a waving tricolour, and the two fountains mapped as points.
//
// Where things stand is decided in props/place.js (pure data, seeded, see its header); what
// they look like in props/assets.js (low-poly vertex-coloured Geo, see props/kit.js).
//
// Draw calls: 4. Everything static is merged, colours baked into vertices:
//   props-near   small furniture. Not drawn when the camera is far (it would be sub-pixel):
//                within 900 m on high, the "kept first" prefix within 600 m on medium, and on
//                low only in walk mode (a shorter prefix without the parked vehicles, within
//                400 m); ordered "kept first", so a thinner tier draws a prefix.
//   props-big    gates, wall piers, water towers, kiosks, shelters, fountains, flagpole. On low:
//                no wall piers, and only within 800 m of the camera (or in walk mode).
//   props-glass  lantern glass, unlit warm glow (same visibility as near).
//   props-flag   the tricolour, waved in the vertex shader (no shadow: it moves).
//
// Accuracy: things OpenStreetMap has as points stand on their points (moved only off a
// carriageway or out of a footprint); the rest follows rules and never stands in a building,
// on a carriageway or path, in water, or on a pitch. The Main Gate's look is not from a
// photo (none found with an open licence): granite piers, iron leaves and a name wall in the
// idiom of the Main Building, with the institute's name on a dark panel.
import * as THREE from 'three';
import { Geo } from './props/kit.js';
import * as A from './props/assets.js';
import { placePropsSteps, propClaims } from './props/place.js';
import { addText, textWidth } from './props/letters.js';
import * as naturePlace from './nature/place.js';

const NEAR_SHOW = 900;             // camera distance (m) beyond which small furniture is not drawn
const NEAR_SHOW_LOW = 600;         // ... on medium (the opening overview, ~1050 m, is farther than both)
const NEAR_SHOW_WALK = 400;        // ... on low, in walk mode only (low draws the big fixtures only)
const BIG_SHOW_LOW = 800;          // low: gates, towers and kiosks only within this camera distance
const WIND = 0.42;                 // the flag flies towards east-north-east (campus angle, rad)

/** Building ids the props module draws itself (satellite outlines of water tanks). */
export function claimedIds(data) {
  try { return propClaims(data); } catch { return []; }
}

// buildProps(data, ctx) -> Group, at once. buildPropsAsync(data, ctx) -> Promise<Group>: the same
// build in short steps (each a few ms to ~30 ms on a laptop) with a pause for the page between
// them, so the first seconds after the first frame do not stall (main.js uses this one).
// On the low tier the small furniture (props-near, the lamp glass, the flag: ~300k vertices) is
// only drawn in walk mode, so it is built only when walk mode starts or the tier goes up.
export function buildProps(data, ctx, opts = {}) {
  const it = propSteps(data, ctx, opts);
  let r;
  while (!(r = it.next()).done);
  return r.value;
}
export async function buildPropsAsync(data, ctx, opts = {}) {
  const it = propSteps(data, ctx, opts);
  let r;
  while (!(r = it.next()).done) await pause();
  return r.value;
}
const pause = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));

function* propSteps(data, ctx, { lazyNear = ctx.quality === 'low' && !ctx.walking } = {}) {
  let ms = 0, tStep = performance.now();
  const lap = () => { const t = performance.now(); ms += t - tStep; tStep = t; };
  const step = function* () { lap(); yield; tStep = performance.now(); };
  const P = ctx.palette, C = A.propColours(P);
  const group = new THREE.Group(); group.name = 'props';

  // ---- where: trees from nature (so nothing stands in a trunk), then the plan --------------
  const trees = treePoints(data, ctx);
  // (on low, with the small furniture left for later, only the plan's first sections are made now:
  // the wall, the gates and the mapped points hold every big fixture)
  const planSteps = placePropsSteps(data, { quality: 'high', trees });
  let pr, sections = 0, plan = null, planDone = false;
  while (!(pr = planSteps.next()).done) {
    plan = pr.value;
    if (lazyNear && ++sections >= 3) break;
    yield* step();
  }
  if (pr.done) { plan = pr.value; planDone = true; }
  yield* step();

  // ---- templates ---------------------------------------------------------------------------
  const T = {
    lamp: A.lampPost(C), lampGlass: A.lampGlass(C), cage: A.lanternCage(C),
    benchWood: A.benchWood(C), benchStone: A.benchStone(C), bin: A.litterBin(C), bollard: A.bollard(C), postBox: A.postBox(C),
    bike: A.bicycle(C), car: A.car(C), scooter: A.scooter(C), shelter: A.busShelter(C), gazebo: A.gazebo(C),
    parasol: A.parasolTable(C), atm: A.atmBooth(C), flagpole: A.flagpole(C), cabin: A.guardCabin(C), pot: A.potPlant(C),
    kiosk: [0, 1, 2].map((v) => A.kiosk(C, v)),
    pier: { main: mainPier(C), gate: A.gatePier(C, 'gate'), minor: A.gatePier(C, 'minor'), corner: A.gatePier(C, 'corner') },
    board: A.nameBoard(C),
  };
  const cache = new Map();
  const memo = (key, make) => { let g = cache.get(key); if (!g) { g = make(); cache.set(key, g); } return g; };

  // ---- merge targets -----------------------------------------------------------------------
  let near = new Geo(), nearM = new Geo(), nearX = new Geo();     // small furniture: every tier / medium and high (vehicles) / high only
  let big = new Geo(), bigX = new Geo();             // big fixtures; bigX: the wall's own piers (not on low)
  let glass = new Geo(), glassM = new Geo(), glassX = new Geo();
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
  // campus (x, y) and a heading `rot` (direction of the asset's +X, CCW from east) -> matrix
  const M = (x, y, rot = 0, o = {}) => {
    _e.set(o.lean || 0, rot, 0, 'YXZ'); _q.setFromEuler(_e);
    _s.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1);
    return _m.compose(_v.set(x, o.h || 0, -y), _q, _s);
  };
  const put = (dst, tpl, x, y, rot, o = {}, tint = null) => dst.merge(tpl, M(x, y, rot, o), tint);
  const paint = (c, table) => A.pickWeighted(() => (Number.isFinite(c) ? c : 0.5), table);

  const mat = ctx.material ? ctx.material(null, { vertexColors: true }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ctx.gradientMap || null });
  const glassMat = ctx.material ? ctx.material(P.lanternGlow, { basic: true }) : new THREE.MeshBasicMaterial({ color: P.lanternGlow });
  const meshes = {};
  // late: added after world.add() has set every mesh's shadow flags, so set them as it would
  const make = (name, geo, material, o = {}) => {
    if (!geo.idx.length) return null;
    const m = new THREE.Mesh(compact(geo), material);
    m.name = name; m.matrixAutoUpdate = false; m.updateMatrix();
    if (o.shadow !== undefined) m.userData.shadow = o.shadow;
    if (o.late) { m.castShadow = o.shadow !== false; m.receiveShadow = o.shadow !== false; }
    group.add(m); meshes[name] = m;
    return m;
  };
  yield* step();

  // ---- big fixtures: food, money, shelter -----------------------------------------------------
  for (const k of plan.kiosks) put(big, T.kiosk[k.variant] || T.kiosk[0], k.x, k.y, k.rot, {}, C.awnings[Math.floor((k.c || 0) * C.awnings.length) % C.awnings.length]);
  for (const a of plan.atms) put(big, T.atm, a.x, a.y, a.rot);
  for (const g of plan.gazebos) put(big, T.gazebo, g.x, g.y, g.rot);
  for (const s of plan.busStops) put(big, T.shelter, s.x, s.y, s.rot);
  // ---- water towers, fountains, flagpole ------------------------------------------------------
  for (const t of plan.towers) put(big, memo(`tower${t.height.toFixed(1)}|${(t.R || 3.3).toFixed(2)}`, () => A.waterTower(C, { height: t.height, R: t.R || 3.3, band: C.tankBand })), t.x, t.y, t.rot, { s: t.s });
  for (const f of plan.fountains) put(big, memo('fountain' + f.r.toFixed(2), () => A.fountain(C, f.r)), f.x, f.y, 0);
  for (const f of plan.flagpoles) put(big, T.flagpole, f.x, f.y, 0);
  yield* step();
  // ---- the compound wall and its gates -------------------------------------------------------
  for (const p of plan.cornerPiers) put(bigX, T.pier.corner, p.x, p.y, p.rot);
  for (const p of plan.wallPiers) put(bigX, T.pier.corner, p.x, p.y, p.rot, { sx: 0.9, sz: 0.9, sy: 0.97 });
  // one letter size for every name wall long enough to carry the name (the shortest sets it)
  const wallPx = Math.min(0.085, ...plan.gates.flatMap((g) => g.walls.map((w) => namePx(w.len)).filter((v) => v >= NAME_MIN_PX)));
  for (const g of plan.gates) addGate(g);

  function addGate(g) {
    for (const pr of g.piers) {
      put(big, T.pier[pr.kind] || T.pier.gate, pr.x, pr.y, pr.rot);
      if (pr.kind === 'main') {                                 // a lantern on each granite pier
        put(big, T.cage, pr.x, pr.y, pr.rot, { h: A.PIER.main.top });
        put(glass, T.lampGlass, pr.x, pr.y, pr.rot, { h: A.PIER.main.top + A.PIER_LANTERN.glassY });
        // potted shrubs at the foot, on the campus side
        for (const s of [-1, 1]) {
          const x = pr.x + g.inward[0] * 1.35 + pr.d[0] * s * 0.45, y = pr.y + g.inward[1] * 1.35 + pr.d[1] * s * 0.45;
          put(big, T.pot, x, y, 0);
        }
      }
    }
    for (const lf of g.leaves) put(big, memo(`leaf${lf.len.toFixed(2)}|${lf.h}`, () => A.gateLeaf(C, lf.len, lf.h)), lf.x, lf.y, lf.rot);
    for (const w of g.walls) put(big, memo('namewall' + w.len.toFixed(2), () => nameWallWithText(C, w.len, wallPx)), w.x, w.y, w.rot);
    if (g.cabin) put(big, T.cabin, g.cabin.x, g.cabin.y, g.cabin.rot);
    if (g.boom) put(big, memo('boom' + g.boom.len.toFixed(2), () => A.boomBarrier(C, g.boom.len)), g.boom.x, g.boom.y, g.boom.rot);
  }
  yield* step();
  const bLow = big.idx.length; big.merge(bigX);
  const bigMesh = make('props-big', big, mat);
  big = bigX = null;
  const flagMesh = plan.flagpoles.length ? buildFlags(plan.flagpoles, C, ctx) : null;
  if (flagMesh) { group.add(flagMesh); meshes['props-flag'] = flagMesh; }
  yield* step();

  // ---- small furniture: lamps, seats, bins, cycles, parked vehicles, signs (props-near and the
  //      lamp glass). On low it is only drawn in walk mode: built when that first starts, or when
  //      the tier goes up.
  let nearMesh = null, glassMesh = null, nLow = 0, nMed = 0, gLow = 0, gMed = 0, nearState = 'none';
  let lastPart = null, lastShow = null, lastLow = null, lastBig = null;      // what update() last applied
  function* nearSteps(late) {
    nearState = 'building';
    if (!planDone) { while (!planSteps.next().done) yield* step(); planDone = true; }   // the rest of the plan
    // lamps
    let nMain = 0;                                     // low: every other lamp on the main roads
    for (const l of plan.lamps) {
      const lowToo = l.main && nMain++ % 2 === 0;
      put(lowToo ? near : l.main ? nearM : nearX, T.lamp, l.x, l.y, l.rot);
      put(lowToo ? glass : l.main ? glassM : glassX, T.lampGlass, l.x, l.y, l.rot, { h: A.LAMP.glassY });
    }
    // seats, bins, bollards, post boxes
    plan.benches.forEach((b, i) => put(b.mapped || i % 2 ? near : nearX, b.type === 'stone' ? T.benchStone : T.benchWood, b.x, b.y, b.rot, { sx: b.s || 1 }));
    for (const b of plan.bins) put(near, T.bin, b.x, b.y, b.rot);
    for (const b of plan.bollards) put(nearX, T.bollard, b.x, b.y, 0);
    for (const b of plan.postBoxes) put(near, T.postBox, b.x, b.y, b.rot);
    yield* step();
    // cycles, cars, two-wheelers (not on low: parked vehicles are most of the furniture's triangles)
    for (const r of plan.racks) put(nearM, memo('rack' + r.n, () => A.bikeRack(C, r.n)), r.x, r.y, r.rot);
    for (const b of plan.bikes) put(nearM, T.bike, b.x, b.y, b.rot, { lean: b.lean || 0 }, paint(b.c, C.bikePaints));
    plan.cars.forEach((c, i) => put(i % 3 === 2 ? nearX : nearM, T.car, c.x, c.y, c.rot, { sx: c.sx || 1, sy: c.sy || 1, sz: Math.min(1.05, c.sy || 1) }, paint(c.c, C.carPaints)));
    plan.scooters.forEach((s, i) => put(i % 2 ? nearX : nearM, T.scooter, s.x, s.y, s.rot, { lean: -(s.lean || 0.14) }, paint(s.c, C.scooterPaints)));
    yield* step();
    // café parasols, signs
    for (const p of plan.parasols) put(near, T.parasol, p.x, p.y, p.rot, {}, C.awnings[Math.floor((p.c || 0) * C.awnings.length) % C.awnings.length]);
    plan.boards.forEach((b, i) => { put(i < 36 ? near : nearX, boardFor(C, T.board, b, memo), b.x, b.y, b.rot); });
    for (const f of plan.fingerPosts) put(near, A.fingerPost(C, f.fingers.map((a, i) => ({ angle: a.angle, y: a.y, col: i % 2 ? C.red : C.board }))), f.x, f.y, 0);
    yield* step();
    nLow = near.idx.length; near.merge(nearM);
    nMed = near.idx.length; near.merge(nearX);
    gLow = glass.idx.length; glass.merge(glassM);
    gMed = glass.idx.length; glass.merge(glassX);
    nearMesh = make('props-near', near, mat, { late });
    yield* step();
    glassMesh = make('props-glass', glass, glassMat, { shadow: false, late });
    near = nearM = nearX = glass = glassM = glassX = null; cache.clear();   // the merged arrays (tens of MB) can go now
    nearState = 'built'; lastShow = null; lastPart = null;
    stats();
    if (late) ctx.invalidateShadows?.();            // the static shadow map gets the new casters
  }
  if (!lazyNear) yield* nearSteps(false);            // (else the gate lanterns' glass waits with it)
  const buildNearLate = () => {
    if (nearState !== 'none') return;
    nearState = 'queued';
    const it = nearSteps(true);
    const next = () => { try { if (!it.next().done) setTimeout(next, 0); } catch (err) { console.error('props: small furniture failed:', err); } };
    setTimeout(next, 0);
  };

  // ---- quality and distance ---------------------------------------------------------------------
  // the detail tier (ctx.quality) is read live: high all of it, medium and low a prefix, nearer
  const update = () => {
    const cam = ctx.camera, tg = ctx.controls?.target;
    const q = ctx.quality, part = q === 'low' || q === 'medium';
    if (nearState === 'none' && (q !== 'low' || ctx.walking)) buildNearLate();
    const dist = !cam || !tg ? 0 : cam.position.distanceTo(tg);
    const reach = q === 'low' ? (ctx.walking ? NEAR_SHOW_WALK : -1) : q === 'medium' ? NEAR_SHOW_LOW : NEAR_SHOW;
    const show = reach > 0 && dist < reach;
    if (show !== lastShow) { lastShow = show; if (nearMesh) nearMesh.visible = show; if (glassMesh) glassMesh.visible = show; if (flagMesh) flagMesh.visible = show; }
    // low: the big fixtures too only from closer in (in the whole-campus views they are specks)
    const big = q !== 'low' || ctx.walking || dist < BIG_SHOW_LOW;
    if (big !== lastBig) { lastBig = big; if (bigMesh) bigMesh.visible = big; }
    if (part !== lastPart || (q === 'low') !== lastLow) {
      lastPart = part; lastLow = q === 'low';
      nearMesh?.geometry.setDrawRange(0, q === 'low' ? nLow : part ? nMed : Infinity);
      glassMesh?.geometry.setDrawRange(0, q === 'low' ? gLow : part ? gMed : Infinity);
      bigMesh?.geometry.setDrawRange(0, lastLow ? bLow : Infinity);     // low: gates, towers, kiosks; no wall piers
    }
  };
  update();
  if (ctx.onFrame) ctx.onFrame(update);

  function stats() {
    let tris = 0; for (const m of Object.values(meshes)) tris += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
    group.userData.stats = { ...plan.stats, meshes: Object.keys(meshes).length, triangles: Math.round(tris), nearLowTris: Math.round(nLow / 3), near: nearState, ms: Math.round(ms) };
  }
  lap(); stats();
  group.userData.plan = plan;
  group.userData.claimed = plan.towers.map((t) => t.claim).filter(Boolean);
  group.userData.buildNear = buildNearLate;          // (walk mode starts it anyway, through update)
  return group;
}

/**
 * Every asset in a row on an empty stage, for dev/props.html. -> Group; userData.labels =
 * [{ text, x, y, h }] (campus metres) for captions.
 */
export function buildPropGallery(ctx) {
  const P = ctx.palette, C = A.propColours(P);
  const solid = new Geo(), glass = new Geo(), labels = [];
  const m4 = new THREE.Matrix4();
  const at = (x, y, rot = 0) => m4.makeRotationY(rot).setPosition(x, 0, -y);
  const paints = (table, k) => table[k % table.length][0];
  const memo = (k, f) => f();
  const items = [
    ['heritage lamp', 1.6, (x, y) => { solid.merge(A.lampPost(C), at(x, y)); glass.merge(A.lampGlass(C), at(x, y).setPosition(x, A.LAMP.glassY, -y)); }],
    ['slatted bench', 2.2, (x, y) => solid.merge(A.benchWood(C), at(x, y))],
    ['stone seat', 2.2, (x, y) => solid.merge(A.benchStone(C), at(x, y))],
    ['wet / dry bins', 1.6, (x, y) => solid.merge(A.litterBin(C), at(x, y))],
    ['post box', 1.2, (x, y) => solid.merge(A.postBox(C), at(x, y))],
    ['bollard', 0.9, (x, y) => solid.merge(A.bollard(C), at(x, y))],
    ['cycle stand', 3.6, (x, y) => { solid.merge(A.bikeRack(C, 5), at(x, y)); for (let i = 0; i < 4; i++) solid.merge(A.bicycle(C), at(x + (i - 2) * 0.6 + 0.13, y, Math.PI / 2), paints(C.bikePaints, i)); }],
    ['parked car', 4.6, (x, y) => solid.merge(A.car(C), at(x, y), paints(C.carPaints, 3))],
    ['scooter', 2.2, (x, y) => solid.merge(A.scooter(C), at(x, y), paints(C.scooterPaints, 1))],
    ['finger post', 3.0, (x, y) => solid.merge(A.fingerPost(C, [{ angle: 0.3, y: 2.78, col: C.board }, { angle: 2.4, y: 2.48, col: C.red }, { angle: 4.3, y: 2.18, col: C.board }]), at(x, y))],
    ['name board', 3.2, (x, y) => solid.merge(boardFor(C, A.nameBoard(C), { title: 'SERC', name: 'Supercomputer Education and Research Centre' }, memo), at(x, y))],
  ];
  const items2 = [
    ['food kiosk', 4.6, (x, y) => solid.merge(A.kiosk(C, 0), at(x, y), C.awnings[0])],
    ['tea stall', 4.8, (x, y) => solid.merge(A.kiosk(C, 1), at(x, y), C.awnings[1])],
    ['cycle repair', 4.6, (x, y) => solid.merge(A.kiosk(C, 2), at(x, y), C.awnings[2])],
    ['café parasol', 3.2, (x, y) => solid.merge(A.parasolTable(C), at(x, y), C.awnings[3])],
    ['ATM booth', 2.8, (x, y) => solid.merge(A.atmBooth(C), at(x, y))],
    ['bus shelter', 7.4, (x, y) => solid.merge(A.busShelter(C), at(x, y))],
    ['shelter', 6, (x, y) => solid.merge(A.gazebo(C), at(x, y))],
  ];
  const items3 = [
    ['Main Gate pier', 2.6, (x, y) => { solid.merge(mainPier(C), at(x, y)); solid.merge(A.lanternCage(C), at(x, y).setPosition(x, A.PIER.main.top, -y)); glass.merge(A.lampGlass(C), at(x, y).setPosition(x, A.PIER.main.top + A.PIER_LANTERN.glassY, -y)); }],
    ['name wall', 8.4, (x, y) => solid.merge(nameWallWithText(C, 7.5), at(x, y))],
    ['gate leaf', 4.4, (x, y) => solid.merge(A.gateLeaf(C, 3.6, 2.2), at(x - 1.8, y))],
    ['gate pier', 2, (x, y) => solid.merge(A.gatePier(C, 'gate'), at(x, y))],
    ['wall pier', 1.6, (x, y) => solid.merge(A.gatePier(C, 'corner'), at(x, y))],
    ['guard cabin', 3.6, (x, y) => solid.merge(A.guardCabin(C), at(x, y))],
    ['boom', 2.4, (x, y) => solid.merge(A.boomBarrier(C, 4.4), at(x, y))],
    ['pot', 1.3, (x, y) => solid.merge(A.potPlant(C), at(x, y))],
  ];
  const items4 = [
    ['water tower', 11, (x, y) => solid.merge(A.waterTower(C, { height: 13.5, R: 3.6, band: C.tankBand }), at(x, y))],
    ['fountain', 6.4, (x, y) => solid.merge(A.fountain(C, 2.4), at(x, y))],
    ['flagpole', 3.4, (x, y) => solid.merge(A.flagpole(C), at(x, y))],
  ];
  // front (south) to back: small things nearest the default camera, the tall ones behind
  const rows = [['street', items, -16, 2.2], ['stalls', items2, -4, 1.4], ['gate', items3, 9, 1.6], ['big', items4, 26, 3]];
  const spans = [];
  for (const [name, list, y, gap] of rows) {
    const total = list.reduce((s, it) => s + it[1] + gap, -gap);
    let x = -total / 2;
    list.forEach(([text, w, fn], i) => {
      const cx = x + w / 2; fn(cx, y);
      labels.push({ text, x: cx, y: y - 2.4 - (name === 'street' && i % 2 ? 1.1 : 0), h: 0 });
      x += w + gap;
    });
    spans.push({ name, x: 0, y, w: total });
  }
  const group = new THREE.Group(); group.name = 'props-gallery';
  const mat = ctx.material ? ctx.material(null, { vertexColors: true }) : new THREE.MeshToonMaterial({ vertexColors: true });
  group.add(new THREE.Mesh(compact(solid), mat));
  const gm = new THREE.Mesh(compact(glass), ctx.material ? ctx.material(P.lanternGlow, { basic: true }) : new THREE.MeshBasicMaterial({ color: P.lanternGlow }));
  gm.userData.shadow = false; group.add(gm);
  const fl = labels.find((l) => l.text === 'flagpole');
  group.add(buildFlags([{ x: fl.x, y: 26 }], C, ctx));
  group.userData.rows = spans;
  group.userData.labels = labels;
  return group;
}

// -------------------------------------------------------------------------------------------------
// How low each of nature's tree models carries its crown, in model units (x r * h gives metres;
// nature scales a tree by r across and r * h up), read off the foliage lobes in nature/geom.js.
// Only used to keep lamps out from under low crowns; an unknown model counts as "no data".
const CROWN_UNDER = { rain: 0.44, gulmohar: 0.56, dome: 0.63, oval: 0.93, airy: 0.89, column: 0.05, silveroak: 1.08, eucalyptus: 3.55, casuarina: 0.64, tiered: 0.63, coconut: 4.4, royal: 3.8, tala: 3.88 };
const crownUnder = (t) => { const f = CROWN_UNDER[naturePlace.SPECIES?.[t.sp]?.model]; return f != null ? f * (t.r || 3) * (t.h ?? 1) : 0; };

// trees as [x, y, crownRadius, crownUnderside]: nature's own list when it publishes one (as
// ctx.natureTrees), else the same placement run again (deterministic), else the mapped trees
function treePoints(data, ctx) {
  const pub = ctx.natureTrees || ctx.trees;
  if (Array.isArray(pub) && pub.length) return pub.map((t) => (Array.isArray(t) ? t : [t.x, t.y, t.r || 3, crownUnder(t)]));
  try {
    if (typeof naturePlace.placeNature === 'function') {
      const placed = naturePlace.placeNature(data);
      if (placed?.trees?.length) return placed.trees.map((t) => [t.x, t.y, t.r || 3, crownUnder(t)]);
    }
  } catch (err) { console.warn('props: nature placement unavailable, using mapped trees', err); }
  return (data.trees || []).map(([x, y]) => [x, y, 4]);
}

// Geo -> BufferGeometry with compact attributes (float positions, byte normals and colours)
function compact(geo) {
  const n = geo.vertexCount, nor = new Int8Array(n * 3), col = new Uint8Array(n * 3);
  for (let i = 0; i < n * 3; i++) {
    nor[i] = Math.max(-127, Math.min(127, Math.round(geo.nor[i] * 127)));
    col[i] = Math.max(0, Math.min(255, Math.round(geo.col[i] * 255)));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(geo.pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  g.setIndex(n > 65535 ? new THREE.Uint32BufferAttribute(geo.idx, 1) : new THREE.Uint16BufferAttribute(geo.idx, 1));
  g.computeBoundingBox(); g.computeBoundingSphere();
  return g;
}

// the granite Main Gate pier with the institute's seal on both faces
function mainPier(C) {
  const g = A.gatePier(C, 'main'), a = A.PIER.main.w / 2;
  const seal = A.sealPlate(C, 0, 2.4, 0.34);
  for (const s of [1, -1]) g.merge(seal, new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI).setPosition(0, 0, s * (a + 0.035)));
  return g;
}

// the Main Gate's name wall: dark polished panel with the name in raised brass block letters
// (a wall too short for the name carries the institute's seal instead)
const NAME_LINES = ['INDIAN INSTITUTE', 'OF SCIENCE'], NAME_MIN_PX = 0.065;
const namePx = (len) => (len - 1.1 - 0.4) / Math.max(...NAME_LINES.map(textWidth));
function nameWallWithText(C, len, px = Math.min(0.085, namePx(len))) {
  const g = A.nameWall(C, len), t = A.NAME_WALL.t / 2, [p0, p1] = A.NAME_WALL.panelY;
  const x = len / 2 - 0.55, z = t + 0.004, mid = (p0 + p1) / 2;
  if (namePx(len) < NAME_MIN_PX || !(px > 0)) {
    g.merge(A.sealPlate(C, 0, mid, Math.min(0.52, (p1 - p0) / 2 - 0.1)), new THREE.Matrix4().makeTranslation(0, 0, t + 0.04));
    return g;
  }
  g.box(-x, x, p0, p1, t, z + 0.02, C.panel, 'k');
  const lines = NAME_LINES, gap = 5 * px * 1.55;
  lines.forEach((s, i) => addText(g, s, { cx: 0, cy: mid + (i ? -gap / 2 : gap / 2), z0: z + 0.02, px, depth: 0.03, col: C.letter }));
  return g;
}

// a department's name board: the acronym in block letters when it has one, else a painted line
function boardFor(C, tpl, b, memo) {
  const title = (b.title || '').trim();
  return memo('board|' + (title || '~' + Math.min(9, Math.round((b.name || '').length / 6))), () => {
    const g = new Geo(); g.merge(tpl);
    const { w, h, y, t } = A.BOARD, cy = y + h / 2;
    for (const s of [1, -1]) {
      g.inFrame(new THREE.Matrix4().makeRotationY(s > 0 ? 0 : Math.PI), (k) => {
        k.box(-w / 2 + 0.05, w / 2 - 0.05, y + 0.05, y + h - 0.05, t / 2, t / 2 + 0.012, C.board, 'k');
        if (title && textWidth(title) * 0.05 <= w - 0.3) {
          const px = Math.min(0.1, (w - 0.36) / textWidth(title));
          addText(k, title, { cy: cy + 0.12, z0: t / 2 + 0.012, px, depth: 0.014, col: C.boardText });
          k.box(-w / 2 + 0.3, w / 2 - 0.3, y + 0.17, y + 0.22, t / 2 + 0.012, t / 2 + 0.024, C.boardText, 'k');
        } else {                                               // no short name: two painted lines
          const n = Math.max(3, Math.min(9, Math.round((b.name || '').length / 6))), lw = Math.min(w - 0.4, 0.26 * n);
          k.box(-lw / 2, lw / 2, cy + 0.08, cy + 0.2, t / 2 + 0.012, t / 2 + 0.024, C.boardText, 'k');
          k.box(-lw * 0.36, lw * 0.36, cy - 0.2, cy - 0.12, t / 2 + 0.012, t / 2 + 0.024, C.boardText, 'k');
        }
      });
    }
    return g;
  });
}

// the tricolour: a strip grid waved in the vertex shader (aWave = 0 at the hoist .. 1 at the fly)
function buildFlags(poles, C, ctx) {
  const pos = [], nor = [], col = [], wave = [], idx = [];
  for (const p of poles) {
    const f = A.flagCloth(C, { nx: 10 }), base = pos.length / 3;
    const ca = Math.cos(WIND), sa = Math.sin(WIND), y0 = A.FLAG.y;
    for (let i = 0; i < f.pos.length; i += 3) {
      const lx = f.pos[i] + 0.07, ly = f.pos[i + 1], lz = f.pos[i + 2];
      // local +X flies along WIND (campus), local Z is the cloth normal
      const x = p.x + ca * lx + sa * lz, y = p.y + sa * lx - ca * lz;
      pos.push(x, y0 + ly, -y);
      nor.push(sa, 0, ca);
    }
    for (let i = 0; i < f.col.length; i++) col.push(f.col[i]);
    for (const w of f.wave) wave.push(w);
    for (const i of f.idx) idx.push(base + i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aWave', new THREE.Float32BufferAttribute(wave, 1));
  g.setIndex(idx); g.computeBoundingSphere();
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, gradientMap: ctx.gradientMap || null });
  const uTime = ctx.uniforms?.uTime || { value: 0 };
  const dir = `vec3(${Math.cos(WIND).toFixed(4)}, 0.0, ${(-Math.sin(WIND)).toFixed(4)})`;     // along the cloth, three.js axes
  const nrm = `vec3(${Math.sin(WIND).toFixed(4)}, 0.0, ${Math.cos(WIND).toFixed(4)})`;
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'uniform float uTime;\nattribute float aWave;\n' + sh.vertexShader
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
        float fwPh = uTime * 4.6 - aWave * 7.0 + position.y * 0.9;
        float fwK = aWave * (0.5 + 0.5 * aWave);
        objectNormal = normalize(${nrm} - ${dir} * cos(fwPh) * fwK * 1.1);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        transformed += ${nrm} * (sin(fwPh) * 0.17 + sin(fwPh * 0.47 + 1.7) * 0.08) * fwK;
        transformed -= ${dir} * (1.0 - cos(fwPh)) * 0.04 * fwK;
        transformed.y -= aWave * aWave * 0.1;`);
  };
  m.customProgramCacheKey = () => 'props-flag';
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'props-flag'; mesh.userData.shadow = false; mesh.frustumCulled = false;
  return mesh;
}
