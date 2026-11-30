// Trees for the 2D map (owner: map2d).
//
// The map plants the same trees as the 3D world: placeNature() from the nature module (same
// positions, species and flowering, so switching views shows the same canopy). If that module
// is missing or fails, a simpler scatter of our own stands in (woods, gardens, avenues, mapped
// trees). Either way: [{ x, y, r, sp, tint, tint2, src, fade? }] plus the species table.
import { rng, bboxOf, pip, inPoly, lineLength, along, SegGrid } from './geom.js';

// The forest is the canonical one (aprons round the pack's landmark list, place.js apronIds()),
// so the map and the 3D world show the very same trees; when the shell has started the placement
// worker (nature/place-async.js), its result is used and nothing is placed on this thread.
export async function plantTrees(data) {
  let keepClear = null;
  try {
    const [mod, job] = await Promise.all([import('../world3d/nature/place.js'),
      import('../world3d/nature/place-async.js').then((m) => m.placementJob?.() || null, () => null)]);
    const shared = job ? await job : null;
    if (mod && (shared?.trees || typeof mod.placeNature === 'function')) {
      const out = shared?.trees ? shared : mod.placeNature(data);
      const trees = out && Array.isArray(out.trees) ? out.trees.filter((t) => t && Number.isFinite(t.x) && Number.isFinite(t.y) && t.r > 0) : [];
      if (trees.length) return { trees, species: mod.SPECIES || {}, from: 'nature' };
    }
  } catch (err) {
    console.warn('map2d: nature placement unavailable, using the 2D scatter', err);
  }
  // the ground the pack keeps open (style.json trees.keepClear), when the rules can be read
  try { const sp = await import('../world3d/nature/species.js'); keepClear = sp.clearings(data, sp.treeRules(data)); } catch { keepClear = null; }
  return { trees: scatter(data, keepClear), species: {}, from: 'map2d' };
}

