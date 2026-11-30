// The forest campus (owner: nature): instanced trees, shrubs, flower beds, water,
// fountains, birds and falling petals. Geometry and the foliage material are in
// nature/geom.js, placement rules in nature/place.js, the animated extras in nature/extras.js.
//
// Trees are painted, not faceted: a crown is a handful of round lobes that face the camera,
// shaded as one soft volume with a lit side, a half tone and a shade side (geom.js). Each
// species has its own silhouette, greens and flowers: rain-tree umbrellas, flame-orange
// gulmohars, airy jacarandas, pink tabebuias, narrow columns, spires, eucalyptus, casuarina,
// the almond's tiers, and three kinds of palm. Which of them a campus gets is decided by rule
// (nature/species.js: climate, road names, OSM tree tags, the pack's style.json).
//
// Draw calls: up to three InstancedMeshes per model (near: full lobes, far: a few big ones,
// tiny: one or two on a stick), the woods outside the wall included. Each tree is put in one
// of them by its size on screen, or left out when it is out of view (see lodSet below), so a
// close-up draws only what it sees. Quality (TIERS): trees are ordered "important first, then
// shuffled", so a tier is a prefix of that order. high: every tree, petals; medium: about 60%,
// the simpler models a little sooner, no petals; low: mapped trees, palms and avenues (every
// other tree on the unnamed ones) and 10% of the rest, the woods' trees grown to keep their
// canopy, round mid models up close and tiny ones beyond, no near models, hedges and flower
// beds only near the camera, no birds. The group follows ctx.quality ('low'|'medium'|'high')
// live; it also exposes group.userData.setQuality(q), group.userData.stats and
// group.userData.drawn(), and publishes the placed trees as ctx.natureTrees.
import * as THREE from 'three';
import { makeGeometries, foliageMaterial, mulberry32 } from './nature/geom.js';
import { placeNature, SPECIES } from './nature/place.js';
import { treeRules } from './nature/species.js';
import { pack } from '../pack.js';
import { TIERS as DETAIL } from './tier.js';
import { buildWater, buildFountains, buildBirds, buildPetals } from './nature/extras.js';
import { buildCanopy } from './nature/canopy.js';

// What each quality tier draws (CONTRACT.md: simple, clean, fast). keep: where the tree order
// (u, below) is cut; k1, k2: a tree whose bounding radius is under k × its distance drops from
// the near model to the far one (k1), and from the far one to the tiny one (k2); mid: the far
// mesh draws the rounder mid model (low never uses the near one); shrubKeep: the same cut for
// shrubs (low keeps hedges and bed cores), shrubs: how far away they are drawn (m);
// shadowKeep: how much of the shadow box keeps its out-of-view trees, caster: the level they
// are drawn at (1 far, 2 tiny); grow: woods are thinned, so their trees grow to keep the canopy.
const TIERS = {
  low: { keep: -1.33, k1: Infinity, k2: 0.03, mid: true, shrubKeep: 0, shrubs: 180, birds: false, petals: false, shadowKeep: 0, caster: 2, grow: 1.3 },   // no shadow map: nothing out of view is drawn
  medium: { keep: 0.47, k1: 0.016, k2: 0.009, mid: false, shrubKeep: 0.6, shrubs: 300, birds: true, petals: false, shadowKeep: 1.7, caster: 1, grow: 1.1 },
  high: { keep: Infinity, k1: 0.015, k2: 0.0075, mid: false, shrubKeep: Infinity, shrubs: 420, birds: true, petals: true, shadowKeep: 1.7, caster: 1, grow: 1 },
};
const tierOf = (q) => (TIERS[q] ? q : 'high');
// The tiers' triangle budgets (CONTRACT.md) were measured with about 15,000 trees. A bigger or
// leafier campus keeps to them by drawing a share of its unranked trees, evenly thinned, not
// by spending more: TREE_BUDGET / the number placed (set per build, 1 for a campus under it).
const TREE_BUDGET = 16000;
let budgetShare = 1;
// per model: wind (tip travel in model units, grows with height²), bark colour, double-sided fronds
const MODEL = {
  rain: { sway: 0.022, bark: 'dark' }, gulmohar: { sway: 0.028, bark: 'bark' }, dome: { sway: 0.03, bark: 'bark' },
  oval: { sway: 0.04, bark: 'grey' }, airy: { sway: 0.05, bark: 'bark' }, column: { sway: 0.07, bark: 'dark' },
  silveroak: { sway: 0.12, bark: 'grey' }, eucalyptus: { sway: 0.14, bark: 'pale' }, casuarina: { sway: 0.15, bark: 'grey' },
  tiered: { sway: 0.035, bark: 'grey' }, coconut: { sway: 0.16, bark: 'palm', double: true }, royal: { sway: 0.12, bark: 'royal', double: true },
  tala: { sway: 0.09, bark: 'dark', double: true },
};

