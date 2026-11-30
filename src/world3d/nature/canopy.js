// A soft canopy over the woods, for the low tier only (owner: nature). Low keeps about one wood
// tree in ten, so on its own the forest reads as a lawn with scattered balls, not IISc's one
// continuous canopy. This lays a lumpy blanket of low round mounds over each wood, in the wood
// greens and toon shaded like the crowns; the trees low keeps (grown by TIERS.low.grow) stand
// out of it. One mesh, one draw call, about 6k triangles. The mounds keep clear of the edge of
// the wood and of every road and building inside it, so nothing mapped is hidden.
//
//   buildCanopy(THREE, data, { greens: THREE.Color[], deep, sunlit, material }) -> Mesh | null
import { mulberry32 } from './rng.js';

const SPACING = 28;              // metres between mound centres (jittered)
const CELL = 40;                 // bucket size of the clearance grid

export function buildCanopy(THREE, data, { greens, deep, sunlit, material }) {
  const woods = (data.areas || []).filter((a) => a.kind === 'wood' && a.ring?.length > 2);
  if (!woods.length || !greens?.length) return null;

  // what the mounds keep clear of, bucketed: road centre lines (padded by half their width),
  // building outlines (and their insides), the woods' own edges
  const segs = [], polys = [], grid = new Map();
  const key = (i, j) => i * 100003 + j;
  const bucket = (x0, y0, x1, y1, v) => {
    for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) for (let j = Math.floor(y0 / CELL); j <= Math.floor(y1 / CELL); j++) {
      const k = key(i, j); let l = grid.get(k); if (!l) grid.set(k, (l = [])); l.push(v);
    }
  };
  const addSeg = (a, b, pad) => {
    const s = segs.length; segs.push([a[0], a[1], b[0], b[1], pad]);
    bucket(Math.min(a[0], b[0]) - pad, Math.min(a[1], b[1]) - pad, Math.max(a[0], b[0]) + pad, Math.max(a[1], b[1]) + pad, s);
  };
  for (const r of data.roads || []) for (let i = 1; i < (r.line?.length || 0); i++) addSeg(r.line[i - 1], r.line[i], (r.width || 4) / 2 + 2.5);
  for (const b of data.buildings || []) {
    const f = b.footprint; if (!f || f.length < 3) continue;
    for (let i = 0; i < f.length; i++) addSeg(f[i], f[(i + 1) % f.length], 3);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of f) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    polys.push(f); bucket(x0, y0, x1, y1, -polys.length);           // (negative: a footprint)
  }
  for (const w of woods) for (const ring of [w.ring, ...(w.holes || [])]) for (let i = 0; i < ring.length; i++) addSeg(ring[i], ring[(i + 1) % ring.length], 1.5);

  const inRing = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if ((p[1] > y) !== (q[1] > y) && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
  // room around (x, y) up to `want` metres: 0 inside a footprint
  const room = (x, y, want) => {
    let best = want;
    const seen = new Set();
    for (let i = Math.floor((x - want - 8) / CELL); i <= Math.floor((x + want + 8) / CELL); i++) {
      for (let j = Math.floor((y - want - 8) / CELL); j <= Math.floor((y + want + 8) / CELL); j++) {
        for (const v of grid.get(key(i, j)) || []) {
          if (seen.has(v)) continue; seen.add(v);
          if (v < 0) { if (inRing(x, y, polys[-v - 1])) return 0; continue; }
          const [ax, ay, bx, by, pad] = segs[v], dx = bx - ax, dy = by - ay;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
          best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy) - pad);
        }
      }
    }
    return best;
  };

  // the mounds: a jittered grid over each wood, as big as the room around them allows
  const rand = mulberry32(8803), mounds = [];
  for (const w of woods) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const p of w.ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    for (let gx = x0 + SPACING / 2; gx < x1; gx += SPACING) for (let gy = y0 + SPACING / 2; gy < y1; gy += SPACING * 0.87) {
      const x = gx + (rand() - 0.5) * SPACING * 0.55 + ((Math.round((gy - y0) / (SPACING * 0.87)) & 1) ? SPACING / 2 : 0), y = gy + (rand() - 0.5) * SPACING * 0.45;
      const want = 14 + rand() * 6, h = 0.5 + rand() * 0.16, tint = rand(), rot = rand() * Math.PI * 2;
      if (!inRing(x, y, w.ring) || (w.holes || []).some((hr) => inRing(x, y, hr))) continue;
      const r = room(x, y, want);
      if (r < 7) continue;
      mounds.push({ x, y, r, h, tint, rot });
    }
  }
  if (!mounds.length) return null;

  // one low round mound (the top half of a 6-sided sphere, 18 triangles) per place, merged;
  // sphere normals so the toon ramp paints it round, darker at the foot, lighter on top
  const tpl = new THREE.SphereGeometry(1, 6, 2, 0, Math.PI * 2, 0, Math.PI / 2);
  const tp = tpl.attributes.position.array, tn = tpl.attributes.normal.array, ti = tpl.index.array, nv = tp.length / 3;
  const pos = new Float32Array(mounds.length * nv * 3), nrm = new Float32Array(pos.length), col = new Float32Array(pos.length);
  const idx = new (mounds.length * nv > 65535 ? Uint32Array : Uint16Array)(mounds.length * ti.length);
  const c = new THREE.Color(), cv = new THREE.Color();
  mounds.forEach((m, k) => {
    c.copy(greens[Math.floor(m.tint * greens.length) % greens.length]).lerp(deep, 0.16 + 0.18 * ((m.tint * 7.3) % 1));
    const cs = Math.cos(m.rot), sn = Math.sin(m.rot), o = k * nv;
    for (let i = 0; i < nv; i++) {
      const px = tp[i * 3], py = tp[i * 3 + 1], pz = tp[i * 3 + 2], q = (o + i) * 3;
      pos[q] = m.x + (px * cs - pz * sn) * m.r; pos[q + 1] = 0.3 + py * m.r * m.h; pos[q + 2] = -m.y + (px * sn + pz * cs) * m.r;
      nrm[q] = tn[i * 3] * cs - tn[i * 3 + 2] * sn; nrm[q + 1] = tn[i * 3 + 1]; nrm[q + 2] = tn[i * 3] * sn + tn[i * 3 + 2] * cs;
      cv.copy(c).lerp(py > 0.99 ? sunlit : deep, py > 0.99 ? 0.14 : py < 0.01 ? 0.3 : 0);
      col[q] = cv.r; col[q + 1] = cv.g; col[q + 2] = cv.b;
    }
    for (let i = 0; i < ti.length; i++) idx[k * ti.length + i] = o + ti[i];
  });
  tpl.dispose();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, material);
  mesh.name = 'trees-canopy'; mesh.userData.shadow = false; mesh.matrixAutoUpdate = false;
  mesh.raycast = () => {};                                   // scenery, never picked
  mesh.userData.mounds = mounds.length;
  return mesh;
}
