// The street-furniture library (owner: props). Every builder returns a Geo (see kit.js):
// low-poly, vertex-coloured, standing on Y = 0 around its own origin, front = +Z, length
// along X, real-world metres with slightly chunky proportions so things read from far away.
// Nothing here knows where it will stand: props.js instances or merges these.
import * as THREE from 'three';
import { Geo } from './kit.js';

const Q = Math.PI / 4, H = Math.PI / 2;

// Colours: palette.props first (src/palette.js), else derived from the shared palette, so
// the module still draws if a key is missing.
export function propColours(P) {
  const c = (h) => new THREE.Color(h), m = (a, b, t) => new THREE.Color(a).lerp(new THREE.Color(b), t);
  const T = P.tree || {}, roofTile = P.roofTile || ['#c96f53', '#bf6347', '#d27d5f', '#b85a41'], Q = P.props || {};
  const k = (key, fallback) => (Q[key] ? c(Q[key]) : fallback);
  const C = {
    iron: k('iron', m(T.leafDark || '#3f7545', P.outline, 0.5)),          // heritage bottle-green cast iron
    ironDark: k('ironDark', m(T.leafDark || '#3f7545', P.outline, 0.78)),
    brass: k('brass', m(P.lantern, P.boundary, 0.42)),
    glass: c(P.lanternGlow), glassWarm: c(P.lantern),
    wood: k('wood', m(P.door, P.plaster, 0.42)), woodDark: k('woodDark', m(P.door, P.outline, 0.12)),
    stone: c(P.stone), stoneDark: c(P.stoneDark), stoneLight: m(P.stone, P.trim, 0.55),
    plaster: c(P.plaster), trim: c(P.trim), wall: c(P.boundary), wallCap: c(P.boundaryCap),
    tile: c(roofTile[0]), tileDark: c(roofTile[3]), tileLight: c(roofTile[2]),
    gate: c(P.gate || P.roof.admin),
    window: c(P.window), windowPale: m(P.window, P.sky.mid, 0.45), door: c(P.door),
    red: k('red', m(P.roof.admin, T.gulmohar || '#e2573f', 0.55)),         // post boxes, bands, tail lights
    blue: k('blue', m(P.window, P.sky.top, 0.3)), teal: k('teal', m(T.leafDark || '#3f7545', P.sky.top, 0.42)),
    green: k('green', c((T.leaf || ['#5f9a52'])[2] || '#4f8a4c')), yellow: k('yellow', m(P.lantern, P.highlight, 0.25)),
    tyre: k('tyre', m(P.outline, P.stoneDark, 0.22)), hub: k('hub', m(P.stone, P.trim, 0.35)), seat: k('seat', m(P.outline, P.door, 0.3)),
    steel: k('steel', m(P.stoneDark, P.window, 0.35)), steelLight: k('steelLight', m(P.stone, P.sky.mid, 0.3)),
    water: c(P.area.fountain), waterDeep: c(P.area.water), foam: c(P.water?.foam || '#f4fbfa'),
    saffron: k('saffron', m(P.highlight, T.gulmohar || '#e2573f', 0.28)), flagWhite: k('flagWhite', c(P.trim)),
    flagGreen: k('flagGreen', m((T.leaf || ['#5f9a52'])[2] || '#4f8a4c', T.leafDark || '#3f7545', 0.45)),
    navy: k('chakra', m(P.light?.shadowTint || '#8d93c4', P.outline, 0.55)),
    white: c(P.trim), ink: c(P.outline),
    board: k('board', m(T.leafDark || '#3f7545', P.outline, 0.3)), boardText: k('boardText', c(P.trim)),
    panel: k('panel', m(P.outline, P.stoneDark, 0.2)), letter: k('letter', m(P.lantern, P.boundary, 0.42)),
    tank: k('tank', m(P.plaster, P.stone, 0.3)), tankBand: k('tankBand', m(P.window, P.sky.top, 0.5)),
    pot: k('pot', c(roofTile[2])), potPlant: k('potPlant', c((T.leaf || ['#5f9a52'])[0])),
  };
  // paint cards (weights are how common each paint is): parked cars, two-wheelers, bicycles, awnings
  const card = (key, w, fb) => (Array.isArray(Q[key]) ? Q[key].map((h, i) => [c(h), w[i] ?? 5]) : fb);
  C.carPaints = card('carPaints', [30, 20, 13, 10, 10, 6, 6, 3, 4], [[C.trim, 30], [m(P.stone, P.trim, 0.4), 20], [m(P.outline, P.stoneDark, 0.5), 13], [C.red, 10], [C.blue, 10],
    [C.teal, 6], [m(P.boundary, P.plaster, 0.45), 6], [m(P.lantern, P.trim, 0.25), 3], [m(P.sky.top, P.trim, 0.3), 4]]);
  C.scooterPaints = card('scooterPaints', [22, 18, 14, 14, 10, 8, 6, 8], [[m(P.outline, P.stoneDark, 0.35), 22], [C.red, 18], [C.blue, 14], [C.trim, 14], [C.teal, 10], [C.yellow, 8], [m(T.jacaranda || '#a98bd8', P.window, 0.4), 6], [m(P.stone, P.trim, 0.4), 8]]);
  C.bikePaints = card('bikePaints', [18, 18, 14, 12, 16, 12, 8], [[C.red, 18], [C.blue, 18], [C.teal, 14], [C.yellow, 12], [m(P.outline, P.stoneDark, 0.4), 16], [C.green, 12], [m(T.jacaranda || '#a98bd8', P.window, 0.3), 8]]);
  C.awnings = Array.isArray(Q.awnings) ? Q.awnings.map(c) : [C.tile, C.teal, C.yellow, C.blue, m(T.tabebuia || '#f3b6c8', P.roof.academic, 0.35)];
  return C;
}
export function pickWeighted(rand, table) {
  let t = 0; for (const e of table) t += e[1];
  let v = rand() * t; for (const e of table) { v -= e[1]; if (v <= 0) return e[0]; }
  return table[0][0];
}

// a flat n-gon standing in the XY plane, facing +Z or -Z (wheel hubs, lamp lenses)
function discZ(g, x, y, z, r, n, col, sgn = 1) {
  const m = new THREE.Matrix4().makeRotationX(sgn > 0 ? H : -H).setPosition(x, y, z);
  return g.inFrame(m, (k) => k.ngon(n, r, 0, col));
}

