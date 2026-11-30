// Movement graph for campus life (owner: life). Pure data in, typed arrays out: no three.js.
//
// buildGraph(data, { stops }) turns data.roads into a routable graph:
//   nodes  = road ends, vertices shared by two roads (OSM junctions), and ends that lie within
//            1.5 m of another road (snapped on), plus optional "stops" put on a road by the caller
//   edges  = the stretch of one road between two nodes, as the polyline ground.js draws:
//            bends are filleted with the same rule and radii, so movers stay on the ribbon
//   Every edge exists twice as a DIRECTED edge (2e = a->b, 2e+1 = b->a) with its own forward
//   point list, so following one is a plain walk along cumulative lengths.
// Bends AT a node are not baked in: cornerTrim(d1, d2) gives the trim distance of the round
// corner between two directed edges, the mover follows a quadratic curve there. For two
// pieces of the same OSM way that is exactly ground.js's fillet.
//
// Nothing here invents geometry: every point comes from data.roads.

export const ROAD = 0, FOOT = 1, PATH = 2, STEPS = 3;        // edge classes
export const WALK = 1, CYCLE = 2, DRIVE = 4;                 // who may use an edge (bit mask)

const VEHICLE = new Set(['service', 'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'living_street', 'trunk']);
const R_FILLET = [7, 2.5, 2.5, 0];      // ground.js: vehicle roads 7 m, footways and paths 2.5 m, steps none
const R_NODE = [4.2, 1.5, 1.5, 0.8];    // turning from one way into another at a junction

export function classOf(kind) {
  if (VEHICLE.has(kind)) return ROAD;
  if (kind === 'footway' || kind === 'cycleway' || kind === 'pedestrian') return FOOT;
  if (kind === 'path' || kind === 'track' || kind === 'bridleway') return PATH;
  if (kind === 'steps') return STEPS;
  return -1;
}

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const key = (x, y) => (Math.round(x * 10) + 30000) * 65536 + (Math.round(y * 10) + 30000);
const r1 = (v) => Math.round(v * 10) / 10;

export function inRing(r, x, y) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const xi = r[i][0], yi = r[i][1], xj = r[j][0], yj = r[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/**
 * Uniform grid over boxes, for "what is near (x, y)" without scanning everything.
 * add(x0, y0, x1, y1, id) files id in every cell the box touches; each(x0, y0, x1, y1, fn)
 * calls fn(id) for the ids filed in the cells that box touches (an id can come more than once).
 */
export function boxGrid(cell = 24) {
  const m = new Map();
  const k = (i, j) => (i + 32768) * 65536 + (j + 32768);
  return {
    add(x0, y0, x1, y1, id) {
      for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(y0 / cell); j <= Math.floor(y1 / cell); j++) {
        const kk = k(i, j); const a = m.get(kk); if (a) a.push(id); else m.set(kk, [id]);
      }
    },
    each(x0, y0, x1, y1, fn) {
      for (let i = Math.floor(x0 / cell); i <= Math.floor(x1 / cell); i++) for (let j = Math.floor(y0 / cell); j <= Math.floor(y1 / cell); j++) {
        const a = m.get(k(i, j)); if (a) for (let n = 0; n < a.length; n++) fn(a[n]);
      }
    },
  };
}

// nearest point on segment a-b to p: [distance, t]
function projSeg(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 > 1e-12 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return [Math.hypot(px - ax - dx * t, py - ay - dy * t), t];
}

/**
 * opts.tolerance   metres within which a loose road end is joined to another road (1.5)
 * opts.stops       [{ x, y, ri }] points to turn into nodes on road data.roads[ri] (see places.js);
 *                  graph.stopNode[i] is the node made for stop i, or -1
 */
export function buildGraph(data, opts = {}) {
  const tol = opts.tolerance ?? 1.5;
  const src = data.roads || [];

  // ---- A. usable roads, cleaned ------------------------------------------------------------
  const roads = [], byRi = new Map();
  for (let ri = 0; ri < src.length; ri++) {
    const r = src[ri], cls = classOf(r.kind);
    if (cls < 0 || !Array.isArray(r.line) || r.line.length < 2) continue;
    const line = [];
    for (const p of r.line) { const l = line[line.length - 1]; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.05) line.push([p[0], p[1]]); }
    if (line.length < 2) continue;
    const road = { ri, cls, kind: r.kind, width: r.width || (cls === ROAD ? 4.5 : 2), line, tunnel: !!r.tunnel, name: r.name || null, virtuals: [] };
    roads.push(road); byRi.set(ri, road);
  }

  // ---- B. loose ends: join to a vertex or a segment of another road within `tol` ------------
  const count = () => {
    const occ = new Map();
    for (const r of roads) for (const p of r.line) { const k = key(p[0], p[1]); occ.set(k, (occ.get(k) || 0) + 1); }
    return occ;
  };
  let occ = count();
  const forced = new Set();                       // keys that must be nodes
  // a point on segment `seg` of road q becomes a node; keep it clear of the fillets at both ends
  const addVirtual = (q, seg, t) => {
    const a = q.line[seg], b = q.line[seg + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = Math.min(R_FILLET[q.cls] || 0.5, L * 0.45) / (L || 1);
    const tt = Math.min(1 - m, Math.max(m, t));
    const v = { seg, t: tt, x: r1(a[0] + (b[0] - a[0]) * tt), y: r1(a[1] + (b[1] - a[1]) * tt) };
    q.virtuals.push(v);
    return v;
  };
  // only roads whose box (grown by the snap distance, twice: ends move) holds the end can take it;
  // a point query returns them in road order, so ties resolve exactly as a full scan would
  const rGrid = boxGrid(40), pad = tol * 2 + 0.1;
  roads.forEach((r, k) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of r.line) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    rGrid.add(x0 - pad, y0 - pad, x1 + pad, y1 + pad, k);
  });
  const near = [];
  for (const r of roads) for (const ei of [0, r.line.length - 1]) {
    const p = r.line[ei];
    if ((occ.get(key(p[0], p[1])) || 0) > 1) continue;
    near.length = 0; rGrid.each(p[0], p[1], p[0], p[1], (k) => near.push(roads[k]));
    let bv = null, bd = tol;
    for (const q of near) { if (q === r) continue; for (const v of q.line) { const d = Math.hypot(v[0] - p[0], v[1] - p[1]); if (d <= bd) { bd = d; bv = v; } } }
    if (bv) { r.line[ei] = [bv[0], bv[1]]; forced.add(key(bv[0], bv[1])); continue; }
    let bs = null; bd = tol;
    for (const q of near) {
      if (q === r) continue;
      for (let i = 0; i + 1 < q.line.length; i++) { const [d, t] = projSeg(p[0], p[1], q.line[i][0], q.line[i][1], q.line[i + 1][0], q.line[i + 1][1]); if (d <= bd) { bd = d; bs = { q, i, t }; } }
    }
    if (bs) { const v = addVirtual(bs.q, bs.i, bs.t); r.line[ei] = [v.x, v.y]; }
  }
  // drop roads the snapping collapsed to nothing
  for (const r of roads) { const l = r.line; if (l.length === 2 && Math.hypot(l[1][0] - l[0][0], l[1][1] - l[0][1]) < 0.05) r.dead = true; }

  // ---- C. stops asked for by the caller ------------------------------------------------------
  const stopKeys = [];
  for (const s of opts.stops || []) {
    const q = byRi.get(s.ri);
    let best = null;
    if (q && !q.dead) for (let i = 0; i + 1 < q.line.length; i++) {
      const [d, t] = projSeg(s.x, s.y, q.line[i][0], q.line[i][1], q.line[i + 1][0], q.line[i + 1][1]);
      if (!best || d < best.d) best = { d, t, i };
    }
    if (!best || best.d > (s.maxDist ?? 6)) { stopKeys.push(null); continue; }
    const v = addVirtual(q, best.i, best.t);
    stopKeys.push(key(v.x, v.y));
  }

  // ---- D. nodes --------------------------------------------------------------------------------
  occ = count();
  const nodeId = new Map(), nodeX = [], nodeY = [];
  const node = (x, y) => { const k = key(x, y); let id = nodeId.get(k); if (id == null) { id = nodeX.length; nodeId.set(k, id); nodeX.push(x); nodeY.push(y); } return id; };
  const isNode = (p, end) => end || (occ.get(key(p[0], p[1])) || 0) > 1 || forced.has(key(p[0], p[1]));

  // ---- E. edges: split at nodes, fillet the bends in between exactly like ground.js ------------
  const edges = [];
  const push = (e, r) => {
    let len = 0; const cum = [0];
    for (let i = 1; i < e.pts.length; i++) { len += Math.hypot(e.pts[i][0] - e.pts[i - 1][0], e.pts[i][1] - e.pts[i - 1][1]); cum.push(len); }
    if (len < 0.05) return;
    edges.push({ a: e.a, b: e.b, pts: e.pts, cum, len, firstLen: e.firstLen, lastLen: e.lastLen, cls: r.cls, width: r.width, road: r.ri, name: r.name, tunnel: r.tunnel, kind: r.kind, piece: e.piece });
  };
  for (const r of roads) {
    if (r.dead) continue;
    const L = r.line, n = L.length, R = R_FILLET[r.cls];
    const vs = r.virtuals.sort((p, q) => p.seg - q.seg || p.t - q.t);
    const segLen = (i) => Math.hypot(L[i + 1][0] - L[i][0], L[i + 1][1] - L[i][1]);
    let cur = null, vi = 0, piece = 0;
    const start = (id, x, y, firstLen) => { cur = { a: id, pts: [[x, y]], firstLen, piece: piece++ }; };
    const finish = (id, x, y, lastLen) => { cur.pts.push([x, y]); cur.b = id; cur.lastLen = lastLen; push(cur, r); };
    start(node(L[0][0], L[0][1]), L[0][0], L[0][1], segLen(0));
    for (let i = 0; i < n - 1; i++) {
      while (vi < vs.length && vs[vi].seg === i) { const v = vs[vi++], id = node(v.x, v.y); finish(id, v.x, v.y, segLen(i)); start(id, v.x, v.y, segLen(i)); }
      const p = L[i + 1];
      if (i + 1 === n - 1) { finish(node(p[0], p[1]), p[0], p[1], segLen(i)); break; }
      if (isNode(p, false)) { const id = node(p[0], p[1]); finish(id, p[0], p[1], segLen(i)); start(id, p[0], p[1], segLen(i + 1)); continue; }
      const a = L[i], b = L[i + 2], la = segLen(i), lb = segLen(i + 1);
      const ux = (p[0] - a[0]) / la, uy = (p[1] - a[1]) / la, vx = (b[0] - p[0]) / lb, vy = (b[1] - p[1]) / lb;
      const dot = ux * vx + uy * vy;
      if (dot > 0.985 || R <= 0) { cur.pts.push([p[0], p[1]]); continue; }
      const d = Math.min(R, la * 0.45, lb * 0.45);
      const sx = p[0] - ux * d, sy = p[1] - uy * d, ex = p[0] + vx * d, ey = p[1] + vy * d;
      const steps = dot < 0.5 ? 5 : 3;
      for (let k = 0; k <= steps; k++) { const t = k / steps, m = 1 - t; cur.pts.push([m * m * sx + 2 * m * t * p[0] + t * t * ex, m * m * sy + 2 * m * t * p[1] + t * t * ey]); }
    }
  }

  // ---- F. directed edges in flat arrays ------------------------------------------------------
  const nE = edges.length, nD = nE * 2, nN = nodeX.length;
  let nP = 0; for (const e of edges) nP += e.pts.length * 2;
  const G = {
    nNodes: nN, nEdges: nE, nDir: nD,
    nodeX: Float32Array.from(nodeX), nodeY: Float32Array.from(nodeY),
    dFrom: new Int32Array(nD), dTo: new Int32Array(nD), dLen: new Float32Array(nD),
    dCls: new Uint8Array(nD), dWidth: new Float32Array(nD), dRoad: new Int32Array(nD), dPiece: new Int32Array(nD), dMask: new Uint8Array(nD),
    dP0: new Int32Array(nD), dPn: new Int32Array(nD),
    dSx: new Float32Array(nD), dSy: new Float32Array(nD), dEx: new Float32Array(nD), dEy: new Float32Array(nD),
    dFirst: new Float32Array(nD), dLast: new Float32Array(nD),
    dHide0: new Int32Array(nD), dHideN: new Uint8Array(nD), hide: new Float32Array(0),
    PX: new Float32Array(nP), PY: new Float32Array(nP), PC: new Float32Array(nP),
    outStart: new Int32Array(nN + 1), out: new Int32Array(nD),
    edges, stopNode: stopKeys.map(k => (k == null ? -1 : nodeId.get(k) ?? -1)),
  };
  let o = 0;
  for (let e = 0; e < nE; e++) {
    const E = edges[e], n = E.pts.length;
    const mask = WALK | (E.cls === ROAD ? CYCLE | DRIVE : 0) | (E.kind === 'cycleway' ? CYCLE : 0);
    for (let dir = 0; dir < 2; dir++) {
      const d = e * 2 + dir;
      G.dFrom[d] = dir ? E.b : E.a; G.dTo[d] = dir ? E.a : E.b; G.dLen[d] = E.len;
      G.dCls[d] = E.cls; G.dWidth[d] = E.width; G.dRoad[d] = E.road; G.dPiece[d] = E.piece; G.dMask[d] = mask;
      G.dFirst[d] = dir ? E.lastLen : E.firstLen; G.dLast[d] = dir ? E.firstLen : E.lastLen;
      G.dP0[d] = o; G.dPn[d] = n;
      for (let i = 0; i < n; i++) {
        const j = dir ? n - 1 - i : i;
        G.PX[o + i] = E.pts[j][0]; G.PY[o + i] = E.pts[j][1]; G.PC[o + i] = dir ? E.len - E.cum[j] : E.cum[j];
      }
      const l0 = G.PC[o + 1] - G.PC[o] || 1, l1 = G.PC[o + n - 1] - G.PC[o + n - 2] || 1;
      G.dSx[d] = (G.PX[o + 1] - G.PX[o]) / l0; G.dSy[d] = (G.PY[o + 1] - G.PY[o]) / l0;
      G.dEx[d] = (G.PX[o + n - 1] - G.PX[o + n - 2]) / l1; G.dEy[d] = (G.PY[o + n - 1] - G.PY[o + n - 2]) / l1;
      o += n;
    }
  }
  // adjacency (CSR): directed edges leaving each node
  for (let d = 0; d < nD; d++) G.outStart[G.dFrom[d] + 1]++;
  for (let i = 0; i < nN; i++) G.outStart[i + 1] += G.outStart[i];
  { const fill = G.outStart.slice(0, nN); for (let d = 0; d < nD; d++) G.out[fill[G.dFrom[d]]++] = d; }

  // ---- G. stretches where a mover is out of sight: tunnels, and ways that run through a building
  {
    const bb = (data.buildings || []).filter(b => b.footprint && b.footprint.length > 2).map((b) => {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (const p of b.footprint) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      return { b, x0, y0, x1, y1 };
    });
    const bg = boxGrid(24);
    bb.forEach((q, i) => bg.add(q.x0, q.y0, q.x1, q.y1, i));
    let hit = false, hx = 0, hy = 0;
    const test = (i) => {
      const q = bb[i];
      if (hit || hx < q.x0 || hx > q.x1 || hy < q.y0 || hy > q.y1) return;
      if (inRing(q.b.footprint, hx, hy) && !(q.b.holes || []).some(h => inRing(h, hx, hy))) hit = true;
    };
    const inside = (x, y) => { hit = false; hx = x; hy = y; bg.each(x, y, x, y, test); return hit; };
    const pool = [];
    for (let e = 0; e < nE; e++) {
      const E = edges[e], iv = [];
      if (E.tunnel) iv.push([0, E.len]);
      else {
        const n = Math.max(1, Math.round(E.len)); let open = -1, seg = 0;
        for (let k = 0; k <= n; k++) {
          const s = (k / n) * E.len;
          while (seg < E.pts.length - 2 && s > E.cum[seg + 1]) seg++;
          const f = (s - E.cum[seg]) / ((E.cum[seg + 1] - E.cum[seg]) || 1);
          const hit = inside(E.pts[seg][0] + (E.pts[seg + 1][0] - E.pts[seg][0]) * f, E.pts[seg][1] + (E.pts[seg + 1][1] - E.pts[seg][1]) * f);
          if (hit && open < 0) open = s;
          if ((!hit || k === n) && open >= 0) { const end = hit ? s : s - E.len / n; if (end - open > 0.8) iv.push([Math.max(0, open - 0.6), Math.min(E.len, end + 0.6)]); open = -1; }
        }
      }
      E.hidden = iv;
      for (let dir = 0; dir < 2; dir++) {
        const d = e * 2 + dir; G.dHide0[d] = pool.length / 2; G.dHideN[d] = Math.min(255, iv.length);
        const list = dir ? iv.map(([a, b]) => [E.len - b, E.len - a]).reverse() : iv;
        for (const [a, b] of list) pool.push(a, b);
      }
    }
    G.hide = Float32Array.from(pool);
  }

  attach(G);
  return G;
}

