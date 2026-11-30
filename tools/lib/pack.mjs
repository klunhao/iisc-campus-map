// A campus pack on disk: campuses/<id>/ with its config.json and optional data.mjs build hooks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const ID_RE = /^[a-z0-9][a-z0-9-]*$/;

export function packDir(id) {
  if (!ID_RE.test(id || '')) throw new Error(`campus id "${id}" must be lowercase letters, digits and dashes`);
  return path.join(ROOT, 'campuses', id);
}

// { id, dir, config, file(name) -> absolute path, rel(name) -> path from the repo root (for messages) }
export function loadPack(id) {
  const dir = packDir(id);
  const cfg = path.join(dir, 'config.json');
  if (!fs.existsSync(cfg)) throw new Error(`campuses/${id}/config.json not found: make it with  node tools/campus.mjs new ${id} --relation <osm id>`);
  let config;
  try { config = JSON.parse(fs.readFileSync(cfg, 'utf8')); } catch (e) { throw new Error(`campuses/${id}/config.json is not valid JSON: ${e.message}`); }
  campusRef(config, id);
  return { id, dir, config, file: (name) => path.join(dir, name), rel: (name) => `campuses/${id}/${name}` };
}

// The OSM element that is the campus outline: { type: 'relation' | 'way', id }.
export function campusRef(config, id = config.id) {
  const o = config.osm || {};
  if (Number.isInteger(o.relation)) return { type: 'relation', id: o.relation };
  if (Number.isInteger(o.way)) return { type: 'way', id: o.way };
  throw new Error(`campuses/${id}/config.json needs osm.relation or osm.way (a number)`);
}

// data.mjs (optional): what only this campus knows about its own data. Every export is optional:
//   words      { kind: { <kind>: RegExp }, use: { <use>: RegExp } }  local names per building kind / use
//   shorts     [[RegExp, 'short label'], ...]                        everyday abbreviations
//   overrideFields ['field', ...]                                    extra fields this campus keeps in overrides.json entries
//   use(b)     -> { use, division? } | null                          a building's use from the campus's own sources
//   labels     { always, areaAlways, areaSkip, areaClose, memorial } RegExps on names: label priorities
//   enrich(out, ctx)                                                 last changes before roads and labels
//   summary(out) -> ['line', ...]                                    extra lines for the build report
export async function loadHooks(pack) {
  const f = pack.file('data.mjs');
  return fs.existsSync(f) ? await import(pathToFileURL(f).href) : {};
}

export const readJSON = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
