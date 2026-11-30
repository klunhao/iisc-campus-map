// Low-poly models of campus life (owner: life): a walker, a cyclist on an Indian roadster,
// a Transvahan e-rickshaw and a dozing dog. Built once, drawn instanced (see shaders.js).
//
// Conventions: metres, Y up, the model stands on Y = 0 around its own origin and faces +Z;
// its left is +X. Every vertex carries
//   color   fixed colour (or a shade multiplier for instance-coloured parts)
//   aPart   x limb    which bone moves it (per model, see the LIMB tables)
//           y slot    0 = fixed colour, 1..6 = take the instance colour from that slot
//           z w       position along a bone (cyclist legs), else 0
//           w flag    0 = always drawn, k = drawn only if bit k-1 of the instance flags is set
// Triangles face outwards (each primitive is convex; faces are turned away from its centre).
import * as THREE from 'three';

export const LIMB = {
  walker: { body: 0, legL: 1, legR: 2, armL: 3, armR: 4, head: 5 },
  cyclist: { body: 0, thighL: 1, shinL: 2, thighR: 3, shinR: 4, head: 5, wheelF: 6, wheelR: 7, armL: 8, armR: 9 },
  rick: { body: 0, wheelF: 6, wheelR: 7, head: 5 },
  dog: { body: 1, head: 2, tail: 3, still: 0 },
};
// walker flags (instance bit -> part): 1 backpack, 2 kurta, 3 long hair, 4 shoulder bag, 5 dupatta,
// 6 cap (the guards' beret). Walker colour slots: 1 skin, 2 hair, 3 shirt / kurta, 4 trousers (and
// the beret), 5 bags, 6 dupatta.
export const FLAG = { bag: 1, kurta: 2, longHair: 3, sling: 4, dupatta: 5, cap: 6 };

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _u = new THREE.Vector3(), _c = new THREE.Vector3();
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion();

export class Kit {
  constructor() {
    this.P = []; this.C = []; this.A = [];
    this.col = new THREE.Color(1, 1, 1);
    this.limb = 0; this.slot = 0; this.flag = 0;
    this.m = new THREE.Matrix4(); this.stack = [];
  }
  colour(c) { this.col.set(c); return this; }
  part(limb, slot = 0, flag = 0) { this.limb = limb; this.slot = slot; this.flag = flag; return this; }
  push(m) { this.stack.push(this.m.clone()); this.m.multiply(m); return this; }
  pop() { this.m.copy(this.stack.pop()); return this; }
  // run fn in a frame at (x, y, z) rotated by euler (rx, ry, rz)
  at(x, y, z, rx, ry, rz, fn) {
    _m.makeRotationFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')).setPosition(x, y, z);
    this.push(_m); fn(this); return this.pop();
  }

