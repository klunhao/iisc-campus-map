// Campus life (owner: life): calm, small, animated.
//   walkers    on every footway, path and road; more of them round the hostels, messes and
//              canteens, the Main Building and the library (places.density). Some in pairs,
//              some stop for a while, some go in through a door and come out of another.
//   cyclists   on the roads, keeping left, leaning into the bends.
//   shuttles   the Transvahan e-rickshaws on their five route-board lines, stopping at the stops.
//   dogs       dozing on the lawns, now and then lifting a head.
//   groups     people chatting outside the canteens, visitors at the J.N. Tata statue, a guard
//              at each gate.
// Everything walks the road graph built from data.roads (life/graph.js) and is seeded, so the
// campus looks the same on every load. buildLife(data, ctx, { defer }) -> THREE.Group;
// group.userData.setDensity(0..1) scales how many are out; the detail tier scales it again
// (TIER_SHARE: none on 'low', 40% on 'medium', all on 'high'); with none out the group is hidden.
//
// Drawing: 4 instanced meshes (walker, cyclist, e-rickshaw, dog) with the world's toon shading
// (animation in the vertex shader, life/shaders.js) + 1 mesh of soft blob shadows = 5 draw
// calls. Each frame only the movers near the camera and in view are written (compacted) into
// preallocated instance buffers; from far away nothing is drawn at all, so the overview stays
// clean. Movers never cast into the cached shadow map (their blob shadows are multiplied on)
// but they do take the shade of buildings and trees.
//
// The build (graph, places, people, meshes: ~60 ms on a laptop) runs in five steps, each in its
// own task after a frame, starting right after the first frame; { defer: false } builds at once.
// userData: setDensity(0..1), getDensity(), stats() (out / drawn / build and frame ms),
// warm(seconds) runs the simulation ahead; graph, places, walkers, cyclists, shuttles, dogs,
// groups and showcase(x, y, angle) are there for dev/life.html.
import { buildGraph, mulberry32, WALK, CYCLE, STEPS, ROAD } from './life/graph.js';
import { findPlaces, makeSpace } from './life/places.js';
import { buildPalette } from './life/look.js';
import { walkerGeometry, cyclistGeometry, rickGeometry, dogGeometry } from './life/models.js';
import { lifeMaterial, instancedGeometry, blobMesh } from './life/shaders.js';
import { createMovers } from './life/movers.js';
import { createShuttles } from './life/shuttles.js';
import { placeDogs, placeGroups } from './life/still.js';

const MAX = { walkers: 540, cyclists: 72, dogs: 10 };
const TIER_SHARE = { low: 0, medium: 0.4, high: 1 };   // share kept per detail tier (ctx.quality)
// camera distance (m) over which each kind shrinks away: [start, gone]
const FADE = { walker: [300, 480], cyclist: [320, 520], rick: [700, 1000], dog: [220, 340] };
const Y0 = 0.26;                                    // feet: above ground.js's flat layers (<= 0.2)

