// Small procedural building kit for the landmark models (owner: landmarks).
//
// Everything is written in a building-local plan frame: u = along the main
// facade (roughly east), v = towards the front, h = up, in metres. It maps to
// three.js local space as (x, y, z) = (u, h, -v). All parts of one landmark go
// into one vertex-coloured triangle soup, so a landmark is a single draw call.
//
// frame(ou, ov, deg, fn) runs fn in a rotated sub-frame, so a facade can be
// written once ("wall plane at v = 0, outside is +v") and reused on any side:
//   front 0, back 180, east side -90, west side 90.
//
// Surface patterns: every vertex also carries `pat` (0 plain, 1 granite ashlar,
// 2 random rubble, 3 long courses of rough stone, 4 small stone blocks, 5 brick
// tile courses, 6 concrete lattice / jali). The landmark material paints the
// joints in the fragment shader from the local position, so stonework costs no
// geometry. Pick a pattern per colour with k.pattern(colour, id), or for a
// stretch of calls with k.withPat(id, fn).

export const PAT = { none: 0, ashlar: 1, rubble: 2, courses: 3, blocks: 4, brick: 5, lattice: 6 };

// ---- plan polygon helpers ([[u, v], ...] rings) ----
export function ringArea(r) {
  let a = 0;
  for (let i = 0, n = r.length; i < n; i++) { const p = r[i], q = r[(i + 1) % n]; a += p[0] * q[1] - q[0] * p[1]; }
  return a / 2;
}

// Miter offset of a simple ring: d > 0 grows it, d < 0 shrinks it. Sharp corners are
// clamped to `limit` times d so spikes stay short.
export function offsetRing(r, d, limit = 2.5) {
  const n = r.length, s = ringArea(r) > 0 ? 1 : -1, out = [];
  const nrm = (p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [s * dy / l, -s * dx / l]; };
  for (let i = 0; i < n; i++) {
    const a = r[(i - 1 + n) % n], b = r[i], c = r[(i + 1) % n];
    const n1 = nrm(a, b), n2 = nrm(b, c);
    let mx = n1[0] + n2[0], my = n1[1] + n2[1];
    const ml = Math.hypot(mx, my);
    if (ml < 1e-6) { out.push([b[0] + n1[0] * d, b[1] + n1[1] * d]); continue; }
    mx /= ml; my /= ml;
    const k = Math.min(limit, 1 / Math.max(0.2, mx * n1[0] + my * n1[1])) * d;
    out.push([b[0] + mx * k, b[1] + my * k]);
  }
  return out;
}

// Tiny block font (5 rows) for building signs: letters are merged runs of cells.
const FONT = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], G: ['.##', '#..', '#.#', '#.#', '.##'],
  I: ['###', '.#.', '.#.', '.#.', '###'], J: ['..#', '..#', '..#', '#.#', '.#.'], L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'], O: ['###', '#.#', '#.#', '#.#', '###'],
  P: ['##.', '#.#', '##.', '#..', '#..'], R: ['##.', '#.#', '##.', '#.#', '#.#'], S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'], Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  ' ': ['..', '..', '..', '..', '..'],
};
// sx narrows the letters (cell width = sx * cell height), for condensed sign lettering.
export function textWidth(str, lh, sx = 1) {
  const c = lh / 5 * sx; let w = 0;
  for (const ch of str.toUpperCase()) w += ((FONT[ch] || FONT[' '])[0].length + 1) * c;
  return Math.max(0, w - c);
}

export class Kit {
  constructor(THREE, { lod = 1 } = {}) {
    this.T = THREE;
    this.lod = lod;                       // 0 on the low tier: no small ornaments, flat panels, coarser arches
    this.pos = []; this.nor = []; this.col = []; this.pat = [];
    this.m = new THREE.Matrix4();
    this._c = new THREE.Color();
    this._v = new THREE.Vector3();
    this._n = new THREE.Vector3();
    this._nm = new THREE.Matrix3();
    this._patOf = new Map();
    this._patNow = null;
  }

  pattern(color, id) { this._patOf.set(String(color).toLowerCase(), id); return this; }
  withPat(id, fn) { const p = this._patNow; this._patNow = id; fn(); this._patNow = p; return this; }
  _p(color) { return this._patNow != null ? this._patNow : (this._patOf.get(String(color).toLowerCase()) || 0); }

