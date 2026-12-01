// Checks on a built campus.json: `sanity` (must hold, or the map breaks) and `coverage` (numbers
// that say how complete the data is and what to fix first). Used by build and by `campus.mjs check`.
import fs from 'node:fs';
import { area, same, selfIntersects, polyArea } from './geom.mjs';
import { loadPack, campusRef, readJSON, ROOT } from './pack.mjs';
import { validate, KINDS, USES, DETAILS } from './validate.mjs';

export const SIZE_BUDGET_KB = 700;   // campus.json is fetched by phones
const MAX_HEIGHT = 330;              // metres: taller than any campus building, so a unit mistake

const badNum = (v) => typeof v !== 'number' || !Number.isFinite(v);

// -> list of problems (empty = fine)
// the first thing wrong with a ring, or null
export function ringProblem(r, wantCCW) {
  if (!Array.isArray(r) || r.length < 3) return `ring with ${r?.length} points`;
  if (r.some(p => badNum(p[0]) || badNum(p[1]))) return 'NaN coordinate';
  const a = area(r); if (wantCCW ? a <= 0 : a >= 0) return 'wrong winding';
  for (let i = 0; i < r.length; i++) if (same(r[i], r[(i + 1) % r.length])) return 'duplicate node';
  if (selfIntersects(r)) return 'self-intersection';
  return null;
}

export function sanity(out) {
  const problems = [];
  const checkRing = (r, what, wantCCW) => { const p = ringProblem(r, wantCCW); if (p) problems.push(`${what}: ${p}`); };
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
    detail: detailFor({ buildings: B.length, areaHa: campusM2 / 10000, roads: out.roads.length }),
  };
}


// style.json detail.preset (how much the engine draws: PACKS.md) from the size of the campus. The reference
// is a 176 ha campus with about 350 buildings, which is "balanced".
export function detailFor({ buildings = 0, areaHa = 0, roads = 0 }) {
  if (buildings > 600 || areaHa > 400 || roads > 3000) return 'performance';
  if (buildings < 120 && areaHa < 60 && roads < 600) return 'quality';
  return 'balanced';
}

const BIG_UNNAMED = 400, BIG_ESTIMATED = 1000;   // m2 of footprint from which a gap is worth a to-do