// =============================================================================================
// Heritage cast-iron street lamp. post = paint, glass = the glowing lantern (own material).
// The glass has its origin at its own foot; lampGlassY is where it sits on the post.
// =============================================================================================
export const LAMP = { glassY: 3.29, height: 4.36 };
export function lampPost(C) {
  const g = new Geo();
  g.frustum(6, 0.31, 0.27, 0, 0.16, C.ironDark);                                   // foot
  g.lathe([[0.2, 0.16], [0.2, 0.42], [0.145, 0.66], [0.105, 0.86]], 6, C.iron, { top: false });   // bell pedestal
  g.frustum(6, 0.14, 0.14, 0.86, 0.93, C.brass);                                   // collar
  g.frustum(6, 0.08, 0.057, 0.93, 3.06, C.iron, { top: false });                   // shaft
  g.frustum(6, 0.094, 0.094, 2.0, 2.08, C.brass, { top: true, bottom: false });    // ring
  g.box(-0.37, 0.37, 2.9, 2.955, -0.028, 0.028, C.iron);                           // ladder bar
  g.frustum(6, 0.057, 0.19, 3.06, 3.24, C.iron, { top: false });                   // cup under the lantern
  g.frustum(4, 0.25, 0.25, 3.24, LAMP.glassY, C.ironDark, { rot: Q, bottom: true });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.rod([sx * 0.152, 3.29, sz * 0.152], [sx * 0.25, 3.85, sz * 0.25], 0.02, 3, C.ironDark);
  g.frustum(4, 0.41, 0.41, 3.84, 3.89, C.ironDark, { rot: Q, bottom: true, top: false });       // eave
  g.frustum(4, 0.41, 0.1, 3.89, 4.13, C.iron, { rot: Q });                                      // roof
  g.frustum(4, 0.065, 0, 4.13, LAMP.height, C.brass, { rot: Q });                               // finial
  return g;
}
export function lampGlass(C) {
  const g = new Geo();
  g.frustum(4, 0.2, 0.34, 0, 0.55, C.glass, { rot: Q, top: false });
  return g;
}
// the lantern alone (cage + roof, no glass), for gate piers: stands on Y = 0, glass goes at y = 0.12
export const PIER_LANTERN = { glassY: 0.12 };
export function lanternCage(C) {
  const g = new Geo();
  g.frustum(4, 0.16, 0.25, 0, 0.12, C.ironDark, { rot: Q, bottom: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.rod([sx * 0.152, 0.12, sz * 0.152], [sx * 0.25, 0.68, sz * 0.25], 0.02, 3, C.ironDark);
  g.frustum(4, 0.41, 0.41, 0.67, 0.72, C.ironDark, { rot: Q, bottom: true, top: false });
  g.frustum(4, 0.41, 0.1, 0.72, 0.96, C.iron, { rot: Q });
  g.frustum(4, 0.065, 0, 0.96, 1.18, C.brass, { rot: Q });
  return g;
}

// =============================================================================================
// Benches
// =============================================================================================
export function benchWood(C) {
  const g = new Geo(), L = 1.7, hx = L / 2 - 0.1;
  for (const sx of [-1, 1]) {
    const x = sx * hx;
    g.beam([x, 0, 0.23], [x, 0.44, 0.19], 0.05, 0.06, C.iron, { caps: false });       // front leg
    g.beam([x, 0, -0.29], [x, 0.44, -0.2], 0.05, 0.06, C.iron, { caps: false });      // back leg
    g.beam([x, 0.42, -0.2], [x, 0.95, -0.335], 0.05, 0.06, C.iron);                   // back support
    g.box(x - 0.025, x + 0.025, 0.39, 0.44, -0.22, 0.22, C.iron, 'tb');               // seat rail
    g.box(x - 0.04, x + 0.04, 0.64, 0.68, -0.27, 0.25, C.iron);                       // arm rest
    g.beam([x, 0.44, 0.21], [x, 0.64, 0.21], 0.04, 0.04, C.iron, { caps: false });    // arm post
  }
  for (const z of [-0.145, 0, 0.145]) g.box(-L / 2, L / 2, 0.44, 0.48, z - 0.062, z + 0.062, C.wood, 'b', C.wood);
  const t = Math.atan(0.265), up = [0, Math.cos(t), -Math.sin(t)];
  for (const y of [0.63, 0.82]) { const z = -0.2 - (y - 0.42) * 0.255 + 0.035; g.beam([-L / 2, y, z], [L / 2, y, z], 0.035, 0.12, C.wood, { up }); }
  return g;
}
export function benchStone(C) {
  const g = new Geo();
  g.box(-0.85, 0.85, 0.4, 0.5, -0.25, 0.25, C.stoneLight, 'b');
  g.box(-0.68, -0.5, 0, 0.4, -0.2, 0.2, C.stoneDark, 'tb');
  g.box(0.5, 0.68, 0, 0.4, -0.2, 0.2, C.stoneDark, 'tb');
  return g;
}

// =============================================================================================
// Twin litter bins (wet / dry), bollard, post box
// =============================================================================================
export function litterBin(C) {
  const g = new Geo();
  g.box(-0.5, -0.45, 0, 1.0, -0.025, 0.025, C.iron, 'b'); g.box(0.45, 0.5, 0, 1.0, -0.025, 0.025, C.iron, 'b');
  g.box(-0.52, 0.52, 0.97, 1.02, -0.035, 0.035, C.iron);
  for (const [x, body] of [[-0.22, C.green], [0.22, C.blue]]) {
    g.frustum(6, 0.14, 0.19, 0.28, 0.78, body, { cx: x, top: false, bottom: true });
    g.frustum(6, 0.205, 0.07, 0.78, 0.92, body.clone().multiplyScalar(0.8), { cx: x });
  }
  return g;
}
export function bollard(C) {
  const g = new Geo();
  g.frustum(6, 0.15, 0.125, 0, 0.58, C.stone, { top: false });
  g.frustum(6, 0.128, 0.128, 0.58, 0.7, C.red, { top: false });
  g.frustum(6, 0.128, 0.06, 0.7, 0.82, C.stoneLight);
  return g;
}
export function postBox(C) {
  const g = new Geo(), dark = C.red.clone().multiplyScalar(0.8);
  g.frustum(8, 0.28, 0.28, 0, 0.14, C.ink);
  g.frustum(8, 0.235, 0.235, 0.14, 1.12, C.red, { top: false });
  g.lathe([[0.28, 1.12], [0.28, 1.2], [0.2, 1.33], [0.07, 1.4]], 8, [dark, C.red, C.red], { bottom: true });
  g.box(-0.11, 0.11, 0.9, 0.95, 0.228, 0.24, C.ink, 'k');                 // slot
  g.box(-0.1, 0.1, 0.62, 0.8, 0.228, 0.238, C.trim, 'k');                 // notice plate
  return g;
}

// =============================================================================================
// Bicycle (tinted frame) and the hoop rack
// =============================================================================================
export function bicycle(C) {
  const g = new Geo(), R = 0.32;
  const rear = [-0.55, 0.34, 0], front = [0.55, 0.34, 0], bb = [-0.12, 0.29, 0], seat = [-0.28, 0.84, 0], headT = [0.37, 0.9, 0], headB = [0.42, 0.7, 0];
  g.torus(rear[0], rear[1], 0, R, 0.028, 10, 3, C.tyre, 'z'); g.torus(front[0], front[1], 0, R, 0.028, 10, 3, C.tyre, 'z');
  g.tint = 1;
  const W = C.white, r = 0.02;
  g.rod(bb, seat, r, 3, W); g.rod(seat, headT, r, 3, W); g.rod(bb, headB, r, 3, W); g.rod(bb, rear, r * 0.8, 3, W); g.rod(seat, rear, r * 0.8, 3, W);
  g.rod(headT, headB, r, 3, W); g.rod(headB, front, r * 0.9, 3, W);
  g.tint = 0;
  g.rod(headT, [0.35, 1.0, 0], 0.016, 3, C.steel); g.rod([0.35, 1.0, -0.25], [0.35, 1.0, 0.25], 0.018, 3, C.steel, { capA: true, capB: true });   // stem, bar
  g.rod(seat, [-0.3, 0.9, 0], 0.016, 3, C.steel);
  g.box(-0.42, -0.2, 0.9, 0.945, -0.065, 0.065, C.seat);                 // saddle
  g.box(-0.78, -0.42, 0.7, 0.72, -0.07, 0.07, C.steel, 'b');             // carrier
  g.rod([-0.72, 0.7, 0], rear, 0.012, 3, C.steel);
  return g;
}
// n hoops in a row along X, 0.6 m apart
export function bikeRack(C, n = 5) {
  const g = new Geo(), L = (n - 1) * 0.6 + 0.5;
  g.box(-L / 2, L / 2, 0, 0.05, -0.33, -0.27, C.steel, 'b'); g.box(-L / 2, L / 2, 0, 0.05, 0.27, 0.33, C.steel, 'b');
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * 0.6;
    g.rod([x, 0.04, -0.3], [x, 0.74, -0.3], 0.024, 4, C.steelLight); g.rod([x, 0.04, 0.3], [x, 0.74, 0.3], 0.024, 4, C.steelLight);
    g.rod([x, 0.74, -0.31], [x, 0.74, 0.31], 0.024, 4, C.steelLight, { capA: true, capB: true });
  }
  return g;
}

// =============================================================================================
// Parked car (small hatchback, tinted body) and scooter (tinted panels). Forward = +X.
// =============================================================================================
export function car(C) {
  const g = new Geo(), W = C.white, sill = C.white.clone().multiplyScalar(0.82);
  const body = [[-1.84, 0.3], [1.8, 0.3], [1.9, 0.46], [1.88, 0.7], [1.2, 0.86], [-1.5, 0.9], [-1.86, 0.82], [-1.9, 0.46]];
  const bw = [0.77, 0.77, 0.74, 0.74, 0.8, 0.8, 0.75, 0.75];
  g.tint = 1;
  g.extrude(body, 0, 0, W, { half: (i) => bw[i], cols: [sill, W, W, W, W, W, W, W] });
  g.tint = 0;
  const cab = [[1.12, 0.87], [0.42, 1.42], [-1.1, 1.46], [-1.62, 0.9]], cw = [0.76, 0.62, 0.62, 0.74];
  g.extrude(cab, 0, 0, C.windowPale, { half: (i) => cw[i], cols: [C.windowPale, false, C.windowPale, false], capCol: C.windowPale });
  g.tint = 1;
  g.box(-1.14, 0.46, 1.42, 1.49, -0.64, 0.64, W, 'b');                                   // roof
  for (const s of [-1, 1]) {                                                             // rear quarter + centre pillar
    g.triOut([-1.63, 0.9, s * 0.752], [-1.0, 0.9, s * 0.772], [-1.1, 1.455, s * 0.632], [0, 1, 0], W);
    g.quadOut([-0.3, 0.9, s * 0.772], [-0.18, 0.9, s * 0.772], [-0.2, 1.44, s * 0.634], [-0.32, 1.44, s * 0.634], [0, 1, 0], W);
  }
  g.tint = 0;
  for (const s of [-1, 1]) {
    g.quadOut([1.905, 0.58, s * 0.4], [1.905, 0.58, s * 0.68], [1.9, 0.7, s * 0.68], [1.9, 0.7, s * 0.4], [0, 0.6, 0], C.glass);          // headlights
    g.quadOut([-1.895, 0.62, s * 0.46], [-1.895, 0.62, s * 0.7], [-1.875, 0.8, s * 0.7], [-1.875, 0.8, s * 0.46], [0, 0.6, 0], C.red);    // tail lights
  }
  g.quadOut([1.915, 0.42, -0.24], [1.915, 0.42, 0.24], [1.91, 0.52, 0.24], [1.91, 0.52, -0.24], [0, 0.5, 0], C.trim);                      // plates
  g.quadOut([-1.915, 0.44, -0.24], [-1.915, 0.44, 0.24], [-1.91, 0.54, 0.24], [-1.91, 0.54, -0.24], [0, 0.5, 0], C.trim);
  for (const x of [-1.16, 1.18]) for (const s of [-1, 1]) {
    g.rod([x, 0.31, s * 0.56], [x, 0.31, s * 0.82], 0.31, 8, C.tyre, { capB: true });
    discZ(g, x, 0.31, s * 0.832, 0.17, 6, C.hub, s);
  }
  return g;
}
export function scooter(C) {
  const g = new Geo(), W = C.white;
  for (const x of [-0.56, 0.6]) { g.rod([x, 0.21, -0.055], [x, 0.21, 0.055], 0.21, 8, C.tyre, { capA: true, capB: true }); }
  g.box(-0.2, 0.36, 0.25, 0.31, -0.16, 0.16, C.tyre, 'b');                                // floorboard
  g.tint = 1;
  g.beam([0.34, 0.3, 0], [0.5, 0.86, 0], 0.36, 0.06, W, { up: [1, 0, 0] });               // leg shield
  g.box(0.4, 0.8, 0.4, 0.46, -0.075, 0.075, W, 'b');                                      // front mudguard
  g.extrude([[-0.92, 0.44], [-0.86, 0.68], [-0.2, 0.72], [-0.12, 0.31], [-0.62, 0.3]], -0.17, 0.17, W);   // rear body
  g.tint = 0;
  g.box(-0.8, -0.14, 0.72, 0.8, -0.14, 0.14, C.seat, 'b');                                // seat
  g.beam([0.5, 0.84, 0], [0.43, 1.02, 0], 0.07, 0.07, C.tyre, { caps: false });           // steering column
  g.rod([0.43, 1.02, -0.3], [0.43, 1.02, 0.3], 0.022, 4, C.tyre, { capA: true, capB: true });   // handlebar
  g.cbox(0.52, 0.93, 0, 0.1, 0.13, 0.2, W);                                               // headlamp cowl
  g.quadOut([0.573, 0.89, -0.07], [0.573, 0.89, 0.07], [0.573, 0.98, 0.07], [0.573, 0.98, -0.07], [0, 0.9, 0], C.glass);
  g.quadOut([-0.925, 0.5, -0.07], [-0.925, 0.5, 0.07], [-0.9, 0.6, 0.07], [-0.9, 0.6, -0.07], [0, 0.5, 0], C.red);
  return g;
}

// =============================================================================================
// Bus shelter (shallow, backs onto a wall), park gazebo, food kiosk, parasol table, ATM booth
// =============================================================================================
export function busShelter(C) {
  const g = new Geo(), L = 5.2;
  g.box(-L / 2, L / 2, 0, 0.12, -0.5, 0.85, C.stoneLight, 'b');                          // kerb slab
  for (const x of [-2.3, 0, 2.3]) g.box(x - 0.05, x + 0.05, 0.12, 2.5, -0.42, -0.32, C.steel, 'b');
  // canopy: curved in three planes, front edge up
  const prof = [[-0.55, 2.42], [0.15, 2.62], [0.85, 2.7], [1.15, 2.68]];
  for (let i = 0; i + 1 < prof.length; i++) {
    const a = prof[i], b = prof[i + 1];
    g.quad([-L / 2 - 0.15, a[1], a[0]], [-L / 2 - 0.15, b[1], b[0]], [L / 2 + 0.15, b[1], b[0]], [L / 2 + 0.15, a[1], a[0]], i === 2 ? C.trim : C.teal);
    g.quad([-L / 2 - 0.15, a[1] - 0.07, a[0]], [L / 2 + 0.15, a[1] - 0.07, a[0]], [L / 2 + 0.15, b[1] - 0.07, b[0]], [-L / 2 - 0.15, b[1] - 0.07, b[0]], C.trim);
  }
  g.box(-L / 2 - 0.15, L / 2 + 0.15, 2.52, 2.72, 1.13, 1.17, C.teal);                     // fascia
  g.box(-2.25, -0.05, 0.75, 2.1, -0.4, -0.36, C.windowPale); g.box(0.05, 2.25, 0.75, 2.1, -0.4, -0.36, C.windowPale);   // back panels
  g.box(0.35, 1.95, 0.95, 1.95, -0.36, -0.34, C.yellow, 'k');                             // route board
  g.box(-2.0, 2.0, 0.46, 0.52, -0.3, 0.08, C.wood, 'b');                                  // bench
  for (const x of [-1.7, 0, 1.7]) g.box(x - 0.04, x + 0.04, 0.12, 0.46, -0.28, 0.04, C.steel, 'tb');
  // stop flag
  g.rod([L / 2 + 0.75, 0, 0.7], [L / 2 + 0.75, 2.9, 0.7], 0.045, 5, C.steel, { capB: true });
  g.box(L / 2 + 0.75 - 0.03, L / 2 + 0.75 + 0.03, 2.2, 2.85, 0.36, 1.04, C.blue);
  g.box(L / 2 + 0.75 - 0.035, L / 2 + 0.75 + 0.035, 2.45, 2.62, 0.44, 0.96, C.trim);
  return g;
}
export function gazebo(C) {
  const g = new Geo(), a = 1.75;
  g.box(-a - 0.35, a + 0.35, 0, 0.16, -a - 0.35, a + 0.35, C.stoneDark, 'b');
  g.box(-a - 0.1, a + 0.1, 0.16, 0.32, -a - 0.1, a + 0.1, C.stoneLight, 'b');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.box(sx * a - 0.14, sx * a + 0.14, 0.32, 0.62, sz * a - 0.14, sz * a + 0.14, C.stone, 'tb');
    g.box(sx * a - 0.09, sx * a + 0.09, 0.62, 2.55, sz * a - 0.09, sz * a + 0.09, C.trim, 'tb');
  }
  // seat walls on three sides (the front, +Z, stays open)
  g.box(-a + 0.14, a - 0.14, 0.32, 0.78, -a - 0.12, -a + 0.2, C.plaster, 'b', C.wood);
  for (const sx of [-1, 1]) g.box(sx * a - 0.16, sx * a + 0.16, 0.32, 0.78, -a + 0.2, a - 0.14, C.plaster, 'b', C.wood);
  g.frustum(4, (a + 0.22) * Math.SQRT2, (a + 0.22) * Math.SQRT2, 2.55, 2.72, C.trim, { rot: Q, bottom: true, top: false });   // beam
  g.frustum(4, (a + 0.7) * Math.SQRT2, 0.5, 2.68, 3.75, C.tile, { rot: Q, bottom: true, colTop: C.tileDark });               // tiled roof
  g.frustum(4, 0.5, 0.36, 3.75, 3.9, C.tileDark, { rot: Q });
  g.frustum(4, 0.12, 0, 3.9, 4.35, C.brass, { rot: Q });
  return g;
}
// variant: 0 food stall (awning tinted), 1 tea / coffee (round sign), 2 cycle repair shack
export function kiosk(C, variant = 0) {
  const g = new Geo(), hx = 1.4, hz = 1.05, wallH = 2.3;
  g.box(-hx - 0.18, hx + 0.18, 0, 0.14, -hz - 0.18, hz + 0.4, C.stoneDark, 'b');
  g.box(-hx, hx, 0.14, wallH, -hz, hz, C.plaster, 'tb');
  g.box(-hx - 0.02, hx + 0.02, 0.14, 0.5, -hz - 0.02, hz + 0.02, C.wall, 'tb');           // dado band
  // serving hatch and counter on the front
  g.box(-1.0, 1.0, 1.08, 1.98, hz, hz + 0.02, C.woodDark, 'k');
  g.box(-1.1, 1.1, 1.0, 1.08, hz - 0.05, hz + 0.34, C.wood);
  g.box(-0.8, -0.3, 1.08, 1.3, hz + 0.05, hz + 0.28, C.trim, 'b'); g.box(0.2, 0.45, 1.08, 1.36, hz + 0.08, hz + 0.26, C.glass, 'b'); g.box(0.55, 0.8, 1.08, 1.28, hz + 0.08, hz + 0.26, C.red, 'b');   // jars and tins
  g.box(hx, hx + 0.02, 0.14, 1.95, -0.75, 0.05, C.door, 'l');                             // side door
  // striped awning (tint = stall colour) with a cream underside
  const n = 6, y0 = 2.2, y1 = 1.82, z0 = hz, z1 = hz + 1.0;
  for (let i = 0; i < n; i++) {
    const xa = -1.25 + (i / n) * 2.5, xb = -1.25 + ((i + 1) / n) * 2.5;
    g.tint = i % 2 ? 0 : 1;
    g.quad([xa, y1, z1], [xb, y1, z1], [xb, y0, z0], [xa, y0, z0], C.white);
    g.quad([xa, y1 - 0.16, z1], [xb, y1 - 0.16, z1], [xb, y1, z1], [xa, y1, z1], C.white);   // valance
    g.tint = 0;
  }
  g.quad([-1.25, y0 - 0.02, z0], [1.25, y0 - 0.02, z0], [1.25, y1 - 0.02, z1], [-1.25, y1 - 0.02, z1], C.plaster.clone().multiplyScalar(0.86));
  for (const x of [-1.22, 1.22]) g.rod([x, 1.1, hz + 0.02], [x, y1, z1 - 0.03], 0.02, 3, C.iron);
  // low tiled hip roof with a deep eave
  g.frustum(4, 2.5, 2.5, wallH, wallH + 0.1, C.trim, { rot: Q, sx: 1, sz: 0.82, bottom: true, top: false });
  g.frustum(4, 2.5, 0.55, wallH + 0.1, wallH + 0.95, C.tile, { rot: Q, sx: 1, sz: 0.82, colTop: C.tileDark });
  if (variant === 1) {                                                                   // cup sign on a bracket
    g.box(-hx - 0.5, -hx, 2.0, 2.05, hz - 0.05, hz + 0.0, C.iron);
    g.rod([-hx - 0.4, 1.55, hz - 0.06], [-hx - 0.4, 1.55, hz + 0.01], 0.3, 8, C.yellow, { capA: true, capB: true });
    discZ(g, -hx - 0.4, 1.55, hz + 0.02, 0.17, 6, C.door, 1);
  } else if (variant === 2) {                                                            // tyres on the wall, a pump
    g.torus(-0.9, 1.55, -hz - 0.05, 0.3, 0.04, 8, 3, C.tyre, 'z'); g.torus(-0.2, 1.5, -hz - 0.05, 0.3, 0.04, 8, 3, C.tyre, 'z');
    g.torus(hx + 0.05, 1.5, 0.6, 0.3, 0.04, 8, 3, C.tyre, 'x');
  } else {
    g.box(-0.7, 0.7, wallH + 0.12, wallH + 0.5, hz * 0.82 + 0.5, hz * 0.82 + 0.56, C.trim);                 // name board on the eave
    g.box(-0.62, 0.62, wallH + 0.2, wallH + 0.42, hz * 0.82 + 0.56, hz * 0.82 + 0.57, C.red, 'k');
  }
  return g;
}
export function parasolTable(C) {
  const g = new Geo();
  g.frustum(8, 0.5, 0.5, 0.68, 0.73, C.trim, { bottom: true });
  g.frustum(5, 0.05, 0.05, 0, 0.68, C.steel, { top: false });
  g.rod([0, 0.73, 0], [0, 2.32, 0], 0.025, 4, C.wood, { capB: true });
  // canopy: eight gores, every other one tinted
  const R = 1.3, y0 = 1.95, y1 = 2.3;
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2, a1 = ((i + 1) / 8) * Math.PI * 2;
    const p0 = [Math.cos(a0) * R, y0, Math.sin(a0) * R], p1 = [Math.cos(a1) * R, y0, Math.sin(a1) * R];
    g.tint = i % 2 ? 0 : 1;
    g.tri(p0, [0, y1, 0], p1, C.white);
    g.quad([p0[0], y0 - 0.1, p0[2]], p0, p1, [p1[0], y0 - 0.1, p1[2]], C.white);
    g.tint = 0;
    g.tri(p0, p1, [0, y1 - 0.06, 0], C.plaster.clone().multiplyScalar(0.84));           // underside
  }
  for (let i = 0; i < 3; i++) { const a = 0.6 + (i / 3) * Math.PI * 2; g.frustum(6, 0.17, 0.15, 0, 0.44, i === 1 ? C.teal : C.wood, { cx: Math.cos(a) * 0.85, cz: Math.sin(a) * 0.85 }); }
  return g;
}
export function atmBooth(C) {
  const g = new Geo();
  g.box(-1.0, 1.0, 0, 0.12, -0.9, 1.05, C.stoneDark, 'b');
  g.box(-0.9, 0.9, 0.12, 2.45, -0.8, 0.8, C.plaster, 'b');
  g.box(-0.62, 0.62, 0.12, 2.0, 0.8, 0.82, C.windowPale, 'k');                           // glass front
  g.box(-0.04, 0.04, 0.12, 2.0, 0.82, 0.84, C.trim, 'k');
  g.box(-0.95, 0.95, 2.08, 2.5, 0.8, 0.9, C.blue, 'k');                                  // fascia
  g.box(-0.5, 0.5, 2.2, 2.38, 0.9, 0.91, C.trim, 'k');
  g.box(-0.98, 0.98, 2.45, 2.55, -0.88, 1.0, C.trim, 'b');                               // roof slab
  return g;
}