  _vert(p, w) {
    _v.set(p[0], p[1], p[2]).applyMatrix4(this.m);
    this.P.push(_v.x, _v.y, _v.z);
    this.C.push(this.col.r, this.col.g, this.col.b);
    this.A.push(this.limb, this.slot, w ?? 0, this.flag);
  }
  // triangle, turned to face away from `centre` (local coords); w0..w2 = bone weights
  tri(a, b, c, centre, wa, wb, wc) {
    _u.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    _w.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    _u.cross(_w);
    _c.set((a[0] + b[0] + c[0]) / 3 - centre[0], (a[1] + b[1] + c[1]) / 3 - centre[1], (a[2] + b[2] + c[2]) / 3 - centre[2]);
    if (_u.dot(_c) < 0) { this._vert(a, wa); this._vert(c, wc); this._vert(b, wb); }
    else { this._vert(a, wa); this._vert(b, wb); this._vert(c, wc); }
    return this;
  }
  quad(a, b, c, d, centre, w) {
    this.tri(a, b, c, centre, w?.[0], w?.[1], w?.[2]);
    return this.tri(a, c, d, centre, w?.[0], w?.[2], w?.[3]);
  }
  // axis-aligned box; `top` scales the top face (x, z) for a taper; skip = faces to leave out
  box(x0, y0, z0, x1, y1, z1, top = 1, topZ = top) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    const b = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
    const t = [[cx - hx * top, y1, cz - hz * topZ], [cx + hx * top, y1, cz - hz * topZ], [cx + hx * top, y1, cz + hz * topZ], [cx - hx * top, y1, cz + hz * topZ]];
    const C = [cx, (y0 + y1) / 2, cz];
    this.quad(b[0], b[1], b[2], b[3], C); this.quad(t[0], t[1], t[2], t[3], C);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(b[i], b[j], t[j], t[i], C); }
    return this;
  }
  // a box from point a to point b (a beam) with half sizes hx (side) and hy (up-ish)
  beam(a, b, hx, hy = hx) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const dir = B.clone().sub(A).normalize();
    _q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    _m.compose(A, _q, new THREE.Vector3(1, 1, 1));
    this.push(_m); this.box(-hx, -hy, 0, hx, hy, L); return this.pop();
  }
  // n-sided frustum around the Y axis at (cx, cz): radii r0 (bottom) r1 (top), depth scale sz
  prism(n, r0, r1, y0, y1, cx = 0, cz = 0, sz = 1, rot = Math.PI / n, caps = true) {
    const C = [cx, (y0 + y1) / 2, cz], ring = (r, y) => Array.from({ length: n }, (_, i) => { const a = rot + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * sz]; });
    const b = ring(r0, y0), t = ring(r1, y1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(b[i], b[j], t[j], t[i], C); }
    if (caps) for (let i = 1; i + 1 < n; i++) { this.tri(b[0], b[i], b[i + 1], C); this.tri(t[0], t[i], t[i + 1], C); }
    return this;
  }
  // ellipsoid from an icosahedron (detail 0 or 1)
  blob(cx, cy, cz, rx, ry, rz, detail = 0) {
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, C = [cx, cy, cz];
    for (let i = 0; i < p.count; i += 3) {
      const v = (k) => [cx + p.getX(k) * rx, cy + p.getY(k) * ry, cz + p.getZ(k) * rz];
      this.tri(v(i), v(i + 1), v(i + 2), C);
    }
    g.dispose(); return this;
  }
  // wheel: a ring of n short beams in the Y-Z plane around (x, y, z), plus two spokes
  wheel(x, y, z, r, tube, width, n = 10, spokes = 2) {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2;
      this.beam([x, y + Math.cos(a0) * r, z + Math.sin(a0) * r], [x, y + Math.cos(a1) * r, z + Math.sin(a1) * r], width, tube);
    }
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI + 0.4;
      this.beam([x, y + Math.cos(a) * r, z + Math.sin(a) * r], [x, y - Math.cos(a) * r, z - Math.sin(a) * r], width, tube);
    }
    return this;
  }
  // a box in bone space: x = side, y = across the bone, w = along the bone (0..1)
  bone(w0, w1, x0, x1, y0, y1) {
    const L = 0.45, C = [(x0 + x1) / 2, (y0 + y1) / 2, (w0 + w1) / 2 * L];
    const v = (x, y, w) => [[x, y, w * L], w];
    const c = [v(x0, y0, w0), v(x1, y0, w0), v(x1, y1, w0), v(x0, y1, w0), v(x0, y0, w1), v(x1, y0, w1), v(x1, y1, w1), v(x0, y1, w1)];
    const f = (a, b, cc, d) => {
      this.tri(c[a][0], c[b][0], c[cc][0], C, c[a][1], c[b][1], c[cc][1]);
      this.tri(c[a][0], c[cc][0], c[d][0], C, c[a][1], c[cc][1], c[d][1]);
    };
    f(0, 1, 2, 3); f(4, 5, 6, 7); f(0, 1, 5, 4); f(1, 2, 6, 5); f(2, 3, 7, 6); f(3, 0, 4, 7);
    return this;
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('aPart', new THREE.Float32BufferAttribute(this.A, 4));
    g.computeVertexNormals();
    return g;
  }
}

