// Checks on a built campus.json: `sanity` (must hold, or the map breaks) and `coverage` (numbers
// that say how complete the data is and what to fix first). Used by build and by `campus.mjs check`.
import fs from 'node:fs';
import { area, same, selfIntersects, polyArea } from './geom.mjs';
import { loadPack, campusRef, readJSON } from './pack.mjs';

export const KINDS = ['academic', 'residential', 'hall', 'amenity', 'admin', 'utility', 'other'];
export const SIZE_BUDGET_KB = 700;   // campus.json is fetched by phones
const MAX_HEIGHT = 330;              // metres: taller than any campus building, so a unit mistake

const badNum = (v) => typeof v !== 'number' || !Number.isFinite(v);

// -> list of problems (empty = fine)
export function sanity(out) {
  const problems = [];
  const checkRing = (r, what, wantCCW) => {
    if (!Array.isArray(r) || r.length < 3) { problems.push(`${what}: ring with ${r?.length} points`); return; }
    if (r.some(p => badNum(p[0]) || badNum(p[1]))) problems.push(`${what}: NaN coordinate`);
    const a = area(r); if (wantCCW ? a <= 0 : a >= 0) problems.push(`${what}: wrong winding`);
    for (let i = 0; i < r.length; i++) if (same(r[i], r[(i + 1) % r.length])) { problems.push(`${what}: duplicate node`); break; }
    if (selfIntersects(r)) problems.push(`${what}: self-intersection`);
  };
  const ids = new Set();
  for (const b of out.buildings) {
    if (ids.has(b.id)) problems.push(`duplicate building id ${b.id}`); ids.add(b.id);
    checkRing(b.footprint, `building ${b.id}`, true); b.holes.forEach(h => checkRing(h, `building ${b.id} hole`, false));
    if (badNum(b.height) || b.height <= 0 || b.height > MAX_HEIGHT) problems.push(`building ${b.id}: height ${b.height}`);
    if (badNum(b.levels) || b.levels <= 0) problems.push(`building ${b.id}: levels ${b.levels}`);
    if (badNum(b.centroid[0]) || badNum(b.centroid[1])) problems.push(`building ${b.id}: centroid`);
    if (!KINDS.includes(b.kind)) problems.push(`building ${b.id}: kind ${b.kind}`);
    if (b.heightSource === 'default') problems.push(`building ${b.id}: still default height`);
  }
  for (const a of [...out.areas, ...out.context.areas]) { checkRing(a.ring, `area ${a.id}`, true); a.holes.forEach(h => checkRing(h, `area ${a.id} hole`, false)); }
  for (const r of [...out.roads, ...out.context.roads]) { if (r.line.length < 2) problems.push(`road ${r.id}: ${r.line.length} points`); if (r.line.some(p => badNum(p[0]) || badNum(p[1])) || badNum(r.width)) problems.push(`road ${r.id}: NaN`); }
  out.boundary.forEach((r, i) => checkRing(r, `boundary ${i}`, true));
  for (const l of out.labels) if (!l.text || badNum(l.at[0]) || badNum(l.at[1])) problems.push(`label ${l.text}: bad`);
  for (const p of [...out.pois, ...(out.minorGates || [])]) if (badNum(p.at[0]) || badNum(p.at[1])) problems.push(`poi ${p.id}: NaN`);
  if (/NaN|null,null|Infinity/.test(JSON.stringify(out).replace(/"[^"]*"/g, '""'))) problems.push('NaN/Infinity somewhere in the JSON');
  return problems;
}

const tally = (arr, f) => { const c = {}; for (const x of arr) { const k = f(x); c[k] = (c[k] || 0) + 1; } return c; };
const share = (n, of) => (of ? Math.round(1000 * n / of) / 10 : 0);   // percent, one decimal
const footprint = (b) => b.area ?? Math.round(polyArea(b.footprint, b.holes));

// Numbers a person or a small model can act on. Lists hold the biggest offenders first.
export function coverage(out) {
  const B = out.buildings, top = (list, n = 12) => list.slice().sort((a, b) => footprint(b) - footprint(a)).slice(0, n).map(b => ({ id: b.id, area: footprint(b), kind: b.kind, name: b.name || null }));
  const campusM2 = out.boundary.reduce((s, r) => s + Math.abs(area(r)), 0);
  const unnamed = B.filter(b => !b.name && !b.partOf), big = (b) => footprint(b) >= 400;
  const measured = B.filter(b => /^(osm-height|osm-levels|overture|override)$/.test(b.heightSource));
  const unknownUse = B.filter(b => b.use === 'other'), unknownKind = B.filter(b => b.kind === 'other');
  const named = B.filter(b => b.name && !b.partOf && !/^(utility|other)$/.test(b.kind));
  return {
    campus: { areaHa: Math.round(campusM2 / 1000) / 10, widthM: Math.round(out.meta.bbox[2] - out.meta.bbox[0]), heightM: Math.round(out.meta.bbox[3] - out.meta.bbox[1]), rings: out.boundary.length },
    buildings: {
      total: B.length, bySource: tally(B, b => b.source), byKind: tally(B, b => b.kind), byUse: tally(B, b => b.use),
      footprintHa: Math.round(B.reduce((s, b) => s + footprint(b), 0) / 1000) / 10,
      tallest: B.reduce((m, b) => Math.max(m, b.height), 0),
    },
    names: { named: B.filter(b => b.name).length, unnamed: unnamed.length, unnamedPct: share(unnamed.length, B.length), unnamedBig: unnamed.filter(big).length, biggestUnnamed: top(unnamed) },
    heights: { bySource: tally(B, b => b.heightSource), measured: measured.length, estimated: B.length - measured.length, estimatedPct: share(B.length - measured.length, B.length), biggestEstimated: top(B.filter(b => b.heightSource === 'estimate')) },
    use: { unknown: unknownUse.length, unknownPct: share(unknownUse.length, B.length), unknownNamed: unknownUse.filter(b => b.name).length, biggestUnknown: top(unknownUse), unknownKind: unknownKind.length },
    roads: { count: out.roads.length, km: Math.round(out.roads.reduce((s, r) => s + r.line.reduce((t, p, i) => t + (i ? Math.hypot(p[0] - r.line[i - 1][0], p[1] - r.line[i - 1][1]) : 0), 0), 0) / 100) / 10, named: out.roads.filter(r => r.name).length, context: out.context.roads.length },
    areas: tally(out.areas, a => a.kind),
    trees: out.trees.length,
    pois: { total: out.pois.length, gates: out.pois.filter(p => p.kind === 'gate').length, minorGates: (out.minorGates || []).length },
    labels: { total: out.labels.length, byPriority: tally(out.labels, l => `p${l.priority}`) },
    heroSuggestion: top(named, 1)[0] || null,
  };
}

// The checks behind `campus.mjs check <id>`: -> { ok, checks: [{ ok, level, text }], coverage }
// level 'fail' sets the exit code; 'warn' is something to look at.
export function check(id) {
  const pack = loadPack(id), { config } = pack, ref = campusRef(config);
  const checks = []; const add = (ok, text, level = 'fail') => checks.push({ ok: !!ok, level, text });
  const file = pack.file('campus.json');
  if (!fs.existsSync(file)) { add(false, `${pack.rel('campus.json')} exists (run: node tools/campus.mjs build ${id})`); return { ok: false, checks, coverage: null }; }
  let out; try { out = readJSON(file); } catch (e) { add(false, `${pack.rel('campus.json')} is valid JSON (${e.message})`); return { ok: false, checks, coverage: null }; }
  const cov = coverage(out), problems = sanity(out);

  add(out.meta?.[ref.type === 'relation' ? 'osmRelation' : 'osmWay'] === ref.id, `built from the ${ref.type} in config.json (${ref.id})`);
  add(out.boundary.length > 0 && cov.campus.areaHa >= 1, `campus outline: ${out.boundary.length} ring(s), ${cov.campus.areaHa} ha`);
  add(!problems.length, problems.length ? `geometry and numbers: ${problems.length} problem(s): ${problems.slice(0, 8).join('; ')}${problems.length > 8 ? ' …' : ''}` : 'geometry and numbers: no NaN, simple CCW footprints (holes CW), every height set, ids unique');
  add(cov.buildings.total > 0, `buildings: ${cov.buildings.total}`);
  add(cov.roads.count > 0, `roads on campus: ${cov.roads.count} (${cov.roads.km} km)`);
  if (config.hero) add(out.buildings.some(b => b.id === config.hero), `config.hero ${config.hero} is a building`);
  else add(false, `config.hero is not set${cov.heroSuggestion ? `: the biggest named building is ${cov.heroSuggestion.id} (${cov.heroSuggestion.name})` : ''}`, 'warn');
  const kb = Math.round(fs.statSync(file).size / 1024);
  add(kb <= SIZE_BUDGET_KB, `campus.json is ${kb} KB (budget ${SIZE_BUDGET_KB} KB)`, 'warn');
  const built = fs.statSync(file).mtimeMs;
  const newer = ['config.json', 'overrides.json', 'data.mjs', 'raw/osm_campus.json', 'raw/osm_context.json', 'raw/overture_bld.geojson'].filter(f => fs.existsSync(pack.file(f)) && fs.statSync(pack.file(f)).mtimeMs > built + 1000);
  add(!newer.length, newer.length ? `campus.json is older than ${newer.join(', ')}: build again` : 'campus.json is newer than its sources', 'warn');
  add(fs.existsSync(pack.file('raw/overture_bld.geojson')), 'Overture footprints fetched (fills buildings missing in OSM)', 'warn');
  add(cov.names.unnamedBig === 0, `${cov.names.unnamedBig} unnamed building(s) of 400 m2 or more`, 'warn');
  add(cov.use.unknownNamed === 0, `${cov.use.unknownNamed} named building(s) with use "other"`, 'warn');
  return { ok: checks.every(c => c.ok || c.level !== 'fail'), checks, coverage: cov };
}

export function printCheck(id, res) {
  for (const c of res.checks) console.log(`  ${c.ok ? 'pass' : c.level === 'fail' ? 'FAIL' : 'warn'}  ${c.text}`);
  const c = res.coverage;
  if (c) {
    const kv = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
    const rows = (list) => list.map(b => `      ${b.id}  ${b.area} m2  ${b.kind}${b.name ? `  ${b.name}` : ''}`).join('\n');
    console.log(`coverage of campuses/${id}/campus.json`);
    console.log(`  campus      ${c.campus.areaHa} ha, ${c.campus.widthM} x ${c.campus.heightM} m`);
    console.log(`  buildings   ${c.buildings.total} (${kv(c.buildings.bySource)}), ${c.buildings.footprintHa} ha of footprints, tallest ${c.buildings.tallest} m`);
    console.log(`    kind      ${kv(c.buildings.byKind)}`);
    console.log(`    use       ${kv(c.buildings.byUse)}`);
    console.log(`  names       ${c.names.named} named, ${c.names.unnamed} unnamed and not part of another (${c.names.unnamedPct}%), ${c.names.unnamedBig} of them 400 m2 or more`);
    if (c.names.biggestUnnamed.length) console.log(`    biggest unnamed:\n${rows(c.names.biggestUnnamed)}`);
    console.log(`  heights     ${c.heights.measured} from tags, Overture or overrides, ${c.heights.estimated} estimated (${c.heights.estimatedPct}%): ${kv(c.heights.bySource)}`);
    if (c.heights.biggestEstimated.length) console.log(`    biggest with an estimated height:\n${rows(c.heights.biggestEstimated)}`);
    console.log(`  use         ${c.use.unknown} with use "other" (${c.use.unknownPct}%), ${c.use.unknownNamed} of them named; kind "other" ${c.use.unknownKind}`);
    if (c.use.biggestUnknown.length) console.log(`    biggest with use "other":\n${rows(c.use.biggestUnknown)}`);
    console.log(`  roads       ${c.roads.count} (${c.roads.km} km, ${c.roads.named} named), ${c.roads.context} outside the campus`);
    console.log(`  areas       ${kv(c.areas) || 'none'}`);
    console.log(`  trees ${c.trees}, pois ${c.pois.total} (gates ${c.pois.gates} + ${c.pois.minorGates} minor), labels ${c.labels.total} (${kv(c.labels.byPriority)})`);
  }
  const fails = res.checks.filter(x => !x.ok && x.level === 'fail').length, warns = res.checks.filter(x => !x.ok && x.level !== 'fail').length;
  console.log(res.ok ? `check ${id}: ok${warns ? ` (${warns} to look at)` : ''}` : `check ${id}: ${fails} FAILED`);
}