export function buildLife(data, ctx, opts = {}) {
  const { THREE } = ctx;
  const group = new THREE.Group(); group.name = 'life';
  const ud = group.userData;
  let density = 1, sys = null, steps = null, started = false, scheduled = false, dtMin = 0, frameMs = 0;
  const stepMs = [];
  ud.setDensity = (v) => { density = Math.min(1, Math.max(0, Number(v) || 0)); };
  ud.getDensity = () => density;
  ud.stats = () => ({ ...(sys ? sys.stats() : { pending: true }), buildMs: stepMs, frameMs: +frameMs.toFixed(3) });
  ud.dtMin = () => dtMin;
  // the build is a few steps (graph, places, people, meshes); by default each runs in its own
  // task right after a frame, so the first frames are not held up and no single stall is long
  const step = () => {
    const t0 = performance.now();
    try {
      const r = steps.next();
      stepMs.push(Math.round(performance.now() - t0));
      if (!r.done) return false;
      sys = r.value; Object.assign(ud, sys.debug);
    } catch (err) { console.error('life module failed:', err); }
    steps = null; return true;
  };
  const build = (now) => {
    if (!started) { started = true; steps = createLife(data, ctx, group); }
    if (!steps) return;
    if (now) { while (!step()); return; }
    const next = () => { if (steps && !step()) requestAnimationFrame(() => setTimeout(next, 0)); };
    next();
  };
  ud.warm = (sec) => { build(true); sys?.warm(sec); };
  if (opts.defer === false) build(true);
  ctx.onFrame((dt, t) => {
    // by default the first frame is drawn without life; the build starts right after it
    if (!scheduled) { scheduled = true; if (!started) setTimeout(() => build(false), 30); }
    // the scene's timer can hand out a negative step (rAF time vs. its own clock): never run backwards
    if (!(dt > 0)) { dtMin = Math.min(dtMin, dt || 0); dt = 0; }
    if (!sys) return;
    const share = TIER_SHARE[ctx.quality] ?? 1;
    group.visible = share > 0 && density > 0;                       // nothing out: no draw calls, no work
    if (!group.visible) return;
    const t0 = performance.now();
    sys.frame(Math.min(dt, 0.1), t, density * share);
    frameMs += (performance.now() - t0 - frameMs) * 0.05;          // CPU time of life per frame (smoothed)
  });
  return group;
}

