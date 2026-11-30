// The strict formats of a pack's config.json and overrides.json (written down in PACKS.md), and
// `campus.mjs validate <id>`: every error says the file, the field path, what was expected and
// what was found, so it can be fixed without reading code.
import fs from 'node:fs';
import { packDir, ID_RE, readJSON } from './pack.mjs';
// the look's menus come from the engine itself, so the validator and the renderer never disagree
import { SPECIES } from '../../src/world3d/nature/species.js';
import { DETAIL_PRESETS, TIER_NAMES } from '../../src/world3d/tier.js';

export const KINDS = ['academic', 'residential', 'hall', 'amenity', 'admin', 'utility', 'other'];
export const USES = ['academic', 'office', 'hall', 'hostel', 'housing', 'food', 'amenity', 'bank', 'guest', 'club', 'sports', 'other'];
export const DETAILS = ['performance', 'balanced', 'quality'];
const HEIGHT_SOURCES = ['osm-height', 'osm-levels', 'overture', 'estimate', 'override'];

// ---------- a very small schema language ----------
// A type is a function (value) -> null when fine, or a string saying what was expected.
const got = (v) => (v === null ? 'null' : Array.isArray(v) ? `array (${v.length})` : typeof v === 'object' ? 'object' : JSON.stringify(v));
const T = {
  string: (v) => (typeof v === 'string' && v.trim() ? null : 'a non-empty string'),
  bool: (v) => (typeof v === 'boolean' ? null : 'true or false'),
  int: (v) => (Number.isInteger(v) && v > 0 ? null : 'a whole number above 0'),
  number: (min, max) => (v) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? null : `a number from ${min} to ${max}`),
  oneOf: (list) => (v) => (list.includes(v) ? null : `one of ${list.map(x => JSON.stringify(x)).join(', ')}`),
  match: (re, what) => (v) => (typeof v === 'string' && re.test(v) ? null : what),
  strings: (v) => (Array.isArray(v) && v.every(s => typeof s === 'string' && s.trim()) ? null : 'a list of non-empty strings'),
  point: (v) => (Array.isArray(v) && v.length === 2 && v.every(n => typeof n === 'number' && Number.isFinite(n)) ? null : '[x, y] in metres from the campus centre (two numbers)'),
  stringMap: (v) => (v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every(s => typeof s === 'string') ? null : 'an object of strings'),
  orNull: (t) => (v) => (v === null ? null : t(v)),
};
const ID = T.match(/^[wrox]\w+$/, 'a building id like "w123", "r456", "o1a2b3c4d5" or "x_name" (added by hand)');
const IDS = (v) => (Array.isArray(v) && v.length && v.every(x => !ID(x)) ? null : 'a list of building ids like ["w123"]');

// fields: { name: [type, required?] }. Keys starting with "_" are comments and never checked.
function checkObject(errors, file, path, v, fields, extra = []) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) { errors.push({ level: 'error', code: 'TYPE', file, path, expected: 'an object', got: got(v) }); return; }
  for (const [k, [type, required]] of Object.entries(fields)) {
    if (v[k] === undefined) { if (required) errors.push({ level: 'error', code: 'MISSING', file, path: `${path}.${k}`, expected: type(undefined), got: 'nothing' }); continue; }
    const e = type(v[k]); if (e) errors.push({ level: 'error', code: 'VALUE', file, path: `${path}.${k}`, expected: e, got: got(v[k]) });
  }
  for (const k of Object.keys(v)) if (!(k in fields) && k[0] !== '_' && !extra.includes(k)) errors.push({ level: 'warn', code: 'UNKNOWN_FIELD', file, path: `${path}.${k}`, expected: `one of ${Object.keys(fields).join(', ')}`, got: 'a field the build does not know (kept as it is)' });
}
function checkList(errors, file, path, v, each) {
  if (!Array.isArray(v)) { errors.push({ level: 'error', code: 'TYPE', file, path, expected: 'a list', got: got(v) }); return; }
  v.forEach((x, i) => each(x, `${path}[${i}]`));
}

// ---------- config.json ----------
const CONFIG = {
  id: [T.match(ID_RE, 'the folder name: lowercase letters, digits, dashes'), true],
  name: [T.string, true],
  short: [T.string], city: [T.string],
  country: [T.match(/^[A-Z]{2}$/, 'a two-letter country code like "IN" or "US"')],
  osm: [(v) => (v && typeof v === 'object' && !Array.isArray(v) ? null : 'an object with "relation" or "way"'), true],
  center: [(v) => (v && !T.number(-90, 90)(v.lat) && !T.number(-180, 180)(v.lon) ? null : '{ "lat": number, "lon": number }')],
  climate: [T.string], hero: [ID], dropFromNames: [T.strings], links: [T.stringMap],
};
const OSM = { relation: [T.int], way: [T.int], keepTags: [T.strings], styleTags: [T.bool] };

