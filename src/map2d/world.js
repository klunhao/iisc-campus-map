// The campus as paint layers for the 2D map (owner: map2d). Data in, display list out
// (paint.js); map2d.js paints it on a canvas. Colours come from palette.js only.
//
// Order: the city outside (soft, fading into the paper like the 3D ground), the campus ground
// and landuse, roads and paths, the wall, trees, buildings, the pack's landmarks in plan (its
// landmark module's `plan`, passed in; PACKS.md), gates.
//
// Roofs mean the same as in 3D: each building's generation, roof type and colours come from
// styleOf(b) (src/world3d/buildings/style.js, passed in as `kit`): a pitched tiled roof is drawn
// with its hips, ridge and a lit and a shaded slope, a flat roof as a warm terrace (with its
// coloured fascia: sage, teal or brick), a tall new block's terrace paler, a building site as
// earth. Without the kit a plain cream / terracotta colouring stands in.
//
// Trees are the 3D world's own (trees.js): small soft crowns in their species' greens, a few
// muted flecks of flower on the trees in bloom; the woods sit on a darker floor.
import { palette as P } from '../palette.js';
import { layer, addRing, addLine, addCircle, addSweep, addShape } from './paint.js';
import { rng, ringArea, bboxOf, inPoly, minRect, mix, rgba, offsetRing } from './geom.js';

const MAJOR = /^(trunk|primary|secondary|tertiary)/;
const FOOT = /^(footway|path|cycleway|pedestrian|bridleway)$/;
const LIGHT = [-Math.SQRT1_2, Math.SQRT1_2];          // plan light from the north-west, as the shadows fall
const SECTIONS = ['ctxAreas', 'ctxTrees', 'ctxRoads', 'fade', 'ground', 'landuse', 'roads', 'pool', 'wall', 'treeShadow', 'crowns', 'treeDetail',
  'bShadow', 'walls', 'roofs', 'roofDetail', 'landmarks', 'useTint', 'gates'];

