// `new` and `fetch`: make a pack's config.json from an OSM element, and download its raw sources.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { packDir, loadPack, campusRef, readJSON, ROOT } from './pack.mjs';
import { detailFor } from './check.mjs';
import { overpass, campusQuery, contextQuery, elementQuery, placeQuery, findQuery } from './overpass.mjs';

const CONTEXT_FETCH_MARGIN = 1300;   // metres around the campus: a little more than the build keeps
const log = (m) => console.log(m);
const metres = (b) => ({ w: Math.round((b.maxlon - b.minlon) * 111320 * Math.cos((b.minlat + b.maxlat) / 2 * Math.PI / 180)), h: Math.round((b.maxlat - b.minlat) * 110574) });
const center = (b) => ({ lat: +((b.minlat + b.maxlat) / 2).toFixed(6), lon: +((b.minlon + b.maxlon) / 2).toFixed(6) });

// ---------- new --find ----------
// Lists candidates; picking one is the user's call (two campuses of one university look alike here).
export async function find(name) {
  if (name.trim().length < 3) throw new Error('--find needs at least 3 letters');
  log(`searching OpenStreetMap for universities and colleges named like "${name}" …`);
  const els = JSON.parse(await overpass(findQuery(name), { log })).elements.filter(e => e.bounds);
  const rows = els.map(e => ({ e, t: e.tags || {}, m: metres(e.bounds) })).sort((a, b) => b.m.w * b.m.h - a.m.w * a.m.h);
  if (!rows.length) { log('nothing found. Try a shorter part of the name, or look the campus up on openstreetmap.org and pass its id.'); return []; }
  log('biggest first. Pass the one that is your campus outline to:  node tools/campus.mjs new <id> --relation <n>  (or --way <n>)\n');
  for (const { e, t, m } of rows.slice(0, 30)) {
    const c = center(e.bounds), where = [t['addr:city'], t['addr:state'], t['addr:country']].filter(Boolean).join(', ');
    log(`  --${e.type} ${e.id}`.padEnd(24) + `${t.name || '(no name)'}${t.short_name ? ` [${t.short_name}]` : ''}`);
    log(`${' '.repeat(24)}${t.amenity}, ${m.w} x ${m.h} m, centre ${c.lat}, ${c.lon}${where ? `, ${where}` : ''}  https://www.openstreetmap.org/${e.type}/${e.id}`);
  }
  if (rows.length > 30) log(`  … ${rows.length - 30} smaller ones not shown`);
  return rows.map(r => r.e);
}

// ---------- new ----------
const LICENSE = (name) => `# Data licence

The map data of this pack is not under the code's MIT licence.

- \`raw/osm_campus.json\`, \`raw/osm_context.json\` and everything built from them (\`campus.json\`) are © OpenStreetMap contributors, available under the [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See https://www.openstreetmap.org/copyright.
- \`raw/overture_bld.geojson\` (when present) comes from [Overture Maps](https://overturemaps.org/) buildings; its sources and their licences are named in \`campus.json\` under \`meta.attribution\`.
- \`overrides.json\` (when present) holds hand-checked corrections for ${name}. It is part of the same database and shared under the ODbL too.

If you publish \`campus.json\` or a database made from it, keep it under the ODbL and credit "© OpenStreetMap contributors". The map shows that credit on screen; keep it visible.
`;

export async function create(id, ref, { force = false } = {}) {
  const dir = packDir(id), file = path.join(dir, 'config.json');
  if (fs.existsSync(file) && !force) throw new Error(`campuses/${id}/config.json exists already (--force writes a new one)`);
  log(`reading ${ref.type} ${ref.id} from OpenStreetMap …`);
  const e = JSON.parse(await overpass(elementQuery(ref), { log })).elements[0];
  if (!e) throw new Error(`OpenStreetMap has no ${ref.type} ${ref.id}`);
  if (!e.bounds) throw new Error(`${ref.type} ${ref.id} has no extent`);
  const t = e.tags || {}, c = center(e.bounds);
  // town and country: the element's own address tags, else the administrative areas its centre is in
  let city = t['addr:city'] || null, country = t['addr:country'] || null;
  if (!city || !country) {
    try {
      const areas = JSON.parse(await overpass(placeQuery(c.lat, c.lon), { log })).elements.map(a => a.tags || {});
      const level = (n) => areas.find(a => a.admin_level === String(n));
      city ||= level(8)?.['name:en'] || level(8)?.name || null;
      country ||= level(2)?.['ISO3166-1'] || level(2)?.['ISO3166-1:alpha2'] || null;
    } catch (err) { log(`  could not look up the town and country (${err.message}): add "city" and "country" to config.json by hand`); }
  }
  const name = t['name:en'] || t.name || id, short = t.short_name || null;
  const config = { id, name };
  if (short) config.short = short;
  if (city) config.city = city;
  if (country) config.country = country;
  config.osm = { [ref.type]: ref.id };
  config.center = c;
  if (short) config.dropFromNames = [short];
  // how much the engine draws, from the size of the outline (a campus fills about 0.6 of its
  // bounding box); `check` says so when the built numbers ask for less
  const m = metres(e.bounds);
  const detail = detailFor({ areaHa: m.w * m.h * 0.6 / 10000 });
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
  if (!fs.existsSync(path.join(dir, 'style.json'))) fs.writeFileSync(path.join(dir, 'style.json'), JSON.stringify({ detail: { preset: detail } }, null, 2) + '\n');
  if (!fs.existsSync(path.join(dir, 'LICENSE.md'))) fs.writeFileSync(path.join(dir, 'LICENSE.md'), LICENSE(name));
  log(`campuses/${id}/config.json: ${name}${short ? ` [${short}]` : ''}, ${[city, country].filter(Boolean).join(', ') || 'town and country unknown'}, ${m.w} x ${m.h} m, detail "${detail}"`);
  if (!/^(university|college|research_institute|school)$/.test(t.amenity || '') && !t.landuse) log(`  note: ${ref.type} ${ref.id} is tagged ${t.amenity ? `amenity=${t.amenity}` : 'neither amenity nor landuse'}: is it the campus outline?`);
  log(`next:  node tools/campus.mjs fetch ${id}`);
  return config;
}