export function validateConfig(id, config, errors = []) {
  const file = `campuses/${id}/config.json`;
  // other parts of the engine (UI text, look) keep fields here too: those are not this tool's to judge
  checkObject(errors, file, 'config', config, CONFIG, Object.keys(config || {}));
  if (config && typeof config === 'object') {
    if (typeof config.id === 'string' && config.id !== id) errors.push({ level: 'error', code: 'VALUE', file, path: 'config.id', expected: JSON.stringify(id) + ' (the folder name)', got: got(config.id) });
    if (config.osm && typeof config.osm === 'object') {
      checkObject(errors, file, 'config.osm', config.osm, OSM);
      if ((config.osm.relation == null) === (config.osm.way == null)) errors.push({ level: 'error', code: 'VALUE', file, path: 'config.osm', expected: 'exactly one of "relation" and "way"', got: got(config.osm) });
    }
  }
  return errors;
}

// ---------- overrides.json ----------
const BUILDING = {
  name: [T.string], short: [T.string], label: [T.string], kind: [T.oneOf(KINDS)], use: [T.oneOf(USES)], division: [T.string],
  levels: [T.number(0.5, 80)], height: [T.number(1, 330)], heightSource: [T.oneOf(HEIGHT_SOURCES)], roof: [T.string],
  depts: [T.strings], places: [T.strings], aliases: [T.strings], addDepts: [T.strings], addPlaces: [T.strings], addAliases: [T.strings],
  tags: [T.stringMap], partOf: [ID], construction: [T.bool], note: [T.string], source: [T.string],
};
const RING = (v) => (Array.isArray(v) && v.length >= 3 && v.every(p => !T.point(p)) ? null : 'a list of at least 3 [x, y] corners in metres, in order around the outline');
const ADD = { ...BUILDING, id: [T.match(/^x\w+$/, 'an id of your own starting with "x", like "x_ublock"'), true], footprint: [RING, true] };
const MERGE = { into: [ID, true], ids: [IDS, true], why: [T.string] };
const ANNEX = { parent: [ID, true], ids: [IDS, true], kind: [T.oneOf(KINDS)], why: [T.string] };
const GATE = { id: [T.string, true], name: [T.orNull(T.string)], at: [T.point], priority: [T.oneOf([1, 2, 3])], aliases: [T.strings], closed: [T.bool], minor: [T.bool], access: [T.string], note: [T.string] };
const POI = { id: [T.string, true], kind: [T.string, true], at: [T.point, true], name: [T.orNull(T.string)], aliases: [T.strings], approx: [T.bool], building: [ID], note: [T.string], source: [T.string] };
const POI_PATCH = { name: [T.string], kind: [T.string], aliases: [T.strings], note: [T.string], remove: [T.bool], source: [T.string] };
const LABEL = { text: [T.string, true], at: [T.point, true], kind: [T.oneOf(['building', 'area', 'road'])], priority: [T.oneOf([1, 2, 3])], id: [T.string], short: [T.string], angle: [T.number(-1.6, 1.6)], areaKind: [T.string], outside: [T.bool] };
const SECTIONS = ['buildings', 'add', 'merge', 'annex', 'remove', 'gates', 'pois', 'poiPatches', 'labels'];