function* createLife(data, ctx, group) {
  const { THREE, palette } = ctx;
  const rand = mulberry32(20261127);
  // ---- graph, places --------------------------------------------------------------------
  const G1 = buildGraph(data);
  yield;
  const S = makeSpace(data, G1);
  const P = findPlaces(data, G1, S);
  yield;
  const stopList = Object.values(P.stops).filter(s => !s.off);
  const G = stopList.length ? buildGraph(data, { stops: stopList.map(s => ({ x: s.rx, y: s.ry, ri: s.ri })) }) : G1;
  stopList.forEach((s, i) => { s.node = G.stopNode?.[i] ?? -1; });
  const dens = new Float32Array(G.nNodes), doors = new Uint8Array(G.nNodes);
  for (let n = 0; n < G.nNodes; n++) {
    const x = G.nodeX[n], y = G.nodeY[n];
    dens[n] = P.density(x, y);
    doors[n] = S.building(x, y) || S.wallDist(x, y, 4) < 3.2 ? 1 : 0;
  }
  yield;
  const { C, colors, idx } = buildPalette(palette);
  const pickW = (list, w) => { let r = rand() * w.reduce((a, b) => a + b, 0); for (let i = 0; i < list.length; i++) { r -= w[i] || 0; if (r <= 0) return list[i]; } return list[0]; };
  const any = (list) => list[(rand() * list.length) | 0];

  // ---- camera: what is near and in view ---------------------------------------------------
  const cam = ctx.camera, frustum = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(), 3);
  let cX = 0, cY = 0, cZ = 0, camOk = false;
  const updateCam = () => {
    if (!cam) return;
    cam.updateMatrixWorld();
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    cX = cam.position.x; cY = cam.position.y; cZ = cam.position.z; camOk = true;
  };
  const dist2 = (X, Z) => (X - cX) * (X - cX) + (1 - cY) * (1 - cY) + (Z - cZ) * (Z - cZ);
  const inFrustum = (X, Z, r) => { sph.center.set(X, 1, Z); sph.radius = r; return frustum.intersectsSphere(sph); };
  const viewR2 = (FADE.walker[1] + 40) ** 2;
  // beyond these nobody of that kind is drawn: their simulation slows right down (movers.js)
  const farW = { x: 0, z: 0, h2: 0, r2: (FADE.walker[1] + 60) ** 2 }, farC = { x: 0, z: 0, h2: 0, r2: (FADE.cyclist[1] + 60) ** 2 };
  const inView = (x, y) => camOk && dist2(x, -y) < viewR2 && inFrustum(x, -y, 4);
  const fadeAt = (d2, f) => {
    if (d2 >= f[1] * f[1]) return 0;
    const d = Math.sqrt(d2); if (d <= f[0]) return 1;
    const t = (d - f[0]) / (f[1] - f[0]); return 1 - t * t * (3 - 2 * t);
  };

  // ---- people: what they wear ---------------------------------------------------------------
  const BIT = { bag: 1, kurta: 2, longHair: 4, sling: 8, dupatta: 16, cap: 32 };   // models.js FLAG k -> bit k-1
  // dupattas: any of the brighter accent colours, never the same as the kurta; they draw from
  // their own seeded stream, so adding them changed nothing else about who is where
  const tint = mulberry32(5150);
  const lum = (i) => { const n = parseInt(colors[i].slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const scarves = idx.accent.filter(i => lum(i) > 0.4);
  if (!scarves.length) scarves.push(...idx.accent);
  const scarfFor = (shirt) => {
    const k = (tint() * scarves.length) | 0;
    return scarves[k] !== shirt || scarves.length < 2 ? scarves[k] : scarves[(k + 1) % scarves.length];
  };
  function dress(o = {}) {
    const woman = o.woman ?? rand() < 0.38;
    const p = {
      skin: pickW(idx.skin, [0.24, 0.36, 0.28, 0.12]),
      hair: woman ? pickW(idx.hair, [0.45, 0.4, 0.15, 0]) : pickW(idx.hair, [0.42, 0.36, 0.12, 0.1]),
      shirt: any(idx.shirt), pants: pickW(idx.pants, [0.36, 0.16, 0.1, 0.16, 0.16, 0.06]),
      accent: any(idx.accent), flags: 0, size: woman ? 0.92 + rand() * 0.07 : 0.97 + rand() * 0.07,
    };
    if (woman) {
      if (rand() < 0.85) p.flags |= BIT.longHair;
      if (rand() < 0.5) { p.flags |= BIT.kurta; p.pants = pickW(idx.pants, [0.1, 0.15, 0.05, 0.15, 0.15, 0.4]); if (rand() < 0.4) p.flags |= BIT.dupatta; }
    }
    if (o.bags !== false) { const r = rand(); if (r < 0.42) p.flags |= BIT.bag; else if (r < 0.55) p.flags |= BIT.sling; }
    if (o.guard) { p.shirt = idx.guardShirt; p.pants = idx.guardPants; p.flags = BIT.cap; p.size = 0.98 + rand() * 0.05; }
    p.scarf = p.flags & BIT.dupatta ? scarfFor(p.shirt) : 0;
    return p;
  }

  // ---- walkers --------------------------------------------------------------------------------
  const walkers = createMovers(G, {
    max: MAX.walkers, mask: WALK, rand, dens, densPow: 1.5,
    classW: [0.55, 1.6, 1.0, 0.7], speed: [1.0, 1.45], accel: 2.2, straight: 0.55, turnBack: 0.03,
    // keep left: along the very edge of a road (cyclists and shuttles have the middle), anywhere
    // in the left half of a footway or path, each by their own liking
    side: (cls, w, pref) => (cls === ROAD ? w / 2 - 0.25 : cls === STEPS ? 0.25 + pref * 0.1 : Math.min(w / 2 - 0.3, 0.22 + pref * 0.28)),
    avoid: { gap: 1.5, look: 4.5, sep: 0.46 },
    uturnR: 0.3, pause: { p: 0.07, min: 2, max: 8 }, doors, enterP: 0.55, life: [70, 260], pairs: 0.22,
    size: () => 1, stride: 1.44, inView,
  });
  const wLook = new Float32Array(MAX.walkers * 8);
  for (let i = 0; i < MAX.walkers; i++) {
    const p = dress(); walkers.size[i] = p.size;
    wLook.set([p.skin, p.hair, p.shirt, p.pants, p.accent, p.scarf, p.flags, p.size], i * 8);
  }
  const wSeed = Float32Array.from({ length: MAX.walkers }, () => rand() * 0.98);

  // ---- cyclists --------------------------------------------------------------------------------
  const cyclists = createMovers(G, {
    max: MAX.cyclists, mask: CYCLE, rand, dens, densPow: 0.8,
    classW: [1, 0.05, 0, 0], speed: [3.2, 4.8], accel: 1.1, straight: 0.75, turnBack: 0,
    side: (cls, w, pref) => Math.max(0.6, w / 2 - 0.85 - pref * 0.2), cornerSlow: 1.5, lean: true, turnRate: 6,
    avoid: { gap: 3.4, look: 0, sep: 0.55 },
    uturnR: 1.4, pause: null, doors: null, life: [120, 400], pairs: 0, stride: 4.2, inView,
  });
  const cLook = new Float32Array(MAX.cyclists * 8);
  for (let i = 0; i < MAX.cyclists; i++) {
    const p = dress({ woman: rand() < 0.3 });
    cLook.set([p.skin, p.hair, p.shirt, p.pants, any(idx.bike), p.accent, p.flags & BIT.bag, p.size], i * 8);
  }

  // ---- shuttles ----------------------------------------------------------------------------------
  // shuttles drive a little left of the middle, leaving the edge to cyclists and walkers
  const shuttles = createShuttles(G, P.lines, { rand, lane: (w) => Math.min(1.3, Math.max(0.55, w / 2 - 1.55)), speed: 1, colourOf: (id) => idx.line?.[id] ?? 0 });

  // ---- dogs and groups ------------------------------------------------------------------------
  const dogs = placeDogs(P, S, rand, MAX.dogs);
  for (const d of dogs) { d.coat = pickW(idx.dog, [0.42, 0.22, 0.14, 0.14, 0.08]); d.patch = any(idx.dogPatch); }
  const groups = placeGroups(P, S, rand);
  for (const g of groups) { g.look = dress({ guard: g.guard, bags: !g.guard && rand() < 0.5 }); g.seed = rand() * 0.98; }
  // keep whole groups together when thinning: order by group, groups shuffled
  const gOrder = [...new Set(groups.map(g => g.group))].sort(() => rand() - 0.5);
  groups.sort((a, b) => gOrder.indexOf(a.group) - gOrder.indexOf(b.group));

  yield;
  // ---- meshes ---------------------------------------------------------------------------------
  const SHOW = { walkers: 12, cyclists: 2, ricks: 1, dogs: 3 };          // room for the dev showcase
  const shared = { uTime: ctx.uniforms?.uTime || { value: 0 } };
  const ownClock = !ctx.uniforms?.uTime;
  const mk = (name, geo, kind, max) => {
    const g = instancedGeometry(geo, max);
    const m = new THREE.Mesh(g, lifeMaterial(ctx, kind, colors, shared));
    // never cast (the shadow map is cached; blobs do that job), but do take the shade of
    // buildings and trees, so nobody glows in the shadow of a hostel block
    m.name = `life-${name}`; m.frustumCulled = false; m.userData.shadow = 'receive'; m.castShadow = false; m.receiveShadow = true;
    group.add(m);                    // always visible: with no instances three binds but draws nothing,
                                     // so the shaders compile right after the build, not mid-zoom
    const A = g.attributes;
    return { mesh: m, pos: A.iPos.array, an: A.iAnim.array, l1: A.iLook.array, l2: A.iLook2.array, n: 0, max: A.iPos.count };
  };
  const wWalk = mk('walkers', walkerGeometry(C), 'walker', MAX.walkers + groups.length + SHOW.walkers);
  const wCyc = mk('cyclists', cyclistGeometry(C), 'cyclist', MAX.cyclists + SHOW.cyclists);
  const wRick = mk('shuttles', rickGeometry(C), 'rick', shuttles.items.length + SHOW.ricks);
  const wDog = mk('dogs', dogGeometry(C), 'dog', dogs.length + SHOW.dogs);
  const nBlob = wWalk.max + wCyc.max + wRick.max + wDog.max;
  const blobs = blobMesh(ctx, nBlob, C.shadow);
  group.add(blobs);
  const INST = ['iPos', 'iAnim', 'iLook', 'iLook2'], BLOB = ['iBlob', 'iBlob2'];
  // one instance: position + heading, anim (4), look (4), look2 (4)
  const put = (w, X, Z, hd, a0, a1, a2, a3, b0, b1, b2, b3, c0, c1, c2, c3) => {
    if (w.n >= w.max) return false;
    const o = w.n * 4;
    w.pos[o] = X; w.pos[o + 1] = Y0; w.pos[o + 2] = Z; w.pos[o + 3] = hd;
    w.an[o] = a0; w.an[o + 1] = a1; w.an[o + 2] = a2; w.an[o + 3] = a3;
    w.l1[o] = b0; w.l1[o + 1] = b1; w.l1[o + 2] = b2; w.l1[o + 3] = b3;
    w.l2[o] = c0; w.l2[o + 1] = c1; w.l2[o + 2] = c2; w.l2[o + 3] = c3;
    w.n++; return true;
  };
  const flush = (w) => {
    const g = w.mesh.geometry;
    for (let i = 0; i < 4; i++) { const at = g.attributes[INST[i]]; at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, w.n) * 4); at.needsUpdate = true; }
    g.instanceCount = w.n;
  };

  // sun: blob shadows lean away from it, like the real shadows around them
  const sd = ctx.sunDir || new THREE.Vector3(-0.6, 0.6, 0.5);
  const sh = Math.hypot(sd.x, sd.z) || 1, sdx = -sd.x / sh, sdz = -sd.z / sh, sLen = Math.min(2, sh / Math.max(0.2, sd.y));
  const sunA = Math.atan2(sdx, sdz);
  const bA = blobs.geometry.attributes.iBlob.array, bB = blobs.geometry.attributes.iBlob2.array;
  let nb = 0;
  const blob = (X, Z, ang, alpha, sx, sz, off) => {
    if (nb >= nBlob) return;
    const o = nb * 4; bA[o] = X; bA[o + 1] = Z; bA[o + 2] = ang; bA[o + 3] = alpha;
    bB[o] = sx; bB[o + 1] = sz; bB[o + 2] = sdx * off; bB[o + 3] = sdz * off; nb++;
  };
  const personBlob = (X, Z, f) => blob(X, Z, sunA, 0.42 * f, 0.27, 0.32 + 0.3 * sLen, 0.42 * sLen);
  const toHd = (a) => Math.atan2(Math.cos(a), -Math.sin(a));             // campus angle -> heading about +Y
  const counts = { walkers: 0, groups: 0, cyclists: 0, shuttles: 0, dogs: 0 };          // out now
  const drawn = { walkers: 0, groups: 0, cyclists: 0, shuttles: 0, dogs: 0 };
  const t0 = performance.now();
  let show = null;                                                          // dev showcase, see below

  function frame(dt, t, dens01) {
    if (ownClock) shared.uTime.value = (performance.now() - t0) / 1000;
    const time = shared.uTime.value;
    const k = dens01;                                                     // already scaled by the tier
    counts.walkers = Math.round(MAX.walkers * k);
    counts.groups = Math.round(groups.length * k);
    counts.cyclists = Math.round(MAX.cyclists * k);
    counts.shuttles = Math.min(shuttles.items.length, Math.max(dens01 > 0 ? 2 : 0, Math.round(shuttles.items.length * k)));
    counts.dogs = Math.min(dogs.length, Math.max(dens01 > 0 ? 2 : 0, Math.round(dogs.length * k)));
    updateCam();
    const near = camOk ? farW : null, nearC = camOk ? farC : null;
    if (camOk) { farW.x = farC.x = cX; farW.z = farC.z = cZ; farW.h2 = farC.h2 = (cY - 1) * (cY - 1); }
    walkers.update(dt, counts.walkers, near);
    cyclists.update(dt, counts.cyclists, nearC);
    shuttles.update(dt, counts.shuttles);
    nb = 0; wWalk.n = wCyc.n = wRick.n = wDog.n = 0;
    // walkers, then the standing groups, in one mesh
    const W = walkers;
    for (let i = 0; i < counts.walkers; i++) {
      const s = W.shown(i); if (s < 0.01) continue;
      const X = W.px[i], Z = -W.py[i], f = fadeAt(dist2(X, Z), FADE.walker) * s;
      if (f < 0.01 || !inFrustum(X, Z, 2.5)) continue;
      const L = i * 8;
      put(wWalk, X, Z, W.hd[i], W.ph[i], W.walk[i], wSeed[i], f, wLook[L], wLook[L + 1], wLook[L + 2], wLook[L + 3], wLook[L + 4], wLook[L + 5], wLook[L + 6], wLook[L + 7]);
      personBlob(X, Z, f);
    }
    drawn.walkers = wWalk.n;
    for (let i = 0; i < counts.groups; i++) {
      const p = groups[i], X = p.x, Z = -p.y, f = fadeAt(dist2(X, Z), FADE.walker);
      if (f < 0.01 || !inFrustum(X, Z, 2.5)) continue;
      const lk = p.look;
      put(wWalk, X, Z, p.hd, 0, 0, p.mode + p.seed, f, lk.skin, lk.hair, lk.shirt, lk.pants, lk.accent, lk.scarf, lk.flags, lk.size);
      personBlob(X, Z, f);
    }
    drawn.groups = wWalk.n - drawn.walkers;
    // cyclists
    const Cy = cyclists;
    for (let i = 0; i < counts.cyclists; i++) {
      const s = Cy.shown(i); if (s < 0.01) continue;
      const X = Cy.px[i], Z = -Cy.py[i], f = fadeAt(dist2(X, Z), FADE.cyclist) * s;
      if (f < 0.01 || !inFrustum(X, Z, 2.5)) continue;
      const L = i * 8;
      put(wCyc, X, Z, Cy.hd[i], Cy.ph[i], Cy.wh[i], Cy.lean[i], f, cLook[L], cLook[L + 1], cLook[L + 2], cLook[L + 3], cLook[L + 4], cLook[L + 5], cLook[L + 6], cLook[L + 7]);
      blob(X, Z, Cy.hd[i], 0.4 * f, 0.3, 0.95, 0.3 * sLen);
    }
    drawn.cyclists = wCyc.n;
    // shuttles
    for (let i = 0; i < counts.shuttles; i++) {
      const it = shuttles.items[i], X = it.x, Z = -it.y, f = fadeAt(dist2(X, Z), FADE.rick);
      if (f < 0.01 || !inFrustum(X, Z, 4)) continue;
      put(wRick, X, Z, it.hd, it.wheel, Math.min(1, it.v / 4), Math.min(0.05, it.pitch), f, shuttles.lines[it.line].colour, 0, 0, 0, 0, 0, it.pass, 1);
      blob(X, Z, it.hd, 0.5 * f, 0.78, 1.6, 0.55 * sLen);
    }
    drawn.shuttles = wRick.n;
    // dogs
    for (let i = 0; i < counts.dogs; i++) {
      const dg = dogs[i], X = dg.x, Z = -dg.y, f = fadeAt(dist2(X, Z), FADE.dog);
      if (f < 0.01 || !inFrustum(X, Z, 1.5)) continue;
      put(wDog, X, Z, dg.hd, dg.seed, dg.wake, 0, f, dg.coat, dg.patch, 0, 0, 0, 0, 0, dg.size);
      blob(X, Z, dg.hd, 0.36 * f, 0.34 * dg.size, 0.5 * dg.size, 0.08);
    }
    drawn.dogs = wDog.n;
    if (show) showcase(time);
    flush(wWalk); flush(wCyc); flush(wRick); flush(wDog);
    const g = blobs.geometry;
    for (let i = 0; i < 2; i++) { const at = g.attributes[BLOB[i]]; at.clearUpdateRanges(); at.addUpdateRange(0, Math.max(1, nb) * 4); at.needsUpdate = true; }
    g.instanceCount = nb;
  }
  for (const p of groups) p.hd = toHd(p.a);
  for (const d of dogs) d.hd = toHd(d.a);

  // ---- dev showcase: every model and outfit in a row at (x, y), walking / pedalling on the spot
  function setShowcase(x, y, a = 0) {
    if (x == null) { show = null; return; }
    const ux = Math.cos(a), uy = Math.sin(a), at = (o, b = 0) => [x + ux * o - uy * b, y + uy * o + ux * b];
    const people = [
      { o: {}, mode: 0, walk: 1 }, { o: { woman: true }, mode: 0, walk: 1 }, { o: { woman: true }, mode: 1, walk: 0 },
      { o: {}, mode: 1, walk: 0 }, { o: { guard: true }, mode: 3, walk: 0 }, { o: { woman: true }, mode: 2, walk: 0 },
      { o: {}, mode: 0, walk: 1 }, { o: { woman: true }, mode: 0, walk: 1 },
    ].map((p, i) => { const look = dress(p.o); if (i === 1) { look.flags |= BIT.kurta | BIT.dupatta | BIT.longHair; look.scarf ||= scarfFor(look.shirt); } if (i === 6) look.hair = idx.hair[3]; return { ...p, look, pos: at(i * 0.9 - 3.2), seed: rand() * 0.98 }; });
    show = { people, cyc: { pos: at(-2, 3.2), look: dress() }, rick: { pos: at(3.2, 3.6) }, dogs: [{ pos: at(-1.5, -2.4), wake: 0 }, { pos: at(1.2, -2.6), wake: 0.7 }], hd: toHd(a - Math.PI / 2), ux, uy };
  }
  function showcase(time) {
    const hd = show.hd;
    for (const p of show.people) {
      const [x, y] = p.pos, X = x, Z = -y, L = p.look;
      put(wWalk, X, Z, hd, time * 5.7, p.walk, p.mode + p.seed, 1, L.skin, L.hair, L.shirt, L.pants, L.accent, L.scarf, L.flags, L.size);
      personBlob(X, Z, 1);
    }
    { const [x, y] = show.cyc.pos, L = show.cyc.look; put(wCyc, x, -y, hd, time * 5.2, time * 12, 0, 1, L.skin, L.hair, L.shirt, L.pants, idx.bike[0], L.accent, BIT.bag, L.size); blob(x, -y, hd, 0.4, 0.3, 0.95, 0.3 * sLen); }
    { const [x, y] = show.rick.pos; put(wRick, x, -y, hd, time * 4, 0.5, 0, 1, idx.line?.blue ?? 0, 0, 0, 0, 0, 0, 0b10111, 1); blob(x, -y, hd, 0.5, 0.78, 1.6, 0.55 * sLen); }
    for (const d of show.dogs) { const [x, y] = d.pos; put(wDog, x, -y, hd + 1.2, 3.3, d.wake, 0, 1, idx.dog[0], idx.dogPatch[0], 0, 0, 0, 0, 0, 1); blob(x, -y, hd + 1.2, 0.36, 0.34, 0.5, 0.08); }
  }

  return {
    frame,
    warm(sec) {
      const was = camOk; camOk = false;
      for (let s = 0; s < sec; s += 0.1) { walkers.update(0.1, MAX.walkers); cyclists.update(0.1, MAX.cyclists); shuttles.update(0.1, shuttles.items.length); }
      camOk = was;
    },
    stats: () => ({ out: { ...counts }, drawn: { ...drawn }, blobs: nb, total: { walkers: MAX.walkers, cyclists: MAX.cyclists, shuttles: shuttles.items.length, dogs: dogs.length, groups: groups.length }, lines: shuttles.lines.map(l => l.id), walkerNet: walkers.stats() }),
    debug: { graph: G, places: P, walkers, cyclists, shuttles, dogs, groups, showcase: setShowcase },
  };
}