let geoCache = null;
const geometries = () => (geoCache ||= makeGeometries());
// scratch: the colour callbacks write here, lodSet reads
const leafC = new THREE.Color(), accC = new THREE.Color();
let accW = 0;

// colours: one set of greens per species, its flowers, the sunlit tint, bark (palette.natureRefiner)
function colourKit(palette) {
  const NR = palette.natureRefiner || {}, T = palette.tree || {};
  const C = (c) => new THREE.Color(c);
  const fallback = (T.leaf || ['#6fa56c', '#86b978', '#5e9872']).map(C);
  const leaf = {};
  for (const [k, v] of Object.entries(NR.leaf || {})) leaf[k] = v.map(C);
  const flowers = T.flower || ['#e9a0b8', '#f2c14e', '#d9534f', '#b27fd6'];
  const bloom = (k) => C(NR.bloom?.[k] || T[k] || flowers[0]);
  const bark = (k) => C(NR.bark?.[k] || T.trunk || '#7a5a43');
  return {
    leaf: (k) => leaf[k] || fallback, bloom, bark,
    sunlit: C(NR.sunlit || T.leafLight || '#b9d996'), deep: C(NR.deep || T.leafDark || '#3f7a5c'),
    silver: C(NR.bloom?.silver || '#c3d0bb'), paper: C(palette.paper || '#f3ead8'), white: C(palette.sky?.cloud || '#fffaf0'),
  };
}