// extra: field names this campus adds to its entries (data.mjs `overrideFields`, e.g. a map number)
export function validateOverrides(id, ovr, errors = [], extra = []) {
  const file = `campuses/${id}/overrides.json`;
  if (!ovr || typeof ovr !== 'object' || Array.isArray(ovr)) { errors.push({ level: 'error', code: 'TYPE', file, path: 'overrides', expected: `an object with any of ${SECTIONS.join(', ')}`, got: got(ovr) }); return errors; }
  for (const k of Object.keys(ovr)) if (!SECTIONS.includes(k) && k[0] !== '_') errors.push({ level: 'error', code: 'UNKNOWN_SECTION', file, path: `overrides.${k}`, expected: `one of ${SECTIONS.join(', ')} (or a note starting with "_")`, got: got(ovr[k]) });
  const obj = (k, each) => { if (ovr[k] === undefined) return; if (!ovr[k] || typeof ovr[k] !== 'object' || Array.isArray(ovr[k])) { errors.push({ level: 'error', code: 'TYPE', file, path: `overrides.${k}`, expected: 'an object keyed by id', got: got(ovr[k]) }); return; } for (const [key, v] of Object.entries(ovr[k])) each(key, v, `overrides.${k}.${key}`); };
  const list = (k, each) => { if (ovr[k] !== undefined) checkList(errors, file, `overrides.${k}`, ovr[k], each); };
  obj('buildings', (key, v, path) => { const e = ID(key); if (e) errors.push({ level: 'error', code: 'VALUE', file, path, expected: e, got: JSON.stringify(key) }); checkObject(errors, file, path, v, BUILDING, extra); });
  list('add', (v, path) => checkObject(errors, file, path, v, ADD, extra));
  list('merge', (v, path) => checkObject(errors, file, path, v, MERGE, extra));
  list('annex', (v, path) => checkObject(errors, file, path, v, ANNEX, extra));
  list('remove', (v, path) => { const e = ID(v); if (e) errors.push({ level: 'error', code: 'VALUE', file, path, expected: e, got: got(v) }); });
  list('gates', (v, path) => checkObject(errors, file, path, v, GATE, extra));
  list('pois', (v, path) => checkObject(errors, file, path, v, POI, extra));
  obj('poiPatches', (key, v, path) => checkObject(errors, file, path, v, POI_PATCH, extra));
  list('labels', (v, path) => checkObject(errors, file, path, v, LABEL, extra));
  return errors;
}

// Ids an override names must exist in the fetched data (a typo otherwise does nothing, silently).
function knownIds(dir) {
  const ids = new Set(), nodes = new Set();
  const osm = `${dir}/raw/osm_campus.json`; if (!fs.existsSync(osm)) return null;
  for (const e of readJSON(osm).elements) { if (e.type === 'node') nodes.add(`n${e.id}`); else ids.add(`${e.type[0]}${e.id}`); }
  const ov = `${dir}/raw/overture_bld.geojson`;
  if (fs.existsSync(ov)) for (const f of readJSON(ov).features) ids.add('o' + String(f.id).replace(/-/g, '').slice(0, 10));
  return { ids, nodes };
}
function checkIds(id, dir, ovr, errors) {
  const known = knownIds(dir); if (!known || !ovr || typeof ovr !== 'object') return;
  const file = `campuses/${id}/overrides.json`;
  if (Array.isArray(ovr.add)) for (const a of ovr.add) if (a && typeof a.id === 'string') known.ids.add(a.id);
  const has = (x) => typeof x === 'string' && (known.ids.has(x) || known.ids.has(x.replace(/_\d+$/, '')));
  const miss = (x, path) => { if (typeof x === 'string' && !ID(x) && !has(x)) errors.push({ level: 'error', code: 'UNKNOWN_ID', file, path, expected: 'the id of a building in raw/ (see: build <id> --list --all)', got: JSON.stringify(x) }); };
  const arr = (v) => (Array.isArray(v) ? v : []);
  if (ovr.buildings && typeof ovr.buildings === 'object') for (const k of Object.keys(ovr.buildings)) miss(k, `overrides.buildings.${k}`);
  arr(ovr.merge).forEach((m, i) => { miss(m?.into, `overrides.merge[${i}].into`); arr(m?.ids).forEach((x, j) => miss(x, `overrides.merge[${i}].ids[${j}]`)); });
  arr(ovr.annex).forEach((a, i) => { miss(a?.parent, `overrides.annex[${i}].parent`); arr(a?.ids).forEach((x, j) => miss(x, `overrides.annex[${i}].ids[${j}]`)); });
  arr(ovr.remove).forEach((x, i) => miss(x, `overrides.remove[${i}]`));
  arr(ovr.gates).forEach((g, i) => { if (g && typeof g.id === 'string' && !g.at && !known.nodes.has(g.id)) errors.push({ level: 'error', code: 'UNKNOWN_ID', file, path: `overrides.gates[${i}]`, expected: 'the id of an OSM node in raw/ ("n123"), or an "at": [x, y]', got: JSON.stringify(g.id) }); });
}