// ---------------------------------------------------------------------------------- walker
// 1.72 m tall before the per-instance size. Slightly big head, chunky limbs: reads at 15 px.
// Pivots used by the shader: hips y 0.86, shoulders y 1.40, neck y 1.47.
export function walkerGeometry(C) {
  const k = new Kit(), L = LIMB.walker, white = '#ffffff';
  for (const s of [1, -1]) {
    const leg = s > 0 ? L.legL : L.legR;
    k.part(leg, 4).colour(white).box(s * 0.022, 0.07, -0.068, s * 0.142, 0.88, 0.068, 1.12);       // trouser leg
    k.part(leg).colour(C.shoe).box(s * 0.03, 0, -0.085, s * 0.138, 0.085, 0.15);                     // shoe
    const arm = s > 0 ? L.armL : L.armR;
    k.part(arm, 3).colour(white).box(s * 0.178, 1.1, -0.052, s * 0.27, 1.42, 0.052, 0.95);         // sleeve
    k.part(arm, 1).colour(white).box(s * 0.186, 0.85, -0.045, s * 0.262, 1.11, 0.045);              // forearm
    k.part(arm, 1).colour(white).box(s * 0.188, 0.77, -0.05, s * 0.26, 0.86, 0.05, 0.85);          // hand
  }
  k.part(L.body, 4).colour(white).prism(6, 0.158, 0.162, 0.8, 0.94, 0, 0, 0.66);                    // seat of the trousers
  k.part(L.body, 3).colour(white).prism(6, 0.162, 0.19, 0.9, 1.4, 0, 0, 0.62);                      // shirt
  k.part(L.body, 3).colour(white).prism(6, 0.19, 0.11, 1.4, 1.47, 0, 0, 0.62);                      // shoulders
  k.part(L.body, 1).colour(white).prism(5, 0.052, 0.05, 1.44, 1.52);                                // neck
  k.part(L.head, 1).colour(white).blob(0, 1.6, 0.012, 0.112, 0.128, 0.118, 1);                      // head
  k.part(L.head, 2).colour(white).blob(0, 1.648, -0.02, 0.121, 0.1, 0.124, 1);                      // hair
  k.part(L.head, 2, FLAG.longHair).colour(white).box(-0.085, 1.27, -0.155, 0.085, 1.62, -0.06, 0.9);   // long hair / plait
  k.part(L.body, 3, FLAG.kurta).colour(white).prism(6, 0.22, 0.17, 0.5, 0.93, 0, 0.004, 0.7);     // kurta below the waist
  // dupatta: a soft band round the shoulders, a V on the chest, one end down the back
  k.part(L.body, 6, FLAG.dupatta).colour(white).box(-0.192, 1.375, -0.122, 0.192, 1.455, 0.126);
  k.beam([0.15, 1.41, 0.1], [0.012, 1.2, 0.134], 0.026, 0.02).beam([-0.15, 1.41, 0.1], [-0.012, 1.2, 0.134], 0.026, 0.02);
  k.box(0.035, 0.98, -0.136, 0.15, 1.42, -0.112);
  k.part(L.head, 4, FLAG.cap).colour(white).blob(0.012, 1.692, -0.008, 0.132, 0.05, 0.134, 1);       // beret
  k.part(L.body, 5, FLAG.bag).colour(white).box(-0.135, 0.98, -0.215, 0.135, 1.36, -0.085, 0.92);  // backpack
  k.part(L.body, 5, FLAG.sling).colour(white).box(-0.24, 0.86, -0.06, -0.19, 1.08, 0.12);          // shoulder bag
  k.part(L.body, 5, FLAG.sling).colour(white).beam([-0.21, 1.06, 0.03], [0.14, 1.44, 0.02], 0.018, 0.012);
  return k.geometry();
}

