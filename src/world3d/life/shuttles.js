// Transvahan e-rickshaws (owner: life). Each line from places.js (stops in route-board order)
// becomes ONE closed lane path, built once: out through the stops and back, on the shortest
// vehicle roads between stops, corners taken on the road's own fillet (cornerTrim), a half
// circle where it has to turn round, kept to the left lane. Along it: a speed limit from the
// curvature (gentle in corners), and the stops. At run time a shuttle only moves s along its
// path: accelerate, brake for corners and stops, wait at each stop, go on.
import { DRIVE } from './graph.js';

const CRUISE = 4.4, A_LAT = 0.9, A_ACC = 0.7, A_DEC = 0.9;

function lanePath(G, legs, lane) {
  const laneOf = (e) => (typeof lane === 'function' ? lane(G.dWidth[e]) : lane);   // by road width
  // legs: arrays of directed edges between consecutive stops; flatten, remembering where each leg ends
  const E = [], legEnd = [];
  for (const L of legs) { for (const e of L) E.push(e); legEnd.push(E.length - 1); }
  if (E.length < 2) return null;
  const n = E.length;
  const X = [], Y = [], stopS = [], stopTerm = [];
  const P = [0, 0, 0, 0];
  const pointOn = (e, ss) => {
    const p0 = G.dP0[e], m = G.dPn[e]; let j = 0;
    while (j < m - 2 && ss > G.PC[p0 + j + 1]) j++;
    const a = p0 + j, L = G.PC[a + 1] - G.PC[a] || 1, f = (ss - G.PC[a]) / L;
    P[0] = G.PX[a] + (G.PX[a + 1] - G.PX[a]) * f; P[1] = G.PY[a] + (G.PY[a + 1] - G.PY[a]) * f;
    P[2] = (G.PX[a + 1] - G.PX[a]) / L; P[3] = (G.PY[a + 1] - G.PY[a]) / L;
    return P;
  };
  // centre point + tangent -> lane point (left of travel)
  let ln = 0;
  const emit = (x, y, ax, ay) => { X.push(x - ay * ln); Y.push(y + ax * ln); };
  const junction = (a, b) => (b === (a ^ 1) ? -1 : G.cornerTrim(a, b));
  let len = 0;
  const cum = () => { const k = X.length - 1; if (k > 0) len += Math.hypot(X[k] - X[k - 1], Y[k] - Y[k - 1]); return len; };
  const lens = [];
  const push = (x, y, ax, ay) => { emit(x, y, ax, ay); lens.push(cum()); };
  for (let k = 0; k < n; k++) {
    const e = E[k], prev = E[(k - 1 + n) % n], next = E[(k + 1) % n];
    const t0 = Math.max(0, junction(prev, e)), t1 = Math.max(0, junction(e, next));
    const p0 = G.dP0[e], m = G.dPn[e], Le = G.dLen[e];
    const sEnd = Math.max(t0, Le - t1);
    ln = laneOf(e);
    pointOn(e, t0); push(P[0], P[1], P[2], P[3]);
    for (let j = 1; j < m - 1; j++) {
      const ss = G.PC[p0 + j];
      if (ss <= t0 + 0.05 || ss >= sEnd - 0.05) continue;
      const ax = G.PX[p0 + j + 1] - G.PX[p0 + j - 1], ay = G.PY[p0 + j + 1] - G.PY[p0 + j - 1], l = Math.hypot(ax, ay) || 1;
      push(G.PX[p0 + j], G.PY[p0 + j], ax / l, ay / l);
    }
    pointOn(e, sEnd); push(P[0], P[1], P[2], P[3]);
    const node = G.dTo[e], nx = G.nodeX[node], ny = G.nodeY[node];
    const isStop = legEnd.includes(k);
    if (next === (e ^ 1)) {
      // turn round: a half circle (radius at least 2.2 m) round the node, swinging right
      const fx = G.dEx[e], fy = G.dEy[e], lx = -fy, ly = fx, r = Math.max(ln, 2.2), steps = 9;
      if (isStop) { stopS.push(lens[lens.length - 1]); stopTerm.push(1); }
      for (let q = 1; q < steps; q++) {
        const a = (q / steps) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
        X.push(nx + lx * ln * ca + fx * r * sa); Y.push(ny + ly * ln * ca + fy * r * sa); lens.push(cum());
      }
    } else if (t1 > 0.01) {
      const ex = P[0], ey = P[1];
      pointOn(next, t1); const qx = P[0], qy = P[1];
      const steps = 6, l0 = ln, l1 = laneOf(next);
      for (let q = 1; q < steps; q++) {
        const w = q / steps, o = 1 - w;
        ln = l0 * o + l1 * w;                                        // lanes of two widths meet in the corner
        const x = o * o * ex + 2 * o * w * nx + w * w * qx, y = o * o * ey + 2 * o * w * ny + w * w * qy;
        let ax = 2 * o * (nx - ex) + 2 * w * (qx - nx), ay = 2 * o * (ny - ey) + 2 * w * (qy - ny); const l = Math.hypot(ax, ay) || 1;
        push(x, y, ax / l, ay / l);
        if (isStop && q === Math.floor(steps / 2)) { stopS.push(lens[lens.length - 1]); stopTerm.push(0); }
      }
    } else if (isStop) { stopS.push(lens[lens.length - 1]); stopTerm.push(0); }
  }
  // close the loop
  X.push(X[0]); Y.push(Y[0]); lens.push(cum());
  const N = X.length;
  // speed limit from curvature, then braking backwards (twice round: it is a loop)
  const VL = new Float32Array(N).fill(CRUISE);
  for (let i = 1; i < N - 1; i++) {
    const ax = X[i] - X[i - 1], ay = Y[i] - Y[i - 1], bx = X[i + 1] - X[i], by = Y[i + 1] - Y[i];
    const la = Math.hypot(ax, ay), lb = Math.hypot(bx, by); if (la < 1e-3 || lb < 1e-3) continue;
    const ang = Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)), k = ang / ((la + lb) / 2);
    if (k > 1e-4) VL[i] = Math.max(1.4, Math.min(CRUISE, Math.sqrt(A_LAT / k)));
  }
  for (let pass = 0; pass < 2; pass++) for (let i = N - 2; i >= 0; i--) {
    const ds = lens[i + 1] - lens[i], j = i + 1;
    VL[i] = Math.min(VL[i], Math.sqrt(VL[j] * VL[j] + 2 * A_DEC * ds));
    if (i === 0) VL[N - 1] = Math.min(VL[N - 1], VL[0]);
  }
  return { X: Float32Array.from(X), Y: Float32Array.from(Y), S: Float32Array.from(lens), VL, len, stops: Float32Array.from(stopS), term: Uint8Array.from(stopTerm) };
}