// ---------- style.json (PACKS.md, style.json table) ----------
// Closed menus are checked strictly; free-form keys (palette, icons, landmark code, shuttles...) only
// for their shape. Ids must be places in campus.json, when it is built.
const GENS = ['heritage', 'midcentury', 'modern'], FACADES = ['house', 'heritage', 'band', 'punched', 'hostel', 'glass', 'flats'];
const MATERIALS = ['plaster', 'stone', 'brick', 'rough'], FASCIAS = ['sage', 'teal', 'brick', 'white'];
const COLOUR = T.match(/^#[0-9a-fA-F]{6}$/, 'a colour like "#c8a27a"');
const OBJ = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? null : 'an object');
const speciesOf = (style) => [...Object.keys(SPECIES), ...Object.keys(style?.trees?.species || {})];
const isSpecies = (names) => (v) => (typeof v === 'string' && (names.includes(v) || names.includes(v.replace(/Avenue$/, ''))) ? null : `a species name (PACKS.md "species"), e.g. "oak", "jacaranda", "fanPalm"`);
const MIX = (names) => (v) => (Array.isArray(v) && v.length && v.every(p => Array.isArray(p) && p.length === 2 && !isSpecies(names)(p[0]) && typeof p[1] === 'number' && p[1] > 0) ? null : '[[species, weight above 0], ...] with species from the menu');
const MIXES = ['mapped', 'avenue', 'open', 'wood', 'garden', 'ctxWood', 'ctxPark'];
const TIER_KEYS = { shadows: [T.oneOf(['none', 'static', 'follow'])], clouds: [T.oneOf(['still', 'drift'])], outline: [T.bool], cloudShade: [T.bool], msaa: [T.oneOf([0, 2, 4])], shadowMap: [T.oneOf([1024, 2048, 4096])], dpr: [T.number(0.75, 2)], dprMin: [T.number(0.5, 1)], life: [T.number(0, 1)], trees: [T.number(0.2, 1)] };
const BYID = { gen: [T.oneOf(GENS), true], facade: [T.oneOf(FACADES)], material: [T.oneOf(MATERIALS)], wall: [(v) => (typeof v === 'number' ? T.oneOf([0, 1, 2, 3, 4])(v) : COLOUR(v))], accent: [COLOUR], fascia: [T.oneOf(FASCIAS)], panels: [T.bool], split: [T.bool], roofColour: [COLOUR], why: [T.string] };

export function validateStyle(id, style, places, errors = []) {
  const file = `campuses/${id}/style.json`, names = speciesOf(style);
  const known = (path, x) => { if (places && typeof x === 'string' && !places.has(x)) errors.push({ level: 'error', code: 'UNKNOWN_ID', file, path, expected: 'an id in campus.json (node tools/campus.mjs build <id> --list shows the buildings)', got: JSON.stringify(x) }); };
  const ids = (path, v) => { if (v === undefined) return; const e = IDS(v); if (e) errors.push({ level: 'error', code: 'VALUE', file, path, expected: e, got: got(v) }); else v.forEach((x, i) => known(`${path}[${i}]`, x)); };
  checkObject(errors, file, 'style', style, { palette: [OBJ], trees: [OBJ], buildings: [OBJ], landmarks: [OBJ], labels: [OBJ], camera: [OBJ], shuttles: [OBJ], props: [OBJ], detail: [OBJ] });
  const s = style || {};
  if (s.detail && typeof s.detail === 'object') {
    checkObject(errors, file, 'style.detail', s.detail, { preset: [T.oneOf(Object.keys(DETAIL_PRESETS))], start: [T.oneOf(TIER_NAMES)], max: [T.oneOf(TIER_NAMES)], tiers: [OBJ] });
    if (s.detail.tiers && typeof s.detail.tiers === 'object') checkObject(errors, file, 'style.detail.tiers', s.detail.tiers, Object.fromEntries(TIER_NAMES.map(t => [t, [OBJ]])));
    for (const t of TIER_NAMES) if (s.detail.tiers?.[t] && typeof s.detail.tiers[t] === 'object') checkObject(errors, file, `style.detail.tiers.${t}`, s.detail.tiers[t], TIER_KEYS);
  }
  const tr = s.trees;
  if (tr && typeof tr === 'object') {
    const dens = (v) => (OBJ(v) || Object.entries(v).some(([k, n]) => !['open', 'wood', 'garden'].includes(k) || T.number(0, 1)(n)) ? '{ open, wood, garden }, each a number from 0 to 1' : null);
    checkObject(errors, file, 'style.trees', tr, { mix: [OBJ], rowTall: [(v) => (Array.isArray(v) && v.length === 2 && v.every(x => !isSpecies(names)(x)) ? null : '[species, species]')], rowSlim: [isSpecies(names)], avenues: [(v) => (Array.isArray(v) && v.every(p => Array.isArray(p) && p.length === 2 && typeof p[0] === 'string' && !isSpecies(names)(p[1])) ? null : '[[road name pattern, species], ...]')], avenueWords: [T.bool], density: [dens], keepClear: [(v) => (Array.isArray(v) ? null : 'a list')], beds: [T.strings], species: [OBJ] });
    if (tr.mix && typeof tr.mix === 'object') checkObject(errors, file, 'style.trees.mix', tr.mix, Object.fromEntries(MIXES.map(k => [k, [MIX(names)]])));
  }
  const bl = s.buildings;
  if (bl && typeof bl === 'object') {
    checkObject(errors, file, 'style.buildings', bl, { byId: [OBJ], palette: [OBJ] });
    for (const [k, v] of Object.entries(bl.byId || {})) { known(`style.buildings.byId.${k}`, k); checkObject(errors, file, `style.buildings.byId.${k}`, v, BYID); }
  }
  if (s.landmarks && typeof s.landmarks === 'object') { checkObject(errors, file, 'style.landmarks', s.landmarks, { module: [T.string], aprons: [IDS] }); ids('style.landmarks.aprons', s.landmarks.aprons); }
  const lb = s.labels;
  if (lb && typeof lb === 'object') {
    checkObject(errors, file, 'style.labels', lb, { landmarks: [IDS], landmarks3d: [IDS], always3d: [IDS], anchors: [OBJ], icons: [OBJ], outerRoads: [T.strings] });
    for (const k of ['landmarks', 'landmarks3d', 'always3d']) ids(`style.labels.${k}`, lb[k]);
  }
  const cam = s.camera;
  if (cam && typeof cam === 'object') {
    checkObject(errors, file, 'style.camera', cam, { fronts: [OBJ], hero: [OBJ], overview: [OBJ], overviewPortrait: [OBJ] });
    for (const [k, v] of Object.entries(cam.fronts || {})) { known(`style.camera.fronts.${k}`, k); const e = T.number(-7, 7)(v); if (e) errors.push({ level: 'error', code: 'VALUE', file, path: `style.camera.fronts.${k}`, expected: 'an angle in radians: 0 = seen from the south, 1.57 = from the east, 3.14 = from the north, -1.57 = from the west', got: got(v) }); }
  }
  return errors;
}

