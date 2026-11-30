// The trees placed in a worker (owner: nature), so neither view's first frame waits for them
// (placeNature is ~0.1 s on a laptop, ~0.4 s on a mid phone). The shell calls startPlacement()
// with the campus data's bytes as soon as it fetches them, and the promise of the campus pack
// (the planting rules read its config and style, so the worker is sent both); buildNature (via
// ctx.naturePlaced) and the 2D map (placementJob()) take the result. It is the canonical forest
// (aprons round apronIds()), the same one placeNature(data) gives. Where a module worker cannot
// run, the promise gives null and the callers place the trees themselves, as before.
import { unpackPlaced } from './place-pack.js';
import { pack } from '../../pack.js';

let job = null;
// bytes: an ArrayBuffer (or a promise of one) that the worker may keep (it is transferred);
// packReady: resolves once loadPack() has filled `pack` (left out: the pack as it is now)
export function startPlacement(bytes, packReady = null) {
  if (job) return job;
  job = new Promise((resolve) => {
    let w = null, timer = 0;
    const done = (v) => { clearTimeout(timer); try { w?.terminate(); } catch {} resolve(v); };
    try { w = new Worker(new URL('./place-worker.js', import.meta.url), { type: 'module' }); }
    catch { resolve(null); return; }
    w.onmessage = (e) => { let v = null; try { if (e.data && !e.data.error) v = unpackPlaced(e.data); } catch {} done(v); };
    w.onerror = (e) => { e?.preventDefault?.(); done(null); };
    Promise.all([bytes, packReady]).then(([b]) => {
      if (!(b instanceof ArrayBuffer)) return done(null);
      timer = setTimeout(() => done(null), 15000);            // a stuck worker never holds a view up for long
      w.postMessage({ bytes: b, pack: { id: pack.id, config: pack.config, style: pack.style } }, [b]);
    }, () => done(null));
  });
  return job;
}
// the running (or finished) placement, or null when none was started
export const placementJob = () => job;