  frame(ou, ov, deg, fn) {
    const T = this.T, prev = this.m;
    const local = new T.Matrix4().makeRotationY(deg * Math.PI / 180).setPosition(ou, 0, -ov);
    this.m = prev.clone().multiply(local);
    fn();
    this.m = prev;
  }

  // Lift everything drawn by fn by dh metres (stack a stage on top of another).
  lift(dh, fn) {
    const prev = this.m;
    this.m = prev.clone().multiply(new this.T.Matrix4().makeTranslation(0, dh, 0));
    fn();
    this.m = prev;
  }

  // Append any three.js geometry given in three-local coords of the current frame.
  // flat: true gives faceted normals (ribbed domes, rough stone).
  geo(g, color, matrix, { flat = false } = {}) {
    if (g.index) { const ng = g.toNonIndexed(); g.dispose(); g = ng; }
    if (flat || !g.attributes.normal) g.computeVertexNormals();
    const full = matrix ? this.m.clone().multiply(matrix) : this.m;
    this._nm.getNormalMatrix(full);
    const p = g.attributes.position, n = g.attributes.normal;
    this._c.set(color);
    const { r, g: gg, b } = this._c, pt = this._p(color);
    for (let i = 0; i < p.count; i++) {
      this._v.fromBufferAttribute(p, i).applyMatrix4(full);
      this.pos.push(this._v.x, this._v.y, this._v.z);
      this._n.fromBufferAttribute(n, i).applyMatrix3(this._nm).normalize();
      this.nor.push(this._n.x, this._n.y, this._n.z);
      this.col.push(r, gg, b);
      this.pat.push(pt);
    }
    g.dispose();
    return this;
  }

  // Flat polygon from plan points [u, v, h] (convex or a simple fan); faces away from `inside`.
  poly(pts, color, inside) {
    const T = this.T;
    const P = pts.map(([u, v, h]) => new T.Vector3(u, h, -v));
    const n = new T.Vector3();
    for (let i = 1; i < P.length - 1 && n.lengthSq() < 1e-10; i++) n.subVectors(P[i], P[0]).cross(new T.Vector3().subVectors(P[i + 1], P[0]));
    n.normalize();
    if (inside) {
      const I = new T.Vector3(inside[0], inside[2], -inside[1]);
      if (n.dot(I.sub(P[0])) > 0) { P.reverse(); n.negate(); }
    }
    this._nm.getNormalMatrix(this.m);
    const wn = n.clone().applyMatrix3(this._nm).normalize();
    this._c.set(color);
    const pt = this._p(color);
    for (let i = 1; i < P.length - 1; i++) {
      for (const q of [P[0], P[i], P[i + 1]]) {
        this._v.copy(q).applyMatrix4(this.m);
        this.pos.push(this._v.x, this._v.y, this._v.z);
        this.nor.push(wn.x, wn.y, wn.z);
        this.col.push(this._c.r, this._c.g, this._c.b);
        this.pat.push(pt);
      }
    }
    return this;
  }

  box(u0, u1, v0, v1, h0, h1, color) {
    const T = this.T;
    const g = new T.BoxGeometry(Math.abs(u1 - u0), Math.abs(h1 - h0), Math.abs(v1 - v0));
    g.translate((u0 + u1) / 2, (h0 + h1) / 2, -(v0 + v1) / 2);
    return this.geo(g, color);
  }

