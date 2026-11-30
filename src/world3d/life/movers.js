// Movers on the road graph (owner: life): walkers on every way, cyclists on the roads.
// Plain typed arrays, no three.js and no allocation per frame.
//
// A mover rides one directed edge of the graph (graph.js) at distance s. Before the end of
// the edge it has already picked the next one, so it can take the corner on a quadratic
// curve (cornerTrim metres before and after the node: the same fillet ground.js paints), or
// turn round on a small half circle at a dead end. Everyone keeps to the left of the way
// (Indian roads), by a lateral offset that eases when the way changes.
// Walkers also: stop now and then (stepping to the edge of the way), walk in pairs, go in
// through doors (a dead end at a wall) and come out of others, and fade where a way runs
// through a building. With opt.avoid nobody walks through anybody on the same way: a faster
// one stays behind a slower one, and two meeting head on both keep a little further left.
// Respawning happens out of sight (opt.inView), so nobody pops in front of the camera.
import { STEPS } from './graph.js';

const TAU = Math.PI * 2;
const wrap = (a) => a - TAU * Math.floor((a + Math.PI) / TAU);

/**
 * opt: max, mask, rand, dens (Float32Array per node, 1..9), densPow, classW [road, foot, path, steps],
 *      speed [min, max], accel, side(cls, width, pref) -> lateral offset (+ = left; pref is the
 *      mover's own 0..1 liking for the edge), avoid { gap, look, sep } | null,
 *      uturnR (min radius), straight (0..1 preference for going straight), turnBack (probability),
 *      pause { p, min, max } | null, doors (Uint8Array per node) | null, enterP, life [min, max],
 *      pairs (share of walkers that walk with the one before them), comp (component per node), inView(x, y)
 */