// -> { ok, errors: [{ level: 'error' | 'warn', code, file, path, expected, got }] }
export async function validate(id) {
  const dir = packDir(id), errors = [];
  const read = (name, required) => {
    const f = `${dir}/${name}`, file = `campuses/${id}/${name}`;
    if (!fs.existsSync(f)) { if (required) errors.push({ level: 'error', code: 'NO_FILE', file, path: '', expected: 'the file', got: 'nothing' }); return undefined; }
    try { return readJSON(f); } catch (e) { errors.push({ level: 'error', code: 'JSON', file, path: '', expected: 'valid JSON', got: e.message }); return undefined; }
  };
  const config = read('config.json', true); if (config !== undefined) validateConfig(id, config, errors);
  const style = read('style.json', true);
  if (style !== undefined) {
    let places = null;
    try { const d = readJSON(`${dir}/campus.json`); places = new Set([...d.buildings, ...d.areas, ...d.pois].map(x => x.id)); } catch {}
    validateStyle(id, style, places, errors);
  }
  const ovr = read('overrides.json', false);
  if (ovr !== undefined) {
    let extra = [];
    if (fs.existsSync(`${dir}/data.mjs`)) { const { loadHooks } = await import('./pack.mjs'); extra = (await loadHooks({ file: (n) => `${dir}/${n}` })).overrideFields || []; }
    validateOverrides(id, ovr, errors, extra); checkIds(id, dir, ovr, errors);
  }
  {
    if (typeof config?.hero === 'string' && !ID(config.hero)) { const known = knownIds(dir); if (known && !known.ids.has(config.hero.replace(/_\d+$/, ''))) errors.push({ level: 'error', code: 'UNKNOWN_ID', file: `campuses/${id}/config.json`, path: 'config.hero', expected: 'the id of a building in raw/', got: JSON.stringify(config.hero) }); }
  }
  return { ok: !errors.some(e => e.level === 'error'), errors };
}

export function printValidate(id, res) {
  for (const e of res.errors) console.log(`  ${e.level === 'error' ? 'ERROR' : 'warn '}  ${e.file}${e.path ? `  ${e.path}` : ''}: expected ${e.expected}, got ${e.got}  [${e.code}]`);
  const n = res.errors.filter(e => e.level === 'error').length, w = res.errors.length - n;
  console.log(res.ok ? `validate ${id}: ok${w ? ` (${w} to look at)` : ''}` : `validate ${id}: ${n} error(s)`);
}