// ---- queries and helpers on a built graph ------------------------------------------------------
function attach(G) {
  const { dFrom, dTo, dLen, dCls, dMask, dRoad, dPiece, dFirst, dLast, dSx, dSy, dEx, dEy, outStart, out, nNodes, nEdges } = G;

  /** trim distance of the round corner from directed edge a into b (0 = go straight through) */
  G.cornerTrim = (a, b) => {
    const dot = dEx[a] * dSx[b] + dEy[a] * dSy[b];
    if (dot > 0.985) return 0;
    const same = dRoad[a] === dRoad[b] && Math.abs(dPiece[a] - dPiece[b]) === 1;
    const r = same ? R_FILLET[dCls[a]] : Math.min(R_NODE[dCls[a]], R_NODE[dCls[b]]);
    return Math.max(0, Math.min(r, dLast[a] * 0.45, dFirst[b] * 0.45));
  };

  /** is distance s along directed edge d out of sight (tunnel, or inside a building)? */
  G.hidden = (d, s) => {
    const n = G.dHideN[d]; if (!n) return false;
    const h = G.hide; let o = G.dHide0[d] * 2;
    for (let i = 0; i < n; i++, o += 2) if (s >= h[o] && s <= h[o + 1]) return true;
    return false;
  };

  /** point at distance s on directed edge d -> out[0], out[1] */
  G.pointAt = (d, s, outp) => {
    const p0 = G.dP0[d], n = G.dPn[d]; let i = 0;
    while (i < n - 2 && s > G.PC[p0 + i + 1]) i++;
    const a = p0 + i, f = (s - G.PC[a]) / ((G.PC[a + 1] - G.PC[a]) || 1);
    outp[0] = G.PX[a] + (G.PX[a + 1] - G.PX[a]) * f; outp[1] = G.PY[a] + (G.PY[a + 1] - G.PY[a]) * f;
    return outp;
  };

  /** number of edges with `mask` at each node */
  G.degree = (mask) => {
    const deg = new Int32Array(nNodes);
    for (let n = 0; n < nNodes; n++) for (let k = outStart[n]; k < outStart[n + 1]; k++) if (dMask[out[k]] & mask) deg[n]++;
    return deg;
  };

  /** Uint8Array per undirected edge: 1 if it is on a through route (not in a dead-end branch) */
  G.core = (mask) => {
    const deg = G.degree(mask), alive = new Uint8Array(nEdges), stack = [];
    for (let e = 0; e < nEdges; e++) if (dMask[e * 2] & mask) alive[e] = 1;
    for (let n = 0; n < nNodes; n++) if (deg[n] === 1) stack.push(n);
    while (stack.length) {
      const n = stack.pop(); if (deg[n] !== 1) continue;
      for (let k = outStart[n]; k < outStart[n + 1]; k++) {
        const d = out[k], e = d >> 1; if (!alive[e]) continue;
        alive[e] = 0; deg[n]--; const m = dTo[d]; deg[m]--; if (deg[m] === 1) stack.push(m);
      }
    }
    return alive;
  };

  /** component id per node for `mask` (-1 = no such edge there); .main is the biggest by length */
  G.components = (mask) => {
    const comp = new Int32Array(nNodes).fill(-1), size = [];
    for (let s = 0; s < nNodes; s++) {
      if (comp[s] >= 0) continue;
      let has = false; for (let k = outStart[s]; k < outStart[s + 1]; k++) if (dMask[out[k]] & mask) has = true;
      if (!has) continue;
      const id = size.length; let len = 0; comp[s] = id; const stack = [s];
      while (stack.length) {
        const n = stack.pop();
        for (let k = outStart[n]; k < outStart[n + 1]; k++) { const d = out[k]; if (!(dMask[d] & mask)) continue; len += dLen[d]; const m = dTo[d]; if (comp[m] < 0) { comp[m] = id; stack.push(m); } }
      }
      size.push(len);
    }
    let main = 0; for (let i = 1; i < size.length; i++) if (size[i] > size[main]) main = i;
    comp.main = size.length ? main : -1; comp.sizes = size;
    return comp;
  };

  /** shortest route between two nodes: array of directed edges, or null. cost(d) = metres to pay */
  const rDist = new Float64Array(nNodes), rVia = new Int32Array(nNodes), rDone = new Uint8Array(nNodes);
  const hN = new Int32Array(nNodes * 6 + 16), hK = new Float64Array(nNodes * 6 + 16);
  G.route = (from, to, mask, cost) => {
    if (from < 0 || to < 0) return null;
    if (from === to) return [];
    rDist.fill(Infinity); rVia.fill(-1); rDone.fill(0);
    let hs = 0;
    const hpush = (n, k) => {                     // binary min-heap of (key, node), lazy deletion
      let i = hs++;
      while (i > 0) { const p = (i - 1) >> 1; if (hK[p] <= k) break; hK[i] = hK[p]; hN[i] = hN[p]; i = p; }
      hK[i] = k; hN[i] = n;
    };
    const hpop = () => {
      const top = hN[0], k = hK[--hs], n = hN[hs];
      let i = 0;
      for (;;) { let c = 2 * i + 1; if (c >= hs) break; if (c + 1 < hs && hK[c + 1] < hK[c]) c++; if (hK[c] >= k) break; hK[i] = hK[c]; hN[i] = hN[c]; i = c; }
      hK[i] = k; hN[i] = n;
      return top;
    };
    rDist[from] = 0; hpush(from, 0);
    let found = false;
    while (hs > 0) {
      const n = hpop();
      if (rDone[n]) continue;
      rDone[n] = 1;
      if (n === to) { found = true; break; }
      const best = rDist[n];
      for (let k = outStart[n]; k < outStart[n + 1]; k++) {
        const d = out[k]; if (!(dMask[d] & mask)) continue;
        const nd = best + (cost ? cost(d) : dLen[d]), m = dTo[d];
        if (nd < rDist[m]) { rDist[m] = nd; rVia[m] = d; if (hs < hN.length) hpush(m, nd); }
      }
    }
    if (!found) return null;
    const path = [];
    for (let n = to; n !== from;) { const d = rVia[n]; path.push(d); n = dFrom[d]; }
    return path.reverse();
  };

  /** nearest point on the edges that pass `ok(e)`: { e, s (along 2e), x, y, d } or null */
  G.nearest = (x, y, ok) => {
    let best = null;
    for (let e = 0; e < nEdges; e++) {
      if (ok && !ok(e)) continue;
      const E = G.edges[e];
      for (let i = 0; i + 1 < E.pts.length; i++) {
        const a = E.pts[i], b = E.pts[i + 1];
        const [d, t] = projSeg(x, y, a[0], a[1], b[0], b[1]);
        if (!best || d < best.d) best = { e, d, s: E.cum[i] + (E.cum[i + 1] - E.cum[i]) * t, x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t };
      }
    }
    return best;
  };
}