  // Square (or rectangular) tapering shaft centred on (uc, vc).
  taper(uc, vc, h0, h1, w0, d0, w1, d1, color) {
    const a = [[uc - w0 / 2, vc - d0 / 2, h0], [uc + w0 / 2, vc - d0 / 2, h0], [uc + w0 / 2, vc + d0 / 2, h0], [uc - w0 / 2, vc + d0 / 2, h0]];
    const b = [[uc - w1 / 2, vc - d1 / 2, h1], [uc + w1 / 2, vc - d1 / 2, h1], [uc + w1 / 2, vc + d1 / 2, h1], [uc - w1 / 2, vc + d1 / 2, h1]];
    const inside = [uc, vc, (h0 + h1) / 2];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.poly([a[i], a[j], b[j], b[i]], color, inside); }
    this.poly(b, color, inside);
    return this;
  }

  cyl(uc, vc, h0, h1, r0, r1, color, seg = 10) {
    const g = new this.T.CylinderGeometry(r1, r0, h1 - h0, seg, 1);
    if (seg === 8 || seg === 4) g.rotateY(Math.PI / seg);
    g.translate(uc, (h0 + h1) / 2, -vc);
    return this.geo(g, color);
  }

  dome(uc, vc, h0, r, color, squash = 1, seg = 12) {
    const g = new this.T.SphereGeometry(r, seg, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(1, squash, 1); g.translate(uc, h0, -vc);
    return this.geo(g, color);
  }

  // Bell-shaped ribbed stone dome: `ribs` flat facets (the creases read as ribs under the toon light).
  bellDome(uc, vc, h0, r, hgt, color, ribs = 8) {
    const T = this.T, pts = [];
    for (let i = 0; i <= 8; i++) {
      const t = i / 8, a = t * Math.PI / 2;
      // a slightly ogee bell: full at the base, pulled in towards the top
      pts.push(new T.Vector2(Math.max(0.001, r * Math.cos(a) * (1 - 0.12 * Math.sin(a * 2))), hgt * Math.sin(a)));
    }
    const g = new T.LatheGeometry(pts, ribs);
    g.rotateY(Math.PI / ribs);
    g.translate(uc, h0, -vc);
    return this.geo(g, color, null, { flat: true });
  }

  sphere(uc, vc, h, r, color, ws = 8, hs = 6) {
    const g = new this.T.SphereGeometry(r, ws, hs); g.translate(uc, h, -vc);
    return this.geo(g, color);
  }

  // Prism from a plan polygon [[u, v], ...] (CCW or CW) with optional holes, h0..h1.
  prism(ring, h0, h1, color, holes = []) {
    const T = this.T, s = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, v)));
    for (const h of holes) s.holes.push(new T.Path(h.map(([u, v]) => new T.Vector2(u, v))));
    const g = new T.ExtrudeGeometry(s, { depth: h1 - h0, bevelEnabled: false });
    g.deleteAttribute('uv'); g.rotateX(-Math.PI / 2); g.translate(0, h0, 0);
    return this.geo(g, color);
  }

  // Flat, upward-facing plan polygon (any simple ring, with holes) at height h.
  flat(ring, h, color, holes = []) {
    const T = this.T, s = new T.Shape(ring.map(([u, v]) => new T.Vector2(u, v)));
    for (const q of holes) s.holes.push(new T.Path(q.map(([u, v]) => new T.Vector2(u, v))));
    const g = new T.ShapeGeometry(s);
    g.deleteAttribute('uv'); g.rotateX(-Math.PI / 2); g.translate(0, h, 0);
    return this.geo(g, color);
  }

  // Run fn(len, i) in a frame on each edge of a plan ring: u along the edge from 0 to len,
  // +v pointing out of the building (into the court for a hole ring).
  edges(ring, fn, { hole = false, minLen = 0 } = {}) {
    const swap = hole ? ringArea(ring) < 0 : ringArea(ring) > 0;
    for (let i = 0, n = ring.length; i < n; i++) {
      let p = ring[i], q = ring[(i + 1) % n];
      if (swap) [p, q] = [q, p];
      const len = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (len < minLen) continue;
      this.frame(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, () => fn(len, i));
    }
    return this;
  }

  // Block letters on the plane v = v0 (depth towards +v), baseline h0, letter height lh,
  // centred on uc. They read left to right for someone standing on the +v side, whose
  // right hand is -u, so the letters run towards -u. sx < 1 condenses them.
  text(str, uc, h0, lh, v0, depth, color, sx = 1) {
    const c = lh / 5, cw = c * sx;
    let u = uc + textWidth(str, lh, sx) / 2;
    for (const ch of str.toUpperCase()) {
      const g = FONT[ch] || FONT[' '], w = g[0].length;
      if (ch !== ' ') for (let r = 0; r < 5; r++) {
        const row = g[r];
        for (let i = 0; i < w;) {
          if (row[i] !== '#') { i++; continue; }
          let j = i; while (j < w && row[j] === '#') j++;
          const u0 = u - j * cw, u1 = u - i * cw, ha = h0 + (4 - r) * c, hb = h0 + (5 - r) * c;
          if (this.lod) this.box(u0, u1, v0, v0 + depth, ha, hb, color);
          else for (const v of [v0, v0 + depth]) this.poly([[u0, v, ha], [u1, v, ha], [u1, v, hb], [u0, v, hb]], color, [(u0 + u1) / 2, v0 + depth / 2, (ha + hb) / 2]);   // low: faces only
          i = j;
        }
      }
      u -= (w + 1) * cw;
    }
    return this;
  }

  // Octagon with chamfered corners, centred on (uc, vc): w = flat-to-flat, c = chamfer leg.
  chamfered(uc, vc, h0, h1, w, c, color) {
    const a = w / 2;
    return this.prism([[a, a - c], [a - c, a], [-a + c, a], [-a, a - c], [-a, -a + c], [-a + c, -a], [a - c, -a], [a, -a + c]].map(([u, v]) => [uc + u, vc + v]), h0, h1, color);
  }

  // Pitched roof over a rectangle. axis 'u' | 'v' = ridge direction.
  // hipA / hipB: how far the ridge is pulled in at the low / high end (0 = gable end).
  roof(u0, u1, v0, v1, h0, h1, axis, color, { hipA = 0, hipB = 0, gable = null, over = 0.5, color2 = null, courses = 6, overA = null, overB = null } = {}) {
    const along = axis === 'u';
    let a0 = along ? u0 : v0, a1 = along ? u1 : v1, b0 = along ? v0 : u0, b1 = along ? v1 : u1;
    b0 -= over; b1 += over;
    if (hipA || overA) a0 -= overA ?? over; if (hipB || overB) a1 += overB ?? over;
    const P = (a, b, h) => (along ? [a, b, h] : [b, a, h]);
    const bm = (b0 + b1) / 2;
    // the overhang drops the eave a little below the wall top, like real rafters
    const drop = over * (h1 - h0) / Math.max(0.1, (b1 - b0) / 2);
    const e = h0 - drop;
    const A = P(a0, b0, e), B = P(a1, b0, e), C = P(a1, b1, e), D = P(a0, b1, e);
    const R0 = P(a0 + hipA, bm, h1), R1 = P(a1 - hipB, bm, h1);
    const inside = P((a0 + a1) / 2, bm, e + 0.05);
    const lerp = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
    const n = color2 ? courses : 1;
    for (const [e0, e1, r1, r0] of [[A, B, R1, R0], [C, D, R0, R1]]) {
      for (let i = 0; i < n; i++) {
        const t0 = i / n, t1 = (i + 1) / n;
        this.poly([lerp(e0, r0, t0), lerp(e1, r1, t0), lerp(e1, r1, t1), lerp(e0, r0, t1)], i % 2 ? color2 : color, inside);
      }
    }
    this.poly([D, A, R0], hipA ? color : (gable || color), inside);
    this.poly([B, C, R1], hipB ? color : (gable || color), inside);
    // soffit, so the eaves read from below
    this.poly([A, B, C, D], gable || color, [inside[0], inside[1], e + 5]);
    return this;
  }

  pyramid(uc, vc, h0, h1, w, d, color) {
    const a = [[uc - w / 2, vc - d / 2, h0], [uc + w / 2, vc - d / 2, h0], [uc + w / 2, vc + d / 2, h0], [uc - w / 2, vc + d / 2, h0]];
    const top = [uc, vc, h1], inside = [uc, vc, h0 + 0.01];
    for (let i = 0; i < 4; i++) this.poly([a[i], a[(i + 1) % 4], top], color, inside);
    return this;
  }

  // Upright triangular slab (pediment / stone gable) in the current frame:
  // spans u0..u1, v from vBack to vFront, base h0, apex h1.
  pediment(u0, u1, vBack, vFront, h0, h1, color) {
    const um = (u0 + u1) / 2, inside = [um, (vBack + vFront) / 2, h0 + (h1 - h0) / 3];
    const f = [[u0, vFront, h0], [u1, vFront, h0], [um, vFront, h1]];
    const b = [[u0, vBack, h0], [u1, vBack, h0], [um, vBack, h1]];
    this.poly(f, color, inside); this.poly(b, color, inside);
    this.poly([f[0], f[2], b[2], b[0]], color, inside);
    this.poly([f[1], f[2], b[2], b[1]], color, inside);
    this.poly([f[0], f[1], b[1], b[0]], color, inside);
    return this;
  }

  // Raking cornice of a pediment: two sloping bars from (u0,h0) and (u1,h0) to the apex (um, h1).
  rake(u0, u1, v0, v1, h0, h1, t, color) {
    const um = (u0 + u1) / 2;
    for (const [ua, ub] of [[u0, um], [u1, um]]) {
      const pts = [[ua, h0], [ub, h1], [ub, h1 + t], [ua, h0 + t]];
      const inside = [(ua + ub) / 2, (v0 + v1) / 2, (h0 + h1) / 2 + t / 2];
      const F = pts.map(([u, h]) => [u, v1, h]), B = pts.map(([u, h]) => [u, v0, h]);
      this.poly(F, color, inside); this.poly(B, color, inside);
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.poly([F[i], F[j], B[j], B[i]], color, inside); }
    }
    return this;
  }

  _archPath(target, u, w, h0, hs, arched) {
    const r = w / 2;
    target.moveTo(u - r, h0); target.lineTo(u + r, h0); target.lineTo(u + r, hs);
    if (arched) target.absarc(u, hs, r, 0, Math.PI, false); else target.lineTo(u - r, hs);
    target.lineTo(u - r, h0);
  }

  // Wall with openings in the current frame: outer face at v = 0, thickness t going inwards.
  // openings: [{ u, w, h0, hs, arch }]  (hs = springing height, or top for flat openings)
  wall(u0, u1, h0, h1, t, color, openings = []) {
    const T = this.T, s = new T.Shape();
    s.moveTo(u0, h0); s.lineTo(u1, h0); s.lineTo(u1, h1); s.lineTo(u0, h1); s.lineTo(u0, h0);
    for (const o of openings) { const p = new T.Path(); this._archPath(p, o.u, o.w, o.h0, o.hs, o.arch !== false); s.holes.push(p); }
    const g = new T.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: this.lod ? 7 : 4 });
    g.deleteAttribute('uv');
    return this.geo(g, color);
  }

  // Low tier: a shape standing `proud` of the wall plane as its outer face only (its thin sides
  // and the face against the wall are never seen from afar), with coarser arches.
  _face(s, proud, color) {
    const g = new this.T.ShapeGeometry(s, 4);
    const ix = g.index.array;
    for (let i = 0; i < ix.length; i += 3) { const a = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = a; }   // face out (-z)
    const n = g.attributes.normal.array; for (let i = 2; i < n.length; i += 3) n[i] = -1;
    g.deleteAttribute('uv'); g.translate(0, 0, -proud);
    return this.geo(g, color);
  }

  // Filled (arched) panel standing `proud` of the wall plane v = 0, e.g. glass or a recess.
  panel(u, w, h0, hs, color, proud = 0.06, arched = true) {
    const T = this.T, s = new T.Shape();
    this._archPath(s, u, w, h0, hs, arched);
    if (!this.lod) return this._face(s, proud, color);
    const g = new T.ExtrudeGeometry(s, { depth: proud, bevelEnabled: false, curveSegments: 7 });
    g.deleteAttribute('uv'); g.translate(0, 0, -proud);
    return this.geo(g, color);
  }

  // Arch-shaped band (voussoir ring, archivolt) proud of the wall plane: outer width w + 2·ring.
  ring(u, w, hs, ring, color, proud = 0.08, hFoot = null) {
    const T = this.T, s = new T.Shape(), r0 = w / 2, r1 = w / 2 + ring;
    const foot = hFoot ?? hs;
    s.moveTo(u + r1, foot); s.lineTo(u + r1, hs); s.absarc(u, hs, r1, 0, Math.PI, false); s.lineTo(u - r1, foot);
    s.lineTo(u - r0, foot); s.lineTo(u - r0, hs); s.absarc(u, hs, r0, Math.PI, 0, true); s.lineTo(u + r0, foot); s.lineTo(u + r1, foot);
    if (!this.lod) return this._face(s, proud, color);
    const g = new T.ExtrudeGeometry(s, { depth: proud, bevelEnabled: false, curveSegments: 7 });
    g.deleteAttribute('uv'); g.translate(0, 0, -proud);
    return this.geo(g, color);
  }

  // Framed window on the wall plane v = 0 of the current frame.
  win(u, h0, w, hh, C, { arch = false, sill = true, bars = true, frame = null, glass = null, surround = null } = {}) {
    const hs = arch ? h0 + hh - w / 2 : h0 + hh;
    if (surround && this.lod) this.panel(u, w + 0.7, h0 - 0.3, hs + (arch ? 0 : 0.3), surround, 0.07, arch);
    this.panel(u, w + 0.24, h0 - 0.12, hs + (arch ? 0 : 0.12), frame || C.frame, 0.1, arch);
    this.panel(u, w, h0, hs, glass || C.glass, 0.13, arch);
    if (bars && w > 0.8 && this.lod) {
      this.box(u - 0.05, u + 0.05, 0.1, 0.17, h0, h0 + hh - (arch ? w * 0.25 : 0), frame || C.frame);
      this.box(u - w / 2, u + w / 2, 0.1, 0.17, h0 + hh * 0.6, h0 + hh * 0.6 + 0.09, frame || C.frame);
    }
    if (sill) this.box(u - w / 2 - 0.3, u + w / 2 + 0.3, 0, 0.28, h0 - 0.36, h0 - 0.12, C.trim);
    return this;
  }

  // Balustrade between u0..u1 on the line v (rails + balusters), standing on h0.
  balustrade(u0, u1, v, h0, hgt, color, { depth = 0.3, pitch = 0.32 } = {}) {
    this.box(u0, u1, v - depth / 2, v + depth / 2, h0, h0 + 0.14, color);
    this.box(u0 - 0.04, u1 + 0.04, v - depth / 2 - 0.03, v + depth / 2 + 0.03, h0 + hgt - 0.14, h0 + hgt, color);
    if (!this.lod) { this.box(u0, u1, v - depth / 4, v + depth / 4, h0 + 0.14, h0 + hgt - 0.14, color); return this; }
    const n = Math.max(2, Math.round((u1 - u0) / pitch));
    for (let i = 0; i < n; i++) {
      const u = u0 + (i + 0.5) * (u1 - u0) / n;
      this.cyl(u, v, h0 + 0.14, h0 + hgt - 0.14, 0.075, 0.06, color, 4);
    }
    return this;
  }

  build(material) {
    const T = this.T, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.col, 3));
    g.setAttribute('pat', new T.Float32BufferAttribute(this.pat, 1));
    g.computeBoundingSphere(); g.computeBoundingBox();
    this.pos = this.nor = this.col = this.pat = null;
    return new T.Mesh(g, material);
  }
}