// =============================================================================================
// Overhead water tank (Intze type on a ring of columns). s scales the whole thing a little.
// =============================================================================================
export function waterTower(C, { height = 13.5, R = 3.3, cols = 8, band = null } = {}) {
  const g = new Geo(), rc = R * 0.74, top = height;
  for (let i = 0; i < cols; i++) {
    const a = (i / cols) * Math.PI * 2 + Math.PI / cols, x = Math.cos(a) * rc, z = Math.sin(a) * rc;
    g.frustum(4, 0.3, 0.26, 0, top, C.stoneLight, { cx: x, cz: z, rot: a + Q, top: false });
    g.frustum(4, 0.48, 0.42, 0, 0.5, C.stoneDark, { cx: x, cz: z, rot: a + Q });
  }
  // ring beams tying the columns
  const braces = Math.max(2, Math.round(height / 3.6) - 1);
  for (let b = 1; b <= braces; b++) {
    const y = (b / (braces + 1)) * top;
    g.lathe([[rc + 0.2, y - 0.2], [rc + 0.2, y + 0.2]], cols, C.stone, { rot: Math.PI / cols, top: false });
    g.lathe([[rc - 0.2, y + 0.2], [rc - 0.2, y - 0.2]], cols, C.stoneDark, { rot: Math.PI / cols, top: false });
    ring(g, cols, rc - 0.2, rc + 0.2, y + 0.2, C.stoneLight, Math.PI / cols);
  }
  // access shaft up the middle, with a door
  g.frustum(8, 0.95, 0.95, 0, top, C.plaster, { top: false });
  g.box(-0.4, 0.4, 0, 2.0, 0.86, 0.9, C.door, 'kb');
  // tank: ring beam, conical flare, drum, roof dome, vent
  const y0 = top, bandCol = band || C.blue;
  g.lathe([[rc + 0.42, y0 - 0.45], [rc + 0.42, y0], [R, y0 + 1.15], [R, y0 + 1.5], [R, y0 + 3.5], [R, y0 + 3.95], [R + 0.16, y0 + 3.95], [R + 0.16, y0 + 4.15]], 16,
    [C.stone, C.stoneLight, C.trim, C.trim, bandCol, C.trim, C.trim], { bottom: true, top: false });
  g.lathe([[R + 0.16, y0 + 4.15], [R * 0.86, y0 + 4.6], [R * 0.52, y0 + 4.98], [0.5, y0 + 5.12]], 16, C.stoneLight, { soft: true, top: false });
  g.frustum(6, 0.5, 0.5, y0 + 5.1, y0 + 5.5, C.trim, { top: false }); g.frustum(6, 0.66, 0, y0 + 5.5, y0 + 5.85, C.tile);
  // gallery round the foot of the drum, with a rail
  ring(g, 16, R, R + 0.75, y0 + 1.16, C.stone);
  g.lathe([[R + 0.75, y0 + 1.02], [R + 0.75, y0 + 1.16]], 16, C.stoneDark, { top: false });
  g.lathe([[R + 0.7, y0 + 2.08], [R + 0.7, y0 + 2.16]], 16, C.iron, { top: false });
  ring(g, 16, R + 0.64, R + 0.7, y0 + 2.16, C.iron);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.rod([Math.cos(a) * (R + 0.68), y0 + 1.16, Math.sin(a) * (R + 0.68)], [Math.cos(a) * (R + 0.68), y0 + 2.1, Math.sin(a) * (R + 0.68)], 0.035, 3, C.iron); }
  return g;
}
// flat ring (annulus) facing up
function ring(g, n, r0, r1, y, col, rot = 0) {
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2, b = rot + ((i + 1) / n) * Math.PI * 2;
    g.quad([Math.cos(a) * r0, y, Math.sin(a) * r0], [Math.cos(b) * r0, y, Math.sin(b) * r0], [Math.cos(b) * r1, y, Math.sin(b) * r1], [Math.cos(a) * r1, y, Math.sin(a) * r1], col);
  }
}

