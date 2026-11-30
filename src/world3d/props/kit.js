// Low-poly modelling kit for street furniture (owner: props).
// A Geo collects positions, normals, vertex colours and a per-vertex "tint" flag into plain
// arrays; the same Geo is then either turned into a BufferGeometry for an InstancedMesh, or
// merged many times into one big static Geo (one draw call for hundreds of small things).
//
// Conventions: metres, Y up, an asset stands on Y = 0 around its own origin, its FRONT is +Z
// and its length runs along X. Colours are THREE.Color (linear), never strings.
// tint: vertices added while geo.tint = 1 take the instance colour (cars, bicycles, awnings):
//   in an InstancedMesh via the aTint attribute (see tintMaterial in props.js), in a static
//   merge by multiplying with the colour passed to merge().
import * as THREE from 'three';

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _r = new THREE.Vector3(), _n = new THREE.Vector3();
const _m = new THREE.Matrix4(), _nm = new THREE.Matrix3();
const TAU = Math.PI * 2;

export class Geo {
  constructor() {
    this.pos = []; this.nor = []; this.col = []; this.tin = []; this.idx = [];
    this.mat = new THREE.Matrix4(); this.nmat = new THREE.Matrix3(); this.stack = [];
    this.tint = 0; this.usesTint = false; this.identity = true;
  }
  get vertexCount() { return this.pos.length / 3; }
  get triCount() { return this.idx.length / 3; }

  // ---- frames -----------------------------------------------------------------------------
  push(m) { this.stack.push(this.mat.clone()); this.mat.multiply(m); this._sync(); return this; }
  pop() { this.mat.copy(this.stack.pop()); this._sync(); return this; }
  _sync() { this.nmat.getNormalMatrix(this.mat); this.identity = this.stack.length === 0; }
  // run fn in a frame moved to (x, y, z), turned ry about Y, optionally scaled
  at(x, y, z, ry, fn, sx = 1, sy = sx, sz = sx) {
    _m.makeRotationY(ry || 0); if (sx !== 1 || sy !== 1 || sz !== 1) _m.scale(_p.set(sx, sy, sz)); _m.setPosition(x, y, z);
    this.push(_m); fn(this); return this.pop();
  }
  // general frame from a Matrix4
  inFrame(m, fn) { this.push(m); fn(this); return this.pop(); }

