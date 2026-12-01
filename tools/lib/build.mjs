// Build campuses/<id>/campus.json from campuses/<id>/raw/* (Overpass "out geom" results + Overture
// footprints), overrides.json and the pack's data.mjs hooks. The schema is fixed by CONTRACT.md.
//
// Stages: geometry cleaning; gates; building names from POIs, kinds; Overture gap fill
// (source:'overture'); overrides (joined roofs, annexes, removals, patches); height estimates
// (heightSource:'estimate'); use; roads joined into streets with bridge/tunnel/layer flags;
// context clipped around the campus; labels (outer roads named along the campus edge).
import fs from 'node:fs';
import { loadPack, loadHooks, campusRef, readJSON } from './pack.mjs';
import { onNote, round, r1, same, dist, closed, open, area, ccw, cw, polyArea, centroid, bboxOf, bboxHit, inside, insidePoly, segDist, segX, cleanRing, dpRing, fixRing, fixPoly, joinWays, coveredShare, unionRings, lineLen, pointAlong, labelPoint, cleanLine, clipRingRect } from './geom.mjs';
import { roadOf, mergeRoads, dpKeep, sharedNodes, components, cutLine } from './roads.mjs';
import { buildingKind, shortOf, makeLabelText, heightFromLevels, tagHeight, baseLevels, AREA_KIND, pick, TAG_KEEP, STYLE_TAGS, TREE_TAGS, useOf } from './classify.mjs';
import { sanity, ringProblem, SIZE_BUDGET_KB } from './check.mjs';

// node kinds that are street hardware, not places anyone looks for
const NOT_A_PLACE = /^(surveillance|manhole|street_lamp|stop|give_way|traffic_signals|turning_circle|turning_loop|mini_roundabout|speed_camera|passing_place)$/;
const CONTEXT_MARGIN = 1200; // metres around the campus bbox kept in data.context
// licence note per Overture source dataset, for meta.attribution
const OVERTURE_CREDIT = { 'Google Open Buildings': 'Google Open Buildings CC BY 4.0', 'Microsoft ML Buildings': 'Microsoft ODbL' };