// =============================================================================================
// Flagpole on a stepped plinth (the flag itself is a separate waving mesh, see props.js)
// =============================================================================================
export const FLAG = { poleTop: 9.6, w: 1.9, h: 1.25, y: 8.2 };
export function flagpole(C) {
  const g = new Geo();
  g.frustum(8, 1.25, 1.25, 0, 0.2, C.stoneDark); g.frustum(8, 0.9, 0.9, 0.2, 0.4, C.stone); g.frustum(8, 0.55, 0.5, 0.4, 0.75, C.stoneLight);
  g.frustum(6, 0.075, 0.045, 0.75, FLAG.poleTop, C.trim);
  g.ball(0, FLAG.poleTop + 0.1, 0, 0.12, C.brass, 0);
  return g;
}
// the flag cloth: a grid in the XY plane, hoist at x = 0, flying towards +X. Returns plain
// arrays for a custom BufferGeometry (position, normal, colour, aWave = 0 at the hoist .. 1).
export function flagCloth(C, { w = FLAG.w, h = FLAG.h, nx = 8 } = {}) {
  const pos = [], nor = [], colr = [], wave = [], idx = [];
  const bands = [C.flagGreen, C.flagWhite || C.white, C.saffron];
  for (let b = 0; b < 3; b++) {
    const y0 = (b / 3) * h, y1 = ((b + 1) / 3) * h, base = pos.length / 3, c = bands[b];
    for (let i = 0; i <= nx; i++) {
      const x = (i / nx) * w;
      for (const y of [y0, y1]) { pos.push(x, y, 0); nor.push(0, 0, 1); colr.push(c.r, c.g, c.b); wave.push(i / nx); }
    }
    for (let i = 0; i < nx; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
  }
  // chakra: a small navy ring in the white band
  const cx = w / 2, cy = h / 2, r = h * 0.13, n = 10;
  for (const s of [1, -1]) {
    const b0 = pos.length / 3;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, x = cx + Math.cos(a) * r; pos.push(x, cy + Math.sin(a) * r, 0.014 * s); nor.push(0, 0, 1); colr.push(C.navy.r, C.navy.g, C.navy.b); wave.push(x / w); }
    for (let i = 1; i < n - 1; i++) { if (s > 0) idx.push(b0, b0 + i, b0 + i + 1); else idx.push(b0, b0 + i + 1, b0 + i); }
  }
  return { pos, nor, col: colr, wave, idx };
}