// Fallback: dense in woods, looser in gardens and parks, avenues along the roads, mapped single
// trees, and a light scatter over the rest of the campus.
function scatter(data, keepClear) {
  const r = rng(1909), out = [];
  const bb = data.meta.bbox;
  const byKind = {};
  for (const a of data.areas || []) (byKind[a.kind] ||= []).push(a);
  const inCampus = (x, y) => data.boundary.some((ring) => pip(x, y, ring));
  const bboxes = data.buildings.map((b) => bboxOf(b.footprint));
  const cell = 30, bGrid = new Map(), key = (i, j) => i * 100003 + j;
  data.buildings.forEach((b, n) => {
    const q = bboxes[n];
    for (let i = Math.floor((q[0] - 6) / cell); i <= Math.floor((q[2] + 6) / cell); i++)
      for (let j = Math.floor((q[1] - 6) / cell); j <= Math.floor((q[3] + 6) / cell); j++) { const kk = key(i, j); let l = bGrid.get(kk); if (!l) bGrid.set(kk, (l = [])); l.push(n); }
  });
  const nearBuilding = (x, y, pad) => {
    const l = bGrid.get(key(Math.floor(x / cell), Math.floor(y / cell))); if (!l) return false;
    for (const n of l) {
      const q = bboxes[n];
      if (x < q[0] - pad || x > q[2] + pad || y < q[1] - pad || y > q[3] + pad) continue;
      const fp = data.buildings[n].footprint;
      if (pip(x, y, fp)) return true;
      for (let a = 0; a < 6; a++) { const t = (a / 6) * Math.PI * 2; if (pip(x + Math.cos(t) * pad, y + Math.sin(t) * pad, fp)) return true; }
    }
    return false;
  };
  const roadGrid = new SegGrid(40);
  for (const rd of data.roads || []) {
    if (rd.tunnel) continue;
    roadGrid.add(rd.line, rd.kind === 'steps' ? 1 : /^(footway|path|cycleway|pedestrian|bridleway)$/.test(rd.kind) ? 0.6 : (rd.width || 4.5) / 2);
  }
  const boxed = (kinds) => kinds.flatMap((k) => byKind[k] || []).map((a) => ({ a, b: bboxOf(a.ring) }));
  const keepOut = boxed(['pitch', 'water', 'fountain', 'parking', 'playground', 'construction', 'wood', 'garden', 'park', 'grass']);
  const hard = boxed(['pitch', 'water', 'fountain', 'playground', 'parking']);
  // the ground the pack keeps open: its areas, and each strip as a rectangle (as in 3D)
  for (const a of keepClear?.areas || []) hard.push({ a, b: bboxOf(a.ring) });
  for (const c of keepClear?.strips || []) {
    const [[x0, y0], [x1, y1]] = c.line, l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * c.halfWidth, ny = ((x1 - x0) / l) * c.halfWidth;
    const ring = [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]];
    hard.push({ a: { ring, holes: [] }, b: bboxOf(ring) });
  }
  const inKeepOut = (x, y) => keepOut.some(({ a, b }) => x > b[0] && x < b[2] && y > b[1] && y < b[3] && inPoly(x, y, a.ring, a.holes));
  const inHard = (x, y) => hard.some(({ a, b }) => x > b[0] - 3 && x < b[2] + 3 && y > b[1] - 3 && y < b[3] + 3 && (inPoly(x, y, a.ring, a.holes) || inPoly(x + 2.5, y, a.ring) || inPoly(x - 2.5, y, a.ring) || inPoly(x, y + 2.5, a.ring) || inPoly(x, y - 2.5, a.ring)));
  const push = (x, y, rad, src) => out.push({ x, y, r: rad, sp: null, tint: r(), tint2: r(), src });
  const fill = (a, step, rMin, rMax, src, roadPad) => {
    const b = bboxOf(a.ring);
    for (let x = b[0]; x < b[2]; x += step) for (let y = b[1]; y < b[3]; y += step) {
      const px = x + (r() - 0.5) * step * 0.9 + step / 2, py = y + (r() - 0.5) * step * 0.9 + step / 2;
      if (!inPoly(px, py, a.ring, a.holes) || nearBuilding(px, py, 3) || roadGrid.near(px, py, roadPad) || inHard(px, py)) continue;
      push(px, py, rMin + r() * (rMax - rMin), src);
    }
  };
  for (const a of byKind.wood || []) fill(a, 10, 5, 8.5, 'wood', 1.5);
  for (const a of byKind.park || []) fill(a, 17, 4, 6.5, 'garden', 2);
  for (const a of byKind.garden || []) fill(a, 14, 3.2, 5.6, 'garden', 2);
  for (const t of data.trees || []) if (!nearBuilding(t[0], t[1], 1) && !inHard(t[0], t[1])) push(t[0], t[1], 4.4 + r() * 1.6, 'osm');
  for (const road of data.roads || []) {
    if (!/^(service|residential|unclassified|tertiary)$/.test(road.kind)) continue;
    const len = lineLength(road.line), half = (road.width || 4.5) / 2, gap = road.name ? 15 : 21;
    for (let d = 6 + r() * 8, side = r() < 0.5 ? 1 : -1; d < len - 4; d += gap * (0.75 + r() * 0.5), side = -side) {
      const p = along(road.line, d), off = half + 4.2 + r() * 2.2;
      const x = p.x - p.uy * off * side, y = p.y + p.ux * off * side;
      if (!inCampus(x, y) || nearBuilding(x, y, 3.5) || roadGrid.near(x, y, 2.2) || inKeepOut(x, y) || inHard(x, y)) continue;
      push(x, y, 4.3 + r() * 2.4, 'avenue');
    }
  }
  const step = 26;
  for (let x = bb[0]; x < bb[2]; x += step) for (let y = bb[1]; y < bb[3]; y += step) {
    const px = x + r() * step, py = y + r() * step;
    if (!inCampus(px, py) || nearBuilding(px, py, 4.5) || roadGrid.near(px, py, 4) || inKeepOut(px, py) || inHard(px, py)) continue;
    push(px, py, 3.8 + r() * 2.8, 'open');
  }
  return out;
}
