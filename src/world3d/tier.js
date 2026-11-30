// Detail tiers (CONTRACT.md "Priority: simple, clean, fast"): which of low / medium / high a
// device starts on, and what each tier draws. Pure and cheap: no three.js, one throwaway WebGL
// context to read the graphics chip's name.
//
//   detectDevice() -> { tier, weak, webgl, gpu, soft, memory, cores, phone, reasons, key }
//     tier     'low' | 'medium' | 'high': where the 3D view starts (scene.js then times ~2 s of
//              frames and steps down while they are slow, and scales the pixel ratio)
//     weak     too weak for the 3D view to be pleasant (no WebGL 2, software WebGL, about 1 GB
//              of memory): the app opens on the 2D map unless the address asks for 3D
//     soft     WebGL is emulated in software, or the browser refused a context for its speed
//     reasons  short notes on what decided it (shown by world.stats().why)
//     key      this device in this browser (the chip's name and the probe's verdict are kept per key)
//   saveSettledTier(tier | null)  scene.js: where the frame-time probe settled (null: forget it)
//   TIERS[tier]  what the scene does on each tier (see the table below)
//   tierRank(t)  0 low, 1 medium, 2 high
//   applyDetail(detail) -> { start, max }   a campus pack's say (style.json `detail`, PACKS.md):
//     a preset, tier caps and per-tier overrides, checked against closed sets and ranges. The
//     viewer still chooses Auto / Low / Medium / High; the pack sets what those mean here.

const BASE = {
  //        pixel ratio cap / floor     shadows: none | static (drawn once) | follow (static over the
  //        whole campus from afar, following the view close in: scene.js fitShadow)
  //        clouds: 'still' = no cloud banks, only the sky's painted clouds; 'drift' = banks drifting
  //        life: share of the campus life out (frame pacing while nothing moves: scene.js)
  //        trees: share of the tier's unranked trees drawn (nature.js; mapped trees and avenues stay)
  low: { dpr: 1, dprMin: 0.75, shadows: 'none', shadowMap: 1024, outline: false, msaa: 0, clouds: 'still', cloudShade: false, life: 0, trees: 1 },
  medium: { dpr: 1.5, dprMin: 0.8, shadows: 'static', shadowMap: 2048, outline: true, msaa: 2, clouds: 'drift', cloudShade: true, life: 0.4, trees: 1 },
  high: { dpr: 2, dprMin: 1, shadows: 'follow', shadowMap: 4096, outline: true, msaa: 4, clouds: 'drift', cloudShade: true, life: 1, trees: 1 },
};
export const TIER_NAMES = ['low', 'medium', 'high'];
export const TIERS = Object.fromEntries(TIER_NAMES.map((t) => [t, { ...BASE[t] }]));
export const tierRank = (t) => Math.max(0, TIER_NAMES.indexOf(t));
export const isTier = (t) => TIER_NAMES.includes(t);
const capAt = (t, max) => TIER_NAMES[Math.min(tierRank(t), tierRank(max))];

// --- the pack's detail block --------------------------------------------------------------------
// What a pack may set per tier, and the values each takes. Anything else is ignored: the block
// is a closed menu, so a script (or a small model) can fill it without breaking a budget.
const FIELDS = {
  shadows: ['none', 'static', 'follow'], clouds: ['still', 'drift'], outline: [true, false], cloudShade: [true, false],
  msaa: [0, 2, 4], shadowMap: [1024, 2048, 4096],
  dpr: [0.75, 2], dprMin: [0.5, 1], life: [0, 1], trees: [0.2, 1],     // [min, max]
};
// balanced: the tiers as they are. performance: each tier a step lighter (for a big campus or
// an audience on old phones). quality: more life and more of the trees on the middle tier.
export const DETAIL_PRESETS = {
  balanced: {},
  performance: {
    low: { trees: 0.7 },
    medium: { shadows: 'none', msaa: 0, dpr: 1.25, life: 0.2, trees: 0.7 },
    high: { shadows: 'static', shadowMap: 2048, msaa: 2, dpr: 1.5, life: 0.6, trees: 0.8 },
  },
  quality: { medium: { msaa: 4, life: 0.7, shadows: 'follow' } },
};
function setFields(T, over) {
  for (const [k, v] of Object.entries(over || {})) {
    const F = FIELDS[k]; if (!F) continue;
    if (typeof F[0] === 'number' && F.length === 2 && typeof v === 'number' && !['msaa', 'shadowMap'].includes(k)) T[k] = Math.min(F[1], Math.max(F[0], v));
    else if (F.includes(v)) T[k] = v;
  }
  if (T.dprMin > T.dpr) T.dprMin = T.dpr;
}
/** Reset TIERS, then lay the pack's preset and its per-tier overrides over them. -> { start, max } (tier caps) */
export function applyDetail(detail) {
  const d = detail && typeof detail === 'object' ? detail : {};
  const preset = DETAIL_PRESETS[d.preset] || DETAIL_PRESETS.balanced;
  for (const t of TIER_NAMES) {
    for (const k of Object.keys(TIERS[t])) delete TIERS[t][k];
    Object.assign(TIERS[t], BASE[t]);
    setFields(TIERS[t], preset[t]);
    setFields(TIERS[t], d.tiers?.[t]);
  }
  const max = isTier(d.max) ? d.max : 'high';
  return { max, start: capAt(isTier(d.start) ? d.start : 'high', max) };
}