// =============================================================================================
// Tiered stone fountain (for fountains mapped as a point; mapped basins are drawn by nature)
// =============================================================================================
export function fountain(C, R = 2.4) {
  const g = new Geo();
  g.lathe([[R + 0.25, 0], [R + 0.25, 0.14], [R + 0.08, 0.14], [R + 0.02, 0.58], [R + 0.14, 0.66], [R + 0.14, 0.76], [R - 0.2, 0.76], [R - 0.2, 0.5]], 12,
    [C.stoneDark, C.stoneDark, C.stone, C.stoneLight, C.stoneLight, C.trim, C.stone], { top: false });
  g.ngon(12, R - 0.2, 0.56, C.water);
  g.lathe([[0.5, 0.56], [0.34, 0.8], [0.22, 1.3], [0.3, 1.46], [1.02, 1.74], [1.1, 1.84], [0.94, 1.84], [0.9, 1.74]], 8,
    [C.stone, C.stoneLight, C.stone, C.stoneLight, C.trim, C.trim, C.stone], { top: false });
  g.ngon(8, 0.92, 1.79, C.water);
  g.lathe([[0.13, 1.79], [0.1, 2.2], [0.2, 2.3], [0.2, 2.36], [0.07, 2.5]], 6, [C.stone, C.stoneLight, C.trim, C.stoneLight], { top: false });
  g.frustum(5, 0.06, 0, 2.5, 3.05, C.foam);                                              // jet
  for (let i = 0; i < 4; i++) {                                                          // four spills from the bowl
    const a = (i / 4) * Math.PI * 2 + Q, ca = Math.cos(a), sa = Math.sin(a), w = 0.16;
    const top = [ca * 1.08, 1.82, sa * 1.08], mid = [ca * 1.32, 1.35, sa * 1.32], low = [ca * 1.42, 0.57, sa * 1.42];
    const side = [-sa * w, 0, ca * w];
    for (const [p, q] of [[top, mid], [mid, low]]) {
      g.quad([p[0] - side[0], p[1], p[2] - side[2]], [q[0] - side[0], q[1], q[2] - side[2]], [q[0] + side[0], q[1], q[2] + side[2]], [p[0] + side[0], p[1], p[2] + side[2]], C.foam);
      g.quad([p[0] + side[0], p[1], p[2] + side[2]], [q[0] + side[0], q[1], q[2] + side[2]], [q[0] - side[0], q[1], q[2] - side[2]], [p[0] - side[0], p[1], p[2] - side[2]], C.foam);
    }
  }
  return g;
}