// --------------------------------------------------------------------------------- cyclist
// A black roadster (the campus "Hero" cycle) with an upright rider. Legs are bones the shader
// bends: thigh hip -> knee, shin knee -> pedal (two-bone IK on the crank angle).
export const BIKE = { hubR: [0.33, -0.52], hubF: [0.33, 0.53], wheelR: 0.33, crank: [0.3, -0.07], crankR: 0.16, hip: [0.94, -0.25], hipX: 0.095, thigh: 0.44, shin: 0.46 };
export function cyclistGeometry(C) {
  const k = new Kit(), L = LIMB.cyclist, white = '#ffffff';
  const [hy, hzR] = BIKE.hubR, hzF = BIKE.hubF[1], r = BIKE.wheelR;
  // wheels (spin about their hubs)
  k.part(L.wheelR).colour(C.tyre).wheel(0, hy, hzR, r, 0.026, 0.024, 10, 0);
  k.part(L.wheelR).colour(C.spoke).wheel(0, hy, hzR, r * 0.9, 0.012, 0.012, 0, 2);
  k.part(L.wheelF).colour(C.tyre).wheel(0, hy, hzF, r, 0.026, 0.024, 10, 0);
  k.part(L.wheelF).colour(C.spoke).wheel(0, hy, hzF, r * 0.9, 0.012, 0.012, 0, 2);
  // frame in the instance's bike colour (slot 5)
  k.part(L.body, 5).colour(white);
  const bb = [0, 0.3, -0.07], seat = [0, 0.82, -0.27], head = [0, 0.86, 0.35], headLo = [0, 0.7, 0.39];
  k.beam(bb, seat, 0.02).beam([0, 0.8, -0.25], [0, 0.82, 0.35], 0.019).beam(bb, headLo, 0.022);
  k.beam(bb, [0, hy, hzR], 0.016).beam([0, 0.79, -0.25], [0, hy, hzR], 0.014);
  k.beam(headLo, head, 0.024).beam([0, 0.72, 0.39], [0, hy, hzF], 0.016);
  k.beam([0, 0.6, hzR - 0.05], [0, 0.62, hzR + 0.22], 0.05, 0.012);                    // rear mudguard
  k.part(L.body).colour(C.metal);
  k.beam(head, [0, 0.99, 0.32], 0.016).beam([-0.27, 0.98, 0.22], [0.27, 0.98, 0.22], 0.014);   // stem, handlebar
  k.beam([0, 0.99, 0.32], [0.16, 0.98, 0.24], 0.012).beam([0, 0.99, 0.32], [-0.16, 0.98, 0.24], 0.012);
  k.box(-0.075, 0.69, hzR - 0.2, 0.075, 0.71, hzR + 0.12);                                     // carrier
  k.part(L.body).colour(C.saddle).box(-0.075, 0.84, -0.4, 0.075, 0.9, -0.17, 0.85);            // saddle
  // rider: torso leans forward from the hips
  const hip = BIKE.hip;
  k.at(0, hip[0], hip[1], 0.33, 0, 0, () => {
    k.part(L.body, 4).colour(white).prism(6, 0.16, 0.16, -0.06, 0.1, 0, 0, 0.7);                // trousers at the seat
    k.part(L.body, 3).colour(white).prism(6, 0.16, 0.188, 0.04, 0.5, 0, 0, 0.62);
    k.part(L.body, 3).colour(white).prism(6, 0.188, 0.11, 0.5, 0.56, 0, 0, 0.62);
    k.part(L.body, 5 + 1, 1).colour(white).box(-0.13, 0.12, -0.2, 0.13, 0.48, -0.075, 0.92);    // backpack (slot 6, flag 1)
    k.part(L.body, 1).colour(white).prism(5, 0.05, 0.048, 0.53, 0.6);
  });
  // head sits on the leaning torso; shoulders at hip + rot(0.33) * (0, 0.53, 0)
  const sY = hip[0] + Math.cos(0.33) * 0.53, sZ = hip[1] + Math.sin(0.33) * 0.53;
  k.part(L.head, 1).colour(white).blob(0, sY + 0.16, sZ + 0.06, 0.112, 0.128, 0.118, 1);
  k.part(L.head, 2).colour(white).blob(0, sY + 0.205, sZ + 0.03, 0.121, 0.1, 0.124, 1);
  // arms: shoulder -> grip, sleeve then forearm
  for (const s of [1, -1]) {
    const arm = s > 0 ? L.armL : L.armR, sh = [s * 0.2, sY - 0.04, sZ], el = [s * 0.235, sY - 0.25, sZ + 0.2], gr = [s * 0.25, 0.99, 0.22];
    k.part(arm, 3).colour(white).beam(sh, el, 0.045, 0.05);
    k.part(arm, 1).colour(white).beam(el, gr, 0.038, 0.04);
  }
  // legs (bone space): x side offset, y across the bone, w along it
  for (const s of [1, -1]) {
    const th = s > 0 ? L.thighL : L.thighR, sn = s > 0 ? L.shinL : L.shinR;
    k.part(th, 4).colour(white).bone(-0.06, 1.04, -0.065, 0.065, -0.075, 0.075);
    k.part(sn, 4).colour(white).bone(0, 0.9, -0.055, 0.055, -0.06, 0.06);
    k.part(sn).colour(C.shoe).bone(0.88, 1.06, -0.055, 0.055, -0.07, 0.16);
  }
  return k.geometry();
}

