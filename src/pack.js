// The active campus pack (see PACKS.md): one folder per campus with its config, built data,
// look and optional landmarks. The shell loads it once, before any view is built; modules read
// it at build time through `pack` (never at import time, so a pack can be swapped in tests).
//
//   await loadPack('campuses/iisc/')   -> pack
//   pack.config  config.json                     pack.style  style.json (may be {})
//   pack.url(p)  a path inside the pack, absolute pack.id / pack.base
export const pack = { id: null, base: null, config: {}, style: {}, url: (p) => p };

const getJSON = (u, fallback) => fetch(u).then((r) => {
  if (r.ok) return r.json();
  if (fallback !== undefined && r.status === 404) return fallback;
  throw new Error(`${u}: HTTP ${r.status}`);
});

export async function loadPack(base) {
  const root = new URL(base.endsWith('/') ? base : `${base}/`, location.href).href;
  const [config, style] = await Promise.all([getJSON(`${root}config.json`), getJSON(`${root}style.json`)]);
  Object.assign(pack, { id: config.id, base: root, config, style, url: (p) => new URL(p, root).href });
  return pack;
}

// deep-merge plain objects from `src` into `dst` in place (arrays and values replace)
export function mergeInto(dst, src) {
  for (const [k, v] of Object.entries(src || {})) {
    if (v && typeof v === 'object' && !Array.isArray(v) && dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) mergeInto(dst[k], v);
    else dst[k] = v;
  }
  return dst;
}