// =============================================================================================
// Gates: piers, iron leaves, guard cabin, boom barrier, name wall, small wall piers
// =============================================================================================
// kind: 'main' (granite, 4.4 m, carries a lantern), 'gate' (3.2 m, ball finial), 'minor' (2.7 m)
export const PIER = {
  main: { w: 1.5, h: 4.0, top: 4.72 },      // top = where the lantern cage stands
  gate: { w: 1.1, h: 3.0 },
  minor: { w: 0.8, h: 2.5 },
  corner: { w: 1.0, h: 2.45 },
};
export function gatePier(C, kind = 'gate') {
  const g = new Geo(), { w, h } = PIER[kind], a = w / 2;
  if (kind === 'corner') {                                                               // plain pier on a wall corner
    g.box(-a, a, 0, h, -a, a, C.wall, 'tb');
    g.box(-a - 0.08, a + 0.08, h, h + 0.14, -a - 0.08, a + 0.08, C.wallCap, 'b');
    g.frustum(4, (a + 0.02) * Math.SQRT2, 0.12, h + 0.14, h + 0.42, C.wallCap, { rot: Q });
    return g;
  }
  const main = kind === 'main', body = main ? C.stone : C.gate, cap = main ? C.stoneLight : C.wallCap;
  g.box(-a - 0.12, a + 0.12, 0, 0.42, -a - 0.12, a + 0.12, main ? C.stoneDark : C.stoneDark, 'b');
  g.box(-a, a, 0.42, h, -a, a, body, 'tb');
  if (main) for (const y of [1.2, 2.0, 2.8]) g.box(-a - 0.03, a + 0.03, y, y + 0.1, -a - 0.03, a + 0.03, C.stoneDark, 'tb');   // rusticated joints
  g.box(-a - 0.05, a + 0.05, h - 0.5, h - 0.38, -a - 0.05, a + 0.05, cap, 'tb');           // necking
  g.box(-a - 0.16, a + 0.16, h, h + 0.18, -a - 0.16, a + 0.16, C.trim, 'b');               // cornice
  g.box(-a - 0.06, a + 0.06, h + 0.18, h + 0.32, -a - 0.06, a + 0.06, cap, 'b');
  if (main) {
    g.frustum(4, (a + 0.06) * Math.SQRT2, 0.42, h + 0.32, h + 0.6, cap, { rot: Q });
    g.box(-0.24, 0.24, h + 0.6, h + 0.72, -0.24, 0.24, C.stoneDark, 'b');                 // lantern seat  (top = h + 0.72)
  } else if (kind === 'gate') {
    g.frustum(4, (a + 0.06) * Math.SQRT2, 0.2, h + 0.32, h + 0.62, cap, { rot: Q });
    g.ball(0, h + 0.84, 0, 0.27, C.stoneLight, 0);
  } else {
    g.frustum(4, (a + 0.06) * Math.SQRT2, 0, h + 0.32, h + 0.66, cap, { rot: Q });
  }
  return g;
}
// one wrought-iron leaf: hinge on the Y axis at x = 0, leaf along +X
export function gateLeaf(C, len = 3.6, height = 2.1) {
  const g = new Geo(), y0 = 0.14, y1 = y0 + height;
  g.box(0, 0.08, y0, y1 + 0.1, -0.04, 0.04, C.ironDark, 'b'); g.box(len - 0.08, len, y0, y1 + 0.1, -0.04, 0.04, C.ironDark, 'b');
  for (const y of [y0 + 0.06, y0 + height * 0.5, y1 - 0.08]) g.box(0.08, len - 0.08, y - 0.035, y + 0.035, -0.03, 0.03, C.ironDark);
  const n = Math.max(3, Math.round((len - 0.16) / 0.27));
  for (let i = 1; i < n; i++) {
    const x = 0.08 + (i / n) * (len - 0.16), rise = Math.sin((i / n) * Math.PI) * 0.22;      // tops follow a shallow arch
    g.rod([x, y0 + 0.06, 0], [x, y1 + rise, 0], 0.022, 3, C.iron);
    g.frustum(4, 0.045, 0, y1 + rise, y1 + rise + 0.16, C.brass, { cx: x, rot: Q });
  }
  return g;
}
export function guardCabin(C) {
  const g = new Geo(), a = 1.15;
  g.box(-a - 0.15, a + 0.15, 0, 0.18, -a - 0.15, a + 0.15, C.stoneDark, 'b');
  g.box(-a, a, 0.18, 2.4, -a, a, C.plaster, 'tb');
  g.box(-a - 0.02, a + 0.02, 0.18, 0.95, -a - 0.02, a + 0.02, C.gate, 'tb');               // dado
  g.box(-0.8, 0.8, 1.05, 1.95, a, a + 0.02, C.window, 'k'); g.box(-0.88, 0.88, 0.97, 1.05, a - 0.02, a + 0.1, C.trim);     // front window + sill
  g.box(-0.03, 0.03, 1.05, 1.95, a + 0.02, a + 0.035, C.trim, 'k');
  g.box(a - 0.01, a + 0.02, 1.05, 1.95, -0.3, 0.8, C.window, 'l'); g.box(-a - 0.02, -a + 0.01, 1.05, 1.95, 0.0, 0.8, C.window, 'r');   // side windows
  g.box(-a - 0.02, -a, 0.18, 2.0, -0.95, -0.4, C.door, 'r');                                // door on the left side
  g.frustum(4, (a + 0.42) * Math.SQRT2, (a + 0.42) * Math.SQRT2, 2.4, 2.5, C.trim, { rot: Q, bottom: true, top: false });
  g.frustum(4, (a + 0.42) * Math.SQRT2, 0.3, 2.5, 3.3, C.tile, { rot: Q, colTop: C.tileDark });
  g.frustum(4, 0.1, 0, 3.3, 3.62, C.brass, { rot: Q });
  return g;
}
// boom barrier, raised. Post at the origin, boom swings over +X.
export function boomBarrier(C, len = 4.4, angle = 1.2) {
  const g = new Geo();
  g.box(-0.16, 0.16, 0, 1.05, -0.16, 0.16, C.trim, 'b'); g.box(-0.18, 0.18, 0.8, 0.95, -0.18, 0.18, C.red, 'tb');
  const ca = Math.cos(angle), sa = Math.sin(angle), n = 6;
  for (let i = 0; i < n; i++) {
    const t0 = -0.5 + (i / n) * (len + 0.5), t1 = -0.5 + ((i + 1) / n) * (len + 0.5);
    g.beam([ca * t0, 0.98 + sa * t0, 0.2], [ca * t1, 0.98 + sa * t1, 0.2], 0.11, 0.07, i % 2 ? C.trim : C.red, { caps: i === 0 || i === n - 1, up: [0, 0, 1] });
  }
  return g;
}
// a stretch of granite name wall, length along X centred on the origin, outer face = +Z.
// The lettering itself is a textured quad added by props.js on the recessed panel.
export const NAME_WALL = { h: 2.95, t: 1.1, panelY: [0.95, 2.35] };
export function nameWall(C, len) {
  const g = new Geo(), a = len / 2, t = NAME_WALL.t / 2, h = NAME_WALL.h;
  g.box(-a, a, 0, 0.5, -t - 0.08, t + 0.08, C.stoneDark, 'b');
  g.box(-a, a, 0.5, h, -t, t, C.stone, 'tb');
  g.box(-a - 0.05, a + 0.05, h, h + 0.16, -t - 0.12, t + 0.12, C.trim, 'b');
  g.box(-a, a, h + 0.16, h + 0.3, -t - 0.02, t + 0.02, C.stoneLight, 'b');
  // raised frame round the name panel, on both faces
  for (const s of [-1, 1]) {
    const z0 = s > 0 ? t : -t - 0.06, z1 = s > 0 ? t + 0.06 : -t, y0 = NAME_WALL.panelY[0] - 0.12, y1 = NAME_WALL.panelY[1] + 0.12, x = a - 0.45;
    g.box(-x, x, y0, y0 + 0.1, z0, z1, C.stoneLight); g.box(-x, x, y1 - 0.1, y1, z0, z1, C.stoneLight);
    g.box(-x, -x + 0.1, y0 + 0.1, y1 - 0.1, z0, z1, C.stoneLight, 'tb'); g.box(x - 0.1, x, y0 + 0.1, y1 - 0.1, z0, z1, C.stoneLight, 'tb');
  }
  return g;
}