// Colours the landmarks need. Shared palette first, then `palette.landmark` (look owner)
// and `palette.landmarksRefiner` (this module's own keys) override.
export function landmarkColors(palette) {
  const t = palette.tree || {}, roofTile = palette.roofTile || [];
  const base = {
    stone: palette.stone || '#cbbfae', stoneLight: '#e6dccb', stoneShade: palette.stoneDark || '#a99c8b', arcade: '#857b6e',
    veranda: '#d9d0bf',
    tile: roofTile[0] || palette.roof?.academic || '#c96f53', tileDark: roofTile[3] || palette.roof?.admin || '#b4553f',
    frame: '#8f4638', glass: palette.window || '#6f8fa3', glassDark: '#56707f', door: palette.door || '#8a5a3c',
    bronze: '#4b4f48', brass: palette.lantern || '#ffd166',
    cream: palette.plaster || '#f4e7cf', plaster: palette.plaster || '#f4e7cf', white: palette.trim || '#fbf3e2',
    rubble: '#beb5a6', sage: '#93b57a', jaali: '#a3b1b3', libraryWall: '#f1e7b0',
    concrete: palette.roofFlat || '#e4d8c2', concreteDark: '#c9bda8',
    hedge: palette.hedge || '#7fae6a', pine: t.leafDark || '#3f7545', pineLight: (t.leaf || [])[2] || '#4f8a4c',
    sand: '#e3c79c', trunk: t.trunk || '#7a5a43',
    flowers: t.flower || ['#e9a0b8', '#f2c14e', '#d9534f', '#b27fd6'],
    flagSaffron: '#f2a34a', flagGreen: '#5c9a55',
  };
  const C = { ...base, ...(palette.landmark || {}), ...(palette.landmarksRefiner || {}) };
  C.trim = C.trim || C.stoneLight;
  // the critic pass's calmer colours (palette.fixer): a daylight-sand forecourt with a laid
  // edge, a lighter auditorium stone
  const F = palette.fixer || {};
  for (const k of ['forecourt', 'forecourtKerb', 'audStone']) if (F[k]) C[k] = F[k];
  return C;
}
