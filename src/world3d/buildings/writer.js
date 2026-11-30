// Geometry writer for the buildings module (owner: buildings): one non-indexed buffer for every
// building (position, normal, colour, bw, bx; see shader.js) plus ink line segments.
// Points are [x, h, y] in data metres (y north); three.js gets (x, h, -y).
//
// Written straight into packed typed arrays that grow by doubling, so a build never holds
// millions of boxed numbers: position and bw are Float32 (the floors cutaway edits both in
// place), normals Int8 and colours Uint8 (normalized), the per-vertex modes in bx Int16.
// 42 bytes a vertex instead of 68.

export function createWriter(THREE) {
  let room = 1 << 15, nv = 0;
  let P = new Float32Array(room * 3), N = new Int8Array(room * 3), C = new Uint8Array(room * 3);
  let BW = new Float32Array(room * 4), BX = new Int16Array(room * 4);
  let lcap = 1 << 16, nl = 0, L = new Float32Array(lcap);
  const cur = { r: 255, g: 255, b: 255, lv: 0, st: 0, idx: 0, acc: 0, len: 0, H: 0 };
  const b8 = (x) => (x <= 0 ? 0 : x >= 1 ? 255 : Math.round(x * 255));

  function grow(k) {
    let c = room; while (c < nv + k) c *= 2;
    const re = (A, s) => { const B = new A.constructor(c * s); B.set(A); return B; };
    P = re(P, 3); N = re(N, 3); C = re(C, 3); BW = re(BW, 4); BX = re(BX, 4); room = c;
  }
  function vert(x, y, z, nx, ny, nz, c, uv) {
    const i3 = nv * 3, i4 = nv * 4;
    P[i3] = x; P[i3 + 1] = y; P[i3 + 2] = z;
    N[i3] = nx; N[i3 + 1] = ny; N[i3 + 2] = nz;
    if (c) { C[i3] = b8(c.r); C[i3 + 1] = b8(c.g); C[i3 + 2] = b8(c.b); } else { C[i3] = cur.r; C[i3 + 1] = cur.g; C[i3 + 2] = cur.b; }
    BW[i4] = uv ? uv[0] : 0; BW[i4 + 1] = uv ? uv[1] : 0; BW[i4 + 2] = cur.len; BW[i4 + 3] = cur.H;
    BX[i4] = cur.lv; BX[i4 + 1] = cur.st; BX[i4 + 2] = cur.idx; BX[i4 + 3] = cur.acc;
    nv++;
  }

  function col(c) { cur.r = b8(c.r); cur.g = b8(c.g); cur.b = b8(c.b); }
  function mode(lv, st = 0, acc = cur.acc) { cur.lv = lv; cur.st = st; cur.acc = acc; }

  // one triangle; `hint` is the side it should face ([nx, ny(up), nz(north)]); cols: optional
  // per-vertex THREE.Colors (all three or none)
  function tri(a, b, c, hint, ua, ub, uc, ca, cb, cc) {
    const A0 = a[0], A1 = a[1], A2 = -a[2];
    let B0 = b[0], B1 = b[1], B2 = -b[2], C0 = c[0], C1 = c[1], C2 = -c[2];
    let nx = (B1 - A1) * (C2 - A2) - (B2 - A2) * (C1 - A1);
    let ny = (B2 - A2) * (C0 - A0) - (B0 - A0) * (C2 - A2);
    let nz = (B0 - A0) * (C1 - A1) - (B1 - A1) * (C0 - A0);
    const l = Math.hypot(nx, ny, nz); if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l;
    let u1 = ub, u2 = uc, c1 = cb, c2 = cc;
    if (nx * hint[0] + ny * hint[1] + nz * -hint[2] < 0) {
      let t = B0; B0 = C0; C0 = t; t = B1; B1 = C1; C1 = t; t = B2; B2 = C2; C2 = t;
      u1 = uc; u2 = ub; c1 = cc; c2 = cb; nx = -nx; ny = -ny; nz = -nz;
    }
    if (nv + 3 > room) grow(3);
    const qx = Math.round(nx * 127), qy = Math.round(ny * 127), qz = Math.round(nz * 127);
    vert(A0, A1, A2, qx, qy, qz, ca || null, ua);
    vert(B0, B1, B2, qx, qy, qz, ca ? c1 : null, u1);
    vert(C0, C1, C2, qx, qy, qz, ca ? c2 : null, u2);
  }
  function quad(a, b, c, d, hint, ua, ub, uc, ud, ca, cb, cc, cd) {
    tri(a, b, c, hint, ua, ub, uc, ca, cb, cc);
    tri(a, c, d, hint, ua, uc, ud, ca, cc, cd);
  }
  function line(a, b) {
    if (nl + 6 > lcap) { lcap *= 2; const B = new Float32Array(lcap); B.set(L); L = B; }
    L[nl] = a[0]; L[nl + 1] = a[1]; L[nl + 2] = -a[2]; L[nl + 3] = b[0]; L[nl + 4] = b[1]; L[nl + 5] = -b[2]; nl += 6;
  }
  function ringLines(ring, h) { for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; line([p[0], h, p[1]], [q[0], h, q[1]]); } }
  // vertical ink lines at the real corners of a ring
  function cornerLines(ring, h0, h1, cosMax = 0.86) {
    const n = ring.length;
    for (let i = 0; i < n; i++) {
      const a = ring[(i + n - 1) % n], p = ring[i], b = ring[(i + 1) % n];
      const ux = p[0] - a[0], uy = p[1] - a[1], vx = b[0] - p[0], vy = b[1] - p[1];
      const cos = (ux * vx + uy * vy) / ((Math.hypot(ux, uy) || 1) * (Math.hypot(vx, vy) || 1));
      if (cos < cosMax) line([p[0], h0, p[1]], [p[0], h1, p[1]]);
    }
  }
  // flat polygon (with holes) at height h. uvFrame: {ax, ay} gives uv in that frame (metres),
  // 'world' gives uv = (x, y); otherwise no uv.
  function cap(ring, holes, h, up = true, uvFrame = null) {
    const tris = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[1])), holes.map(hh => hh.map(p => new THREE.Vector2(p[0], p[1]))));
    const all = ring.concat(...holes);
    const uv = (p) => !uvFrame ? null : uvFrame === 'world' ? [p[0], p[1]] : [p[0] * uvFrame.ax + p[1] * uvFrame.ay, -p[0] * uvFrame.ay + p[1] * uvFrame.ax];
    for (const t of tris) {
      const a = all[t[0]], b = all[t[1]], c = all[t[2]];
      tri([a[0], h, a[1]], [b[0], h, b[1]], [c[0], h, c[1]], [0, up ? 1 : -1, 0], uv(a), uv(b), uv(c));
    }
  }
  // walls of one ring, solid on the left of the direction of travel (flip: face the other way).
  // H and levels feed the window shader (levels 0 = plain wall).
  function walls(ring, h0, h1, H = 0, levels = 0, flip = false) {
    const n = ring.length, lv = cur.lv;
    cur.lv = levels > 0 ? levels : lv > 0 ? 0 : lv;
    for (let i = 0; i < n; i++) {
      const p = ring[i], q = ring[(i + 1) % n]; const dx = q[0] - p[0], dy = q[1] - p[1]; const len = Math.hypot(dx, dy); if (len < 1e-4) continue;
      const s = flip ? -1 : 1; const hint = [(s * dy) / len, 0, (s * -dx) / len];
      cur.len = len; cur.H = H;
      quad([p[0], h0, p[1]], [q[0], h0, q[1]], [q[0], h1, q[1]], [p[0], h1, p[1]], hint, [0, h0], [len, h0], [len, h1], [0, h1]);
    }
    cur.lv = lv; cur.len = 0; cur.H = 0;
  }
  // a flat band between two rings with matching vertices (copings, soffits, shadow bands)
  // ca/cb: colours at ring a / ring b (both or neither; neither = the current colour)
  function band(ra, rb, h, up, ca = null, cb = null, uvFrame = null) {
    const hint = [0, up ? 1 : -1, 0], n = ra.length;
    const uv = (p) => !uvFrame ? null : [p[0] * uvFrame.ax + p[1] * uvFrame.ay, -p[0] * uvFrame.ay + p[1] * uvFrame.ax];
    const two = ca && cb;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      quad([ra[i][0], h, ra[i][1]], [ra[j][0], h, ra[j][1]], [rb[j][0], h, rb[j][1]], [rb[i][0], h, rb[i][1]], hint,
        uv(ra[i]), uv(ra[j]), uv(rb[j]), uv(rb[i]), two ? ca : null, two ? ca : null, two ? cb : null, two ? cb : null);
    }
  }
  // box aligned to (ax, ay); hs/ht are half sizes. top: colour of the lid (null = none)
  function box(cx, cy, ax, ay, hs, ht, h0, h1, sideCol, topCol, ink = true) {
    const pt = (s, t) => [cx + ax * s - ay * t, cy + ay * s + ax * t];
    const r = [pt(-hs, -ht), pt(hs, -ht), pt(hs, ht), pt(-hs, ht)];
    const lv = cur.lv; cur.lv = lv > 0 ? 0 : lv;
    col(sideCol); walls(r, h0, h1, 0, 0);
    if (topCol) { col(topCol); cap(r, [], h1); }
    cur.lv = lv;
    if (ink) { ringLines(r, h1); cornerLines(r, h0, h1); }
    return r;
  }
  function cylinder(cx, cy, rad, h0, h1, sideCol, topCol, seg = 8, ink = true) {
    const r = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2; r.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]); }
    const lv = cur.lv; cur.lv = lv > 0 ? 0 : lv;
    col(sideCol); walls(r, h0, h1, 0, 0);
    if (topCol) { col(topCol); cap(r, [], h1); }
    cur.lv = lv;
    if (ink) ringLines(r, h1);
    return r;
  }
  // a low cone or dome-ish heap
  function heap(cx, cy, rad, h, c, seg = 7) {
    const lv = cur.lv; cur.lv = 0; col(c);
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2, a1 = ((i + 1) / seg) * Math.PI * 2;
      const p = [cx + Math.cos(a0) * rad, 0.05, cy + Math.sin(a0) * rad], q = [cx + Math.cos(a1) * rad, 0.05, cy + Math.sin(a1) * rad];
      const pm = [cx + Math.cos(a0) * rad * 0.5, h * 0.78, cy + Math.sin(a0) * rad * 0.5], qm = [cx + Math.cos(a1) * rad * 0.5, h * 0.78, cy + Math.sin(a1) * rad * 0.5];
      const mid = [(Math.cos(a0) + Math.cos(a1)) / 2, 0.6, (Math.sin(a0) + Math.sin(a1)) / 2];
      quad(p, q, qm, pm, mid);
      tri(pm, qm, [cx, h, cy], [mid[0], 2, mid[2]]);
    }
    cur.lv = lv;
  }
  // the finished buffers, trimmed to what was written
  function out() {
    return { P: P.slice(0, nv * 3), N: N.slice(0, nv * 3), C: C.slice(0, nv * 3), BW: BW.slice(0, nv * 4), BX: BX.slice(0, nv * 4), L: L.slice(0, nl) };
  }
  return {
    cur, col, mode, tri, quad, line, ringLines, cornerLines, cap, walls, band, box, cylinder, heap, out,
    count: () => nv, lineCount: () => nl / 6,
  };
}