// opts: { list, all } print the building table (named ones, or all). -> { ok, problems, warnings, out }
export async function build(id, opts = {}) {
  const pack = loadPack(id), { config } = pack, ref = campusRef(config), hooks = await loadHooks(pack);
  const raw = readJSON(pack.file('raw/osm_campus.json'));
  const ctxRaw = readJSON(pack.file('raw/osm_context.json'));
  const warnings = [];
  const warn = (m) => warnings.push(m);
  onNote(warn);
  // overrides.json (hand-checked corrections): read once here, applied in stages below
  let OVR = null;
  if (fs.existsSync(pack.file('overrides.json'))) { try { OVR = readJSON(pack.file('overrides.json')); } catch (e) { warn(`overrides.json is not valid JSON (${e.message}): ignored`); } }
  // what only this campus knows (data.mjs), next to the general rules
  const words = hooks.words || {}, LB = hooks.labels || {};
  const labelText = makeLabelText(config.dropFromNames);
  // A name that is only a building number ("10", "50A", "NW15") reads as a stray digit on the map:
  // the label uses the alt_name when it is a real name, else "Building 10". The name stays as it is.
  const NUMBER_ONLY = /^[A-Z]{0,3}-?\d{1,4}[A-Z]?$/;
  const buildingLabel = (name, t = {}) => !NUMBER_ONLY.test(name) ? labelText(name) : t.alt_name && !NUMBER_ONLY.test(t.alt_name) ? labelText(t.alt_name.split(';')[0]) : `Building ${name}`;
  const styleTags = config.osm.styleTags !== false;
  const tagKeep = [...TAG_KEEP, ...(styleTags ? STYLE_TAGS : []), ...(config.osm.keepTags || [])];

  // ---------- projection (local metres, x = east, y = north) ----------
  const campusRel = raw.elements.find(e => e.type === ref.type && e.id === ref.id);
  if (!campusRel) throw new Error(`${pack.rel('raw/osm_campus.json')} does not hold ${ref.type} ${ref.id}: fetch again`);
  const lat0 = (campusRel.bounds.minlat + campusRel.bounds.maxlat) / 2;
  const lon0 = (campusRel.bounds.minlon + campusRel.bounds.maxlon) / 2;
  const KX = 111320 * Math.cos(lat0 * Math.PI / 180), KY = 110574;
  const P = (pt) => [round((pt.lon - lon0) * KX), round((pt.lat - lat0) * KY)];
  const PLL = ([lon, lat]) => [round((lon - lon0) * KX), round((lat - lat0) * KY)];
  function polygonsOf(e) { // -> [{ring, holes}] (raw, uncleaned)
    if (e.type === 'way' && e.geometry) { const r = e.geometry.map(P); return closed(r) ? [{ ring: open(r), holes: [] }] : []; }
    if (e.type === 'relation' && e.members) {
      const outers = joinWays(e.members.filter(m => m.type === 'way' && m.role !== 'inner' && m.geometry).map(m => m.geometry.map(P)));
      const inners = joinWays(e.members.filter(m => m.type === 'way' && m.role === 'inner' && m.geometry).map(m => m.geometry.map(P)));
      return outers.map(o => ({ ring: o, holes: inners.filter(h => inside(h[0], o)) }));
    }
    return [];
  }
  // ================= build =================
  const out = { meta: {}, boundary: [], buildings: [], roads: [], areas: [], trees: [], pois: [], minorGates: [], labels: [], context: { roads: [], areas: [] } };
  out.boundary = polygonsOf(campusRel).map(p => fixRing(p.ring, 'boundary', { minArea: 100 })).filter(Boolean).map(ccw);
  if (!out.boundary.length) throw new Error(`${ref.type} ${ref.id} has no closed outline (members with role "outer" that join into a ring)`);
  const inCampus = (p) => out.boundary.some(r => inside(p, r));
  const boundaryEdges = out.boundary.flatMap(r => r.map((p, i) => [p, r[(i + 1) % r.length]]));
  const xs = out.boundary.flat().map(p => p[0]), ys = out.boundary.flat().map(p => p[1]);
  const bbox = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];

  const stats = { droppedRings: 0, dedupBuildings: 0 };
  const seen = new Set();
  let rawRoads = [];
  const gateNodes = new Map(); // every barrier=gate node: id -> { at, t }
  for (const e of raw.elements) {
    const t = e.tags || {}; const id = `${e.type[0]}${e.id}`;
    if (seen.has(id) || e === campusRel) continue; seen.add(id);
    if (t.building && t.building !== 'no' && (e.type === 'way' || e.type === 'relation')) {
      const polys = polygonsOf(e); if (!polys.length) warn(`building ${id} (${t.name || 'unnamed'}): no closed footprint, skipped`);
      let i = 0;
      for (const poly of polys) {
        const p = fixPoly(poly, `building ${id}`, { minArea: 6 }); if (!p) { stats.droppedRings++; continue; }
        out.buildings.push({ id: i ? `${id}_${i}` : id, name: t.name || null, kind: 'other', height: 0, levels: 0, heightSource: 'default', roof: t['roof:shape'] || null, footprint: p.ring, holes: p.holes, centroid: centroid(p.ring), tags: pick(t, tagKeep), source: 'osm', _t: t });
        i++;
      }
      continue;
    }
    if (e.type === 'way' && t.highway && e.geometry) {
      if (t.highway === 'proposed' || t.highway === 'construction' || e.geometry.length < 2) continue;
      rawRoads.push(roadOf(e, id, false, P));
      continue;
    }
    if (e.type === 'node') {
      if (t.natural === 'tree') { const k = styleTags ? pick(t, TREE_TAGS) : {}; out.trees.push(Object.keys(k).length ? [...P(e), k] : P(e)); continue; }
      if (t.barrier === 'gate') { gateNodes.set(id, { at: P(e), t }); continue; }
      const kind = t.amenity || t.leisure || t.man_made || t.tourism || t.historic || t.highway || t.shop || t.office || null;
      if (kind && !NOT_A_PLACE.test(kind)) out.pois.push({ id, kind, name: t.name || null, at: P(e) });
      continue;
    }
    const ak = AREA_KIND(t);
    if (ak) { let i = 0; for (const poly of polygonsOf(e)) { const p = fixPoly(poly, `area ${id}`, { minArea: 2, jitter: 0.08 }); if (!p) { stats.droppedRings++; continue; } out.areas.push({ id: i ? `${id}_${i}` : id, kind: ak, name: t.name || null, ring: p.ring.map(q => [r1(q[0]), r1(q[1])]), holes: p.holes.map(h => h.map(q => [r1(q[0]), r1(q[1])])) }); i++; } }
  }

  // ---------- gates ----------
  // The curated list in overrides.gates (every entrance on the campus edge, most important first),
  // then any other named OSM gate node. Unnamed gate nodes inside the campus are left out
  // (compound gates of single buildings).
  const gateStats = { named: 0, minor: 0, closed: 0, fromMap: 0 };
  {
    const listed = new Set();
    for (const g of Array.isArray(OVR?.gates) ? OVR.gates : []) {
      const node = gateNodes.get(g.id); const at = Array.isArray(g.at) ? g.at : node ? node.at : null;
      if (!at) { warn(`gate ${g.id} (${g.name || 'unnamed'}): no OSM node and no 'at', skipped`); continue; }
      const p = { id: g.id, kind: 'gate', name: g.name || null, at: [round(at[0]), round(at[1])], priority: g.priority || (g.minor ? 3 : 2) };
      for (const k of ['aliases', 'closed', 'minor', 'access', ...(hooks.overrideFields || []), 'note']) if (g[k] != null && g[k] !== false && !(Array.isArray(g[k]) && !g[k].length)) p[k] = g[k];
      if (!node) { p.source = 'map'; gateStats.fromMap++; }
      if (node?.t.name && node.t.name !== p.name && !(p.aliases || []).includes(node.t.name)) (p.aliases ||= []).push(node.t.name);
      if (!inCampus(p.at) && !p.closed && !boundaryEdges.some(([a, b]) => segDist(p.at, a, b) < 25)) warn(`gate ${p.id} (${p.name}) is ${Math.round(Math.min(...boundaryEdges.map(([a, b]) => segDist(p.at, a, b))))} m outside the campus edge`);
      // unnamed side gates go to data.minorGates, not pois: kept out of search lists and gate naming
      // (the router names its own crossings), still there for wall openings and gate posts
      if (p.minor && !p.name) { const { name: _n, priority: _p, ...m } = p; out.minorGates.push(m); gateStats.minor++; listed.add(g.id); continue; }
      out.pois.push(p); listed.add(g.id);
      if (p.name) gateStats.named++; if (p.closed) gateStats.closed++;
    }
    for (const [id, n] of gateNodes) if (n.t.name && !listed.has(id)) { out.pois.push({ id, kind: 'gate', name: n.t.name, at: n.at, priority: 2 }); gateStats.named++; if (Array.isArray(OVR?.gates)) warn(`gate ${id} "${n.t.name}" is not in overrides.gates`); }
  }

  // ---------- OSM buildings: duplicates, names from POIs, kinds ----------
  for (const b of out.buildings) { b.area = Math.round(polyArea(b.footprint, b.holes)); b.bb = bboxOf(b.footprint); }
  // exact duplicates / a building drawn fully on top of another one (would z-fight): keep the tagged or larger one
  {
    const drop = new Set();
    for (let i = 0; i < out.buildings.length; i++) for (let j = 0; j < out.buildings.length; j++) {
      if (i === j) continue; const a = out.buildings[i], b = out.buildings[j]; if (drop.has(a.id) || drop.has(b.id) || !bboxHit(a.bb, b.bb) || a.area > b.area) continue;
      const share = coveredShare({ ring: a.footprint, holes: a.holes }, [{ ring: b.footprint, holes: b.holes, bb: b.bb }]);
      if (share > 0.9) {
        if (a.name && !b.name) { warn(`building ${a.id} "${a.name}" lies inside unnamed ${b.id}: kept both (part)`); a.partOf = b.id; }
        else if (a.area > 0.8 * b.area) { drop.add(a.name && !b.name ? b.id : a.id); stats.dedupBuildings++; }
        else { a.partOf = b.id; }
      } else if (share > 0.2) warn(`buildings ${a.id} and ${b.id} overlap by ${(share * 100).toFixed(0)}% of the smaller`);
    }
    out.buildings = out.buildings.filter(b => !drop.has(b.id));
  }
  // POIs inside footprints: department names for buildings that host several, names for unnamed ones
  const DEPT_POI = /^(college|research|educational_institution|university|library|theatre|hostel|food_court|restaurant|cafe|fast_food|bank|post_office|kindergarten|government|association|company|ngo|pharmacy|books|copyshop|stationery|hairdresser)$/;
  const NAME_POI = ['college', 'hostel', 'theatre', 'library', 'food_court', 'research', 'educational_institution', 'restaurant', 'kindergarten', 'post_office'];
  for (const p of out.pois) {
    if (!p.name) continue;
    const b = out.buildings.filter(b => p.at[0] >= b.bb[0] && p.at[0] <= b.bb[2] && p.at[1] >= b.bb[1] && p.at[1] <= b.bb[3] && insidePoly(p.at, b.footprint, b.holes)).sort((a, c) => a.area - c.area)[0];
    if (!b) continue; p.building = b.id;
    if (DEPT_POI.test(p.kind) && p.name !== b.name) (b._pois ||= []).push(p);
  }
  for (const b of out.buildings) {
    const t = b._t; const ps = b._pois || [];
    if (!b.name && ps.length) {
      const best = ps.slice().sort((a, c) => (NAME_POI.indexOf(a.kind) + 99) % 99 - (NAME_POI.indexOf(c.kind) + 99) % 99)[0];
      // a department/hostel node names its building; a hall, mess or shop only names a small building it fills
      const colleges = ps.filter(p => p.kind === 'college');
      if (NAME_POI.includes(best.kind) && (/^(college|hostel)$/.test(best.kind) ? colleges.length <= 3 : b.area < 900)) { b.name = best.name; b.nameSource = 'poi'; b._poiKind = best.kind; }
    }
    const tt = b._poiKind && !t.amenity && /^(library|theatre|food_court|restaurant|kindergarten|post_office)$/.test(b._poiKind) ? { ...t, amenity: b._poiKind } : t;
    b.kind = buildingKind(tt, b.name, words.kind);
    const depts = [...new Set(ps.filter(p => /^(college|research|educational_institution)$/.test(p.kind)).map(p => p.name))].filter(n => n !== b.name);
    if (depts.length) b.depts = depts;
    const others = [...new Set(ps.filter(p => !/^(college|research|educational_institution)$/.test(p.kind)).map(p => p.name))].filter(n => n !== b.name);
    if (others.length) b.places = others;
    const s = shortOf(t, b.name, hooks.shorts); if (s) b.short = s;
    if (b.name) b.label = buildingLabel(b.name, t);
  }
  // unnamed "yes" buildings inside a residential landuse are quarters
  const resAreas = out.areas.filter(a => a.kind === 'residential');
  for (const b of out.buildings) if (b.kind === 'other' && !b.name && b._t.building === 'yes' && resAreas.some(a => insidePoly(b.centroid, a.ring, a.holes))) b.kind = 'residential';

  // ---------- Overture gap fill ----------
  const ovStats = { candidates: 0, outside: 0, overlapOsm: 0, overlapSelf: 0, lowConf: 0, tiny: 0, onRoad: 0, onPitch: 0, added: 0 };
  const ovDatasets = new Set();   // where the accepted footprints came from (for the credit line)
  if (fs.existsSync(pack.file('raw/overture_bld.geojson'))) {
    const ov = readJSON(pack.file('raw/overture_bld.geojson'));
    const osmPolys = out.buildings.map(b => ({ ring: b.footprint, holes: b.holes, bb: b.bb }));
    const carRoads = rawRoads.filter(r => !/footway|path|steps|cycleway|track/.test(r.kind)).map(r => ({ line: r.line, bb: bboxOf(r.line) }));
    const noBuild = out.areas.filter(a => /pitch|water|fountain|playground/.test(a.kind)).map(a => ({ ring: a.ring, holes: a.holes, bb: bboxOf(a.ring) }));
    const cands = [];
    for (const f of ov.features) {
      const src = (f.properties.sources || [])[0] || {}; if (src.dataset === 'OpenStreetMap') continue; // OSM copies are older than our extract
      const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [];
      polys.forEach((rings, pi) => cands.push({ f, src, pi, rings }));
    }
    // most confident first so duplicates between Google and Microsoft resolve to the better one
    cands.sort((a, b) => (b.src.confidence ?? 0.75) - (a.src.confidence ?? 0.75));
    const accepted = [];
    for (const c of cands) {
      ovStats.candidates++;
      const ringRaw = open(c.rings[0].map(PLL)); const c0 = centroid(ringRaw);
      if (!inCampus(c0) || !ringRaw.every(inCampus)) { ovStats.outside++; continue; }
      if (c.src.confidence != null && c.src.confidence < 0.7) { ovStats.lowConf++; continue; }
      const poly = fixPoly({ ring: dpRing(ringRaw, 0.35), holes: c.rings.slice(1).map(h => open(h.map(PLL))) }, `overture ${c.f.id}`, { minArea: 25, jitter: 0.15 });
      if (!poly || polyArea(poly.ring, poly.holes) < 25) { ovStats.tiny++; continue; }
      const bb = bboxOf(poly.ring);
      if (coveredShare(poly, osmPolys) > 0.2 || osmPolys.some(o => bboxHit(bb, o.bb) && insidePoly(centroid(o.ring), poly.ring))) { ovStats.overlapOsm++; continue; }
      if (coveredShare(poly, accepted) > 0.2) { ovStats.overlapSelf++; continue; }
      if (carRoads.some(r => bboxHit(bb, r.bb) && r.line.some((p, i) => i && (insidePoly([(p[0] + r.line[i - 1][0]) / 2, (p[1] + r.line[i - 1][1]) / 2], poly.ring) || poly.ring.some((q, k) => segX(r.line[i - 1], p, q, poly.ring[(k + 1) % poly.ring.length]) != null))))) { ovStats.onRoad++; continue; }
      if (coveredShare(poly, noBuild) > 0.3) { ovStats.onPitch++; continue; }
      accepted.push({ ...poly, bb });
      const pr = c.f.properties; const h = parseFloat(pr.height), nf = parseInt(pr.num_floors, 10);
      const b = { id: 'o' + String(c.f.id).replace(/-/g, '').slice(0, 10) + (c.pi ? `_${c.pi}` : ''), name: pr.names?.primary || null, kind: 'other', height: 0, levels: 0, heightSource: 'default', roof: pr.roof_shape || null, footprint: poly.ring.map(p => [round(p[0]), round(p[1])]), holes: poly.holes, centroid: centroid(poly.ring), tags: {}, source: 'overture', overture: { dataset: c.src.dataset, confidence: c.src.confidence ?? null }, _t: {} };
      b.area = Math.round(polyArea(b.footprint, b.holes)); b.bb = bb;
      if (h > 0) { b.height = round(h); b.levels = nf > 0 ? nf : Math.max(1, Math.round(h / 3.5)); b.heightSource = 'overture'; }
      else if (nf > 0) { b.levels = nf; b.height = round(nf * 3.6 + 1); b.heightSource = 'overture'; }
      b.kind = buildingKind({ building: pr.class || 'yes' }, b.name, words.kind);
      if (b.kind === 'other' && resAreas.some(a => insidePoly(b.centroid, a.ring, a.holes))) b.kind = 'residential';
      out.buildings.push(b); ovStats.added++; if (c.src.dataset) ovDatasets.add(c.src.dataset);
    }
  } else warn(`${pack.rel('raw/overture_bld.geojson')} missing: no Overture fill`);

  // ---------- overrides, stage 1: joined roofs, annexes, removals (before heights) ----------
  const st1 = { merged: 0, annexed: 0, removed: 0, added: 0 }; const overridesMissing = [];
  if (OVR) {
    // patched kinds first, so the height estimates below use the right storey height
    // hand-drawn footprints (`add`): buildings neither OSM nor Overture has. Their other fields are applied with the patches below.
    for (const a of Array.isArray(OVR.add) ? OVR.add : []) {
      if (!a || typeof a.id !== 'string' || !Array.isArray(a.footprint)) continue;
      if (out.buildings.some(b => b.id === a.id)) { warn(`add ${a.id}: id already used, skipped`); continue; }
      const poly = fixPoly({ ring: a.footprint, holes: [] }, `added ${a.id}`, { minArea: 10 });
      if (!poly) { warn(`add ${a.id}: footprint is not a simple outline, skipped`); continue; }
      const b = { id: a.id, name: a.name || null, kind: a.kind || 'other', height: 0, levels: 0, heightSource: 'default', roof: null, footprint: poly.ring.map(p => [round(p[0]), round(p[1])]), holes: [], centroid: centroid(poly.ring), tags: {}, source: 'manual', _t: {} };
      b.area = Math.round(polyArea(b.footprint, b.holes)); b.bb = bboxOf(b.footprint);
      if (!a.kind) b.kind = buildingKind({ building: 'yes' }, b.name, words.kind);
      const hit = out.buildings.find(o => bboxHit(b.bb, o.bb) && coveredShare({ ring: b.footprint, holes: [] }, [{ ring: o.footprint, holes: o.holes, bb: o.bb }]) > 0.2);
      if (hit) warn(`add ${a.id} overlaps ${hit.id}${hit.name ? ` "${hit.name}"` : ''}`);
      if (b.name) b.label = labelText(b.name);
      out.buildings.push(b); st1.added++;
    }
    const bp = OVR.buildings && typeof OVR.buildings === 'object' && !Array.isArray(OVR.buildings) ? OVR.buildings : {};
    for (const b of out.buildings) if (bp[b.id]?.kind) b.kind = bp[b.id].kind;
    for (const m of Array.isArray(OVR.merge) ? OVR.merge : []) {
      const B = new Map(out.buildings.map(b => [b.id, b])); const into = B.get(m.into); const parts = (m.ids || []).map(id => B.get(id));
      if (!into || parts.some(p => !p)) { overridesMissing.push(`merge:${m.into}`); continue; }
      const u = unionRings([into.footprint, ...parts.map(p => p.footprint)]);
      const fixed = u && fixPoly({ ring: u.ring, holes: u.holes }, `merged ${m.into}`, { minArea: 25 });
      if (!fixed) { warn(`merge into ${m.into}: union failed, pieces kept`); continue; }
      const before = [into, ...parts].reduce((s, b) => s + b.area, 0);
      into.footprint = fixed.ring.map(p => [round(p[0]), round(p[1])]); into.holes = fixed.holes.map(h => h.map(p => [round(p[0]), round(p[1])]));
      into.centroid = centroid(into.footprint); into.area = Math.round(polyArea(into.footprint, into.holes)); into.bb = bboxOf(into.footprint);
      into.mergedFrom = m.ids.slice();
      if (Math.abs(into.area - before) > 0.08 * before) warn(`merge into ${m.into}: area ${into.area} m2 vs ${before} m2 of the pieces`);
      const drop = new Set(m.ids); out.buildings = out.buildings.filter(b => !drop.has(b.id)); st1.merged += parts.length;
    }
    for (const a of Array.isArray(OVR.annex) ? OVR.annex : []) for (const id of a.ids || []) {
      const b = out.buildings.find(x => x.id === id); if (!b) { overridesMissing.push(id); continue; }
      b.partOf = a.parent; if (a.kind) b.kind = a.kind; st1.annexed++;
    }
    for (const id of Array.isArray(OVR.remove) ? OVR.remove : []) { const n = out.buildings.length; out.buildings = out.buildings.filter(b => b.id !== id); if (out.buildings.length === n) overridesMissing.push(id); else st1.removed++; }
  }

  // ---------- heights ----------
  for (const b of out.buildings) { if (b.heightSource === 'overture') continue; const th = tagHeight(b._t); if (th) Object.assign(b, th); }
  const tagged = out.buildings.filter(b => b.heightSource === 'osm-height' || b.heightSource === 'osm-levels');
  const median = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[(s.length - 1) >> 1] : null; };
  for (const b of out.buildings) {
    if (b.heightSource !== 'default') continue;
    // 1. another part of the same named building (or its container) that is tagged
    // (a same-named block of a very different size is a separate building: no copying a tower's height onto its annex)
    const twin = tagged.find(o => (b.name && o.name === b.name && dist(o.centroid, b.centroid) < 250 && b.area > o.area / 2.5 && b.area < o.area * 2.5) || o.id === b.partOf);
    if (twin) { b.levels = twin.levels; b.height = twin.height; b.heightSource = 'estimate'; b.heightFrom = `same building as ${twin.id}`; continue; }
    // 2. area + kind, nudged by at most one storey towards tagged neighbours of the same kind and similar size
    let lv = baseLevels(b);
    const near = tagged.filter(o => o.kind === b.kind && dist(o.centroid, b.centroid) < 140 && o.area > b.area / 3 && o.area < b.area * 3 && o.levels <= 8);
    if (near.length >= 2 && b.area >= 120) { const m = median(near.map(o => o.levels)); if (m > lv) lv += 1; else if (m < lv) lv -= 1; b.heightFrom = `area+kind, ${near.length} tagged neighbours (median ${m})`; }
    else b.heightFrom = 'area+kind';
    b.levels = Math.max(1, lv); b.height = heightFromLevels(b.levels, b.kind);
    if (b._t.building === 'roof') { b.levels = 1; b.height = 4; }
    b.heightSource = 'estimate';
  }

  // ---------- overrides (overrides.json) ----------
  // Accepted shapes: { buildings: { "<id>": {...} } } or { "<id>": {...} } or [ { id, ... } ];
  // also { remove: [ids] }, { labels: [...] }, { pois: [...] }. Building patches are shallow-merged
  // (tags merged key by key); a patched height/levels sets heightSource:'override' unless given.
  // depts / places / aliases in a patch replace the computed lists; addDepts / addPlaces /
  // addAliases add to them. Stage 1 (merge, annex, remove) ran before the heights.
  let overridesApplied = st1.merged + st1.annexed + st1.removed;   // an `add` entry counts once, with its fields below
  {
    const ovr = OVR;
    if (ovr) {
      const map = Array.isArray(ovr) ? Object.fromEntries(ovr.filter(o => o && o.id).map(o => [o.id, o])) : Array.isArray(ovr.buildings) ? Object.fromEntries(ovr.buildings.filter(o => o && o.id).map(o => [o.id, o])) : (ovr.buildings || Object.fromEntries(Object.entries(ovr).filter(([k, v]) => /^[wro]\w+$/.test(k) && v && typeof v === 'object' && !Array.isArray(v))));
      const byId = new Map(out.buildings.map(b => [b.id, b]));
      const added = Array.isArray(ovr.add) ? ovr.add.filter(a => a && typeof a.id === 'string' && byId.get(a.id)?.source === 'manual').map(a => [a.id, a]) : [];
      for (const [id, patchRaw] of [...added, ...Object.entries(map)]) {
        const b = byId.get(id); if (!b) { overridesMissing.push(id); continue; }
        const { id: _i, footprint, holes, centroid: _c, tags, source: overrideSource, addDepts, addPlaces, addAliases, ...patch } = patchRaw;
        if (overrideSource) patch.overrideSource = overrideSource;   // b.source stays 'osm' | 'overture' | 'manual'
        if (tags && typeof tags === 'object') Object.assign(b.tags, tags);
        if ((patch.height != null || patch.levels != null) && !patch.heightSource) patch.heightSource = 'override';
        if (patch.levels != null && patch.height == null) patch.height = heightFromLevels(patch.levels, patch.kind || b.kind);
        if (patch.height != null && patch.levels == null) patch.levels = Math.max(1, Math.round(patch.height / 3.6));
        Object.assign(b, patch); b.overridden = true;
        for (const [k, add] of [['depts', addDepts], ['places', addPlaces], ['aliases', addAliases]]) if (Array.isArray(add)) b[k] = [...new Set([...(Array.isArray(b[k]) ? b[k] : []), ...add])];
        if (patch.name && !patch.label) b.label = labelText(patch.name);
        overridesApplied++;
      }
      if (Array.isArray(ovr.pois)) for (const p of ovr.pois) if (p && p.id && p.kind && Array.isArray(p.at)) { out.pois.push({ ...p, at: [round(p.at[0]), round(p.at[1])], source: p.source || 'map' }); overridesApplied++; }
      if (ovr.poiPatches && typeof ovr.poiPatches === 'object') for (const [id, patch] of Object.entries(ovr.poiPatches)) { const p = out.pois.find(q => q.id === id); if (!p) { overridesMissing.push(id); continue; } overridesApplied++; if (patch.remove === true) { out.pois = out.pois.filter(q => q !== p); continue; } const { id: _i, at: _a, remove: _r, ...rest } = patch; Object.assign(p, rest); }
      out._overrideLabels = Array.isArray(ovr.labels) ? ovr.labels.filter(l => l && l.text && Array.isArray(l.at)) : [];
    }
  }
  // tidy the name lists: no repeats of the building's own name or short form, no empty lists
  for (const b of out.buildings) {
    const own = new Set([b.name, b.short, b.label].filter(Boolean).map(s => s.toLowerCase()));
    for (const k of ['depts', 'places', 'aliases']) { if (!Array.isArray(b[k])) continue; const seenK = new Set(); b[k] = b[k].filter(s => { const n = String(s).trim().toLowerCase(); if (!n || own.has(n) || seenK.has(n)) return false; seenK.add(n); return true; }); if (!b[k].length) delete b[k]; }
    if (b.tags.building === 'construction') b.construction = true;   // a site, not a finished block
  }

  // ---------- use: what a building is for (the map key's categories) ----------
  // An override's `use` wins, then the pack's own sources (data.mjs `use`), then name, tags and kind.
  for (const b of out.buildings) {
    if (b.use) continue;                                   // set by an override
    const u = hooks.use?.(b) || useOf(b, words.use, b._t);
    b.use = u.use;
    if (u.division) b.division = u.division;
  }

  if (hooks.enrich) await hooks.enrich(out, { config, warn });

  // ---------- roads ----------
  for (const r of rawRoads) r.line = cleanLine(r.line);
  rawRoads = rawRoads.filter(r => r.line.length > 1);
  const roadsBefore = rawRoads.length;
  const campusRoadIds = new Set(rawRoads.map(r => r.id));
  const ctxRoadsRaw = [];
  for (const e of ctxRaw.elements) { const t = e.tags || {}; const id = `w${e.id}`; if (e.type === 'way' && t.highway && e.geometry && e.geometry.length > 1 && !campusRoadIds.has(id)) { const r = roadOf(e, id, true, P); r.line = cleanLine(r.line); if (r.line.length > 1) ctxRoadsRaw.push(r); } }
  const isShared = sharedNodes([...rawRoads, ...ctxRoadsRaw]); // junction vertices, campus + context together
  const finishLine = (line) => { const o = []; for (const p of line) { const q = [r1(p[0]), r1(p[1])]; if (!o.length || !same(q, o[o.length - 1])) o.push(q); } return o; };
  out.roads = mergeRoads(rawRoads).map(r => ({ ...r, line: finishLine(dpKeep(r.line, r.kind === 'steps' ? 0 : 0.08, isShared)) })).filter(r => r.line.length > 1);

  // ---------- context (outside the campus, clipped to CONTEXT_MARGIN) ----------
  const clip = [bbox[0] - CONTEXT_MARGIN, bbox[1] - CONTEXT_MARGIN, bbox[2] + CONTEXT_MARGIN, bbox[3] + CONTEXT_MARGIN];
  const clipEdges = [[[clip[0], clip[1]], [clip[2], clip[1]]], [[clip[2], clip[1]], [clip[2], clip[3]]], [[clip[2], clip[3]], [clip[0], clip[3]]], [[clip[0], clip[3]], [clip[0], clip[1]]]];
  const inClip = (p) => p[0] >= clip[0] && p[0] <= clip[2] && p[1] >= clip[1] && p[1] <= clip[3];
  const ctxStats = { roadsRaw: 0, roadsInside: 0, areasInside: 0 };
  {
    let roads = ctxRoadsRaw; ctxStats.roadsRaw = ctxRoadsRaw.length;
    for (const e of ctxRaw.elements) {
      const t = e.tags || {}; const id = `${e.type[0]}${e.id}`;
      if (e.type === 'way' && t.highway) continue;
      if (seen.has(id)) continue;
      const ak = AREA_KIND(t); if (!ak) continue;
      let i = 0;
      for (const poly of polygonsOf(e)) {
        const p = fixPoly(poly, `context area ${id}`, { minArea: 30, jitter: 0.3 }); if (!p) continue;
        const c = labelPoint(p.ring, p.holes);
        if (inCampus(c) && coveredShare(p, out.boundary.map(r => ({ ring: r, holes: [], bb: bboxOf(r) }))) > 0.6) { ctxStats.areasInside++; continue; }
        let ring = clipRingRect(dpRing(p.ring, 1), clip); if (!ring) continue; ring = cleanRing(ring, { minArea: 30 }); if (!ring) continue;
        const holes = p.holes.filter(h => h.every(inClip) && Math.abs(area(h)) > 60).map(h => cw(dpRing(h, 1)).map(q => [r1(q[0]), r1(q[1])]));
        out.context.areas.push({ id: i ? `${id}_${i}` : id, kind: ak, name: t.name || null, ring: ccw(ring).map(q => [r1(q[0]), r1(q[1])]), holes }); i++;
      }
    }
    roads = mergeRoads(roads);
    for (const r of roads) {
      const tol = /trunk|primary|secondary/.test(r.kind) ? 0.6 : 1.2;
      const pieces = cutLine(r.line, boundaryEdges.concat(clipEdges), (m) => inClip(m) && !inCampus(m));
      if (!pieces.length) { ctxStats.roadsInside++; continue; }
      pieces.forEach((line, i) => { const l = finishLine(dpKeep(line, tol, isShared)); if (l.length > 1) out.context.roads.push({ ...r, id: i ? `${r.id}_${i}` : r.id, line: l }); });
    }
  }
  const comps = components(out.roads), compsAll = components([...out.roads, ...out.context.roads]);
  const campusLen = out.roads.reduce((s, r) => s + lineLen(r.line), 0);
  // campus road ends that touch nothing: real dead ends, or mapping gaps (reported, not "fixed")
  const danglingNear = (() => { const all = [...out.roads, ...out.context.roads]; const cnt = new Map(); for (const r of all) for (const k of new Set(r.line.map(p => p[0] + ',' + p[1]))) cnt.set(k, (cnt.get(k) || 0) + 1); let n = 0; for (const r of out.roads) for (const p of [r.line[0], r.line[r.line.length - 1]]) { if (cnt.get(p[0] + ',' + p[1]) > 1) continue; if (all.some(o => o !== r && o.line.some((q, i) => i && segDist(p, o.line[i - 1], q) < 1))) n++; } return n; })();

  // ---------- labels ----------
  // priority 1 = always, 2 = when zoomed in a little, 3 = close up. `angle` (radians, x-east/y-north
  // frame, kept within +-90 deg so text reads left to right) is given for roads.
  {
    const L = [];
    const byName = new Map();
    for (const b of out.buildings) { if (!b.name || b.partOf) continue; const k = b.name.replace(/\s*-\s*Block \d+$/i, ''); const g = byName.get(k) || []; g.push(b); byName.set(k, g); }
    const named = [...byName.entries()].map(([name, g]) => { const big = g.slice().sort((a, b) => b.area - a.area)[0]; return { name, big, area: g.reduce((s, b) => s + b.area, 0), g }; }).sort((a, b) => b.area - a.area);
    // always shown: the pack's list (data.mjs labels.always), else the hero building and the eight
    // named places that count most: those with a Wikipedia or Wikidata entry in OSM first, then by
    // size; never sheds or plant
    const known = (n) => (n.g.some(b => b._t.wikidata || b._t.wikipedia) ? 1 : 0);
    const top = new Set(named.filter(n => !/^(utility|other)$/.test(n.big.kind)).sort((a, b) => known(b) - known(a) || b.area - a.area).slice(0, 8));
    named.forEach((n, i) => {
      const b = n.big;
      const hero = LB.always ? LB.always.test(n.name) : top.has(n) || n.g.some(x => x.id === config.hero);
      const priority = hero ? 1 : (b.kind === 'academic' || b.kind === 'hall' || b.kind === 'admin') && n.area > 1500 ? 2 : n.area > 2500 ? 2 : 3;
      const at = n.g.length > 1 && n.g.length < 4 && dist(n.g[0].centroid, n.g[1].centroid) < 120 ? [round(n.g.reduce((s, x) => s + x.centroid[0], 0) / n.g.length), round(n.g.reduce((s, x) => s + x.centroid[1], 0) / n.g.length)] : labelPoint(b.footprint, b.holes);
      if (priority === 3 && (n.area < 700 || b.nameSource === 'poi') && !/hall|amenity/.test(b.kind)) return; // small ones stay searchable via buildings[].name
      const l = { text: b.name === n.name && b.label ? b.label : buildingLabel(n.name), at, kind: 'building', priority, id: b.id }; if (b.short && b.short !== l.text) l.short = b.short; L.push(l);
    });
    const areaSeen = new Set();
    for (const a of out.areas.slice().sort((p, q) => Math.abs(area(q.ring)) - Math.abs(area(p.ring)))) {
      if (!a.name || areaSeen.has(a.name) || LB.areaSkip?.test(a.name)) continue; areaSeen.add(a.name);
      const A = Math.abs(area(a.ring)); if (L.some(l => l.text === a.name)) continue;
      L.push({ text: a.name, at: labelPoint(a.ring, a.holes), kind: 'area', priority: LB.areaAlways?.test(a.name) ? 1 : A > 4000 && a.kind !== 'construction' && !LB.areaClose?.test(a.name) ? 2 : 3, id: a.id, areaKind: a.kind });
    }
    for (const p of out.pois) {
      if (p.kind === 'gate' && p.name) L.push({ text: p.closed && !/closed/i.test(p.name) ? `${p.name} (closed)` : p.name, at: p.at, kind: 'area', priority: p.closed ? 3 : Math.min(3, p.priority || 2), id: p.id, areaKind: 'gate' });
      else if (p.kind === 'memorial' && LB.memorial?.test(p.name || '')) L.push({ text: p.name, at: p.at, kind: 'area', priority: 2, id: p.id, areaKind: p.kind });
    }
    // A street's label goes on its longest stretch that runs along the campus edge (within 45 m),
    // so outer roads are named where they meet the campus, not far off in the city.
    const RANK = ['trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street', 'service', 'track', 'pedestrian', 'cycleway', 'footway', 'path', 'steps'];
    const rank = (k) => { const i = RANK.indexOf(String(k).replace(/_link$/, '')); return i < 0 ? RANK.length : i; };
    const gateSpots = out.pois.filter(p => p.kind === 'gate' && p.name && (p.priority || 2) <= 2).map(p => p.at);
    const edgeRun = (lines) => {
      let best = null;
      for (const l of lines) {
        const tot = lineLen(l); if (tot < 20) continue; const n = Math.max(2, Math.ceil(tot / 6));
        const S = []; for (let k = 0; k <= n; k++) { const q = pointAlong(l, k / n); S.push({ ...q, near: boundaryEdges.some(([a, b]) => segDist(q.at, a, b) < 45) }); }
        let s0 = -1;
        for (let k = 0; k <= n + 1; k++) {
          const ok = k <= n && S[k].near;
          if (ok && s0 < 0) s0 = k;
          if (!ok && s0 >= 0) { const len = (k - 1 - s0) * tot / n; if (!best || len > best.len) best = { len, S: S.slice(s0, k) }; s0 = -1; }
        }
      }
      if (!best) return null;
      // the middle of the stretch, moved along it (within its middle 60%) to keep clear of gate names
      const clear = (q) => Math.min(Infinity, ...gateSpots.map(g => dist(g, q.at)));
      const m = best.S.length; let pick = best.S[Math.floor((m - 1) / 2)];
      if (clear(pick) < 90) for (let i = Math.floor(m * 0.2); i < Math.ceil(m * 0.8); i++) if (clear(best.S[i]) > clear(pick)) pick = best.S[i];
      return { len: best.len, at: pick.at, angle: pick.angle };
    };
    const roadLabel = (roads, prioFn, minLen, alongEdge) => {
      const g = new Map(); for (const r of roads) { if (!r.name || /^(subway|connects )/i.test(r.name)) continue; const x = g.get(r.name) || { len: 0, best: r, kind: r.kind, lines: [], tunnel: false }; const len = lineLen(r.line); x.len += len; x.lines.push(r.line); if (r.tunnel) x.tunnel = true; if (len > lineLen(x.best.line)) x.best = r; if (rank(r.kind) < rank(x.kind)) x.kind = r.kind; g.set(r.name, x); }
      for (const [name, x] of g) {
        const run = alongEdge ? edgeRun(x.lines) : null; x.edge = run && run.len >= 150 ? run : null;
        if (x.len < minLen && !x.edge) continue;
        const { at, angle } = x.edge || pointAlong(x.best.line, 0.5); let a = angle; if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI;
        const l = { text: name.replace(/\bRaod\b/, 'Road'), at: [r1(at[0]), r1(at[1])], kind: 'road', priority: prioFn(x), id: x.best.id, angle: Math.round(a * 1000) / 1000 };
        if (x.edge) l.edge = true;   // an outer road, named where it runs along the campus
        L.push(l);
      }
    };
    roadLabel(out.roads, (x) => (x.len > 500 ? 2 : 3), 120, false);
    roadLabel(out.context.roads.filter(r => /trunk|primary|secondary|tertiary/.test(r.kind)), (x) => (x.tunnel || /underpass|subway|flyover/i.test(x.best.name) ? 3 : x.edge || /trunk|primary/.test(x.kind) ? 2 : 3), 700, true);
    for (const l of out._overrideLabels || []) { const i = L.findIndex(x => x.text === l.text && x.kind === (l.kind || x.kind)); if (i >= 0) L[i] = { ...L[i], ...l }; else L.push({ kind: 'area', priority: 2, ...l }); }
    delete out._overrideLabels;
    out.labels = L.sort((a, b) => a.priority - b.priority || a.kind.localeCompare(b.kind));
  }

  // ---------- finish ----------
  out.buildings.sort((a, b) => (a.source === b.source ? 0 : a.source === 'osm' ? -1 : 1));
  const listRows = out.buildings.map(b => ({ ...b }));
  for (const b of out.buildings) { for (const k of Object.keys(b)) if (k[0] === '_') delete b[k]; delete b.bb; delete b.heightFrom; b.levels = Math.round(b.levels * 10) / 10; }
  out.meta = {
    name: config.city && !config.name.includes(config.city) ? `${config.name}, ${config.city}` : config.name, [ref.type === 'relation' ? 'osmRelation' : 'osmWay']: ref.id,
    origin: { lat: lat0, lon: lon0 }, metresPerDegree: { x: round(KX), y: KY }, bbox,
    contextBbox: clip.map(round),
    sources: { osm: raw.osm3s.timestamp_osm_base, osmContext: ctxRaw.osm3s.timestamp_osm_base, overture: ovStats.added ? `Overture Maps buildings (${[...ovDatasets].sort().join(', ')}) for footprints missing in OSM` : null, overrides: overridesApplied || 0 },
    attribution: '© OpenStreetMap contributors (ODbL)' + (ovStats.added ? `; gap-fill footprints © Overture Maps Foundation (${[...ovDatasets].sort().map(d => OVERTURE_CREDIT[d] || d).join(', ')})` : ''),
    version: 2, built: new Date().toISOString().slice(0, 10),
  };

  // ---------- sanity checks ----------
  // An OSM area can come out of the clip and rounding self-intersecting or with a doubled node; it
  // is only ground colour, so it is dropped (named in the report) rather than failing the pack.
  for (const list of [out.areas, out.context.areas]) {
    for (let i = list.length - 1; i >= 0; i--) { const why = ringProblem(list[i].ring, true); if (why) { warn(`area ${list[i].id} dropped: ${why} (repair it in OpenStreetMap)`); list.splice(i, 1); } }
  }
  const problems = sanity(out);
  const json = JSON.stringify(out);

  // write to a temp file then rename: pages load campus.json while this runs
  // nothing changed but the build date: the file stays as it is, so a second run is a no-op
  const unchanged = (() => { try { const old = readJSON(pack.file('campus.json')); old.meta.built = out.meta.built; return JSON.stringify(old) === json; } catch { return false; } })();
  if (unchanged) { const now = new Date(); fs.utimesSync(pack.file('campus.json'), now, now); }   // still counts as built now
  if (!unchanged) { const tmp = pack.file(`.campus.json.${process.pid}.tmp`); fs.writeFileSync(tmp, json); fs.renameSync(tmp, pack.file('campus.json')); }

  // ---------- summary ----------
  const count = (arr, f) => { const c = {}; for (const x of arr) { const k = f(x); c[k] = (c[k] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '); };
  const kb = (fs.statSync(pack.file('campus.json')).size / 1024).toFixed(0);
  console.log(`${pack.rel('campus.json')} v${out.meta.version}${unchanged ? ' (unchanged)' : ''}: ${kb} KB${kb > SIZE_BUDGET_KB ? `  (!! over the ${SIZE_BUDGET_KB} KB budget)` : ''}`);
  console.log(`  buildings ${out.buildings.length}  (source: ${count(out.buildings, b => b.source)})`);
  console.log(`    kinds:   ${count(out.buildings, b => b.kind)}`);
  console.log(`    heights: ${count(out.buildings, b => b.heightSource)}`);
  console.log(`    named ${out.buildings.filter(b => b.name).length} (${out.buildings.filter(b => b.nameSource === 'poi').length} from a POI inside), short ${out.buildings.filter(b => b.short).length}, with depts ${out.buildings.filter(b => b.depts).length}, places ${out.buildings.filter(b => b.places).length}, aliases ${out.buildings.filter(b => b.aliases).length}, construction ${out.buildings.filter(b => b.construction).length}, with holes ${out.buildings.filter(b => b.holes.length).length}, parts ${out.buildings.filter(b => b.partOf).length}`);
  console.log(`    overture: ${JSON.stringify(ovStats)}`);
  console.log(`    cleaning: ${stats.droppedRings} degenerate rings dropped, ${stats.dedupBuildings} duplicate buildings dropped`);
  console.log(`  roads ${out.roads.length} (from ${roadsBefore} ways; ${count(out.roads, r => r.kind)}); bridges ${out.roads.filter(r => r.bridge).length}, tunnels ${out.roads.filter(r => r.tunnel).length}, covered ${out.roads.filter(r => r.covered).length}`);
  console.log(`    network: ${(campusLen / 1000).toFixed(1)} km on campus; alone ${comps.length} connected components (largest ${(comps[0] / 1000).toFixed(1)} km), together with the context roads ${compsAll.length} (largest ${(compsAll[0] / 1000).toFixed(1)} km); ${danglingNear} loose ends within 1 m of another way without a shared node`);
  console.log(`  areas ${out.areas.length} (${count(out.areas, a => a.kind)})`);
  console.log(`  trees ${out.trees.length}, pois ${out.pois.length} (${out.pois.filter(p => p.building).length} inside a building); gates ${out.pois.filter(p => p.kind === 'gate').length} in pois (named ${gateStats.named}) + ${out.minorGates.length} minor side gates (${gateStats.minor}), closed ${gateStats.closed}, placed by hand ${gateStats.fromMap})`);
  console.log(`  context: roads ${out.context.roads.length} (from ${ctxStats.roadsRaw} ways, ${ctxStats.roadsInside} inside campus dropped; ${count(out.context.roads, r => r.kind)}), areas ${out.context.areas.length} (${ctxStats.areasInside} inside campus dropped), clip ${clip.map(Math.round)}`);
  console.log(`  labels ${out.labels.length} (${count(out.labels, l => `${l.kind} p${l.priority}`)})`);
  console.log(`  overrides: ${OVR ? `${overridesApplied} applied${overridesMissing.length ? `, unknown ids: ${overridesMissing.join(' ')}` : ''}` : 'no overrides.json'}`);
  for (const line of hooks.summary?.(out) || []) console.log(`  ${line}`);
  if (warnings.length) { console.log(`  notes (${warnings.length}):`); for (const w of warnings.slice(0, 40)) console.log(`    - ${w}`); if (warnings.length > 40) console.log(`    … ${warnings.length - 40} more`); }
  if (problems.length) { console.log(`  PROBLEMS (${problems.length}):`); for (const p of problems.slice(0, 60)) console.log(`    ! ${p}`); } else console.log('  sanity: no NaN, every building has a simple CCW footprint (holes CW), every height set, ids unique');
  if (opts.list) {
    console.log('\nid | kind | levels height source | area | name [short] {depts}');
    for (const b of listRows) if (b.name || opts.all) console.log(`${b.id} | ${b.kind} | ${b.levels} ${b.height} ${b.heightSource}${b.heightFrom ? ` (${b.heightFrom})` : ''} | ${b.area} | ${b.name || '-'}${b.nameSource ? ' (poi)' : ''}${b.short ? ` [${b.short}]` : ''}${b.depts ? ` {${b.depts.join('; ')}}` : ''}${b.places ? ` <${b.places.join('; ')}>` : ''}`);
  }
  return { ok: !problems.length, problems, warnings, out };
}