  // ---- raw --------------------------------------------------------------------------------
  vert(x, y, z, nx, ny, nz, c) {
    if (!this.identity) {
      _p.set(x, y, z).applyMatrix4(this.mat); _n.set(nx, ny, nz).applyMatrix3(this.nmat).normalize();
      this.pos.push(_p.x, _p.y, _p.z); this.nor.push(_n.x, _n.y, _n.z);
    } else { this.pos.push(x, y, z); this.nor.push(nx, ny, nz); }
    this.col.push(c.r, c.g, c.b); this.tin.push(this.tint); if (this.tint) this.usesTint = true;
    return this.pos.length / 3 - 1;
  }
  // flat triangle / quad from points [x, y, z]; the winding given is the front
  tri(a, b, c, col) {
    _p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _q.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _r.crossVectors(_p, _q).normalize();
    const nx = _r.x, ny = _r.y, nz = _r.z;
    const i = this.vert(a[0], a[1], a[2], nx, ny, nz, col); this.vert(b[0], b[1], b[2], nx, ny, nz, col); this.vert(c[0], c[1], c[2], nx, ny, nz, col);
    this.idx.push(i, i + 1, i + 2); return this;
  }
  quad(a, b, c, d, col) {
    _p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _q.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); _r.crossVectors(_p, _q);
    if (_r.lengthSq() < 1e-12) { _p.set(c[0] - b[0], c[1] - b[1], c[2] - b[2]); _q.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); _r.crossVectors(_p, _q); }
    _r.normalize();
    const nx = _r.x, ny = _r.y, nz = _r.z;
    const i = this.vert(a[0], a[1], a[2], nx, ny, nz, col); this.vert(b[0], b[1], b[2], nx, ny, nz, col);
    this.vert(c[0], c[1], c[2], nx, ny, nz, col); this.vert(d[0], d[1], d[2], nx, ny, nz, col);
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  // quad whose front is made to face away from point `ref` (for convex solids: no winding to think about)
  quadOut(a, b, c, d, ref, col) {
    _p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _q.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]); _r.crossVectors(_p, _q);
    const cx = (a[0] + b[0] + c[0] + d[0]) / 4 - ref[0], cy = (a[1] + b[1] + c[1] + d[1]) / 4 - ref[1], cz = (a[2] + b[2] + c[2] + d[2]) / 4 - ref[2];
    return _r.x * cx + _r.y * cy + _r.z * cz >= 0 ? this.quad(a, b, c, d, col) : this.quad(d, c, b, a, col);
  }
  triOut(a, b, c, ref, col) {
    _p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); _q.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]); _r.crossVectors(_p, _q);
    const cx = (a[0] + b[0] + c[0]) / 3 - ref[0], cy = (a[1] + b[1] + c[1]) / 3 - ref[1], cz = (a[2] + b[2] + c[2]) / 3 - ref[2];
    return _r.x * cx + _r.y * cy + _r.z * cz >= 0 ? this.tri(a, b, c, col) : this.tri(c, b, a, col);
  }

  // ---- solids -----------------------------------------------------------------------------
  // axis-aligned box; `skip` is a string of faces to leave out: b(ottom) t(op) l(-x) r(+x) f(+z) k(-z)
  box(x0, x1, y0, y1, z0, z1, col, skip = '', colTop = null) {
    const A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y0, z1], D = [x0, y0, z1], E = [x0, y1, z0], F = [x1, y1, z0], G = [x1, y1, z1], H = [x0, y1, z1];
    if (!skip.includes('f')) this.quad(D, C, G, H, col);
    if (!skip.includes('k')) this.quad(B, A, E, F, col);
    if (!skip.includes('r')) this.quad(C, B, F, G, col);
    if (!skip.includes('l')) this.quad(A, D, H, E, col);
    if (!skip.includes('t')) this.quad(H, G, F, E, colTop || col);
    if (!skip.includes('b')) this.quad(A, B, C, D, col);
    return this;
  }
  // box given by centre and size
  cbox(cx, cy, cz, sx, sy, sz, col, skip = '', colTop = null) { return this.box(cx - sx / 2, cx + sx / 2, cy - sy / 2, cy + sy / 2, cz - sz / 2, cz + sz / 2, col, skip, colTop); }

  // n-sided frustum / prism / cone around the Y axis. r = circumradius. o: { cx, cz, rot,
  // top, bottom (caps, default top only), flat (faceted sides), sx, sz (ellipse), colTop }
  frustum(n, r0, r1, y0, y1, col, o = {}) {
    const cx = o.cx || 0, cz = o.cz || 0, rot = o.rot || 0, sx = o.sx || 1, sz = o.sz || 1;
    const flat = o.flat ?? n <= 4, h = y1 - y0, slope = r0 - r1;
    const P = (i, r, y) => { const a = rot + (i / n) * TAU; return [cx + Math.cos(a) * r * sx, y, cz + Math.sin(a) * r * sz]; };
    if (flat) {
      for (let i = 0; i < n; i++) {
        const b0 = P(i, r0, y0), b1 = P(i + 1, r0, y0), t0 = P(i, r1, y1), t1 = P(i + 1, r1, y1);
        if (r1 < 1e-6) this.tri(b0, t0, b1, col); else if (r0 < 1e-6) this.tri(b0, t0, t1, col); else this.quad(b0, t0, t1, b1, col);
      }
    } else {
      const base = this.vertexCount;
      for (let i = 0; i <= n; i++) {
        const a = rot + (i / n) * TAU, ca = Math.cos(a), sa = Math.sin(a);
        let nx = ca * h / sx, ny = slope, nz = sa * h / sz; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        this.vert(cx + ca * r0 * sx, y0, cz + sa * r0 * sz, nx, ny, nz, col);
        this.vert(cx + ca * r1 * sx, y1, cz + sa * r1 * sz, nx, ny, nz, col);
      }
      for (let i = 0; i < n; i++) {
        const b0 = base + i * 2, t0 = b0 + 1, b1 = b0 + 2, t1 = b0 + 3;
        if (r1 > 1e-6) this.idx.push(b0, t0, t1); if (r0 > 1e-6) this.idx.push(b0, t1, b1);
      }
    }
    if (o.top !== false && r1 > 1e-6) this.ngon(n, r1, y1, o.colTop || col, { cx, cz, rot, sx, sz });
    if (o.bottom && r0 > 1e-6) this.ngon(n, r0, y0, col, { cx, cz, rot, sx, sz, down: true });
    return this;
  }
  // flat n-gon cap at height y, facing up (or down)
  ngon(n, r, y, col, o = {}) {
    const cx = o.cx || 0, cz = o.cz || 0, rot = o.rot || 0, sx = o.sx || 1, sz = o.sz || 1, ny = o.down ? -1 : 1;
    const base = this.vertexCount;
    for (let i = 0; i < n; i++) { const a = rot + (i / n) * TAU; this.vert(cx + Math.cos(a) * r * sx, y, cz + Math.sin(a) * r * sz, 0, ny, 0, col); }
    for (let i = 1; i < n - 1; i++) { if (o.down) this.idx.push(base, base + i, base + i + 1); else this.idx.push(base, base + i + 1, base + i); }
    return this;
  }
  // turned profile [[r, y], ...] bottom to top. cols: one colour or one per segment.
  // o: { cx, cz, rot, soft (blend normals between segments: domes), top, bottom, sx, sz }
  lathe(profile, n, cols, o = {}) {
    const cx = o.cx || 0, cz = o.cz || 0, rot = o.rot || 0, sx = o.sx || 1, sz = o.sz || 1;
    const segN = [];
    for (let k = 0; k + 1 < profile.length; k++) { const dr = profile[k][0] - profile[k + 1][0], dy = profile[k + 1][1] - profile[k][1], l = Math.hypot(dr, dy) || 1; segN.push([dy / l, dr / l]); }   // [radial, up]
    for (let k = 0; k + 1 < profile.length; k++) {
      const [r0, y0] = profile[k], [r1, y1] = profile[k + 1], col = Array.isArray(cols) ? cols[Math.min(k, cols.length - 1)] : cols;
      let n0 = segN[k], n1 = segN[k];
      if (o.soft) {
        if (k > 0) n0 = [(segN[k][0] + segN[k - 1][0]) / 2, (segN[k][1] + segN[k - 1][1]) / 2];
        if (k + 1 < segN.length) n1 = [(segN[k][0] + segN[k + 1][0]) / 2, (segN[k][1] + segN[k + 1][1]) / 2];
      }
      const base = this.vertexCount;
      for (let i = 0; i <= n; i++) {
        const a = rot + (i / n) * TAU, ca = Math.cos(a), sa = Math.sin(a);
        let l = Math.hypot(n0[0], n0[1]) || 1; this.vert(cx + ca * r0 * sx, y0, cz + sa * r0 * sz, ca * n0[0] / l, n0[1] / l, sa * n0[0] / l, col);
        l = Math.hypot(n1[0], n1[1]) || 1; this.vert(cx + ca * r1 * sx, y1, cz + sa * r1 * sz, ca * n1[0] / l, n1[1] / l, sa * n1[0] / l, col);
      }
      for (let i = 0; i < n; i++) {
        const b0 = base + i * 2, t0 = b0 + 1, b1 = b0 + 2, t1 = b0 + 3;
        if (r1 > 1e-6) this.idx.push(b0, t0, t1); if (r0 > 1e-6) this.idx.push(b0, t1, b1);
      }
    }
    const last = profile[profile.length - 1], first = profile[0];
    const lastCol = Array.isArray(cols) ? cols[cols.length - 1] : cols, firstCol = Array.isArray(cols) ? cols[0] : cols;
    if (o.top !== false && last[0] > 1e-6) this.ngon(n, last[0], last[1], o.colTop || lastCol, { cx, cz, rot, sx, sz });
    if (o.bottom && first[0] > 1e-6) this.ngon(n, first[0], first[1], firstCol, { cx, cz, rot, sx, sz, down: true });
    return this;
  }
  // round bar from a to b ([x, y, z]); n sides, optional different end radius, optional caps
  rod(a, b, r, n, col, o = {}) {
    const r1 = o.r1 ?? r;
    _p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _p.length(); if (len < 1e-6) return this; _p.divideScalar(len);
    // e1 perpendicular to the axis, e3 = e1 x axis  (so e1, axis, e3 is right handed like X, Y, Z)
    if (Math.abs(_p.y) < 0.95) _q.set(0, 1, 0); else _q.set(1, 0, 0);
    _r.crossVectors(_q, _p).normalize();                 // e1
    _q.crossVectors(_r, _p).normalize();                 // e3
    const w = [_p.x, _p.y, _p.z], e1 = [_r.x, _r.y, _r.z], e3 = [_q.x, _q.y, _q.z];
    const base = this.vertexCount, rot = o.rot || 0;
    for (let i = 0; i <= n; i++) {
      const an = rot + (i / n) * TAU, ca = Math.cos(an), sa = Math.sin(an);
      const nx = e1[0] * ca + e3[0] * sa, ny = e1[1] * ca + e3[1] * sa, nz = e1[2] * ca + e3[2] * sa;
      this.vert(a[0] + nx * r, a[1] + ny * r, a[2] + nz * r, nx, ny, nz, col);
      this.vert(b[0] + nx * r1, b[1] + ny * r1, b[2] + nz * r1, nx, ny, nz, col);
    }
    for (let i = 0; i < n; i++) { const b0 = base + i * 2, t0 = b0 + 1, b1 = b0 + 2, t1 = b0 + 3; this.idx.push(b0, t0, t1, b0, t1, b1); }
    for (const [end, pt, rad, sgn] of [[o.capB, b, r1, 1], [o.capA, a, r, -1]]) {
      if (!end) continue;
      const c0 = this.vertexCount;
      for (let i = 0; i < n; i++) { const an = rot + (i / n) * TAU, ca = Math.cos(an), sa = Math.sin(an); this.vert(pt[0] + (e1[0] * ca + e3[0] * sa) * rad, pt[1] + (e1[1] * ca + e3[1] * sa) * rad, pt[2] + (e1[2] * ca + e3[2] * sa) * rad, w[0] * sgn, w[1] * sgn, w[2] * sgn, col); }
      for (let i = 1; i < n - 1; i++) { if (sgn > 0) this.idx.push(c0, c0 + i + 1, c0 + i); else this.idx.push(c0, c0 + i, c0 + i + 1); }
    }
    return this;
  }
  // rectangular bar from a to b: `wide` across (horizontal when possible), `tall` the other way
  beam(a, b, wide, tall, col, o = {}) {
    _p.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = _p.length(); if (len < 1e-6) return this; _p.divideScalar(len);
    const up = o.up || (Math.abs(_p.y) < 0.95 ? [0, 1, 0] : [1, 0, 0]);
    _q.set(up[0], up[1], up[2]); _r.crossVectors(_p, _q).normalize();      // side
    _q.crossVectors(_r, _p).normalize();                                   // true up
    const s = [_r.x * wide / 2, _r.y * wide / 2, _r.z * wide / 2], u = [_q.x * tall / 2, _q.y * tall / 2, _q.z * tall / 2];
    const K = (p, i, j) => [p[0] + s[0] * i + u[0] * j, p[1] + s[1] * i + u[1] * j, p[2] + s[2] * i + u[2] * j];
    const a0 = K(a, -1, -1), a1 = K(a, 1, -1), a2 = K(a, 1, 1), a3 = K(a, -1, 1), b0 = K(b, -1, -1), b1 = K(b, 1, -1), b2 = K(b, 1, 1), b3 = K(b, -1, 1);
    const ref = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
    this.quadOut(a0, a1, b1, b0, ref, col); this.quadOut(a1, a2, b2, b1, ref, col);
    this.quadOut(a2, a3, b3, b2, ref, o.colTop || col); this.quadOut(a3, a0, b0, b3, ref, col);
    if (o.caps !== false) { this.quadOut(a0, a1, a2, a3, ref, col); this.quadOut(b0, b1, b2, b3, ref, col); }
    return this;
  }
  // polygon [[x, y], ...] in the XY plane pulled along Z from z0 to z1.
  // o.cols[i] = colour of the side that starts at vertex i; o.capCol; o.caps = false;
  // o.half(i) -> half width at vertex i (a tapering cabin): then z0 / z1 are ignored.
  extrude(poly, z0, z1, col, o = {}) {
    const n = poly.length; let cx = 0, cy = 0; for (const p of poly) { cx += p[0]; cy += p[1]; } cx /= n; cy /= n;
    const za = (i) => (o.half ? -o.half(i) : z0), zb = (i) => (o.half ? o.half(i) : z1);
    const ref = [cx, cy, o.half ? 0 : (z0 + z1) / 2];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, c = o.cols?.[i] || col; if (c === false) continue;
      this.quadOut([poly[i][0], poly[i][1], za(i)], [poly[j][0], poly[j][1], za(j)], [poly[j][0], poly[j][1], zb(j)], [poly[i][0], poly[i][1], zb(i)], ref, c);
    }
    if (o.caps !== false) {
      const tris = THREE.ShapeUtils.triangulateShape(poly.map(p => new THREE.Vector2(p[0], p[1])), []);
      const cc = o.capCol || col;
      for (const t of tris) {
        this.triOut([poly[t[0]][0], poly[t[0]][1], zb(t[0])], [poly[t[1]][0], poly[t[1]][1], zb(t[1])], [poly[t[2]][0], poly[t[2]][1], zb(t[2])], ref, cc);
        this.triOut([poly[t[0]][0], poly[t[0]][1], za(t[0])], [poly[t[1]][0], poly[t[1]][1], za(t[1])], [poly[t[2]][0], poly[t[2]][1], za(t[2])], ref, cc);
      }
    }
    return this;
  }
  // any three.js geometry, one colour (optionally through a matrix first)
  addGeometry(g, col, m = null) {
    const p = g.attributes.position, nr = g.attributes.normal, base = this.vertexCount;
    if (m) this.push(m);
    for (let i = 0; i < p.count; i++) this.vert(p.getX(i), p.getY(i), p.getZ(i), nr ? nr.getX(i) : 0, nr ? nr.getY(i) : 1, nr ? nr.getZ(i) : 0, col);
    if (m) this.pop();
    if (g.index) { const ix = g.index; for (let i = 0; i < ix.count; i++) this.idx.push(base + ix.getX(i)); }
    else for (let i = 0; i < p.count; i++) this.idx.push(base + i);
    return this;
  }
  // low-poly ball (faceted octahedron / icosahedron)
  ball(cx, cy, cz, r, col, detail = 0, sy = 1) {
    const g = detail < 0 ? new THREE.OctahedronGeometry(r, 0) : new THREE.IcosahedronGeometry(r, detail);
    _m.makeScale(1, sy, 1).setPosition(cx, cy, cz);
    const m = _m.clone(); this.addGeometry(g, col, m); g.dispose(); return this;
  }
  // ring (wheel, hoop) in the plane given by axis 'x' | 'y' | 'z'
  torus(cx, cy, cz, R, r, seg, tube, col, axis = 'z') {
    const g = new THREE.TorusGeometry(R, r, tube, seg);
    const m = new THREE.Matrix4();
    if (axis === 'y') m.makeRotationX(Math.PI / 2); else if (axis === 'x') m.makeRotationY(Math.PI / 2);
    m.setPosition(cx, cy, cz);
    this.addGeometry(g, col, m); g.dispose(); return this;
  }

  // ---- combine / export -------------------------------------------------------------------
  // append another Geo through a matrix; tinted vertices are multiplied by `tintCol` (baked)
  merge(other, m = null, tintCol = null) {
    const base = this.vertexCount, n = other.vertexCount, op = other.pos, on = other.nor, oc = other.col, ot = other.tin;
    if (m) { _nm.getNormalMatrix(m); }
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      if (m) {
        _p.set(op[k], op[k + 1], op[k + 2]).applyMatrix4(m); _n.set(on[k], on[k + 1], on[k + 2]).applyMatrix3(_nm).normalize();
        this.pos.push(_p.x, _p.y, _p.z); this.nor.push(_n.x, _n.y, _n.z);
      } else { this.pos.push(op[k], op[k + 1], op[k + 2]); this.nor.push(on[k], on[k + 1], on[k + 2]); }
      if (tintCol && ot[i]) { this.col.push(oc[k] * tintCol.r, oc[k + 1] * tintCol.g, oc[k + 2] * tintCol.b); this.tin.push(0); }
      else { this.col.push(oc[k], oc[k + 1], oc[k + 2]); this.tin.push(tintCol ? 0 : ot[i]); if (!tintCol && ot[i]) this.usesTint = true; }
    }
    const oi = other.idx; for (let i = 0; i < oi.length; i++) this.idx.push(base + oi[i]);
    return this;
  }
  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    if (this.usesTint) g.setAttribute('aTint', new THREE.Float32BufferAttribute(this.tin, 1));
    g.setIndex(this.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    return g;
  }
}

// colour helpers ------------------------------------------------------------------------------
export const col = (hex) => new THREE.Color(hex);
export const mixHex = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
export const shade = (c, k) => c.clone().multiplyScalar(k);