// =============================================================================================
// Sign boards (posts and board body; the lettered faces are textured quads from signs.js)
// =============================================================================================
export const BOARD = { w: 2.5, h: 1.05, y: 0.95, t: 0.07 };      // y = underside of the board
export function nameBoard(C) {
  const g = new Geo(), { w, h, y, t } = BOARD;
  for (const x of [-w / 2 + 0.22, w / 2 - 0.22]) {
    g.box(x - 0.05, x + 0.05, 0, y + h + 0.12, -0.05, 0.05, C.iron, 'b');
    g.frustum(4, 0.09, 0, y + h + 0.12, y + h + 0.26, C.brass, { cx: x, rot: Q });
  }
  g.box(-w / 2, w / 2, y, y + h, -t / 2, t / 2, C.iron);            // the faces get covered by the lettered quads
  return g;
}
// finger post: arrows = [{ angle (rad, about Y, 0 = +X), y }]
export function fingerPost(C, arrows) {
  const g = new Geo();
  g.frustum(6, 0.16, 0.12, 0, 0.3, C.ironDark); g.frustum(6, 0.06, 0.05, 0.3, 3.05, C.iron, { top: false });
  g.frustum(6, 0.09, 0.09, 3.05, 3.12, C.brass); g.ball(0, 3.24, 0, 0.11, C.brass, 0);
  for (const ar of arrows) {
    g.at(0, ar.y, 0, ar.angle, (k) => {
      const L = 1.25, hgt = 0.24, tk = 0.035;
      // a painted blade (green or red) with a cream line of lettering on both faces
      k.extrude([[0.06, -hgt / 2], [L - 0.18, -hgt / 2], [L, 0], [L - 0.18, hgt / 2], [0.06, hgt / 2]], -tk / 2, tk / 2, ar.col || C.board);
      const lt = C.boardText || C.trim;
      k.box(0.16, L - 0.34, -0.03, 0.03, tk / 2, tk / 2 + 0.004, lt, 'k'); k.box(0.16, L - 0.34, -0.03, 0.03, -tk / 2 - 0.004, -tk / 2, lt, 'f');
    });
  }
  return g;
}