// ------------------------------------------------------------------------------ e-rickshaw
// Transvahan, the campus e-rickshaw shuttle: three wheels, open sides, a canopy in the line's
// colour (slot 1). 2.7 m long, 1.1 m wide. Flags 1..5 seat passengers.
export function rickGeometry(C) {
  const k = new Kit(), L = LIMB.rick, white = '#ffffff';
  // wheels: small discs with a hub (spin)
  // discs turned into the Y-Z plane (axle along X)
  const disc = (limb, x, y, z, r) => k.at(x, y, z, 0, 0, Math.PI / 2, () => {
    k.part(limb).colour(C.tyre).prism(8, r, r, -0.07, 0.07);
    k.part(limb).colour(C.metal).prism(4, r * 0.45, r * 0.45, -0.08, 0.08);
  });
  disc(L.wheelF, 0, 0.22, 1.0, 0.22);
  disc(L.wheelR, 0.5, 0.24, -0.78, 0.24); disc(L.wheelR, -0.5, 0.24, -0.78, 0.24);
  // chassis and body
  k.part(L.body).colour(C.rickFloor).box(-0.5, 0.33, -1.16, 0.5, 0.44, 0.8);
  k.part(L.body).colour(C.rickBody);
  for (const s of [1, -1]) {
    k.box(s * 0.47, 0.3, -1.16, s * 0.535, 0.74, 0.5);                                       // side skirt
    k.box(s * 0.5, 0.38, -1.0, s * 0.55, 0.42, -0.5);                                         // rear mudguard step
  }
  k.box(-0.535, 0.3, -1.22, 0.535, 0.98, -1.12);                                              // back panel
  k.box(-0.34, 0.3, 0.5, 0.34, 1.0, 1.22, 0.78, 0.86);                                        // front cowl
  k.part(L.body).colour(C.rickBand);
  for (const s of [1, -1]) k.box(s * 0.53, 0.55, -1.17, s * 0.56, 0.66, 0.5);                // side band
  k.box(-0.545, 0.55, -1.25, 0.545, 0.66, -1.2);
  k.box(-0.3, 0.26, 1.02, 0.3, 0.36, 1.24);                                                    // front bumper
  k.part(L.body).colour(C.rickLight).box(-0.09, 0.74, 1.18, 0.09, 0.86, 1.25);               // headlamp
  k.part(L.body).colour(C.rickGlass).at(0, 1.0, 0.74, -0.22, 0, 0, () => k.box(-0.42, 0, -0.02, 0.42, 0.66, 0.02));
  k.part(L.body).colour(C.rickPost);
  k.beam([-0.3, 1.04, 0.66], [0.3, 1.04, 0.66], 0.018);                                         // handlebar
  for (const s of [1, -1]) {
    k.beam([s * 0.5, 0.44, -1.13], [s * 0.55, 1.73, -1.2], 0.022);
    k.beam([s * 0.36, 0.98, 0.78], [s * 0.55, 1.73, 0.86], 0.022);
    k.beam([s * 0.5, 0.72, -0.28], [s * 0.55, 1.73, -0.28], 0.02);
  }
  // canopy: line colour, cream rim
  k.part(L.body, 1).colour(white).box(-0.62, 1.73, -1.34, 0.62, 1.84, 0.98, 0.97, 0.98);
  k.part(L.body).colour(C.rickBody).box(-0.63, 1.7, -1.35, 0.63, 1.74, 0.99);
  k.part(L.body, 1).colour(white).box(-0.5, 1.56, 0.88, 0.5, 1.72, 0.97);                      // route board
  // seats
  k.part(L.body).colour(C.rickSeat);
  k.box(-0.26, 0.64, 0.22, 0.26, 0.74, 0.52); k.box(-0.26, 0.74, 0.18, 0.26, 1.06, 0.26);
  k.box(-0.47, 0.66, -0.5, 0.47, 0.76, -0.08); k.box(-0.47, 0.76, -0.56, 0.47, 1.16, -0.46);
  k.box(-0.47, 0.66, -1.1, 0.47, 0.76, -0.64); k.box(-0.47, 0.76, -0.62, 0.47, 1.12, -0.54);
  // driver: grey-blue uniform shirt, dark trousers
  seated(k, 0, 0.74, 0.36, 0, C.guardShirt, C.guardPants, C.skin[2], C.hair[0], 0, true);
  // passengers (flags 1..5): three facing forward, two facing back
  const shirts = C.shirt;
  seated(k, -0.28, 0.76, -0.26, 0, shirts[1], C.pants[0], C.skin[1], C.hair[1], 1);
  seated(k, 0.02, 0.76, -0.26, 0, shirts[4], C.pants[2], C.skin[0], C.hair[0], 2);
  seated(k, 0.3, 0.76, -0.26, 0, shirts[6], C.pants[4], C.skin[2], C.hair[3], 3);
  seated(k, -0.2, 0.76, -0.86, Math.PI, shirts[3], C.pants[1], C.skin[1], C.hair[0], 4);
  seated(k, 0.2, 0.76, -0.86, Math.PI, shirts[9], C.pants[3], C.skin[3], C.hair[2], 5);
  return k.geometry();
}
// a seated person (fixed colours) on a seat at (x, y, z) facing ry; flag gates the whole figure
function seated(k, x, y, z, ry, shirt, pants, skin, hair, flag, drives = false) {
  k.at(x, y, z, 0, ry, 0, () => {
    k.part(0, 0, flag);
    k.colour(pants).box(-0.15, 0, -0.12, 0.15, 0.12, 0.26);                                      // thighs on the seat
    k.colour(pants).box(-0.14, -0.4, 0.18, 0.14, 0.02, 0.3);                                     // shins
    k.colour(shirt).prism(6, 0.155, 0.18, 0.08, 0.56, 0, -0.04, 0.62);
    k.colour(shirt).prism(6, 0.18, 0.1, 0.56, 0.62, 0, -0.04, 0.62);
    k.colour(skin).blob(0, 0.73, -0.02, 0.105, 0.12, 0.11, 1);
    k.colour(hair).blob(0, 0.775, -0.05, 0.113, 0.094, 0.116, 1);
    for (const s of [1, -1]) {
      if (drives) { k.colour(shirt).beam([s * 0.19, 0.52, -0.04], [s * 0.24, 0.32, 0.14], 0.04); k.colour(skin).beam([s * 0.24, 0.32, 0.14], [s * 0.28, 0.3, 0.32], 0.034); }
      else { k.colour(shirt).beam([s * 0.19, 0.52, -0.04], [s * 0.21, 0.26, 0.02], 0.04); k.colour(skin).beam([s * 0.21, 0.26, 0.02], [s * 0.16, 0.14, 0.18], 0.034); }
    }
  });
  k.part(0, 0, 0);
}