// ---------- fetch ----------
function saveOverpass(pack, name, text) {
  let data; try { data = JSON.parse(text); } catch { throw new Error(`Overpass sent something that is not JSON for ${name}`); }
  if (!Array.isArray(data.elements)) throw new Error(`Overpass sent no elements for ${name}`);
  fs.mkdirSync(pack.file('raw'), { recursive: true });
  const tmp = pack.file(`raw/.${name}.tmp`); fs.writeFileSync(tmp, text); fs.renameSync(tmp, pack.file(`raw/${name}`));   // as sent: plain Overpass JSON
  log(`  ${pack.rel(`raw/${name}`)}: ${data.elements.length} elements, ${(text.length / 1048576).toFixed(1)} MB, OSM data of ${data.osm3s?.timestamp_osm_base || '?'}`);
  return data;
}

async function fetchCampus(pack, ref) {
  log(`campus: everything inside ${ref.type} ${ref.id} …`);
  const data = saveOverpass(pack, 'osm_campus.json', await overpass(campusQuery(ref), { log }));
  const campus = data.elements.find(e => e.type === ref.type && e.id === ref.id);
  if (!campus) throw new Error(`OpenStreetMap has no ${ref.type} ${ref.id}`);
  if (data.elements.length < 2) throw new Error(`${ref.type} ${ref.id} came back alone: Overpass makes no area for it (a way must be closed and carry a name; a relation must be a multipolygon)`);
  return campus;
}

async function fetchContext(pack, bounds) {
  log('context: streets, water and woods around the campus …');
  saveOverpass(pack, 'osm_context.json', await overpass(contextQuery(bounds, CONTEXT_FETCH_MARGIN), { log }));
}

// Overture building footprints for the campus bbox, with the Overture Maps command line tool
// (https://github.com/OvertureMaps/overturemaps-py), used only when it is already installed: this
// script installs nothing. Optional: the build works without the file, it only fills buildings
// OSM does not have.
function overtureTool() {
  const r = spawnSync('overturemaps', ['--help'], { stdio: 'ignore' });
  return !r.error && r.status === 0 ? ['overturemaps'] : null;
}
function fetchOverture(pack, b) {
  const tool = overtureTool();
  if (!tool) { log(`overture: skipped. The overturemaps tool is not installed (pip install overturemaps, or: uv tool install overturemaps). The build works without it; buildings missing in OSM stay missing. Later: node tools/campus.mjs fetch ${pack.id} --only overture`); return false; }
  log(`overture: building footprints for the campus bbox with ${tool.join(' ')} (reads a few hundred MB of index from the cloud, can take minutes) …`);
  const tmp = pack.file('raw/.overture_bld.geojson.tmp'); fs.rmSync(tmp, { force: true });
  const bbox = [b.minlon, b.minlat, b.maxlon, b.maxlat].map(v => v.toFixed(5)).join(',');
  const r = spawnSync(tool[0], [...tool.slice(1), 'download', `--bbox=${bbox}`, '-f', 'geojson', '--type=building', '-o', tmp], { stdio: ['ignore', 'inherit', 'pipe'], encoding: 'utf8', timeout: 15 * 60 * 1000, cwd: ROOT });
  const err = (r.stderr || '').trim().split('\n').filter(l => !/warn/i.test(l)).slice(-3).join(' | ');
  if (r.error || r.status !== 0 || !fs.existsSync(tmp)) { fs.rmSync(tmp, { force: true }); log(`overture: failed, skipped (${r.error?.message || err || `exit ${r.status}`}). The build works without it.`); return false; }
  let n; try { n = readJSON(tmp).features.length; } catch (e) { fs.rmSync(tmp, { force: true }); log(`overture: the download is not GeoJSON, skipped (${e.message})`); return false; }
  fs.renameSync(tmp, pack.file('raw/overture_bld.geojson'));
  log(`  ${pack.rel('raw/overture_bld.geojson')}: ${n} footprints, ${(fs.statSync(pack.file('raw/overture_bld.geojson')).size / 1048576).toFixed(1)} MB`);
  return true;
}

// only: 'campus' | 'context' | 'overture' | undefined (all, one after the other)
export async function fetchAll(id, { only, overture = true } = {}) {
  const pack = loadPack(id), ref = campusRef(pack.config);
  let campus;
  if (!only || only === 'campus') campus = await fetchCampus(pack, ref);
  else {
    if (!fs.existsSync(pack.file('raw/osm_campus.json'))) throw new Error(`fetch the campus first: node tools/campus.mjs fetch ${id}`);
    campus = readJSON(pack.file('raw/osm_campus.json')).elements.find(e => e.type === ref.type && e.id === ref.id);
  }
  if (!campus?.bounds) throw new Error(`${ref.type} ${ref.id} has no extent in ${pack.rel('raw/osm_campus.json')}`);
  if (!only || only === 'context') await fetchContext(pack, campus.bounds);
  if ((!only && overture) || only === 'overture') fetchOverture(pack, campus.bounds);
  log(`next:  node tools/campus.mjs build ${id}`);
}