// graphics chips, by their WebGL renderer string (MASKED: the browser hides it)
const MASKED = /^\s*$|^(webkit webgl|mozilla|webgl|generic|unknown)\b/i;
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|basic render|mesa offscreen/i;
const LOW_GPU = [
  /mali-?(4\d\d|t[6-8]\d\d|g5\d)\b/i,                          // Mali-400, T6xx-T8xx, G51 / G52 / G57
  /adreno[^0-9]{0,12}(3\d\d|4\d\d|5\d\d|60\d|61\d)\b/i,         // Adreno 3xx-5xx, 605-619
  /powervr|sgx ?\d|videocore|vivante/i,
  /intel.{0,24}\b(u?hd) graphics/i,                             // Intel HD / UHD (not Iris, not Arc)
];
const MID_GPU = [
  /iris/i, /mali-?g(6\d|7\d|[67]\d\d)\b/i, /adreno[^0-9]{0,12}(6[2-9]\d|7\d\d)\b/i, /xclipse|immortalis|tegra/i,
  /radeon\(tm\) graphics|radeon vega|vega \d+ graphics|radeon r[2-7]\b/i,
];

// The graphics chip's name needs a WebGL context, which can take tens of milliseconds (seconds
// where WebGL is emulated), so what it found is kept in this browser and asked for again only
// when the browser, the screen or the machine changes. A context refused for a "major
// performance caveat" (a blocked chip, or WebGL emulated in software) is not retried: the device
// counts as software WebGL (weak), and the 3D view, if asked for, tries its own.
const GL_KEY = 'campus-map.gl.v1';
function deviceKey(nav, short, memory, cores) {
  const long = typeof screen !== 'undefined' ? Math.max(screen.width || 0, screen.height || 0) : 0;
  return [nav.userAgent || '', short, long, memory, cores].join('|');
}
function probeGl(key) {
  try { const s = JSON.parse(localStorage.getItem(GL_KEY) || 'null'); if (s && s.key === key) return { webgl: !!s.webgl, gpu: String(s.gpu || ''), soft: !!s.soft, saved: true }; } catch {}
  let webgl = false, gpu = '', soft = false;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true });
    if (gl) {
      webgl = true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      gpu = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      soft = SOFTWARE.test(gpu);
      try { localStorage.setItem(GL_KEY, JSON.stringify({ key, webgl, gpu, soft })); } catch {}   // (a refusal is not kept: it may pass)
    } else if (typeof WebGL2RenderingContext !== 'undefined') { webgl = true; soft = true; }   // refused: blocked chip or software only
  } catch { webgl = false; }
  return { webgl, gpu, soft, saved: false };
}

let cached = null;
export function detectDevice({ refresh = false } = {}) {
  if (cached && !refresh) return cached;
  const reasons = [];
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  const memory = Number(nav.deviceMemory) || null;              // GB, rounded (Chrome caps it at 8)
  const cores = Number(nav.hardwareConcurrency) || null;
  const mm = (s) => (typeof matchMedia === 'function' ? matchMedia(s).matches : false);
  const short = typeof screen !== 'undefined' ? Math.min(screen.width || 9999, screen.height || 9999) : 9999;
  const phone = mm('(pointer: coarse)') && short < 820;
  const key = deviceKey(nav, short, memory, cores);
  const { webgl, gpu, soft } = probeGl(key);

  let tier = 'high', weak = false;
  if (!webgl) { tier = 'low'; weak = true; reasons.push('no WebGL 2'); }
  else if (soft) { tier = 'low'; weak = true; reasons.push('software WebGL'); }
  else if (LOW_GPU.some((r) => r.test(gpu))) { tier = 'low'; reasons.push('entry-level graphics'); }
  else if (MID_GPU.some((r) => r.test(gpu))) { tier = 'medium'; reasons.push('mid-range graphics'); }
  else if (MASKED.test(gpu) && memory == null) { tier = 'medium'; reasons.push('unknown graphics'); }   // a hidden chip name: not high by default
  if (memory != null) {
    if (memory <= 1) { weak = true; tier = 'low'; reasons.push(`${memory} GB memory`); }
    else if (memory <= 4) { tier = 'low'; reasons.push(`${memory} GB memory`); }
  }
  if (cores != null) {
    if (cores <= 2) { tier = 'low'; reasons.push(`${cores} cores`); }
    else if (cores <= 4 && tier === 'high') { tier = 'medium'; reasons.push(`${cores} cores`); }
  }
  if (phone) {
    // a phone is at most medium, and low unless something says it is a capable one
    const capable = (memory != null && memory >= 6) || /apple gpu/i.test(gpu) || MID_GPU.some((r) => r.test(gpu));
    const t = capable ? capAt(tier, 'medium') : 'low';
    if (t !== tier) reasons.push(capable ? 'phone' : 'phone, no sign of a fast one');
    tier = t;
  }
  if (!reasons.length) reasons.push('capable device');
  // where the frame-time probe settled last time on this device (scene.js saves it): start there
  const settled = savedTier(key);
  if (settled && tierRank(settled) < tierRank(tier)) { tier = settled; reasons.push('slow frames last time'); }
  cached = { tier, weak, webgl, gpu, soft, memory, cores, phone, reasons, key };
  return cached;
}

// The probe's verdict, kept per device (key from detectDevice): a misdetected device that steps
// down once starts on the lower tier next time instead of paying ~6 s of slow frames again.
const TIER_KEY = 'campus-map.settled.v1';
function savedTier(key) {
  try { const s = JSON.parse(localStorage.getItem(TIER_KEY) || 'null'); return s && s.key === key && isTier(s.tier) ? s.tier : null; } catch { return null; }
}
export function saveSettledTier(tier) {
  const key = cached?.key; if (!key) return;
  try { if (isTier(tier)) localStorage.setItem(TIER_KEY, JSON.stringify({ key, tier })); else localStorage.removeItem(TIER_KEY); } catch {}
}