export function buildWorld(data, { trees = [], species = {}, kit = null, quality = 'high', plan = null } = {}) {
  const S = Object.fromEntries(SECTIONS.map((s) => [s, []]));
  const ink = P.outline, paper = P.paper, outside = P.groundOutside;
  const LR = P.lookRefiner || {}, LM = P.landmarksRefiner || {}, NR = P.natureRefiner || {}, BR = P.buildingsRefiner || {};
  const low = quality === 'low';
  const px = (n, min = 0) => (k) => Math.max(min, n / k);          // n screen px, at least min metres
  const thin = (n, max) => (k) => Math.min(max, n / k);            // n screen px, at most max metres
  const keyed = (section, base) => { const m = new Map(); return (c) => { let Lc = m.get(c); if (!Lc) { Lc = layer(section, { ...base, fill: c }); m.set(c, Lc); } return Lc; }; };
  const stats = { buildings: 0, trees: 0, context: 0 };
  const byId = new Map(data.buildings.map((b) => [b.id, b]));
  // what the pack's landmark plan paints with
  const tools = { P, layer, addRing, addLine, addCircle, addSweep, addShape, offsetRing, minRect, mix, inPoly, ink, paper, thin, px, byId };

  // ------------------------------------------------------------------ the city outside, soft
  const ctxAreas = {};
  for (const a of data.context?.areas || []) (ctxAreas[a.kind] ||= []).push(a);
  for (const kind of ['grass', 'park', 'garden', 'scrub', 'wood', 'water']) {
    const list = ctxAreas[kind]; if (!list) continue;
    const wet = kind === 'water';
    const base = wet ? P.water.shallow : kind === 'wood' ? P.area.wood : (LR.cityPark || P.area.park);
    const Lc = layer(S.ctxAreas, { fill: mix(base, outside, wet ? 0.38 : kind === 'wood' ? 0.6 : 0.55), rule: 'evenodd', stroke: wet ? mix(P.water.deep, outside, 0.45) : null, width: px(0.8, 0.5) });
    for (const a of list) addRing(Lc, a.ring, a.holes);
  }
  // city streets at their own widths (a oneway main road is one side of a divided road, so
  // narrower), each class cased: minor casings, minor streets, main casings, main streets
  const cRoads = { minor: [new Map(), new Map()], major: [new Map(), new Map()] };
  const cLook = {
    minor: [mix(LR.cityStreetEdge || P.roadEdge, outside, 0.42), mix(LR.cityStreet || P.contextRoad, paper, 0.25), 1.6],
    major: [mix(LR.cityStreetEdge || P.roadEdge, outside, 0.12), mix(LR.cityStreetMajor || P.contextRoadMajor, paper, 0.3), 2.6],
  };
  const cRoadLines = [];
  for (const r of data.context?.roads || []) {
    if (FOOT.test(r.kind) || r.kind === 'steps') continue;
    const cls = MAJOR.test(r.kind) ? 'major' : 'minor';
    const w = Math.max(3, Math.round((r.width || (cls === 'major' ? 9 : 6)) * (cls === 'major' ? (r.oneway ? 0.6 : 0.95) : 0.85)));
    cRoadLines.push([cls, w, r.line]);
  }
  for (const cls of ['minor', 'major']) {
    const [edgeC, fillC, minPx] = cLook[cls];
    const ws = [...new Set(cRoadLines.filter((q) => q[0] === cls).map((q) => q[1]))].sort((a, b) => a - b);
    for (const w of ws) cRoads[cls][0].set(w, layer(S.ctxRoads, { stroke: edgeC, width: (k) => Math.max(w, minPx / k) + Math.max(1.6, 1.2 / k) }));
    for (const w of ws) cRoads[cls][1].set(w, layer(S.ctxRoads, { stroke: fillC, width: (k) => Math.max(w, minPx / k) }));
  }
  for (const [cls, w, line] of cRoadLines) { addLine(cRoads[cls][0].get(w), line); addLine(cRoads[cls][1].get(w), line); }
  // the city fades into the paper with the distance from the campus (the 3D ground's ramp:
  // r = hypot(x, 0.82 y), clear inside about 1 km, gone by 2.5 km)
  const fadeStops = [0, 0.2, 0.55, 0.86, 1].map((a) => rgba(outside, a));
  layer(S.fade, {
    draw(g, k, rect) {
      const grad = g.createRadialGradient(0, 0, 1000, 0, 0, 2500);
      fadeStops.forEach((c, i) => grad.addColorStop(i / (fadeStops.length - 1), c));
      g.save(); g.scale(1, 1 / 0.82);
      g.fillStyle = grad;
      g.fillRect(rect[0] - 50, rect[1] * 0.82 - 50, rect[2] - rect[0] + 100, (rect[3] - rect[1]) * 0.82 + 100);
      g.restore();
    },
  });

  // ------------------------------------------------------------------ campus ground
  const halo = layer(S.ground, { stroke: mix(P.boundary, outside, 0.55), strokeAlpha: 0.45, width: (k) => Math.max(16, 7 / k) });
  const ground = layer(S.ground, { fill: P.ground, stroke: P.ground, width: px(1) });
  for (const ring of data.boundary) { addRing(halo, ring); addRing(ground, ring); }

  // ------------------------------------------------------------------ landuse
  const byKind = {};
  for (const a of data.areas) (byKind[a.kind] ||= []).push(a);
  const order = ['residential', 'commercial', 'construction', 'parking', 'scrub', 'grass', 'park', 'garden', 'playground', 'pitch', 'wood', 'water', 'fountain'];
  const area = (kind, o) => { const Lk = layer(S.landuse, { rule: 'evenodd', ...o }); for (const a of byKind[kind] || []) addRing(Lk, a.ring, a.holes); return Lk; };
  // a swimming pool: a tiled deck all round, a grey coping and a painted rim, then the water. Drawn over the paths (the deck is raised: the OSM
  // walkway round the pool runs under it).
  const pools = (byKind.water || []).filter((a) => /swimming pool/i.test(a.name || ''));
  if (pools.length) {
    const ring = (c, d, o) => { const L = layer(S.pool, { fill: c, ...o }); for (const a of pools) addRing(L, d ? offsetRing(a.ring, d) : a.ring); };
    ring(LM.poolDeckEdge || P.footwayEdge, 3.45); ring(LM.poolDeck || P.footway, 3.2); ring(LM.poolCoping || P.stone, 0.8); ring(LM.poolRim || P.water.deep, 0.3);
    ring(P.area.water, 0, { stroke: mix(P.area.water, ink, 0.3), width: px(1.1, 0.4) });
  }
  for (const kind of [...order, ...Object.keys(byKind).filter((k) => !order.includes(k))]) {
    const c = P.area[kind] || P.ground;
    if (kind === 'residential' || kind === 'commercial') area(kind, { fill: c, fillAlpha: 0.32 });
    else if (kind === 'construction') {
      const cg = LR.siteGround || c;
      area(kind, { fill: cg, fillAlpha: 0.62, stroke: mix(cg, ink, 0.32), width: px(1, 0.5), cap: 'butt', dash: (k) => [Math.max(4, 4 / k), Math.max(3, 3 / k)] });
    } else if (kind === 'parking') area(kind, { fill: LR.parkPave || c, stroke: LR.parkKerb || P.areaEdge.parking, width: px(0.8, 0.3) });
    else if (kind === 'water' || kind === 'fountain') area(kind, { fill: c, stroke: mix(c, ink, 0.3), width: px(1.1, 0.4) });
    else if (kind === 'pitch' || kind === 'playground') area(kind, { fill: c, stroke: mix(c, ink, 0.22), width: px(0.9, 0.4) });
    else if (kind === 'wood') area(kind, { fill: mix(c, NR.deep || P.tree.leafDark, 0.12) });
    else area(kind, { fill: c });
  }
  // the pack's own ground details (a forecourt...)
  if (plan && typeof plan.landuse === 'function') {
    try { plan.landuse(data, { ...tools, list: S.landuse }); } catch (err) { console.error('map2d: the pack\'s landmark plan failed:', err); }
  }
  // pitch markings
  const lines = layer(S.landuse, { stroke: P.pitchLine || paper, strokeAlpha: 0.85, width: px(1, 0.35), minK: 0.5 });
  const strips = layer(S.landuse, { fill: P.area.playground, minK: 0.5 });
  for (const a of byKind.pitch || []) {
    const m = minRect(a.ring); if (!m) continue;
    const { cx, cy, ux, uy, L: Ln, W: Wd } = m, vx = -uy, vy = ux;
    const pt = (u, v) => [cx + ux * u + vx * v, cy + uy * u + vy * v];
    if (m.fill > 0.8 && Wd > 8) {
      const iu = Ln / 2 - Math.min(3, Ln * 0.06), iv = Wd / 2 - Math.min(3, Wd * 0.06);
      addRing(lines, [pt(-iu, -iv), pt(iu, -iv), pt(iu, iv), pt(-iu, iv)]);
      addLine(lines, [pt(0, -iv), pt(0, iv)]);
      if (Wd > 30 && !/tennis/i.test(a.name || '')) { const r = Math.min(9.15, Wd / 5); addShape(lines, cx, cy, [cx - r, cy - r, cx + r, cy + r], (p) => { p.moveTo(cx + r, cy); p.arc(cx, cy, r, 0, Math.PI * 2); }); }
    } else if (Ln > 60) {
      addRing(strips, [pt(-10, -1.6), pt(10, -1.6), pt(10, 1.6), pt(-10, 1.6)]);
      const n = 28, ov = [];
      for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; ov.push(pt(Math.cos(t) * Ln * 0.27, Math.sin(t) * Wd * 0.27)); }
      addRing(lines, ov);
    }
  }
  // water ripples
  const rr = rng(11);
  const ripples = layer(S.landuse, { stroke: paper, strokeAlpha: 0.75, width: px(0.9, 0.3), minK: 0.7 });
  for (const a of [...(byKind.water || []), ...(byKind.fountain || [])]) {
    if (pools.includes(a)) continue;
    const b = bboxOf(a.ring), n = Math.max(2, Math.min(9, Math.round(Math.abs(ringArea(a.ring)) / 220)));
    for (let i = 0, tries = 0; i < n && tries < 80; tries++) {
      const x = b[0] + rr() * (b[2] - b[0]), y = b[1] + rr() * (b[3] - b[1]);
      if (!inPoly(x - 2.4, y, a.ring, a.holes) || !inPoly(x + 2.4, y, a.ring, a.holes)) continue;
      addShape(ripples, x, y, [x - 2, y - 1, x + 2, y + 1], (p) => { p.moveTo(x - 2, y); p.quadraticCurveTo(x - 1.5, y + 0.8, x - 1, y); p.quadraticCurveTo(x - 0.5, y - 0.8, x, y); p.quadraticCurveTo(x + 0.5, y + 0.8, x + 1, y); });
      i++;
    }
  }

  // ------------------------------------------------------------------ roads and paths
  // footpaths: a dashed trail from afar; close up, the paved path itself (as in 3D), under the roads
  const PAVED = 2.1;
  const footEdge = layer(S.roads, { stroke: P.footwayEdge, minK: PAVED, width: (k) => 1.6 + 1.3 / k });
  const footPave = layer(S.roads, { stroke: P.footway, minK: PAVED, width: 1.6 });
  const widths = [...new Set(data.roads.filter((r) => !r.tunnel && r.kind !== 'steps' && !FOOT.test(r.kind)).map((r) => r.width || 4.5))].sort((a, b) => a - b);
  const casing = new Map(), ribbon = new Map();
  for (const w of widths) casing.set(w, layer(S.roads, { stroke: P.roadEdge, width: (k) => Math.max(w, 2.2 / k) + Math.max(1.4, 1.5 / k) }));
  for (const w of widths) ribbon.set(w, layer(S.roads, { stroke: P.road, width: (k) => Math.max(w, 2.2 / k) }));
  const under = layer(S.roads, { stroke: P.roadEdge, strokeAlpha: 0.8, cap: 'butt', width: px(1.6, 2), dash: (k) => { const w = Math.max(2, 1.6 / k); return [w, w]; } });
  const footW = (k) => Math.max(1.15 / k, Math.min(1.3, 2.4 / k));
  const foot = layer(S.roads, { stroke: mix(P.boundary, P.footway, 0.25), strokeAlpha: 0.9, cap: 'butt', maxK: PAVED, width: footW, dash: (k) => { const w = footW(k); return [w * 2.8, w * 2]; } });
  const steps = layer(S.roads, { stroke: mix(P.steps, ink, 0.3), cap: 'butt', width: px(2.4, 2.2), dash: (k) => { const w = Math.max(2.2, 2.4 / k); return [w * 0.35, w * 0.35]; } });
  for (const r of data.roads) {
    if (r.tunnel) addLine(under, r.line);
    else if (r.kind === 'steps') addLine(steps, r.line);
    else if (FOOT.test(r.kind)) { addLine(foot, r.line); addLine(footEdge, r.line); addLine(footPave, r.line); }
    else { const w = r.width || 4.5; addLine(casing.get(w), r.line); addLine(ribbon.get(w), r.line); }
  }
  const wall = layer(S.wall, { stroke: P.boundary, width: px(1.7, 2.2), dash: (k) => { const w = Math.max(2.2, 1.7 / k); return [w * 3.5, w * 2.2]; } });
  for (const ring of data.boundary) addRing(wall, ring);

  // ------------------------------------------------------------------ trees
  const deep = NR.deep || P.tree.leafDark, sunlit = NR.sunlit || P.tree.leafLight;
  const tShadow = layer(S.treeShadow, { fill: mix(deep, ink, 0.35), fillAlpha: 0.2, cell: 400 });
  const crownOf = keyed(S.crowns, { cell: 400 });
  // crowns under 2 m across only from 1 px a metre in: further out they speckle the lawns
  const tShadowS = layer(S.treeShadow, { fill: mix(deep, ink, 0.35), fillAlpha: 0.2, cell: 400, minK: 1 });
  const smallCrownOf = keyed(S.crowns, { cell: 400, minK: 1 });
  const ctxCrownOf = keyed(S.ctxTrees, { cell: 400, minK: 0.3 });
  const tRim = layer(S.treeDetail, { stroke: mix(deep, ink, 0.25), strokeAlpha: 0.3, width: thin(0.55, 0.45), minK: 0.75 });
  const tShine = layer(S.treeDetail, { fill: sunlit, fillAlpha: 0.24, minK: 0.6, cell: 400 });
  const fleckOf = keyed(S.treeDetail, { minK: 1.1 });
  const leafSets = NR.leaf || {}, blooms = NR.bloom || {};
  for (const t of trees) {
    const sp = t.sp ? species[t.sp] : null;
    const set = (sp && leafSets[sp.leaf]) || P.tree.leaf;
    let c = set[Math.floor((t.tint ?? 0) * set.length) % set.length];
    if (t.src === 'context') {
      const f = Math.min(1, Math.max(0, t.fade || 0));
      addCircle(ctxCrownOf(mix(c, outside, f < 0.34 ? 0.5 : f < 0.67 ? 0.66 : 0.8)), t.x, t.y, Math.max(1.6, t.r * 0.62));
      stats.context++;
      continue;
    }
    const r = Math.min(7.2, Math.max(1.5, t.r * (t.src === 'wood' ? 0.8 : 0.7)));
    if (t.src === 'wood') c = mix(c, deep, (t.tint2 ?? 0) < 0.5 ? 0.1 : 0.2);
    // not every tree is in flower, and in the 2D map fewer still: the map is mostly green
    const bloom = sp && sp.bloom && (t.tint2 ?? 1) < (sp.inBloom || 0) * 0.55 ? blooms[sp.bloom] : null;
    if (bloom) c = mix(c, bloom, 0.14);
    const small = r < 2;
    addCircle(small ? tShadowS : tShadow, t.x + r * 0.3, t.y - r * 0.34, r);
    addCircle(small ? smallCrownOf(c) : crownOf(c), t.x, t.y, r);
    addCircle(tRim, t.x, t.y, r);
    if (r > 2.2) addCircle(tShine, t.x - r * 0.3, t.y + r * 0.32, r * 0.48);
    if (bloom && r > 2.4 && !low) {
      const Lf = fleckOf(mix(bloom, c, 0.28)), a0 = (t.tint ?? 0) * 6.283;
      for (let i = 0; i < 3; i++) { const a = a0 + i * 2.1; addCircle(Lf, t.x - r * 0.18 + Math.cos(a) * r * 0.46, t.y + r * 0.18 + Math.sin(a) * r * 0.46, r * 0.17); }
    }
    stats.trees++;
  }

  // ------------------------------------------------------------------ buildings
  // the buildings the pack's landmark plan paints itself: its colours, and what is left to it
  let over = {};
  if (plan && typeof plan.buildings === 'function') { try { over = plan.buildings(data, tools) || {}; } catch (err) { console.error('map2d: the pack\'s landmark plan failed:', err); } }
  let ownTile = null;                                   // the climate's (or the pack's) roof tiles, when it has its own
  if (kit && kit.colours) { try { ownTile = kit.colours().pitched?.tiles?.[0] || null; } catch { ownTile = null; } }
  const tile0 = ownTile || (P.roofTile && P.roofTile[0]) || P.roof.academic;
  const flat0 = mix(P.roofFlat, P.plaster || paper, 0.25);
  const style = (b) => {
    if (kit) { try { const s = kit.styleOf(b); if (s && s.roof) return s; } catch { /* fall through */ } }
    const site = b.tags?.building === 'construction';
    return { gen: site ? 'site' : 'midcentury', roof: site ? 'site' : 'flat', wall: P.building[b.kind] || P.building.other, roofColour: site ? (P.siteSlab || paper) : flat0, fascia: null };
  };
  const edge = thin(0.95, 0.9);
  const bShadow = layer(S.bShadow, { fill: ink, fillAlpha: 0.16 });
  const wallM = new Map();
  const wallOf = (c) => { let Lw = wallM.get(c); if (!Lw) { Lw = layer(S.walls, { fill: c, stroke: mix(c, ink, 0.55), width: edge }); wallM.set(c, Lw); } return Lw; };
  const roofOf = keyed(S.roofs, { rule: 'evenodd' });
  const roofLit = layer(S.roofDetail, { fill: paper, fillAlpha: 0.16, minK: 0.75 });
  const roofShade = layer(S.roofDetail, { fill: ink, fillAlpha: 0.13, minK: 0.75 });
  const parapet = layer(S.roofDetail, { stroke: ink, strokeAlpha: 0.11, width: thin(3.6, 3.4), minK: 0.55 });
  const coping = layer(S.roofDetail, { stroke: (BR.terrace && BR.terrace.coping) || P.trim, strokeAlpha: 0.95, width: thin(1.2, 0.7), minK: 0.9 });
  const fasciaM = new Map();
  const fasciaOf = (c) => { let Lf = fasciaM.get(c); if (!Lf) { Lf = layer(S.roofDetail, { stroke: c, width: (k) => Math.min(1.1, Math.max(0.55, 1.5 / k)), minK: 0.7 }); fasciaM.set(c, Lf); } return Lf; };
  const edges = [];
  const flatEdge = layer(edges, { stroke: mix(P.roofFlat, ink, 0.62), width: edge });
  const tileEdge = layer(edges, { stroke: mix(tile0, ink, 0.6), width: edge });
  const hips = layer(edges, { stroke: mix(tile0, ink, 0.5), strokeAlpha: 0.75, width: thin(0.7, 0.45), minK: 1.0 });
  const site = layer(edges, { stroke: mix(P.hoarding || P.roadEdge, ink, 0.35), width: edge, cap: 'butt', dash: (k) => [Math.max(1.6, 3 / k), Math.max(1.2, 2.2 / k)] });
  const shelterEdge = layer(edges, { stroke: mix(flat0, ink, 0.45), width: edge });

  // a building site from above, as in 3D: the concrete deck of the frame going up on its earth
  // pad, plywood formwork round its edge and, close up, the column bars standing out of it
  const SITE = BR.site || {};
  const slabL = layer(S.roofDetail, { fill: SITE.concrete || P.siteSlab, stroke: mix(SITE.formwork || P.path, ink, 0.15), width: thin(1.1, 0.8), minK: 0.45 });
  const barsL = layer(S.roofDetail, { fill: mix(SITE.rebar || P.door, ink, 0.25), fillAlpha: 0.75, minK: 2.2 });
  const siteFrame = (b) => {
    const a0 = ringArea(b.footprint);
    if (Math.abs(a0) < 180) return;
    const slab = offsetRing(b.footprint, -2.2), a1 = ringArea(slab);
    if (Math.sign(a1) !== Math.sign(a0) || Math.abs(a1) < 0.4 * Math.abs(a0)) return;
    addRing(slabL, slab);
    const m = minRect(slab); if (!m) return;
    const nu = Math.floor(m.L / 6), nv = Math.floor(m.W / 6);
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = -m.L / 2 + 1 + ((m.L - 2) * i) / Math.max(1, nu), v = -m.W / 2 + 1 + ((m.W - 2) * j) / Math.max(1, nv);
      const x = m.cx + m.ux * u - m.uy * v, y = m.cy + m.uy * u + m.ux * v;
      if (inPoly(x, y, slab)) addCircle(barsL, x, y, 0.32);
    }
  };

  // a hipped roof over one rectangular wing (given in an OBB frame): two long slopes, two hip
  // ends; the slopes facing the light are washed paler, the ones facing away shaded
  const roofPlanes = (wing, obb) => {
    let [s0, t0, s1, t1] = wing, ax = obb.ax, ay = obb.ay;
    if (t1 - t0 > s1 - s0) { [s0, t0, s1, t1] = [t0, -s1, t1, -s0]; [ax, ay] = [-ay, ax]; }
    const h2 = (t1 - t0) / 2, tm = (t0 + t1) / 2, sm = (s0 + s1) / 2;
    const e0 = Math.min(s0 + h2, sm), e1 = Math.max(s1 - h2, sm);
    const w = (s, t) => [ax * s - ay * t, ay * s + ax * t];
    const face = (ring, nx, ny) => { const d = nx * LIGHT[0] + ny * LIGHT[1]; if (d > 0.25) addRing(roofLit, ring); else if (d < -0.25) addRing(roofShade, ring); };
    face([w(s0, t0), w(s1, t0), w(e1, tm), w(e0, tm)], ay, -ax);
    face([w(s1, t1), w(s0, t1), w(e0, tm), w(e1, tm)], -ay, ax);
    face([w(s0, t1), w(s0, t0), w(e0, tm)], -ax, -ay);
    face([w(s1, t0), w(s1, t1), w(e1, tm)], ax, ay);
    addLine(hips, [w(e0, tm), w(e1, tm)]);
    addLine(hips, [w(s0, t0), w(e0, tm), w(s0, t1)]);
    addLine(hips, [w(s1, t0), w(e1, tm), w(s1, t1)]);
  };

  for (const b of data.buildings) {
    if (!b.footprint || b.footprint.length < 3) continue;
    const s = style(b), id = b.id;
    const isSite = s.roof === 'site', h = isSite ? 2 : b.height || 8;
    let wallC = s.wall || P.building[b.kind] || P.building.other, roofC = s.roofColour || flat0, holes = b.holes;
    const own = over[id];
    if (own) { wallC = own.wall || wallC; roofC = own.roof || roofC; holes = own.holes || holes; }
    // new blocks' terraces lean warm (cream in 3D too), so only building sites read pale grey
    else if (s.gen === 'modern' && !isSite) roofC = mix(roofC, (BR.terrace?.warm || [])[2] || '#ead9bf', 0.6);
    addSweep(bShadow, b.footprint, h * 0.5, -h * 0.5, holes);
    if (!isSite) addSweep(wallOf(wallC), b.footprint, 0, -h * 0.2, holes);
    addRing(roofOf(roofC), b.footprint, holes);
    stats.buildings++;
    if (own && own.detail === 'none') continue;          // its roof is drawn by the pack's plan below
    if (isSite) { addRing(site, b.footprint, b.holes); siteFrame(b); continue; }
    if (s.roof === 'shelter') { addRing(shelterEdge, b.footprint, b.holes); continue; }
    if (s.roof === 'tile') {
      addRing(tileEdge, b.footprint, b.holes);
      let wings = null, obb = null;
      if (kit && kit.wingsOf && kit.analyse) { try { wings = kit.wingsOf(b); obb = kit.analyse(b)?.obb; } catch { wings = null; } }
      if (!wings || !obb) {
        const m = minRect(b.footprint);
        if (m && m.fill > 0.86) {
          obb = { ax: m.ux, ay: m.uy };
          const cs = m.cx * m.ux + m.cy * m.uy, ct = -m.cx * m.uy + m.cy * m.ux;
          wings = [[cs - m.L / 2, ct - m.W / 2, cs + m.L / 2, ct + m.W / 2]];
        }
      }
      if (wings && obb) for (const w of wings) roofPlanes(w, obb);
      continue;
    }
    // flat terraces: a parapet shadow inside the edge, then the coloured fascia or a pale coping
    addRing(parapet, b.footprint, holes);
    addRing(flatEdge, b.footprint, holes);
    if (own && own.detail === 'edge') continue;          // edged in its own colours by the pack's plan below
    const a = Math.abs(ringArea(b.footprint));
    if (s.fascia && s.gen === 'midcentury' && (b.levels || 2) >= 2 && a > 250 && s.fasciaKey !== 'white') addRing(fasciaOf(s.fascia), b.footprint, holes);
    else addRing(coping, b.footprint, holes);
  }
  S.roofDetail.push(...edges);

  // ------------------------------------------------------------------ the pack's landmarks in plan
  if (plan && typeof plan.paint === 'function') {
    try { plan.paint(data, { ...tools, list: S.landmarks, edge }); } catch (err) { console.error('map2d: the pack\'s landmark plan failed:', err); }
  }

  // ------------------------------------------------------------------ gates
  const gates = layer(S.gates, { fill: paper, stroke: P.gate || P.roof.admin, width: (k) => Math.max(3.2, 5 / k) });
  for (const p of data.pois || []) if (p.kind === 'gate') addCircle(gates, p.at[0], p.at[1], 1);

  for (const s of SECTIONS) for (const L of S[s]) L.sec = s;
  // ------------------------------------------------------------------ by use (the map key)
  // flat colours over the roofs, one per use; off until the map is set to colour by use
  const useM = new Map();
  const useLayer = (c) => { let L = useM.get(c); if (!L) { L = layer(S.useTint, { fill: c, fillAlpha: 0.92, stroke: mix(c, ink, 0.5), width: thin(0.95, 0.9), rule: 'evenodd', group: 'use', off: true }); useM.set(c, L); } return L; };
  for (const b of data.buildings) {
    if (!b.footprint || b.footprint.length < 3) continue;
    addRing(useLayer(P.use?.[b.use] || P.use?.other || paper), b.footprint, b.holes);
  }

  return { layers: SECTIONS.flatMap((s) => S[s]), stats };
}
