// The campus pack's own landmark module (owner: landmarks), fetched only when the pack says it
// has one: style.json `landmarks.module` (a path inside the pack, PACKS.md). A pack without it
// costs no request and gets the empty module, so every caller can ask without checking.
//
//   await loadLandmarks()  -> the module's default export (or {}): { claims, build, plan, icons }
//   landmarksNow()         -> the same, once loaded ({} before)
//
// No three.js here: the 2D map loads the same module for its plan details and pictograms.
import { pack } from '../../pack.js';

const EMPTY = Object.freeze({});
let job = null, jobFor = null, loaded = EMPTY;

export function loadLandmarks() {
  if (job && jobFor === pack.base) return job;
  jobFor = pack.base; loaded = EMPTY;
  const path = pack.style?.landmarks?.module;
  job = !path ? Promise.resolve(EMPTY) : import(pack.url(path)).then(
    (m) => (loaded = m.default || m),
    (err) => { console.error('the pack\'s landmarks did not load:', err); return EMPTY; });
  return job;
}
export const landmarksNow = () => loaded;