// ------------------------------------------------------------------------------------- dog
// A street dog asleep on the grass: curled body, head on the forepaws, tail tucked round.
// slot 1 = coat, slot 2 = patches. Limbs: 1 body (breathes), 2 head (lifts, ears), 3 tail.
export function dogGeometry(C) {
  const k = new Kit(), L = LIMB.dog, white = '#ffffff';
  k.part(L.body, 1).colour(white).blob(0, 0.15, -0.02, 0.19, 0.145, 0.34, 1);                 // body
  k.part(L.body, 2).colour(white).blob(0.035, 0.165, 0.16, 0.15, 0.13, 0.15, 1);              // chest patch
  k.part(L.body, 1).colour(white).blob(0.13, 0.11, -0.19, 0.085, 0.09, 0.15, 0);              // folded hind leg
  k.part(L.still, 1).colour(white).box(0.0, 0.0, 0.2, 0.07, 0.055, 0.46);                     // forepaws
  k.part(L.still, 1).colour(white).box(0.085, 0.0, 0.2, 0.15, 0.055, 0.44);
  k.part(L.head, 1).colour(white).blob(0.06, 0.14, 0.39, 0.095, 0.08, 0.105, 1);              // head
  k.part(L.head, 2).colour(white).box(0.035, 0.1, 0.45, 0.095, 0.16, 0.56, 0.85);             // muzzle
  k.part(L.head).colour(C.nose).box(0.05, 0.13, 0.555, 0.08, 0.16, 0.575);
  k.part(L.head, 1).colour(white).box(-0.005, 0.19, 0.35, 0.045, 0.27, 0.39, 0.3);            // ears
  k.part(L.head, 1).colour(white).box(0.085, 0.19, 0.35, 0.135, 0.27, 0.39, 0.3);
  k.part(L.tail, 1).colour(white).beam([-0.1, 0.09, -0.33], [-0.2, 0.06, -0.14], 0.03).beam([-0.2, 0.06, -0.14], [-0.17, 0.05, 0.06], 0.026);
  return k.geometry();
}