// =============================================================================================
// Small dressing: a terracotta pot with a clipped shrub, a round brass seal plate
// =============================================================================================
export function potPlant(C, r = 0.42) {
  const g = new Geo();
  g.lathe([[r * 0.72, 0], [r, r * 1.1], [r * 1.08, r * 1.18], [r * 0.98, r * 1.24]], 8, [C.pot, C.pot.clone().multiplyScalar(1.08), C.pot], { bottom: false, top: false });
  g.ngon(8, r * 0.95, r * 1.16, C.woodDark);
  g.ball(0, r * 1.62, 0, r * 0.95, C.potPlant, 0, 0.82);
  return g;
}
// a disc facing +Z standing in the XY plane at z = 0 (centre at x, y)
export function sealPlate(C, x, y, r = 0.34) {
  const g = new Geo();
  g.inFrame(new THREE.Matrix4().makeRotationX(H).setPosition(x, y, 0), (k) => {
    k.frustum(12, r, r, -0.04, 0, C.brass, { top: true });
    k.frustum(12, r * 0.72, r * 0.72, 0, 0.012, C.brass.clone().multiplyScalar(0.78), { top: true });
    k.frustum(6, r * 0.32, r * 0.32, 0.012, 0.022, C.brass, { top: true });
  });
  return g;
}