// One to-do per thing a person or a small model can fix, biggest first within a code. Each has
// { code, id, what, fix }, and fix is one of
//   { file, at, value }   set the field at path `at` in `file` to exactly `value`
//   { file, at, fields }  add these fields to the object at `at`; each says what goes in it
//   { run }               a command
function todoList(id, out, config, preset, cov, problems, invalid) {
  const T = [], ovr = `campuses/${id}/overrides.json`, cfg = `campuses/${id}/config.json`, sty = `campuses/${id}/style.json`;
  const bySize = (a, b) => footprint(b) - footprint(a), named = (b) => (b.name ? ` "${b.name}"` : '');
  for (const e of invalid) T.push({ code: `INVALID_${e.code}`, id: null, what: `${e.path || e.file}: expected ${e.expected}, got ${e.got}`, fix: { file: e.file, at: e.path, fields: { [e.path.split('.').pop() || 'file']: e.expected } } });
  for (const p of problems) {
    const m = /^(building|area|road|poi) (\S+?)( hole)?:/.exec(p);
    T.push({ code: 'BROKEN', id: m ? m[2] : null, what: p, fix: m && m[1] === 'building' ? { file: ovr, at: 'remove', fields: { '(append)': `"${m[2]}", or repair its outline in OpenStreetMap and fetch again` } } : { run: `repair it in OpenStreetMap, then: node tools/campus.mjs fetch ${id} && node tools/campus.mjs build ${id}` } });
  }
  if (!config.hero && cov.heroSuggestion) T.push({ code: 'HERO_MISSING', id: cov.heroSuggestion.id, what: `config.hero is not set (the building the home view frames); the biggest named building is ${cov.heroSuggestion.id} "${cov.heroSuggestion.name}"`, fix: { file: cfg, at: 'hero', value: cov.heroSuggestion.id } });
  if (config.hero && !out.buildings.some(b => b.id === config.hero)) T.push({ code: 'HERO_UNKNOWN', id: config.hero, what: `config.hero ${config.hero} is not a building in campus.json`, fix: { file: cfg, at: 'hero', value: cov.heroSuggestion?.id || null } });
  const size = `${cov.buildings.total} buildings, ${cov.campus.areaHa} ha, ${cov.roads.count} roads`;
  if (!preset) T.push({ code: 'DETAIL_MISSING', id: null, what: `style.json detail.preset is not set; this campus (${size}) fits "${cov.detail}"`, fix: { file: sty, at: 'detail.preset', value: cov.detail } });
  else if (DETAILS.indexOf(preset) > DETAILS.indexOf(cov.detail)) T.push({ code: 'DETAIL_HEAVY', id: null, what: `style.json detail.preset is "${preset}" but this campus (${size}) fits "${cov.detail}"`, fix: { file: sty, at: 'detail.preset', value: cov.detail } });
  let ovrB = {}; try { ovrB = JSON.parse(fs.readFileSync(ovr.replace(/^campuses\//, `${ROOT}/campuses/`), 'utf8')).buildings || {}; } catch {}
  // an override that sets `kind` or `use`, "other" included, is an answer: only unanswered ones are to-dos
  for (const b of out.buildings.filter(b => b.name && b.kind === 'other' && !ovrB[b.id]?.kind).sort(bySize)) T.push({ code: 'KIND_UNKNOWN', id: b.id, what: `${b.id}${named(b)} (${footprint(b)} m2, building=${b.tags?.building || '?'}): no rule knows what it is`, fix: { file: ovr, at: `buildings.${b.id}`, fields: { kind: `one of ${KINDS.join(', ')}`, use: `one of ${USES.join(', ')}` } } });
  for (const b of out.buildings.filter(b => b.name && b.use === 'other' && !/^(other|utility)$/.test(b.kind) && !ovrB[b.id]?.use).sort(bySize)) T.push({ code: 'USE_UNKNOWN', id: b.id, what: `${b.id}${named(b)} (${footprint(b)} m2, kind ${b.kind}): use is "other"`, fix: { file: ovr, at: `buildings.${b.id}`, fields: { use: `one of ${USES.join(', ')}` } } });
  for (const b of out.buildings.filter(b => !b.name && !b.partOf && footprint(b) >= BIG_UNNAMED).sort(bySize)) T.push({ code: 'NAME_MISSING', id: b.id, what: `${b.id} (${footprint(b)} m2, kind ${b.kind}, ${b.centroid.map(Math.round).join(', ')} m east, north of the centre): no name`, fix: { file: ovr, at: `buildings.${b.id}`, fields: { name: 'its name on the official campus map', source: 'where the name is from' } } });
  for (const b of out.buildings.filter(b => b.heightSource === 'estimate' && footprint(b) >= BIG_ESTIMATED).sort(bySize)) T.push({ code: 'HEIGHT_ESTIMATED', id: b.id, what: `${b.id}${named(b)} (${footprint(b)} m2): height ${b.height} m (${b.levels} storeys) is a guess from its size and kind`, fix: { file: ovr, at: `buildings.${b.id}`, fields: { levels: 'storeys above ground, counted from a photo (a number from 0.5 to 80)', source: 'the photo or page it was counted from' } } });
  return T;
}

// The checks behind `campus.mjs check <id>`: -> { ok, checks: [{ ok, level, text }], coverage, todo }
// level 'fail' sets the exit code; 'warn' is something to look at. Reads only; changes nothing.
export async function check(id) {
  const pack = loadPack(id), { config } = pack, ref = campusRef(config);
  let preset; try { preset = readJSON(pack.file('style.json'))?.detail?.preset; } catch {}
  const checks = []; const add = (ok, text, level = 'fail') => checks.push({ ok: !!ok, level, text });
  const none = (extra = []) => ({ ok: false, checks, coverage: null, todo: extra });
  const file = pack.file('campus.json');
  const bad = (await validate(id)).errors.filter(e => e.level === 'error');
  add(!bad.length, bad.length ? `config.json, style.json and overrides.json: ${bad.length} format error(s) (node tools/campus.mjs validate ${id})` : 'config.json, style.json and overrides.json follow their formats');
  if (!fs.existsSync(file)) { add(false, `${pack.rel('campus.json')} exists`); return none([{ code: 'NOT_BUILT', id: null, what: 'campus.json is missing', fix: { run: `node tools/campus.mjs build ${id}` } }]); }
  let out; try { out = readJSON(file); } catch (e) { add(false, `${pack.rel('campus.json')} is valid JSON (${e.message})`); return none([{ code: 'NOT_BUILT', id: null, what: 'campus.json is not valid JSON', fix: { run: `node tools/campus.mjs build ${id}` } }]); }
  const cov = coverage(out), problems = sanity(out), todo = todoList(id, out, config, preset, cov, problems, bad);
  const count = (code) => todo.filter(t => t.code === code).length;

  add(out.meta?.[ref.type === 'relation' ? 'osmRelation' : 'osmWay'] === ref.id, `built from the ${ref.type} in config.json (${ref.id})`);
  add(out.boundary.length > 0 && cov.campus.areaHa >= 1, `campus outline: ${out.boundary.length} ring(s), ${cov.campus.areaHa} ha`);
  add(!problems.length, problems.length ? `geometry and numbers: ${problems.length} problem(s)` : 'geometry and numbers: no NaN, simple CCW footprints (holes CW), every height set, ids unique');
  add(cov.buildings.total > 0, `buildings: ${cov.buildings.total}`);
  add(cov.roads.count > 0, `roads on campus: ${cov.roads.count} (${cov.roads.km} km)`);
  if (config.hero) add(!count('HERO_UNKNOWN'), `config.hero ${config.hero} is a building`);
  else add(false, 'config.hero is set', 'warn');
  add(preset && !count('DETAIL_HEAVY'), preset ? `style.json detail.preset "${preset}" (size suggests "${cov.detail}")` : `style.json detail.preset is set (size suggests "${cov.detail}")`, 'warn');
  const kb = Math.round(fs.statSync(file).size / 1024);
  add(kb <= SIZE_BUDGET_KB, `campus.json is ${kb} KB (budget ${SIZE_BUDGET_KB} KB)`, 'warn');
  const built = fs.statSync(file).mtimeMs;
  const newer = ['overrides.json', 'data.mjs', 'raw/osm_campus.json', 'raw/osm_context.json', 'raw/overture_bld.geojson'].filter(f => fs.existsSync(pack.file(f)) && fs.statSync(pack.file(f)).mtimeMs > built + 1000);
  add(!newer.length, newer.length ? `campus.json is older than ${newer.join(', ')}` : 'campus.json is newer than its sources', 'warn');
  if (newer.length) todo.unshift({ code: 'STALE', id: null, what: `campus.json is older than ${newer.join(', ')}`, fix: { run: `node tools/campus.mjs build ${id}` } });
  const overture = fs.existsSync(pack.file('raw/overture_bld.geojson'));
  add(overture, 'Overture footprints fetched (fills buildings missing in OSM)', 'warn');
  if (!overture) todo.push({ code: 'NO_OVERTURE', id: null, what: 'raw/overture_bld.geojson is missing: buildings OSM does not have stay missing', fix: { run: `pip install overturemaps && node tools/campus.mjs fetch ${id} --only overture && node tools/campus.mjs build ${id}` } });
  add(!count('KIND_UNKNOWN') && !count('USE_UNKNOWN'), `${count('KIND_UNKNOWN') + count('USE_UNKNOWN')} named building(s) of unknown kind or use`, 'warn');
  add(!count('NAME_MISSING'), `${count('NAME_MISSING')} unnamed building(s) of ${BIG_UNNAMED} m2 or more`, 'warn');
  add(!count('HEIGHT_ESTIMATED'), `${count('HEIGHT_ESTIMATED')} building(s) of ${BIG_ESTIMATED} m2 or more with a guessed height`, 'warn');
  cov.size = { buildings: cov.buildings.total, areaHa: cov.campus.areaHa, roads: cov.roads.count, trees: cov.trees, campusJsonKB: kb, detail: cov.detail };
  return { ok: checks.every(c => c.ok || c.level !== 'fail'), checks, coverage: cov, todo };
}

export function printCheck(id, res, { all = false } = {}) {
  for (const c of res.checks) console.log(`  ${c.ok ? 'pass' : c.level === 'fail' ? 'FAIL' : 'warn'}  ${c.text}`);
  const c = res.coverage;
  if (c) {
    const kv = (o) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
    console.log(`coverage of campuses/${id}/campus.json`);
    console.log(`  size        ${c.size.buildings} buildings, ${c.size.areaHa} ha (${c.campus.widthM} x ${c.campus.heightM} m), ${c.size.roads} roads, ${c.size.trees} mapped trees, ${c.size.campusJsonKB} KB: detail "${c.size.detail}"`);
    console.log(`  buildings   ${c.buildings.total} (${kv(c.buildings.bySource)}), ${c.buildings.footprintHa} ha of footprints, tallest ${c.buildings.tallest} m`);
    console.log(`    kind      ${kv(c.buildings.byKind)}`);
    console.log(`    use       ${kv(c.buildings.byUse)}`);
    console.log(`  names       ${c.names.named} named, ${c.names.unnamed} unnamed and not part of another (${c.names.unnamedPct}%), ${c.names.unnamedBig} of them ${BIG_UNNAMED} m2 or more`);
    console.log(`  heights     ${c.heights.measured} from tags, Overture or overrides, ${c.heights.estimated} estimated (${c.heights.estimatedPct}%): ${kv(c.heights.bySource)}`);
    console.log(`  use         ${c.use.unknown} with use "other" (${c.use.unknownPct}%), ${c.use.unknownNamed} of them named; kind "other" ${c.use.unknownKind}`);
    console.log(`  roads       ${c.roads.count} (${c.roads.km} km, ${c.roads.named} named), ${c.roads.context} outside the campus`);
    console.log(`  areas       ${kv(c.areas) || 'none'}`);
    console.log(`  trees ${c.trees}, pois ${c.pois.total} (gates ${c.pois.gates} + ${c.pois.minorGates} minor), labels ${c.labels.total} (${kv(c.labels.byPriority)})`);
  }
  if (res.todo.length) {
    console.log(`to do (${res.todo.length}; --json has every item with its exact fix)`);
    const seen = {};
    for (const t of res.todo) {
      seen[t.code] = (seen[t.code] || 0) + 1; if (!all && seen[t.code] > 5) continue;
      const f = t.fix, fix = f.run ? f.run : f.value !== undefined ? `${f.file}: "${f.at}": ${JSON.stringify(f.value)}` : `${f.file}: ${f.at} { ${Object.entries(f.fields).map(([k, v]) => `"${k}": <${v}>`).join(', ')} }`;
      console.log(`  ${t.code}  ${t.what}\n      fix: ${fix}`);
    }
    for (const [code, n] of Object.entries(seen)) if (!all && n > 5) console.log(`  ${code}: ${n - 5} more (--all shows them)`);
  }
  const fails = res.checks.filter(x => !x.ok && x.level === 'fail').length, warns = res.checks.filter(x => !x.ok && x.level !== 'fail').length;
  console.log(res.ok ? `check ${id}: ok${warns ? ` (${warns} to look at)` : ''}` : `check ${id}: ${fails} FAILED`);
}