export function buildNature(data, ctx) {
  const group = new THREE.Group(); group.name = 'nature';
  const palette = ctx.palette;
  const K = colourKit(palette);
  const shared = { uTime: ctx.uniforms?.uTime || { value: 0 } };

  // the forest: placed by the worker main.js started when the data arrived (ctx.naturePlaced),
  // else here; the same canonical forest either way (place.js apronIds())
  const rules = treeRules(data);
  const placed = ctx.naturePlaced?.trees ? ctx.naturePlaced : placeNature(data);
  ctx.naturePlaced = null;
  ctx.natureTrees = placed.trees;          // published for props.js (keeps lamps out from under crowns)
  const G = geometries();
  const grad = ctx.gradientMap || null;
  const mats = {};
  const matFor = (model) => (mats[model] ||= foliageMaterial(shared, {
    height: G.near[model].userData.height, crownY: G.near[model].userData.crownY, sway: MODEL[model].sway,
    trunk: '#' + K.bark(MODEL[model].bark).getHexString(), doubleSide: !!MODEL[model].double, gradientMap: grad,
  }));
  // palms seen from afar (far, mid and tiny models): their trunks 30% of the way to paper, so a
  // row of them is not a fence of dark posts (same shader, so no new program)
  const PALMS = new Set(['coconut', 'royal', 'tala']), farMats = {};
  const farMatFor = (model) => !PALMS.has(model) ? null : (farMats[model] ||= foliageMaterial(shared, {
    height: G.near[model].userData.height, crownY: G.near[model].userData.crownY, sway: MODEL[model].sway,
    trunk: '#' + K.bark(MODEL[model].bark).clone().lerp(K.paper, 0.3).getHexString(), doubleSide: !!MODEL[model].double, gradientMap: grad,
  }));
  const shrubMat = foliageMaterial(shared, { height: 1.2, crownY: G.shrub.userData.crownY, sway: 0.012, rim: 0.12, receive: true, gradientMap: grad });

  // --- colours ------------------------------------------------------------------------
  function treeColours(t) {
    const S = SPECIES[t.sp];
    const set = K.leaf(S.leaf);
    leafC.copy(set[Math.floor(t.tint * set.length) % set.length]);
    leafC.multiplyScalar(0.93 + 0.14 * ((t.tint * 7.31) % 1));            // every crown a little different
    if (t.src === 'wood') leafC.lerp(K.deep, 0.1 + 0.12 * t.tint2);
    accC.copy(leafC).lerp(K.sunlit, 0.4); accW = 0;
    if (S.leaf === 'silveroak') accC.copy(leafC).lerp(K.silver, 0.55);
    if (S.bloom && t.tint2 < S.inBloom) {                                 // not every tree is in flower at once
      accC.copy(K.bloom(S.bloom)); accW = 0.55 + 0.45 * ((t.tint * 13.7) % 1);
    }
    if (t.src === 'context') { const f = 0.1 + (t.fade || 0) * 0.75; leafC.lerp(K.paper, f); accC.lerp(K.paper, f); }
  }

  // --- the order every tier cuts from (u): mapped trees, palms and named avenues first, then
  // 15% of the rest (low stops two thirds in, at 10%), then every other tree of the unnamed avenues, then the
  // rest, shuffled (medium stops about half way), so each cut is an even thinning
  const trees = placed.trees;
  budgetShare = Math.min(1, TREE_BUDGET / Math.max(1, trees.length));
  const rand = mulberry32(606);
  for (const t of trees) {
    const r = rand();
    t.u = t.pri ? (t.alt ? -1 + r : -3 + r) : r < 0.15 ? -2 + r / 0.15 : (r - 0.15) / 0.85;
  }
  const byModel = new Map();
  for (const t of trees) {
    const model = SPECIES[t.sp].model;
    let l = byModel.get(model); if (!l) byModel.set(model, (l = []));
    l.push(t);
  }
  const sets = [];
  for (const [model, list] of byModel) {
    sets.push(lodSet(group, 'trees-' + model, list, 'keep', [G.near[model], G.far[model], G.mid[model], G.tiny[model]], matFor(model), (t) => [t.r, t.r * t.h], treeColours, (t) => t.src === 'context', farMatFor(model)));
  }

  // --- shrubs, hedges, flower beds -----------------------------------------------------
  const shrubCols = (palette.shrub || ['#7fae6a', '#93bf73', '#6a9c5e']).map((c) => new THREE.Color(c));
  const hedgeCol = new THREE.Color(palette.hedge || shrubCols[0]);
  const beds = pack.style?.trees?.beds;                        // flower-bed colours: bloom keys
  const bedCols = (Array.isArray(beds) && beds.length ? beds : ['tabebuia', 'copperpod', 'gulmohar', 'jacaranda']).map(K.bloom).concat([K.white]);
  function shrubColours(s) {
    if (s.kind === 'flower') {
      const f = bedCols[s.tint % bedCols.length];
      leafC.copy(shrubCols[1]).lerp(f, 0.25); accC.copy(f).lerp(K.white, 0.1); accW = 1;
    } else if (s.kind === 'hedge') {
      leafC.copy(hedgeCol).lerp(K.deep, 0.22 + 0.2 * s.tint); accC.copy(leafC).lerp(K.sunlit, 0.35); accW = 0;
    } else {
      leafC.copy(shrubCols[Math.floor(s.tint * shrubCols.length) % shrubCols.length]).lerp(K.deep, 0.25 * ((s.tint * 5.7) % 1));
      accC.copy(leafC).lerp(K.sunlit, 0.4); accW = 0;
    }
  }
  const shrubs = placed.shrubs;
  for (const s of shrubs) { s.u = s.pri ? -1 : rand(); s.rot = rand() * 6.283; }   // hedges and bed cores first
  const shrubSet = shrubs.length ? lodSet(group, 'shrubs', shrubs, 'shrubKeep', [G.shrub], shrubMat, (s) => [s.r, s.r * s.h * 0.95], shrubColours, null) : null;
  if (shrubSet) shrubSet.near.userData.shadow = 'receive';      // too small to matter in the shadow map

  // --- water and fountains ---------------------------------------------------------------
  const waterAreas = [...(data.areas || []), ...(data.context?.areas || [])].filter((a) => a.kind === 'water' || a.kind === 'fountain');
  const water = buildWater(waterAreas, ctx, shared, { y: 0.26 });
  water.traverse((o) => { o.userData.shadow = 'receive'; });
  group.add(water);
  const fountains = buildFountains((data.areas || []).filter((a) => a.kind === 'fountain'), ctx, shared);
  fountains.traverse((o) => { if (o.name === 'fountain-jet') o.userData.shadow = false; });
  group.add(fountains);

  // --- birds: a few kites wheeling high over the heart of the campus and the woods, egrets over water
  const flocks = [];
  const areaOf = (r) => { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a / 2); };
  const mid = (r) => { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; };
  const woods = (data.areas || []).filter((a) => a.kind === 'wood').sort((a, b) => areaOf(b.ring) - areaOf(a.ring));
  const main = (data.buildings || []).find((b) => b.id === pack.config?.hero);
  const mc = main ? main.centroid : [0, 0];
  // (low enough that a view from near the ground sees them against the sky, not the canopy)
  flocks.push({ x: mc[0] - 40, y: mc[1] - 120, radius: 150, height: 85, n: 3, size: 1.25, speed: 8, flap: 0.12 });   // black kites
  if (woods[0]) { const c = mid(woods[0].ring); flocks.push({ x: c[0], y: c[1], radius: 160, height: 78, n: 3, size: 1.2, speed: 8, flap: 0.14 }); }
  if (woods[1]) { const c = mid(woods[1].ring); flocks.push({ x: c[0], y: c[1], radius: 120, height: 66, n: 2, size: 1.15, speed: 7, flap: 0.16 }); }
  const ponds = waterAreas.filter((a) => a.kind === 'water' && !/pool/i.test(a.name || '')).sort((a, b) => areaOf(b.ring) - areaOf(a.ring));
  ponds.slice(0, 2).forEach((p, i) => {                                                                          // egrets
    const c = mid(p.ring), r = Math.min(140, Math.max(24, Math.sqrt(areaOf(p.ring)) * 0.5));
    flocks.push({ x: c[0], y: c[1], radius: r, height: 22 + r * 0.12, n: i ? 2 : 3, size: 0.95, speed: 6, flap: 0.7, white: true });
  });
  const birds = buildBirds(flocks, ctx, shared);
  birds.userData.shadow = false;
  group.add(birds);

  // --- falling petals under trees in bloom (high quality only) -------------------------------
  const bloomers = trees.filter((t) => { const S = SPECIES[t.sp]; return S.bloom && S.petals !== false && t.tint2 < S.inBloom && t.src !== 'context' && t.src !== 'wood'; });
  const petalSrc = bloomers.filter((t, i) => t.pri || i % 3 === 0).slice(0, 320)
    .map((t) => ({ x: t.x, y: t.y, r: t.r, top: t.r * t.h * (G.near[SPECIES[t.sp].model].userData.crownY + 0.3), color: K.bloom(SPECIES[t.sp].bloom), n: 4 }));
  let petals = null;
  if (petalSrc.length) { petals = buildPetals(petalSrc, ctx, shared); petals.userData.shadow = false; group.add(petals); }

  // --- low tier: no shadow map there, so every tree it keeps gets a soft round shade on the
  //     grass instead, a little away from the sun: one quad per tree (2 triangles), its soft
  //     round edge painted in the fragment shader, multiplied onto the ground like ground.js's
  //     contact shade. Hidden on the other tiers, which have real shadows.
  const blobs = (() => {
    const list = trees.filter((t) => t.u < TIERS.low.keep && t.src !== 'context');
    if (!list.length) return null;
    const n = list.length, halfW = {};
    for (const m of Object.keys(G.far)) { const g = G.far[m]; if (!g.boundingBox) g.computeBoundingBox(); halfW[m] = (g.boundingBox.max.x - g.boundingBox.min.x) / 2; }
    const tint = new THREE.Color(palette.lookRefiner?.contactShade || palette.light?.shadowTint || '#8f93ad');
    const shade = new THREE.Color(1, 1, 1).lerp(tint, 0.85);
    const sd = ctx.sunDir, sl = sd ? Math.hypot(sd.x, sd.z) || 1 : 1, ux = sd ? -sd.x / sl : 0.4, uy = sd ? sd.z / sl : 0.6;   // away from the sun, campus x / y
    const ib = new Float32Array(n * 3);
    list.forEach((t, i) => {
      const r = Math.max(1.2, (halfW[SPECIES[t.sp].model] || 1) * t.r * 0.95);
      ib[i * 3] = t.x + ux * r * 0.3; ib[i * 3 + 1] = -(t.y + uy * r * 0.3); ib[i * 3 + 2] = r;
    });
    const g = new THREE.InstancedBufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), 3));
    g.setIndex([0, 2, 1, 0, 3, 2]);                                   // faces up
    g.setAttribute('iBlob', new THREE.InstancedBufferAttribute(ib, 3));
    g.instanceCount = n;
    const mat = new THREE.ShaderMaterial({
      uniforms: { uShade: { value: shade } },
      vertexShader: `attribute vec3 iBlob; varying vec2 vUv;
        void main() { vUv = position.xz; gl_Position = projectionMatrix * viewMatrix * vec4(iBlob.x + position.x * iBlob.z, 0.27, iBlob.y + position.z * iBlob.z * 0.9, 1.0); }`,
      fragmentShader: `uniform vec3 uShade; varying vec2 vUv;
        void main() { float a = 1.0 - smoothstep(0.15, 1.0, length(vUv)); gl_FragColor = vec4(mix(vec3(1.0), uShade, a), 1.0);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, fog: false,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
    });
    const m = new THREE.Mesh(g, mat);
    m.name = 'trees-shade'; m.renderOrder = -70; m.userData.shadow = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false;
    group.add(m);
    return m;
  })();

  // full cost, before any tier swaps a model (for checks)
  const all = shrubSet ? [...sets, shrubSet] : sets;
  const trisOf = (m) => (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
  let tris = 0, meshes = 0;
  for (const st of all) for (const m of [st.near, st.far]) if (m) { meshes++; tris += trisOf(m) * st.n; }

  // --- quality, level of detail, clock ------------------------------------------------------
  // Which tree gets which model is decided per tree, on the CPU, whenever the camera has moved
  // or turned enough (never while it is still): big on screen → the full model; smaller → the
  // far one; smaller still → the tiny one; out of view → not drawn, unless it stands near the
  // view target, where it may cast a shadow into view (scene.js caches the shadow map and
  // re-renders it only when the target moves, so the casters there must not depend on which
  // way the camera looks). While the camera moves, at most every third frame, with the view
  // tested about 15% wider, so trees coming into view are there before the next refill.
  let applied = tierOf(ctx.quality);
  const cam = ctx.camera, tgt = ctx.controls?.target || new THREE.Vector3();
  const pv = new THREE.Matrix4(), fr = new THREE.Frustum(), planes = new Float32Array(24);
  const lastPos = new THREE.Vector3(NaN, 0, 0), lastDir = new THREE.Vector3(), dir = new THREE.Vector3();
  const view = { cx: 0, cy: 0, cz: 0, tx: 0, tz: 0, planes, k1: 0, k2: 0, keep2: 0, drop2: Infinity, caster: 1, plainTiny: false };
  let lastProj = NaN, lastQ = '', since = 3;
  function refresh(force = false) {
    const T = TIERS[applied];
    const lv0 = T.k1 === Infinity ? 1 : 0;              // the first level this tier uses
    if (!cam) {                                           // no camera to follow: draw the tier's trees whole
      for (const st of sets) fillSet(st, st.lim[applied], null, lv0);
      if (shrubSet) fillSet(shrubSet, shrubSet.lim[applied], null, 0);
      return;
    }
    cam.updateMatrixWorld();
    cam.getWorldDirection(dir);
    const e = cam.projectionMatrix.elements, proj = e[0] + e[5] * 3 + e[8] * 7 + e[9] * 11;
    const dist = Math.max(1, cam.position.distanceTo(tgt));
    if (!force && applied === lastQ && proj === lastProj && cam.position.distanceTo(lastPos) < 0.025 * dist + 0.5 && dir.dot(lastDir) > 0.99966) return;
    if (!force && ++since < 3) return;                   // moving: every third frame (the view is tested wider)
    since = 0;
    lastPos.copy(cam.position); lastDir.copy(dir); lastProj = proj; lastQ = applied;
    fr.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (let i = 0; i < 6; i++) { const p = fr.planes[i]; planes[i * 4] = p.normal.x; planes[i * 4 + 1] = p.normal.y; planes[i * 4 + 2] = p.normal.z; planes[i * 4 + 3] = p.constant; }
    const half = Math.min(1500, Math.max(170, dist * 0.62 * 1.3));            // ≥ the shadow box scene.js fits
    view.cx = cam.position.x; view.cy = cam.position.y; view.cz = cam.position.z; view.tx = tgt.x; view.tz = tgt.z;
    view.k1 = T.k1 * T.k1; view.k2 = T.k2 * T.k2; view.keep2 = (T.shadowKeep * half + 40) ** 2; view.drop2 = Infinity; view.caster = T.caster;
    view.plainTiny = applied === 'low';
    for (const st of sets) fillSet(st, st.lim[applied], view, lv0);
    if (shrubSet) { view.drop2 = T.shrubs * T.shrubs; view.keep2 = 0; fillSet(shrubSet, shrubSet.lim[applied], view, 0); }
  }
  // low: a soft canopy over the woods (nature/canopy.js), from above only (close in, the mounds
  // would read as hills); built the first time the tier is low
  let canopy = null;
  const canopyOn = () => applied === 'low' && (!cam || cam.position.y > 110);
  function setQuality(q) {
    applied = tierOf(q);
    const T = TIERS[applied];
    if (applied === 'low' && !canopy) {
      // in the greens of the three commonest trees of the woods
      const top = [...rules.wood].sort((a, b) => b[1] - a[1]).slice(0, 3).map((e) => SPECIES[e[0]].leaf);
      const greens = top.flatMap((k) => K.leaf(k));
      canopy = buildCanopy(THREE, data, { greens, deep: K.deep, sunlit: K.sunlit, material: ctx.material ? ctx.material(null, { vertexColors: true }) : new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad }) });
      if (canopy) group.add(canopy);
    }
    if (canopy) canopy.visible = canopyOn();
    for (const st of sets) { st.useMid(T.mid); st.grow = T.grow; }
    birds.visible = T.birds;
    if (petals) petals.visible = T.petals;
    if (blobs) blobs.visible = applied === 'low';
    refresh(true);
  }
  // the clock is scene.js's uTime; without one, keep our own (birds are never culled)
  const t0 = performance.now();
  const ownClock = !ctx.uniforms?.uTime;
  const tick = () => { if (ownClock) shared.uTime.value = (performance.now() - t0) / 1000; };
  birds.onBeforeRender = tick;
  setQuality(applied);
  if (ctx.onFrame && cam) ctx.onFrame(() => {
    tick();
    const q = tierOf(ctx.quality);
    if (q !== applied) setQuality(q); else refresh();
    if (canopy) { const on = canopyOn(); if (canopy.visible !== on) canopy.visible = on; }
  });

  group.userData.setQuality = setQuality;
  group.userData.stats = { ...placed.stats, trees: trees.length, shrubs: shrubs.length, meshes, triangles: Math.round(tris) };
  // what is drawn right now (for checks): trees per level, shrubs, triangles
  group.userData.drawn = () => {
    const out = { near: 0, far: 0, tiny: 0, shrubs: shrubSet ? shrubSet.near.count : 0, calls: 0, tris: 0 };
    for (const st of all) for (const m of [st.near, st.far, st.tiny]) if (m && m.visible) {
      if (st !== shrubSet) out[m === st.near ? 'near' : m === st.far ? 'far' : 'tiny'] += m.count;
      out.calls++; out.tris += trisOf(m) * m.count;
    }
    out.tris = Math.round(out.tris);
    return out;
  };
  return group;
}

// --- per-tree level of detail -----------------------------------------------------------------
// One set per model: the instances' matrices, colours and accents kept on the CPU, and up to
// three InstancedMeshes (near, far, tiny) whose buffers are refilled in place with the trees
// to draw, so nothing is allocated after the build and only the used part of each buffer is
// uploaded. geos: [near, far, mid, tiny], all but near optional (mid: what the far mesh draws
// on the low tier)
function lodSet(group, name, list, cutKey, [nearGeo, farGeo, midGeo, tinyGeo], material, scaleOf, colours, farOnlyOf, farMaterial = null) {
  list.sort((a, b) => a.u - b.u);
  const n = list.length;
  const src = new Float32Array(n * 16), col = new Float32Array(n * 3), acc = new Float32Array(n * 4);
  const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n), rad = new Float32Array(n);
  const farOnly = new Uint8Array(n), wood = new Uint8Array(n), named = new Uint8Array(n);
  const bs = nearGeo.boundingSphere;
  let allFar = true;
  for (let i = 0; i < n; i++) {
    const t = list[i];
    const [sx, sy] = scaleOf(t);
    const c = Math.cos(t.rot), s = Math.sin(t.rot), o = i * 16;
    src[o] = sx * c; src[o + 1] = 0; src[o + 2] = -sx * s; src[o + 3] = 0;
    src[o + 4] = 0; src[o + 5] = sy; src[o + 6] = 0; src[o + 7] = 0;
    src[o + 8] = sx * s; src[o + 9] = 0; src[o + 10] = sx * c; src[o + 11] = 0;
    src[o + 12] = t.x; src[o + 13] = 0; src[o + 14] = -t.y; src[o + 15] = 1;
    colours(t);
    col[i * 3] = leafC.r; col[i * 3 + 1] = leafC.g; col[i * 3 + 2] = leafC.b;
    acc[i * 4] = accC.r; acc[i * 4 + 1] = accC.g; acc[i * 4 + 2] = accC.b; acc[i * 4 + 3] = accW;
    px[i] = t.x; py[i] = bs.center.y * sy; pz[i] = -t.y; rad[i] = bs.radius * Math.max(sx, sy);
    wood[i] = t.src === 'wood' || t.src === 'context' ? 1 : 0;   // grows on thinned tiers (TIERS.grow)
    farOnly[i] = farOnlyOf && farOnlyOf(t) ? 1 : 0;
    named[i] = typeof t.sp === 'string' && t.sp.endsWith('Avenue') ? 1 : 0;   // a named flowering avenue (place.js)
    if (!farOnly[i]) allFar = false;
  }
  const lim = {};                                    // how many of the ordered items each tier draws
  // (the pack's detail block may thin the unranked trees of a tier further: tier.js `trees`)
  for (const [tier, T] of Object.entries(TIERS)) {
    const share = cutKey === 'keep' ? (DETAIL[tier]?.trees ?? 1) * budgetShare : 1;
    const cut = share >= 1 ? T[cutKey] : T[cutKey] > 0 ? Math.min(T[cutKey], 1) * share : T[cutKey] - (1 - share);
    let k = 0; while (k < n && list[k].u < cut) k++; lim[tier] = k;
  }
  const mk = (geo, suffix, mat = material) => {
    const m = new THREE.InstancedMesh(geo.clone(), mat, n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    m.geometry.setAttribute('iAccent', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage));
    m.customDepthMaterial = mat.userData.depth;
    m.frustumCulled = false;                  // culled per tree instead
    m.count = 0; m.visible = false; m.name = name + suffix;
    group.add(m);
    return m;
  };
  const near = !farGeo || !allFar ? mk(nearGeo, '') : null, far = farGeo ? mk(farGeo, '|far', farMaterial || material) : null;
  const tiny = tinyGeo ? mk(tinyGeo, '|tiny', farMaterial || material) : null;
  // the mid model shares the far mesh's instance buffers (and its accent attribute)
  let midG = null;
  if (far && midGeo) { midG = midGeo.clone(); midG.setAttribute('iAccent', far.geometry.getAttribute('iAccent')); }
  const farG = far && far.geometry;
  return {
    n, lim, src, col, acc, px, py, pz, rad, farOnly, wood, named, grow: 1, near, far, tiny,
    useMid: (on) => { if (midG) far.geometry = on ? midG : farG; },
  };
}
function put(mesh, j, st, i) {
  const m = mesh.instanceMatrix.array, c = mesh.instanceColor.array, a = mesh.geometry.attributes.iAccent.array;
  const so = i * 16, d = j * 16;
  for (let k = 0; k < 16; k++) m[d + k] = st.src[so + k];
  if (st.grow !== 1 && st.wood[i]) for (let k = 0; k < 11; k++) if ((k & 3) !== 3) m[d + k] *= st.grow;
  c[j * 3] = st.col[i * 3]; c[j * 3 + 1] = st.col[i * 3 + 1]; c[j * 3 + 2] = st.col[i * 3 + 2];
  a[j * 4] = st.acc[i * 4]; a[j * 4 + 1] = st.acc[i * 4 + 1]; a[j * 4 + 2] = st.acc[i * 4 + 2]; a[j * 4 + 3] = st.acc[i * 4 + 3];
}
function commit(mesh, count) {
  if (!mesh) return;
  mesh.count = count; mesh.visible = count > 0;
  if (!count) return;
  for (const at of [mesh.instanceMatrix, mesh.instanceColor, mesh.geometry.attributes.iAccent]) {
    at.clearUpdateRanges(); at.addUpdateRange(0, count * at.itemSize); at.needsUpdate = true;
  }
}
// lim: how many of the ordered trees to consider; lv0: the first level to use (0 near, 1 far).
// v: null (no camera: all of them, at lv0) or the view: camera and target position, frustum
// planes, k1 and k2 (squared: a tree whose bounding radius is under √k × its distance steps
// down a level), keep2 (out-of-view trees this close to the target still cast shadows, drawn
// at level `caster`), drop2 (not drawn beyond), plainTiny (tiny trees without their flowers,
// except on the named flowering avenues)
function fillSet(st, lim, v, lv0) {
  const near = st.near, far = st.far, tiny = st.tiny;
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < lim; i++) {
    let lv = near && !st.farOnly[i] && (lv0 === 0 || !far) ? 0 : far ? 1 : 2;
    if (v) {
      const x = st.px[i], y = st.py[i], z = st.pz[i], r = st.wood[i] ? st.rad[i] * st.grow : st.rad[i];
      const dx = x - v.cx, dy = y - v.cy, dz = z - v.cz, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > v.drop2) continue;
      const mg = -(r + 4 + 0.09 * Math.sqrt(d2)), P = v.planes;      // ~15% wider than the view
      let inView = true;
      for (let p = 0; p < 24; p += 4) if (P[p] * x + P[p + 1] * y + P[p + 2] * z + P[p + 3] < mg) { inView = false; break; }
      if (!inView) {
        const hx = x - v.tx, hz = z - v.tz;
        if (hx * hx + hz * hz > v.keep2) continue;
        lv = v.caster === 2 && tiny ? 2 : far ? 1 : lv;   // only casting a shadow: a cheap model will do
      } else {                                     // smaller on screen, simpler model
        const q = r * r;
        if (lv === 0 && far && q < v.k1 * d2) lv = 1;
        if (lv === 1 && tiny && q < v.k2 * d2) lv = 2;
      }
    }
    if (lv === 0) put(near, a++, st, i); else if (lv === 1) put(far, b++, st, i);
    else if (tiny) {
      put(tiny, c, st, i);
      if (v && v.plainTiny && st.acc[i * 4 + 3] > 0 && !st.named[i]) {   // (in flower: its leaf colour instead, but on an avenue named after its flowers)
        const A = tiny.geometry.attributes.iAccent.array, o = c * 4;
        A[o] = st.col[i * 3]; A[o + 1] = st.col[i * 3 + 1]; A[o + 2] = st.col[i * 3 + 2]; A[o + 3] = 0;
      }
      c++;
    }
  }
  commit(near, a); commit(far, b); commit(tiny, c);
}

/**
 * Painted trees in the nature style, for other modules (for example the city's street trees):
 * one InstancedMesh, far-LOD lobes, with its shadow-pass material set.
 *   trees: [{ x, y, r, h = 1, rot = 0, colour: '#hex' | THREE.Color, accent?: same, bloom?: 0..1 }]
 *   model: 'rain' | 'gulmohar' | 'dome' | 'oval' | 'airy' | 'column' | 'silveroak' | 'eucalyptus' | 'casuarina' | 'tiered' | 'coconut' | 'royal' | 'tala'
 */
export function paintedTrees(ctx, trees, { model = 'dome', near = false } = {}) {
  const G = geometries(), K = colourKit(ctx.palette);
  const mat = foliageMaterial({ uTime: ctx.uniforms?.uTime || { value: 0 } }, {
    height: G.near[model].userData.height, crownY: G.near[model].userData.crownY, sway: MODEL[model]?.sway ?? 0.03,
    trunk: '#' + K.bark(MODEL[model]?.bark || 'bark').getHexString(), doubleSide: !!MODEL[model]?.double, gradientMap: ctx.gradientMap || null,
  });
  const geo = (near ? G.near[model] : G.far[model] || G.near[model]).clone();
  const mesh = new THREE.InstancedMesh(geo, mat, trees.length);
  const acc = new Float32Array(trees.length * 4), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const c = new THREE.Color(), a = new THREE.Color(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  trees.forEach((t, i) => {
    mesh.setMatrixAt(i, m4.compose(p.set(t.x, 0, -t.y), q.setFromAxisAngle(up, t.rot || 0), sc.set(t.r, t.r * (t.h ?? 1), t.r)));
    c.set(t.colour ?? '#6fa56c'); mesh.setColorAt(i, c);
    if (t.accent != null) a.set(t.accent); else a.copy(c).lerp(K.sunlit, 0.4);
    acc[i * 4] = a.r; acc[i * 4 + 1] = a.g; acc[i * 4 + 2] = a.b; acc[i * 4 + 3] = t.bloom || 0;
  });
  geo.setAttribute('iAccent', new THREE.InstancedBufferAttribute(acc, 4));
  mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  mesh.customDepthMaterial = mat.userData.depth;
  mesh.computeBoundingSphere(); mesh.name = 'painted-trees-' + model;
  return mesh;
}