export function createMovers(G, opt) {
  const N = opt.max, rand = opt.rand, mask = opt.mask;
  const { dFrom, dTo, dLen, dCls, dWidth, dMask, dP0, dPn, PX, PY, PC, dSx, dSy, dEx, dEy, outStart, out, nodeX, nodeY } = G;
  const d = new Int32Array(N), nd = new Int32Array(N), seg = new Int32Array(N);
  const s = new Float32Array(N), trim = new Float32Array(N), mode = new Uint8Array(N);
  const u = new Float32Array(N), ul = new Float32Array(N), bz = new Float32Array(N * 6), kap = new Float32Array(N);
  const side = new Float32Array(N), sideT = new Float32Array(N), spd = new Float32Array(N), v = new Float32Array(N);
  const ph = new Float32Array(N), wh = new Float32Array(N), hd = new Float32Array(N), vis = new Float32Array(N), hid = new Float32Array(N);
  const life = new Float32Array(N), timer = new Float32Array(N), pauseAt = new Float32Array(N), walk = new Float32Array(N), lean = new Float32Array(N);
  const lead = new Int32Array(N).fill(-1), size = new Float32Array(N).fill(1), extra = new Float32Array(N);
  const px = new Float32Array(N), py = new Float32Array(N), tx = new Float32Array(N), ty = new Float32Array(N);
  const pref = new Float32Array(N), sideN = new Float32Array(N), sideMax = new Float32Array(N), pairOf = new Uint8Array(N);
  const cap = new Float32Array(N).fill(1e9), sq = new Float32Array(N);
  const cand = new Int32Array(32), cw = new Float32Array(32);
  const M = { EDGE: 0, CORNER: 1, UTURN: 2, PAUSE: 3, GONE: 4, ENTER: 5 };

  // ---- where movers may be: edges of `mask` in the biggest connected piece --------------------
  const comp = G.components(mask);
  const densW = new Float32Array(G.nNodes);
  for (let n = 0; n < G.nNodes; n++) densW[n] = Math.pow(opt.dens[n], opt.densPow ?? 1);
  const spawnE = [], spawnW = [];
  let tot = 0;
  for (let e = 0; e < G.nEdges; e++) {
    const dd = e * 2;
    if (!(dMask[dd] & mask) || comp[dFrom[dd]] !== comp.main) continue;
    const w = dLen[dd] * (opt.classW[dCls[dd]] || 0) * 0.5 * (densW[dFrom[dd]] + densW[dTo[dd]]);
    if (w <= 0) continue;
    tot += w; spawnE.push(e); spawnW.push(tot);
  }
  const spawnCum = Float64Array.from(spawnW), spawnEdge = Int32Array.from(spawnE);
  // doors: directed edges leaving a dead end that touches a building
  const doorD = [], doorW = []; let dtot = 0;
  if (opt.doors) {
    const deg = G.degree(mask);
    for (let n = 0; n < G.nNodes; n++) {
      if (!opt.doors[n] || deg[n] !== 1 || comp[n] !== comp.main) continue;
      for (let k = outStart[n]; k < outStart[n + 1]; k++) if (dMask[out[k]] & mask) { dtot += densW[n]; doorD.push(out[k]); doorW.push(dtot); }
    }
  }
  const doorCum = Float64Array.from(doorW), doorEdge = Int32Array.from(doorD);
  const pick = (cum) => { const r = rand() * cum[cum.length - 1]; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; } return lo; };

  // ---- choosing the way on at a node ------------------------------------------------------
  function choose(i, din) {
    const n = dTo[din]; let c = 0, sum = 0;
    for (let k = outStart[n]; k < outStart[n + 1]; k++) {
      const e = out[k];
      if (e === (din ^ 1) || !(dMask[e] & mask) || c >= 32) continue;
      const dot = dEx[din] * dSx[e] + dEy[din] * dSy[e];
      const w = (opt.classW[dCls[e]] || 0.01) * densW[dTo[e]] * (1 - opt.straight + opt.straight * Math.max(0, dot));
      cand[c] = e; cw[c] = w; sum += w; c++;
    }
    if (!c) {
      if (opt.doors && opt.doors[n] && (life[i] <= 0 || rand() < opt.enterP)) return -1;   // in through the door
      return din ^ 1;
    }
    if (opt.turnBack && rand() < opt.turnBack) return din ^ 1;
    let r = rand() * sum;
    for (let j = 0; j < c; j++) { r -= cw[j]; if (r <= 0) return cand[j]; }
    return cand[c - 1];
  }
  function enter(i, e, s0) {
    d[i] = e; s[i] = s0; seg[i] = 0; mode[i] = M.EDGE;
    const n2 = choose(i, e); nd[i] = n2;
    trim[i] = n2 >= 0 && n2 !== (e ^ 1) ? G.cornerTrim(e, n2) : 0;
    sideMax[i] = Math.max(0.15, dWidth[e] / 2 - (dCls[e] === 0 ? 0.05 : 0.15));
    let sd = opt.side(dCls[e], dWidth[e], pref[i]);
    if (pairOf[i]) sd = Math.max(sd, Math.min(sideMax[i] - 0.1, 0.55));      // room for the companion on the inside
    sideN[i] = sideT[i] = Math.min(sd, sideMax[i]);
    const room = dLen[e] - trim[i] - s0;
    pauseAt[i] = opt.pause && !pairOf[i] && room > 4 && rand() < opt.pause.p ? s0 + 1 + rand() * (room - 2) : -1;
  }
  // point and unit tangent at distance ss on directed edge e, using the cached segment of mover i
  const P = new Float32Array(4);
  function edgePoint(i, e, ss) {
    const p0 = dP0[e], n = dPn[e]; let j = seg[i];
    if (j > n - 2) j = n - 2;
    while (j < n - 2 && ss > PC[p0 + j + 1]) j++;
    while (j > 0 && ss < PC[p0 + j]) j--;
    seg[i] = j;
    const a = p0 + j, L = PC[a + 1] - PC[a] || 1, f = (ss - PC[a]) / L;
    P[0] = PX[a] + (PX[a + 1] - PX[a]) * f; P[1] = PY[a] + (PY[a + 1] - PY[a]) * f;
    P[2] = (PX[a + 1] - PX[a]) / L; P[3] = (PY[a + 1] - PY[a]) / L;
    return P;
  }
  function pointOn(e, ss) {                                          // any edge, no cache
    const p0 = dP0[e], n = dPn[e]; let j = 0;
    while (j < n - 2 && ss > PC[p0 + j + 1]) j++;
    const a = p0 + j, L = PC[a + 1] - PC[a] || 1, f = (ss - PC[a]) / L;
    P[0] = PX[a] + (PX[a + 1] - PX[a]) * f; P[1] = PY[a] + (PY[a + 1] - PY[a]) * f;
    P[2] = (PX[a + 1] - PX[a]) / L; P[3] = (PY[a + 1] - PY[a]) / L;
    return P;
  }

  function startCorner(i) {
    const e = d[i], n2 = nd[i], t = trim[i], o = i * 6;
    pointOn(e, dLen[e] - t); bz[o] = P[0]; bz[o + 1] = P[1];
    bz[o + 2] = nodeX[dTo[e]]; bz[o + 3] = nodeY[dTo[e]];
    pointOn(n2, t); bz[o + 4] = P[0]; bz[o + 5] = P[1];
    // length of the quadratic (4 chords) and its signed curvature (left turns positive)
    let L = 0, qx = bz[o], qy = bz[o + 1];
    for (let k = 1; k <= 4; k++) {
      const w = k / 4, m = 1 - w;
      const x = m * m * bz[o] + 2 * m * w * bz[o + 2] + w * w * bz[o + 4], y = m * m * bz[o + 1] + 2 * m * w * bz[o + 3] + w * w * bz[o + 5];
      L += Math.hypot(x - qx, y - qy); qx = x; qy = y;
    }
    const cr = dEx[e] * dSy[n2] - dEy[e] * dSx[n2], dt = dEx[e] * dSx[n2] + dEy[e] * dSy[n2];
    ul[i] = Math.max(0.05, L); kap[i] = Math.atan2(cr, dt) / ul[i];
    mode[i] = M.CORNER; u[i] = 0;
  }
  function startUturn(i) {
    const e = d[i], o = i * 6, so = side[i];
    const r = Math.max(Math.abs(so), opt.uturnR);
    bz[o] = nodeX[dTo[e]]; bz[o + 1] = nodeY[dTo[e]]; bz[o + 2] = dEx[e]; bz[o + 3] = dEy[e]; bz[o + 4] = so; bz[o + 5] = r;
    ul[i] = Math.max(0.3, Math.PI * (Math.abs(so) + r) / 2); kap[i] = (so >= 0 ? -1 : 1) * Math.PI / ul[i];
    mode[i] = M.UTURN; u[i] = 0;
  }

  // ---- spawning --------------------------------------------------------------------------------
  function place(i, e, ss, fadeIn) {
    enter(i, e, ss);
    side[i] = sideT[i]; v[i] = spd[i] * (0.6 + 0.4 * rand()); hid[i] = 1; vis[i] = fadeIn ? 0 : 1; kap[i] = 0;
    pose(i, 0);
    hd[i] = Math.atan2(tx[i], -ty[i]);
    life[i] = opt.life[0] + rand() * (opt.life[1] - opt.life[0]);
  }
  function respawn(i, anywhere) {
    if (!spawnEdge.length) { mode[i] = M.GONE; return; }
    for (let k = 0; k < 8; k++) {
      const e = spawnEdge[pick(spawnCum)], dir = rand() < 0.5 ? 0 : 1, de = e * 2 + dir;
      const ss = rand() * dLen[de];
      pointOn(de, ss);
      if (anywhere || !opt.inView(P[0], P[1]) || (k === 7 && !doorEdge.length)) { place(i, de, ss, !anywhere && k === 7); return; }
    }
    place(i, doorEdge[pick(doorCum)], 0.2, true);                    // out of a door, fading in
  }

  // ---- motion ----------------------------------------------------------------------------------
  function advance(i, dist) {
    for (let guard = 0; dist > 0 && guard < 6; guard++) {
      const m = mode[i];
      if (m === M.EDGE) {
        const e = d[i], end = dLen[e] - trim[i];
        if (pauseAt[i] >= 0 && s[i] <= pauseAt[i] && s[i] + dist >= pauseAt[i]) {
          s[i] = pauseAt[i]; pauseAt[i] = -1; mode[i] = M.PAUSE; sideT[i] = sideMax[i] + 0.1;   // step aside
          timer[i] = opt.pause.min + rand() * (opt.pause.max - opt.pause.min); return;
        }
        if (s[i] + dist < end) { s[i] += dist; return; }
        dist -= Math.max(0, end - s[i]); s[i] = end;
        const n2 = nd[i];
        if (n2 < 0) { mode[i] = M.ENTER; timer[i] = 0; return; }
        if (n2 === (e ^ 1)) { startUturn(i); continue; }
        if (trim[i] > 0.01) { startCorner(i); continue; }
        enter(i, n2, 0);
      } else if (m === M.CORNER || m === M.UTURN) {
        const du = dist / ul[i];
        if (u[i] + du < 1) { u[i] += du; return; }
        dist -= (1 - u[i]) * ul[i];
        if (m === M.CORNER) { const t0 = trim[i]; enter(i, nd[i], t0); }
        else enter(i, d[i] ^ 1, 0);
        kap[i] = 0;
      } else if (m === M.ENTER) { timer[i] += dist; return; }
      else return;
    }
  }
  // position (px, py), tangent (tx, ty) of mover i from its state
  function pose(i, dt) {
    const m = mode[i], o = i * 6;
    let x, y, ax, ay, sideNow = side[i];
    if (m === M.CORNER) {
      const w = u[i], q = 1 - w;
      x = q * q * bz[o] + 2 * q * w * bz[o + 2] + w * w * bz[o + 4];
      y = q * q * bz[o + 1] + 2 * q * w * bz[o + 3] + w * w * bz[o + 5];
      ax = 2 * q * (bz[o + 2] - bz[o]) + 2 * w * (bz[o + 4] - bz[o + 2]);
      ay = 2 * q * (bz[o + 3] - bz[o + 1]) + 2 * w * (bz[o + 5] - bz[o + 3]);
      const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l;
    } else if (m === M.UTURN) {
      const a = u[i] * Math.PI, fx = bz[o + 2], fy = bz[o + 3], lx = -fy, ly = fx, so = bz[o + 4], r = bz[o + 5];
      const ca = Math.cos(a), sa = Math.sin(a);
      px[i] = bz[o] + lx * so * ca + fx * r * sa; py[i] = bz[o + 1] + ly * so * ca + fy * r * sa;
      ax = -lx * so * sa + fx * r * ca; ay = -ly * so * sa + fy * r * ca;
      const l = Math.hypot(ax, ay) || 1; tx[i] = ax / l; ty[i] = ay / l;
      return;
    } else {
      const e = d[i];
      edgePoint(i, e, s[i]); x = P[0]; y = P[1]; ax = P[2]; ay = P[3];
      if (m === M.ENTER) { const k = Math.min(1.2, timer[i]); x += ax * k; y += ay * k; }
    }
    if (dt > 0) {
      const want = Math.min(sideT[i] + sq[i], sideMax[i] + (m === M.PAUSE ? 0.1 : 0));
      sideNow += (want - sideNow) * Math.min(1, dt * (sq[i] > 0 || m === M.PAUSE ? 2.6 : 1.2)); side[i] = sideNow;
    }
    px[i] = x - ay * sideNow; py[i] = y + ax * sideNow;
    tx[i] = ax; ty[i] = ay;
  }

  function step(i, dt, active) {
    const m = mode[i];
    if (m === M.GONE) {
      timer[i] -= dt;
      if (timer[i] <= 0) respawn(i, false);
      return;
    }
    life[i] -= dt;
    if (life[i] <= 0 && m !== M.ENTER && !opt.inView(px[i], py[i])) { respawn(i, false); return; }
    // target speed
    let vt = spd[i];
    if (m === M.PAUSE) { vt = Math.abs(side[i] - sideT[i]) > 0.05 ? 0.25 : 0; timer[i] -= dt; if (timer[i] <= 0) { mode[i] = M.EDGE; sideT[i] = sideN[i]; } }
    else if (m === M.ENTER) vt = spd[i] * 0.6;
    else {
      if (m === M.EDGE && dCls[d[i]] === STEPS) vt *= 0.7;
      if (opt.cornerSlow) {
        const k = Math.abs(kap[i]);
        if (k > 0) vt = Math.min(vt, Math.sqrt(opt.cornerSlow / k));
        else if (m === M.EDGE && trim[i] > 0.01 && dLen[d[i]] - trim[i] - s[i] < 6) vt *= 0.75;   // slow before a corner
      }
    }
    if (cap[i] < vt) vt = cap[i];
    const a = opt.accel * dt;
    v[i] = v[i] < vt ? Math.min(vt, v[i] + a) : Math.max(vt, v[i] - a * 1.6);
    advance(i, v[i] * dt);
    if (mode[i] === M.ENTER) {
      vis[i] -= dt * 1.4;
      if (vis[i] <= 0) { vis[i] = 0; mode[i] = M.GONE; timer[i] = 2 + rand() * 10; return; }
    } else if (vis[i] < 1) vis[i] = Math.min(1, vis[i] + dt * 1.4);
    pose(i, dt);
    // heading eases towards the tangent: no snapping at polyline vertices
    const ht = Math.atan2(tx[i], -ty[i]);
    hd[i] += wrap(ht - hd[i]) * Math.min(1, dt * (opt.turnRate || 9));
    // out of sight where a way runs through a building (or a tunnel)
    const hidden = mode[i] === M.EDGE || mode[i] === M.PAUSE ? G.hidden(d[i], s[i]) : false;
    hid[i] += ((hidden ? 0 : 1) - hid[i]) * Math.min(1, dt * 5);
    // gait / crank and wheels
    ph[i] += (v[i] * dt * TAU) / ((opt.stride || 1.44) * size[i]);
    wh[i] += (v[i] * dt) / 0.33;
    const wt = v[i] > 0.2 ? 1 : v[i] / 0.2;
    walk[i] += (wt - walk[i]) * Math.min(1, dt * 6);
    if (opt.lean) {
      const lt = Math.max(-0.35, Math.min(0.35, -Math.atan((v[i] * v[i] * kap[i]) / 9.8)));
      lean[i] += (lt - lean[i]) * Math.min(1, dt * 4);
    }
    if (ph[i] > 1e4) ph[i] -= TAU * 1000;
    if (wh[i] > 1e4) wh[i] -= TAU * 1000;
  }
  // ---- nobody walks through anybody on the same way ------------------------------------------
  // Movers are filed by directed edge each frame. Behind someone slower within `gap` metres whose
  // lane overlaps yours: keep to their speed. Meeting someone head on within `look` metres whose
  // lane comes closer than `sep`: both keep further left (sq), back again once past.
  const AV = opt.avoid, PAIR = 0.62;
  const head = AV ? new Int32Array(G.nDir).fill(-1) : null, nxt = AV ? new Int32Array(N) : null;
  const filed = AV ? new Int32Array(N) : null;
  let nFiled = 0;
  const inner = (i) => side[i] - (pairOf[i] ? PAIR : 0);
  function neighbours(n, dt) {
    for (let k = 0; k < nFiled; k++) head[filed[k]] = -1;
    nFiled = 0;
    for (let i = 0; i < n; i++) {
      cap[i] = 1e9;
      if (sq[i] > 0) sq[i] = Math.max(0, sq[i] - dt * 0.3);           // drift back slowly once clear
      if (lead[i] >= 0 || (mode[i] !== M.EDGE && mode[i] !== M.PAUSE)) continue;
      const e = d[i]; if (head[e] < 0) filed[nFiled++] = e;
      nxt[i] = head[e]; head[e] = i;
    }
    for (let i = 0; i < n; i++) {
      if (lead[i] >= 0 || mode[i] !== M.EDGE) continue;
      const e = d[i], L = dLen[e], si = s[i], lo = inner(i), hi = side[i];
      for (let j = head[e]; j >= 0; j = nxt[j]) {
        if (j === i || mode[j] === M.PAUSE) continue;                 // the paused have stepped aside
        const gap = s[j] - si; if (gap <= 0 || gap > AV.gap) continue;
        if (inner(j) - AV.sep < hi && lo < side[j] + AV.sep) { const c = gap < AV.gap * 0.55 ? v[j] * 0.85 : v[j]; if (c < cap[i]) cap[i] = c; }
      }
      for (let j = head[e ^ 1]; j >= 0; j = nxt[j]) {
        if (mode[j] === M.PAUSE) continue;
        const ahead = (L - s[j]) - si; if (ahead < -0.6 || ahead > AV.look) continue;
        const sep = lo + inner(j);
        if (sep < AV.sep) { const need = (AV.sep - sep) / 2 + 0.04; if (need > sq[i]) sq[i] = need; if (need > sq[j]) sq[j] = need; }
      }
    }
  }

  // a companion walks beside its leader, on the inner side
  function follow(j, i) {
    const off = side[i] >= 0 ? -PAIR : PAIR;
    px[j] = px[i] - ty[i] * off - tx[i] * 0.08; py[j] = py[i] + tx[i] * off - ty[i] * 0.08;
    tx[j] = tx[i]; ty[j] = ty[i]; hd[j] = hd[i]; walk[j] = walk[i]; v[j] = v[i];
    ph[j] = ph[i] * (size[i] / size[j]) + extra[j]; vis[j] = vis[i]; hid[j] = hid[i]; mode[j] = mode[i] === M.GONE ? M.GONE : M.EDGE;
  }

  // ---- set up ------------------------------------------------------------------------------------
  for (let i = 0; i < N; i++) {
    size[i] = opt.size ? opt.size(i) : 1;
    spd[i] = opt.speed[0] + rand() * (opt.speed[1] - opt.speed[0]);
    pref[i] = rand();
    if (opt.pairs && i > 0 && lead[i - 1] < 0 && !pairOf[i - 1] && rand() < opt.pairs) { lead[i] = i - 1; pairOf[i - 1] = 1; spd[i - 1] *= 0.88; extra[i] = 1.3 + rand(); }
  }
  for (let i = 0; i < N; i++) if (lead[i] < 0) respawn(i, true);
  for (let i = 0; i < N; i++) if (lead[i] >= 0) follow(i, lead[i]);

  // movers too far from the camera to be seen take a step only every 8th frame (with the time
  // they missed), so the overview does not pay for hundreds of walkers it cannot show
  const lag = new Float32Array(N);
  let tick = 0;
  return {
    N, px, py, tx, ty, hd, ph, wh, walk, vis, hid, lean, v, mode, lead, size, M,
    /** advance the first `active` movers by dt seconds; far: { x, z, h2, r2 } (the camera, its
     *  height above the walkers squared, and the squared distance beyond which nobody is seen) */
    update(dt, active, far = null) {
      if (dt <= 0) return;
      const n = Math.min(active, N);
      if (AV) neighbours(n, dt);
      tick = (tick + 1) & 7;
      for (let i = 0; i < n; i++) {
        if (lead[i] >= 0) continue;
        if (far) {
          const dx = px[i] - far.x, dz = -py[i] - far.z;
          if (dx * dx + dz * dz + far.h2 > far.r2) {
            lag[i] += dt;
            if ((i & 7) === tick) { const t = Math.min(lag[i], 1); lag[i] = 0; step(i, t, n); }
            continue;
          }
          if (lag[i] > 0) { const t = Math.min(lag[i] + dt, 1); lag[i] = 0; step(i, t, n); continue; }
        }
        step(i, dt, n);
      }
      for (let i = 0; i < n; i++) if (lead[i] >= 0) follow(i, lead[i]);
    },
    /** 0..1 how visible mover i is (spawn fade, doors, buildings) */
    shown: (i) => (mode[i] === M.GONE ? 0 : vis[i] * hid[i]),
    stats: () => ({ spawnEdges: spawnEdge.length, doors: doorEdge.length }),
  };
}