/**
 * Lines from places.js -> shuttles. places.lines[i].stops[j] has .node (a graph node).
 * Returns { lines, items, update(dt), count }; items[i] has x, y, tx, ty, hd, wheel, speed, pitch, line, pass.
 */
export function createShuttles(G, lines, opt) {
  const rand = opt.rand;
  const named = (d) => (G.edges[d >> 1].name ? 1 : 1.35);
  const built = [];
  for (const L of lines) {
    const nodes = L.stops.map(s => s.node).filter(n => n >= 0);
    const seq = nodes.concat(nodes.slice(0, -1).reverse());
    const legs = []; let last = -1;
    for (let i = 0; i + 1 < seq.length; i++) {
      if (seq[i] === seq[i + 1]) continue;
      const forbid = last >= 0 ? last ^ 1 : -1;
      const cost = (d) => (d === forbid ? Infinity : G.dLen[d] * named(d));
      let r = G.route(seq[i], seq[i + 1], DRIVE, cost);
      const plain = G.route(seq[i], seq[i + 1], DRIVE, (d) => G.dLen[d] * named(d));
      const lenOf = (p) => (p ? p.reduce((a, d) => a + G.dLen[d], 0) : Infinity);
      if (!r || lenOf(r) > lenOf(plain) * 2.2 + 150) r = plain;
      if (!r || !r.length) continue;
      legs.push(r); last = r[r.length - 1];
    }
    if (!legs.length) continue;
    const path = lanePath(G, legs, opt.lane);
    if (path && path.len > 50) built.push({ id: L.id, colour: opt.colourOf(L.id), ...path });
  }
  // shuttles: one per line, a second on the long ones, spread round the loop
  const items = [];
  built.forEach((p, li) => {
    const n = p.len > 6500 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const s0 = ((k + 0.15 + rand() * 0.5) / n) * p.len;
      items.push({ line: li, s: s0, v: 0, seg: 0, wait: 0, next: 0, x: 0, y: 0, tx: 1, ty: 0, hd: 0, wheel: 0, pitch: 0, pass: 1 + ((rand() * 31) | 0) });
    }
  });
  const placeAt = (it) => {
    const p = built[it.line]; let j = it.seg; const N = p.X.length;
    if (it.s < p.S[j]) j = 0;
    while (j < N - 2 && it.s > p.S[j + 1]) j++;
    it.seg = j;
    const L = p.S[j + 1] - p.S[j] || 1, f = Math.min(1, Math.max(0, (it.s - p.S[j]) / L));
    it.x = p.X[j] + (p.X[j + 1] - p.X[j]) * f; it.y = p.Y[j] + (p.Y[j + 1] - p.Y[j]) * f;
    it.tx = (p.X[j + 1] - p.X[j]) / L; it.ty = (p.Y[j + 1] - p.Y[j]) / L;
    it.vl = p.VL[j] + (p.VL[j + 1] - p.VL[j]) * f;
  };
  for (const it of items) {
    const p = built[it.line];
    it.next = 0; while (it.next < p.stops.length && p.stops[it.next] < it.s) it.next++;
    if (it.next >= p.stops.length) it.next = 0;
    placeAt(it); it.hd = Math.atan2(it.tx, -it.ty); it.v = Math.min(CRUISE, it.vl);
  }
  const wrap = (a) => a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2));
  return {
    lines: built, items,
    update(dt, active) {
      for (let i = 0; i < Math.min(active, items.length); i++) {
        const it = items[i], p = built[it.line];
        if (it.wait > 0) {
          it.wait -= dt; it.v = 0; it.pitch *= Math.max(0, 1 - dt * 3);
          if (it.wait <= 0) { it.next = (it.next + 1) % p.stops.length; }
        } else {
          let dStop = p.stops.length ? p.stops[it.next] - it.s : 1e9;
          if (dStop < -1) dStop += p.len;
          const vStop = Math.sqrt(2 * A_DEC * Math.max(0, dStop - 0.3));
          const vt = Math.min(CRUISE * opt.speed, it.vl, vStop);
          const dv = vt - it.v;
          it.v = dv > 0 ? Math.min(vt, it.v + A_ACC * dt) : Math.max(vt, it.v - A_DEC * 1.5 * dt);
          it.pitch += (Math.max(0, -dv) * 0.02 - it.pitch) * Math.min(1, dt * 3);
          it.s += it.v * dt;
          if (p.stops.length && dStop < 0.6 && it.v < 0.35) {
            it.wait = p.term[it.next] ? 18 + rand() * 10 : 6 + rand() * 6;
            it.pass = (it.pass & ~((1 + (rand() * 31)) | 0)) | ((rand() * 31) | 0);   // some get off, some get on
          }
          if (it.s >= p.len) { it.s -= p.len; it.seg = 0; }
        }
        placeAt(it);
        it.hd += wrap(Math.atan2(it.tx, -it.ty) - it.hd) * Math.min(1, dt * 6);
        it.wheel += (it.v * dt) / 0.24;
        if (it.wheel > 1e4) it.wheel -= Math.PI * 2000;
      }
    },
  };
}
