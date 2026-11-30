// Illustrated 2D map of the campus (owner: map2d), drawn from data/campus.json only.
//
//   const map = createMap2D(container, data)
//   map.flyTo(x, y, zoom, { duration })   zoom = px per metre (values above 12 are read as web-map zoom levels)
//   map.highlight(id | null)   outline a building and force its name on
//   map.highlightGroup(ids | null)  a category from the map key: the rest veiled, these outlined
//   map.colourBy('era' | 'use')     buildings in their generation's colours, or by what they are for
//   map.on('select', fn)       fn(id | null) on click / tap: a building, or a place whose pictogram was tapped
//   map.on('move', fn)         fn({ x, y, zoom }) whenever the view changes (every frame of a gesture)
//   map.resize(), map.fit(), map.view() / getView(), map.pin(at | null), map.stats(), map.drawn (Promise)
//
// How it stays fast on phones: the world (ground, roads, trees, buildings) is a display list of
// Path2D chunks (world.js, paint.js) painted on a canvas a little larger than the screen. While a
// finger, the wheel or a flight moves the view, that picture is only moved and scaled with a CSS
// transform (the compositor does it, nothing is repainted), over a low-res picture of the whole
// map that fills any edge it uncovers; when the view rests it is repainted sharp, culled to what
// shows (not at all after a pan that stayed inside the picture's margin). The last far picture
// is kept, so going back out to the whole campus, the costliest picture, is free. Mid-gesture
// repaints happen only when painting is cheap, or now and then when the picture has gone very
// blurry, and never on a CPU canvas (a paint there takes long enough to stall the gesture: the
// backdrop fills in until the view rests); flights are painted when they land. A CPU canvas
// also starts at one canvas pixel per CSS pixel, and goes sharper at rest while paints are quick.
// Names, the selection and whatever other modules draw live in an SVG above it:
// svg.m2d-svg > g (world layer: campus metres, y up; routes draw here) + g (names, screen px).
// map.stats() reports paint times and counts; ?m2d=cpu|gpu picks the canvas, ?q=low the cheap look.
import { palette as P } from '../palette.js';
import { rng, f1, inPoly, polyPath, ringPath, bboxOf, mix, rgba } from './geom.js';
import { paint } from './paint.js';
import { buildWorld } from './world.js';
import { plantTrees } from './trees.js';
import { detectDevice } from '../world3d/tier.js';
import { createLabels, FONT } from './labels.js';

const NS = 'http://www.w3.org/2000/svg';
const LANDMARK_RE = /^(Main Building|JRD Tata Memorial Library|JN Tata Auditorium|Faculty Club|Supercomputer Education and Research Centre|Centenary Visitors House)$/i;
const LANDMARK_IDS = ['w93585381', 'w37931109', 'w103539128', 'w93585376'];     // = claimedIds() of world3d/landmarks.js
const K_MAX = 9;

const el = (name, attrs, parent) => {
  const e = document.createElementNS(NS, name);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const now = () => performance.now();

function injectStyle() {
  if (document.getElementById('m2d-style')) return;
  const ink = P.text || P.outline, paper = P.paper;
  const s = document.createElement('style');
  s.id = 'm2d-style';
  s.textContent = `
.m2d{overflow:hidden;background:${P.groundOutside};touch-action:none;-webkit-user-select:none;user-select:none;cursor:grab;outline:none;-webkit-tap-highlight-color:transparent}
.m2d.m2d-drag{cursor:grabbing}.m2d.m2d-hot{cursor:pointer}
.m2d-back,.m2d-main{position:absolute;left:0;top:0;display:block;transform-origin:0 0;will-change:transform;pointer-events:none}
.m2d-svg{position:absolute;inset:0;width:100%;height:100%;display:block;overflow:hidden}
.m2d-l{font-family:${FONT};fill:${ink};stroke:${paper};stroke-width:3px;paint-order:stroke fill;stroke-linejoin:round;text-anchor:middle;opacity:0;transition:opacity .2s;pointer-events:none;font-size:11.5px;font-weight:600}
.m2d-l.on{opacity:1}
.m2d-l .m2d-ic{stroke:none;paint-order:normal;stroke-linejoin:round;stroke-linecap:butt}
.m2d-l-lm{font-size:13.5px;font-weight:700;letter-spacing:.03em;stroke-width:3.5px}
.m2d-l-hero{font-size:16px;font-weight:700;letter-spacing:.03em;stroke-width:4px}
.m2d-l-gate{font-size:10px;font-weight:700;letter-spacing:.09em;fill:${P.gate || P.roof.admin};stroke-width:3px}
.m2d-l-hood{font-size:11.5px;font-style:italic;font-weight:500;letter-spacing:.2em;fill:${mix(P.outline, P.groundOutside, 0.55)};stroke:${P.groundOutside};stroke-width:2.5px}
.m2d-l-area{font-style:italic;font-weight:500;fill:${mix(P.tree.leaf[2], P.outline, 0.5)}}
.m2d-l-water{font-style:italic;font-weight:500;fill:${mix(P.area.water, P.outline, 0.6)}}
.m2d-l-road{font-size:10px;font-style:italic;font-weight:500;letter-spacing:.06em;fill:${mix(P.boundary, P.outline, 0.5)};stroke-width:2.5px}
.m2d-l-ctx{font-size:10.5px;font-weight:500;letter-spacing:.14em;fill:${mix(P.outline, P.groundOutside, 0.45)};stroke:${P.groundOutside};stroke-width:2.5px}
.m2d-l-poi{font-size:10px;font-weight:500}
.m2d-l-sel{fill:${mix(P.roof.admin, P.outline, 0.35)}}
.m2d-frame{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 0 1px ${rgba(P.outline, 0.12)},inset 0 0 46px 10px ${rgba(paper, 0.75)}}
.m2d-grain{position:absolute;left:-160px;top:-160px;width:calc(100% + 320px);height:calc(100% + 320px);pointer-events:none;opacity:.55;will-change:transform}
.m2d-tools{position:absolute;left:calc(14px + env(safe-area-inset-left,0px));bottom:calc(36px + env(safe-area-inset-bottom,0px));display:flex;align-items:flex-end;gap:10px;pointer-events:none;font-family:${FONT};color:${ink}}
.m2d-compass{width:46px;height:46px;display:block}
.m2d-scale{font-size:10.5px;letter-spacing:.04em;padding-bottom:3px}
.m2d-scale i{display:block;height:5px;margin-top:2px;border:1px solid ${rgba(P.outline, 0.75)};border-radius:1px;background:linear-gradient(90deg,${rgba(P.outline, 0.75)} 50%,${paper} 50%)}
@media (prefers-reduced-motion:reduce){.m2d-l{transition:none}}
`;
  document.head.appendChild(s);
}

function grainURL() {
  const c = document.createElement('canvas'); c.width = c.height = 160;
  const g = c.getContext('2d'), r = rng(7), img = g.createImageData(160, 160);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r(), dark = v < 0.5;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = dark ? 70 : 255;
    img.data[i + 3] = Math.pow(Math.abs(v - 0.5) * 2, 3) * (dark ? 34 : 46);
  }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

function qualityOf() {
  const q = new URLSearchParams(location.search).get('q');
  if (q === 'low' || q === 'high') return q;
  if (window.world?.ctx?.quality === 'low') return 'low';       // the 3D view found this device slow
  const coarse = matchMedia('(pointer: coarse)').matches, short = Math.min(screen.width || 9999, screen.height || 9999) < 820;
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 4) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4);
  return (coarse && short) || weak ? 'low' : 'high';
}

// Where the canvas is drawn. A GPU canvas is the fast path on a real graphics chip; where the
// "GPU" is a software emulation (SwiftShader, llvmpipe: no driver, blocklisted chip, headless
// test browsers) its path filling takes seconds per picture, while Chrome's own CPU painter
// does the same picture in tens of milliseconds. ?m2d=cpu|gpu overrides.
let modeMemo = null;
function rasterMode() {
  if (modeMemo) return modeMemo;
  const q = new URLSearchParams(location.search).get('m2d');
  if (q === 'cpu' || q === 'gpu') return (modeMemo = q);
  // the app's own look at the device (tier.js, cached: no second WebGL context for this)
  let soft = true;
  try { const d = detectDevice(); soft = !d.webgl || !!d.soft; } catch { soft = true; }
  return (modeMemo = soft ? 'cpu' : 'gpu');
}

// building styles (generation, roof, colours) shared with the 3D buildings module
async function loadKit() {
  try {
    const [st, gm] = await Promise.all([import('../world3d/buildings/style.js'), import('../world3d/buildings/geom.js')]);
    if (typeof st.styleOf !== 'function') return null;
    return { styleOf: st.styleOf, wingsOf: st.wingsOf, analyse: st.analyse, toWorld: gm.toWorld };
  } catch (err) {
    console.warn('map2d: building styles unavailable, using plain roofs', err);
    return null;
  }
}

export function createMap2D(container, data) {
  injectStyle();
  const listeners = { select: [], move: [] };
  const emit = (ev, v) => { for (const fn of listeners[ev] || []) { try { fn(v); } catch (e) { console.error(e); } } };
  const quality = qualityOf();

  container.classList.add('m2d');
  container.innerHTML = '';
  if (!container.hasAttribute('tabindex')) container.tabIndex = 0;
  container.setAttribute('role', 'application');
  container.setAttribute('aria-label', 'Illustrated map of the campus');

  // GPU or CPU canvas (see rasterMode())
  const cpu = rasterMode() === 'cpu';
  const canvas = (cls) => { const c = document.createElement('canvas'); c.className = cls; c.setAttribute('aria-hidden', 'true'); return c; };
  const back = canvas('m2d-back');
  // two pictures of the world: one for far views, one for close ones. The far one is kept, so
  // coming back out to the whole campus (the costliest picture) needs no repaint.
  const slot = (range) => { const c = canvas('m2d-main'); c.style.visibility = 'hidden'; return { range, c, g: c.getContext('2d', { alpha: false, willReadFrequently: cpu }), k: 0, tx: 0, ty: 0, ok: false, cw: 0, ch: 0, dpr: 1 }; };
  const slots = { far: slot('far'), near: slot('near') };
  const svg = el('svg', { class: 'm2d-svg' });
  const gWorld = el('g', null, svg);
  const gOver = el('g', null, svg);                 // screen px from the view's offset: names, then the pin
  const gLabels = el('g', null, gOver);
  const grain = document.createElement('div'); grain.className = 'm2d-grain'; grain.style.backgroundImage = `url(${grainURL()})`;
  const frameEl = document.createElement('div'); frameEl.className = 'm2d-frame';
  const tools = document.createElement('div'); tools.className = 'm2d-tools';
  const ink = P.outline, red = P.roof.admin;
  tools.innerHTML = `<svg class="m2d-compass" viewBox="-24 -24 48 48" aria-label="North is up">
<circle r="21" fill="${rgba(P.paper, 0.9)}" stroke="${rgba(ink, 0.55)}" stroke-width="1"/>
<circle r="17.5" fill="none" stroke="${rgba(ink, 0.25)}" stroke-width=".8" stroke-dasharray="1 3.58"/>
<path d="M0 -15L4 0L0 2.5L-4 0Z" fill="${red}" stroke="${ink}" stroke-width=".7" stroke-linejoin="round"/>
<path d="M0 15L4 0L0 -2.5L-4 0Z" fill="${P.paper}" stroke="${ink}" stroke-width=".7" stroke-linejoin="round"/>
<path d="M-12 0L-3 -2.2L-3 2.2ZM12 0L3 -2.2L3 2.2Z" fill="${rgba(ink, 0.45)}"/>
<text y="-15.5" text-anchor="middle" font-family="${FONT.replace(/'/g, '')}" font-size="7.5" font-weight="700" fill="${ink}" stroke="${P.paper}" stroke-width="2.4" paint-order="stroke">N</text>
</svg><div class="m2d-scale"><span></span><i></i></div>`;
  container.append(back, slots.far.c, slots.near.c, svg, grain, frameEl, tools);
  const scaleText = tools.querySelector('.m2d-scale span'), scaleBar = tools.querySelector('.m2d-scale i');
  const backCtx = back.getContext('2d', { alpha: false, willReadFrequently: cpu });

  // ---------- state ----------
  const bb = data.meta.bbox;
  const view = { k: 0.4, tx: 0, ty: 0 };
  let R = slots.far;                                              // the picture on screen (and the view it was painted at)
  const B = { k: 0, x0: 0, y1: 0, ok: false, pending: false };    // the backdrop: world (x0, y1) at its top-left
  let W = 0, H = 0, M = 96, fitted = false, kFit = 0.4, raf = 0, anim = null, fling = 0, idleT = 0;
  // canvas pixels per CSS px: one value for far views (dense, tiny detail) and one for close ones;
  // each drops by half a step after a paint at that range takes too long
  const dprMax = Math.min(devicePixelRatio || 1, quality === 'low' ? 1.5 : 2), dpr0 = cpu ? 1 : dprMax;
  const dprs = { far: dpr0, near: dpr0 };
  let dpr = dpr0;
  const rangeOf = (k) => (k < 0.9 ? 'far' : 'near');
  let selected = null, hovered = null, landmarkIds = new Set(), scene = null, labels = null, built = false, pendingFly = null;
  let labelK = -1, labelAt = '', labelFullAt = 0, labelsRest = false, scaleK = -1, lastInput = -1e9;
  const perf = { paints: 0, lastMs: 0, maxMs: 0, calls: 0, lastAt: -1e9, backMs: 0, frames: 0, cost: 0, gap: false, build: null, labelMs: 0, frameMs: 0 };
  const byId = new Map(data.buildings.map((b) => [b.id, b]));
  const bboxes = data.buildings.map((b) => bboxOf(b.footprint));

  // selection and hover, in campus metres under the names (strokes stay screen-sized)
  const nss = 'non-scaling-stroke';
  const hoverPath = el('path', { fill: P.paper, 'fill-opacity': 0.22, 'fill-rule': 'evenodd', stroke: P.paper, 'stroke-width': 1.6, 'stroke-linejoin': 'round', 'vector-effect': nss, d: '' }, gWorld);
  const hlGlow = el('path', { fill: 'none', stroke: P.highlight, 'stroke-opacity': 0.45, 'stroke-width': 8, 'stroke-linejoin': 'round', 'vector-effect': nss, d: '' }, gWorld);
  const hlPath = el('path', { fill: P.highlight, 'fill-opacity': 0.15, 'fill-rule': 'evenodd', stroke: P.outline, 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'vector-effect': nss, d: '' }, gWorld);
  // a category from the map key: everything else under a paper veil, its buildings outlined
  const veilPath = el('path', { fill: P.paper, 'fill-opacity': 0.6, 'fill-rule': 'evenodd', d: '' }, gWorld);
  const groupPath = el('path', { fill: 'none', stroke: P.outline, 'stroke-width': 1.7, 'stroke-linejoin': 'round', 'vector-effect': nss, d: '' }, gWorld);
  gWorld.insertBefore(veilPath, hoverPath); gWorld.insertBefore(groupPath, hoverPath);
  let groupIds = null, colourMode = 'era', marks = [];
  const gMarks = el('g', { class: 'm2d-mark' }, gOver);  // the map key's places, under the names
  gOver.insertBefore(gMarks, gLabels);
  let pinEl = null, pinAt = null;

  // ---------- painting ----------
  // scratch: a mid-gesture picture goes in the close-up slot, so the kept far picture is only
  // ever a view the map rested at
  function paintMain(scratch) {
    if (!scene || !W || !H) return;
    const t0 = now();
    const range = rangeOf(view.k), S = scratch ? slots.near : slots[range];
    dpr = dprs[range];
    const cw = W + 2 * M, ch = H + 2 * M, pw = Math.ceil(cw * dpr), ph = Math.ceil(ch * dpr);
    if (S.c.width !== pw || S.c.height !== ph) {
      S.c.width = pw; S.c.height = ph;
      S.c.style.width = pw / dpr + 'px'; S.c.style.height = ph / dpr + 'px';
    }
    const g = S.g, { k, tx, ty } = view, sx = pw / cw;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = P.groundOutside; g.fillRect(0, 0, pw, ph);
    g.setTransform(sx * k, 0, 0, -sx * k, sx * (tx + M), sx * (ty + M));
    const rect = [(-M - tx) / k, -(H + M - ty) / k, (W + M - tx) / k, (M + ty) / k];
    perf.calls = paint(g, scene.layers, k, rect);
    S.k = k; S.tx = tx; S.ty = ty; S.ok = true; S.cw = cw; S.ch = ch; S.dpr = dpr;
    // a CPU canvas paints lazily: pay for it here, where it can be timed, not in the next frame
    if (cpu) g.getImageData(0, 0, 1, 1);
    const ms = now() - t0;
    perf.paints++; perf.lastMs = ms; perf.maxMs = Math.max(perf.maxMs, ms); perf.lastAt = now(); perf.gap = !cpu;
    if (cpu) perf.cost = ms;
    // a slow device paints at a lower resolution from then on (the names stay sharp: they are SVG)
    if (ms > 220 && dprs[range] > 1) dprs[range] = Math.max(1, dprs[range] - 0.5);
    show(S);
  }
  function show(S) {
    if (R !== S) R.c.style.visibility = 'hidden';
    S.c.style.visibility = 'visible'; R = S;            // (also the first time: R starts as the far slot, hidden)
    placeRasters();
  }
  // the whole map at about overview resolution, once, under the main picture
  function paintBack() {
    B.pending = false;
    if (!scene || B.ok) return;
    const t0 = now();
    let x0 = bb[0] - 700, y0 = bb[1] - 700, x1 = bb[2] + 700, y1 = bb[3] + 700;
    for (const r of data.context?.roads || []) for (const p of r.line) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    x0 = Math.max(x0, bb[0] - 2600); x1 = Math.min(x1, bb[2] + 2600); y0 = Math.max(y0, bb[1] - 2600); y1 = Math.min(y1, bb[3] + 2600);
    const k = Math.min(Math.max(kFit, 0.2) * Math.min(dprs.far, 1.5), Math.sqrt((quality === 'low' ? 1.6e6 : 2.4e6) / ((x1 - x0) * (y1 - y0))));
    const pw = Math.ceil((x1 - x0) * k), ph = Math.ceil((y1 - y0) * k);
    back.width = pw; back.height = ph; back.style.width = pw + 'px'; back.style.height = ph + 'px';
    const g = backCtx;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = P.groundOutside; g.fillRect(0, 0, pw, ph);
    g.setTransform(k, 0, 0, -k, -x0 * k, y1 * k);
    paint(g, scene.layers, k, [x0, y0, x1, y1]);
    if (cpu) g.getImageData(0, 0, 1, 1);
    B.k = k; B.x0 = x0; B.y1 = y1; B.ok = true;
    perf.backMs = now() - t0;
    placeRasters();
  }
  const snap = (v) => Math.round(v * R.dpr) / R.dpr;
  function placeRasters() {
    const { k, tx, ty } = view;
    if (R.ok) {
      const s = k / R.k;
      // at its own scale the picture moves by whole canvas pixels, so it stays sharp at rest
      if (s === 1) R.c.style.transform = `translate(${snap(tx - M - R.tx)}px,${snap(ty - M - R.ty)}px)`;
      else R.c.style.transform = `translate(${f1(tx - (M + R.tx) * s)}px,${f1(ty - (M + R.ty) * s)}px) scale(${s.toFixed(5)})`;
    }
    if (B.ok) back.style.transform = `translate(${f1(B.x0 * k + tx)}px,${f1(-B.y1 * k + ty)}px) scale(${(k / B.k).toFixed(5)})`;
  }
  // does picture S cover the whole screen at the current view, at a scale between lo and hi?
  function fits(S, lo, hi) {
    if (!S.ok || S.cw !== W + 2 * M || S.ch !== H + 2 * M) return false;
    const s = view.k / S.k;
    if (s < lo || s > hi) return false;
    const ex = view.tx - (M + S.tx) * s, ey = view.ty - (M + S.ty) * s;
    return ex <= 0.5 && ey <= 0.5 && ex + S.cw * s >= W - 0.5 && ey + S.ch * s >= H - 0.5;
  }
  // is the picture on screen too blurry or too short to cover the screen at the current view?
  const stale = () => !fits(R, 0.77, 1.3);
  // how much of the screen the picture on screen still covers (the rest shows the backdrop)
  function coverage() {
    if (!R.ok) return 0;
    const s = view.k / R.k, ex = view.tx - (M + R.tx) * s, ey = view.ty - (M + R.ty) * s;
    const w = Math.min(W, ex + R.cw * s) - Math.max(0, ex), h = Math.min(H, ey + R.ch * s) - Math.max(0, ey);
    return w > 0 && h > 0 ? (w * h) / (W * H) : 0;
  }
  const moving = () => !!anim || !!fling || now() - lastInput < 150;

  // ---------- one frame: move the pictures, the SVG layers and the names; paint only if cheap ----------
  function frame() {
    raf = 0;
    if (!W || !H || !built) return;
    perf.frames++;
    const { k, tx, ty } = view, t = now();
    placeRasters();
    gWorld.setAttribute('transform', `matrix(${k} 0 0 ${-k} ${f1(tx)} ${f1(ty)})`);
    gOver.setAttribute('transform', `translate(${f1(tx)} ${f1(ty)})`);
    grain.style.transform = `translate3d(${Math.round(((tx % 160) + 160) % 160)}px,${Math.round(((ty % 160) + 160) % 160)}px,0)`;
    if (k !== labelK) {
      if (moving() && t - labelFullAt < 380) labels.follow(k, selected, pinAt);
      else layoutLabels();
      labelK = k; labelsRest = false;
      perf.labelMs = Math.max(perf.labelMs, now() - t);
    }
    if (k !== scaleK) {
      scaleK = k;
      const nice = [5, 10, 20, 50, 100, 200, 500, 1000], m = nice.find((n) => n * k >= 64) || 1000;
      scaleBar.style.width = Math.round(m * k) + 'px';
      scaleText.textContent = m >= 1000 ? m / 1000 + ' km' : m + ' m';
    }
    if (pinEl && pinAt) pinEl.setAttribute('transform', `translate(${f1(pinAt[0] * k)} ${f1(-pinAt[1] * k)})`);
    for (const m of marks) m.el.setAttribute('transform', `translate(${f1(m.x * k)} ${f1(-m.y * k)})`);
    // a GPU canvas is painted after this task: its cost shows as the delay of the next frame
    if (perf.gap) { perf.gap = false; perf.cost = Math.max(perf.lastMs, t - perf.lastAt - 17); }
    // mid-gesture repaints: often when painting is cheap, now and then when the picture has
    // become very blurry or small, never more than about a sixth of the time
    if (stale()) {
      const F = slots[rangeOf(k)];
      if (F !== R && fits(F, 0.77, 1.3)) show(F);
      else if (!anim && !cpu && moving()) {  // a flight is short: it is painted when it lands
        const s = k / R.k, since = t - perf.lastAt, bad = !R.ok || s > 2.2 || s < 0.5 || coverage() < 0.7;
        if ((perf.cost < 12 && since > 60) || (bad && since > Math.max(250, perf.cost * 6))) paintMain(true);
      }
    }
    emit('move', api.view());
    perf.frameMs = Math.max(perf.frameMs, now() - t);
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(frame); };
  const viewKey = () => `${view.k} ${view.tx} ${view.ty}`;
  // the page's own panels and buttons over the map (search, switch, card, controls, the
  // cartouche, this map's scale): names that would sit under them wait, like names cut by the
  // edge. Found by walking the map's sibling elements for visible, clickable boxes; whole-screen
  // layers are looked into, not taken. Read at most every 300 ms.
  let coverAt = -1e9, coverRects = [];
  function covers() {
    if (now() - coverAt < 300) return coverRects;
    coverAt = now(); coverRects = [];
    const host = container.parentElement; if (!host) return coverRects;
    const r0 = container.getBoundingClientRect(), big = W * H * 0.35;
    const take = (r) => { if (r.width && r.height && r.right > r0.left && r.left < r0.right && r.bottom > r0.top && r.top < r0.bottom) coverRects.push([r.left - r0.left, r.top - r0.top, r.right - r0.left, r.bottom - r0.top]); };
    const walk = (e, d) => {
      for (const c of e.children) {
        if (c === container || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(c.tagName) || c.hidden) continue;
        const cs = getComputedStyle(c);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
        const r = c.getBoundingClientRect();
        if (cs.pointerEvents !== 'none' && r.width * r.height < big) take(r);
        else if (d < 3) walk(c, d + 1);
      }
    };
    try { walk(host, 0); take(tools.getBoundingClientRect()); } catch { coverRects = []; }
    return coverRects;
  }
  // full name placement for the current view, kept inside the screen (2 px in from its edge)
  function layoutLabels() {
    const avoid = covers().map((r) => [r[0] - 3 - view.tx, r[1] - 3 - view.ty, r[2] + 3 - view.tx, r[3] + 3 - view.ty]);
    labels.layout(view.k, selected, [2 - view.tx, 2 - view.ty, W - 2 - view.tx, H - 2 - view.ty], pinAt, avoid);
    labelK = view.k; labelAt = viewKey(); labelFullAt = now();
  }
  // the view has come to rest: sharp picture, full name placement
  function poke(delay = 140) { clearTimeout(idleT); idleT = setTimeout(rest, delay); }
  function rest() {
    idleT = 0;
    if (!built || !W || !H) return;
    if (moving()) return poke(80);
    if (raf) { cancelAnimationFrame(raf); frame(); }
    // sharp picture: the one on screen if only moved (not scaled), else the kept far picture if
    // it is at almost this scale, else a new one
    if (!fits(R, 1, 1)) {
      const F = slots[rangeOf(view.k)];
      if (F !== R && fits(F, 0.93, 1.08)) show(F);
      else paintMain();
    }
    if (!labelsRest || labelAt !== viewKey()) { layoutLabels(); labelsRest = true; }
    if (cpu && quickAt(dprs[rangeOf(view.k)])) sharpen();
    if (!B.ok && !B.pending) {
      B.pending = true;
      (window.requestIdleCallback || ((fn) => setTimeout(fn, 250)))(() => paintBack(), { timeout: 1500 });
    }
  }
  const changed = (delay) => { schedule(); poke(delay); };
  // a CPU canvas left at rest, painted half a step sharper a moment later, while the paint at
  // that step would still take under ~180 ms (paint time goes with the pixel count)
  const quickAt = (d) => d < dprMax && perf.lastMs * ((d + 0.5) / d) ** 2 < 180;
  let sharpT = 0;
  function sharpen() {
    clearTimeout(sharpT);
    sharpT = setTimeout(() => {
      const rg = rangeOf(view.k);
      if (moving() || idleT || !built || dprs[rg] >= dprMax) return;
      dprs[rg] = Math.min(dprMax, dprs[rg] + 0.5); paintMain();
      if (quickAt(dprs[rg])) sharpen();
    }, 160);
  }

  // ---------- view ----------
  function clampView() {
    view.k = clamp(view.k, kFit * 0.7, K_MAX);
    const m = 220;
    const cx = clamp((W / 2 - view.tx) / view.k, bb[0] - m, bb[2] + m), cy = clamp(-(H / 2 - view.ty) / view.k, bb[1] - m, bb[3] + m);
    view.tx = W / 2 - cx * view.k; view.ty = H / 2 + cy * view.k;
  }
  function zoomAt(sx, sy, factor) {
    const k2 = clamp(view.k * factor, kFit * 0.7, K_MAX), wx = (sx - view.tx) / view.k, wy = (sy - view.ty) / view.k;
    view.k = k2; view.tx = sx - wx * k2; view.ty = sy - wy * k2;
    clampView();
  }
  function fit() {
    if (!W || !H) return;
    const padX = Math.min(40, W * 0.05), padY = Math.min(48, H * 0.06);
    kFit = Math.min((W - padX * 2) / (bb[2] - bb[0]), (H - padY * 2) / (bb[3] - bb[1]));
    const tall = W / H < 0.6, k0 = tall ? kFit * 1.24 : kFit, cxF = (bb[0] + bb[2]) / 2 + (tall ? 120 : 0);
    stopMotion();
    view.k = k0; view.tx = W / 2 - cxF * k0; view.ty = H / 2 + ((bb[1] + bb[3]) / 2) * k0;
    fitted = true;
    changed(0);
  }
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    const wasHidden = !W || !H;
    if (w === W && h === H && fitted) { if (built && !R.ok) { schedule(); poke(0); } return; }
    const c = fitted ? api.view() : null;
    W = w; H = h;
    M = Math.round(clamp(Math.max(W, H) * 0.12, 64, 160));
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    if (!c) return fit();
    kFit = Math.min((W - 60) / (bb[2] - bb[0]), (H - 80) / (bb[3] - bb[1]));
    view.tx = W / 2 - c.x * view.k; view.ty = H / 2 + c.y * view.k;
    clampView();
    changed(wasHidden ? 0 : 120);
  }
  function stopMotion() {
    if (anim) { cancelAnimationFrame(anim); anim = null; }
    if (fling) { cancelAnimationFrame(fling); fling = 0; }
  }
  function flyTo(x, y, zoom, opts = {}) {
    stopMotion();
    let k1 = zoom == null ? Math.max(view.k, 1.7) : zoom > 12 ? 0.86 * Math.pow(2, zoom - 17) : zoom;
    if (!W || !H || !built) { pendingFly = [x, y, zoom, opts]; return; }
    k1 = clamp(k1, kFit * 0.7, K_MAX);
    const c0 = api.view(), k0 = view.k, t0 = now();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = opts.duration ?? (still ? 0 : 650);
    const step = () => {
      const t = dur ? Math.min(1, (now() - t0) / dur) : 1, e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const k = Math.exp(Math.log(k0) + (Math.log(k1) - Math.log(k0)) * e), cx = c0.x + (x - c0.x) * e, cy = c0.y + (y - c0.y) * e;
      view.k = k; view.tx = W / 2 - cx * k; view.ty = H / 2 + cy * k;
      clampView();
      anim = t < 1 ? requestAnimationFrame(step) : null;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      frame();
      if (!anim) rest();
    };
    anim = requestAnimationFrame(step);
    if (!dur) { cancelAnimationFrame(anim); step(); }
  }
  function startFling(vx, vy) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let last = now();
    const step = () => {
      const t = now(), dt = Math.min(40, t - last); last = t;
      const tx0 = view.tx, ty0 = view.ty;
      view.tx += vx * dt; view.ty += vy * dt;
      clampView();
      if (Math.abs(view.tx - tx0 - vx * dt) > 0.5) vx = 0;          // hit the edge of the map
      if (Math.abs(view.ty - ty0 - vy * dt) > 0.5) vy = 0;
      const d = Math.exp(-dt / 300); vx *= d; vy *= d;
      if (Math.hypot(vx, vy) < 0.03) { fling = 0; schedule(); poke(40); return; }
      fling = requestAnimationFrame(step);
      schedule();
    };
    fling = requestAnimationFrame(step);
  }

  function highlight(id) {
    selected = id && byId.has(id) ? id : null;
    if (!built) return;
    const b = selected && byId.get(selected);
    hlPath.setAttribute('d', b ? polyPath(b.footprint, b.holes) : '');
    hlGlow.setAttribute('d', b ? ringPath(b.footprint) : '');
    if (b && hovered === selected) hoverPath.setAttribute('d', '');
    layoutLabels(); labelsRest = !moving();
  }

  function highlightGroup(ids) {
    groupIds = Array.isArray(ids) && ids.length ? ids.filter((id) => byId.has(id)) : null;
    if (!built) return;
    if (!groupIds) { veilPath.setAttribute('d', ''); groupPath.setAttribute('d', ''); return; }
    const rings = groupIds.map((id) => ringPath(byId.get(id).footprint)).join('');
    const [x0, y0, x1, y1] = [bb[0] - 4000, bb[1] - 4000, bb[2] + 4000, bb[3] + 4000];
    veilPath.setAttribute('d', `M${x0} ${y0}H${x1}V${y1}H${x0}Z` + rings);
    groupPath.setAttribute('d', rings);
  }
  function applyColour() { for (const L of scene?.layers || []) if (L.group === 'use') L.off = colourMode !== 'use'; }
  function colourBy(mode) {
    colourMode = mode === 'use' ? 'use' : 'era';
    if (!scene) return;
    applyColour();
    for (const s of Object.values(slots)) s.ok = false;
    B.ok = false;
    paintMain(); schedule();
  }

  // ---------- picking ----------
  function buildingAt(x, y) {
    for (let i = data.buildings.length - 1; i >= 0; i--) {
      const q = bboxes[i];
      if (x < q[0] || x > q[2] || y < q[1] || y > q[3]) continue;
      const b = data.buildings[i];
      if (inPoly(x, y, b.footprint, b.holes)) return b.id;
    }
    return null;
  }
  function pick(sx, sy, slop) {
    const named = labels.hit(sx - view.tx, sy - view.ty);       // names and pictograms sit on top
    if (named) return named;
    const x = (sx - view.tx) / view.k, y = -(sy - view.ty) / view.k;
    let id = buildingAt(x, y);
    if (slop) for (let a = 0; a < 8 && !id; a++) { const t = (a / 8) * Math.PI * 2; id = buildingAt(x + (Math.cos(t) * slop) / view.k, y + (Math.sin(t) * slop) / view.k); }
    return id;
  }

  // ---------- input ----------
  const pts = new Map();
  const trail = [];                         // recent single-finger positions, for the fling
  let gesture = null, lastTap = null;
  const local = (e) => { const r = container.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  container.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    stopMotion();
    const p = local(e);
    pts.set(e.pointerId, p);
    try { container.setPointerCapture(e.pointerId); } catch {}
    if (pts.size === 1) { gesture = { start: p, moved: 0, t: now(), pinch: false }; trail.length = 0; trail.push([now(), p[0], p[1]]); }
    else if (gesture) { gesture.pinch = true; gesture.d = 0; }
  });
  container.addEventListener('pointermove', (e) => {
    const p = local(e), prev = pts.get(e.pointerId);
    if (!prev) {
      if (e.pointerType === 'mouse' && built && !moving()) {
        const id = pick(p[0], p[1], 0);
        if (id !== hovered) {
          hovered = id; const b = id && byId.get(id);
          hoverPath.setAttribute('d', b && id !== selected ? polyPath(b.footprint, b.holes) : '');
          container.classList.toggle('m2d-hot', !!id);
        }
      }
      return;
    }
    pts.set(e.pointerId, p);
    if (!gesture) return;
    if (pts.size === 1) {
      gesture.moved += Math.abs(p[0] - prev[0]) + Math.abs(p[1] - prev[1]);
      trail.push([now(), p[0], p[1]]); if (trail.length > 8) trail.shift();
      if (gesture.moved > 5) {
        if (!gesture.dragging) { gesture.dragging = true; container.classList.add('m2d-drag'); if (hovered) { hovered = null; hoverPath.setAttribute('d', ''); } }
        view.tx += p[0] - prev[0]; view.ty += p[1] - prev[1]; clampView(); lastInput = now(); changed();
      }
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      if (gesture.d) { view.tx += mx - gesture.mx; view.ty += my - gesture.my; zoomAt(mx, my, d / gesture.d); lastInput = now(); changed(); }
      gesture.d = d; gesture.mx = mx; gesture.my = my;
    }
  });
  const up = (e) => {
    const p = pts.get(e.pointerId); if (!p) return;
    pts.delete(e.pointerId);
    if (pts.size === 1 && gesture) { gesture.d = 0; trail.length = 0; }
    if (pts.size) return;
    container.classList.remove('m2d-drag');
    const g = gesture; gesture = null;
    poke(140);
    if (!g || e.type === 'pointercancel') return;
    // a drag released with speed carries on and slows down
    if (!g.pinch && g.moved > 6 && trail.length > 1) {
      const t1 = now(); let i = trail.length - 1;
      while (i > 0 && t1 - trail[i - 1][0] < 90) i--;
      const a = trail[i], z = trail[trail.length - 1], dt = Math.max(16, z[0] - a[0]);
      if (t1 - z[0] < 60) { const vx = (z[1] - a[1]) / dt, vy = (z[2] - a[2]) / dt; if (Math.hypot(vx, vy) > 0.35) startFling(vx, vy); }
    }
    if (g.pinch || g.moved > 6 || now() - g.t > 600 || !built) return;
    const t = now();
    if (lastTap && t - lastTap.t < 320 && Math.hypot(p[0] - lastTap.p[0], p[1] - lastTap.p[1]) < 30) {
      lastTap = null; const c = api.view(), x = (p[0] - view.tx) / view.k, y = -(p[1] - view.ty) / view.k;
      return flyTo(c.x + (x - c.x) * 0.5, c.y + (y - c.y) * 0.5, view.k * 2, { duration: 280 });
    }
    lastTap = { t, p };
    const id = pick(p[0], p[1], e.pointerType === 'mouse' ? 3 : 10);
    highlight(id);
    hoverPath.setAttribute('d', '');
    emit('select', id);
  };
  container.addEventListener('pointerup', up);
  container.addEventListener('pointercancel', up);
  container.addEventListener('pointerleave', () => { if (hovered && built) { hovered = null; hoverPath.setAttribute('d', ''); container.classList.remove('m2d-hot'); } });
  container.addEventListener('wheel', (e) => {
    e.preventDefault(); stopMotion();
    const p = local(e), dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 300 : 1);
    zoomAt(p[0], p[1], Math.exp(-clamp(dy, -240, 240) * (e.ctrlKey ? 0.012 : 0.0018)));
    lastInput = now();
    changed(200);
  }, { passive: false });
  container.addEventListener('keydown', (e) => {
    const step = 80;
    if (e.key === '+' || e.key === '=') zoomAt(W / 2, H / 2, 1.4);
    else if (e.key === '-' || e.key === '_') zoomAt(W / 2, H / 2, 1 / 1.4);
    else if (e.key === '0') return fit();
    else if (e.key === 'ArrowLeft') view.tx += step; else if (e.key === 'ArrowRight') view.tx -= step;
    else if (e.key === 'ArrowUp') view.ty += step; else if (e.key === 'ArrowDown') view.ty -= step;
    else if (e.key === 'Escape') { highlight(null); emit('select', null); return; }
    else return;
    e.preventDefault(); stopMotion(); clampView(); changed(100);
  });
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => resize()).observe(container);
  // names are placed again when the page's panels change (the loader goes, a card opens or
  // closes): only the map's sibling elements are watched, for shown / hidden / class changes
  const host = container.parentElement;
  if (typeof MutationObserver !== 'undefined' && host) {
    let coverT = 0;
    const key = () => coverRects.map((r) => r.map(Math.round).join(',')).join(';');
    const mo = new MutationObserver(() => {
      clearTimeout(coverT);
      coverT = setTimeout(() => {
        if (!built || !W || !H || container.hidden || !container.offsetWidth) return;
        const before = key(); coverAt = -1e9; covers();
        if (key() !== before && !moving()) { layoutLabels(); labelsRest = true; }
      }, 350);
    });
    const watch = (n) => { if (n !== container && n.nodeType === 1 && !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(n.tagName)) mo.observe(n, { attributes: true, attributeFilter: ['class', 'hidden'], subtree: true, childList: true }); };
    for (const c of host.children) watch(c);
    new MutationObserver((recs) => { for (const r of recs) for (const n of r.addedNodes) watch(n); }).observe(host, { childList: true });
  }

  // ---------- api ----------
  const api = {
    flyTo, highlight, highlightGroup, colourBy, resize, fit,
    // the map key's places: [{ id, at: [x, y], icon: svg }] or null; a round marker on each
    markers(list) {
      gMarks.replaceChildren();
      marks = (list || []).map((q) => {
        const g = el('g', null, gMarks);
        el('circle', { r: 11, fill: P.paper, stroke: P.outline, 'stroke-width': 1.3 }, g);
        const ico = el('g', { transform: 'translate(-8 -8)', color: P.outline }, g);
        ico.innerHTML = q.icon || '';
        g.setAttribute('transform', `translate(${f1(q.at[0] * view.k)} ${f1(-q.at[1] * view.k)})`);
        return { el: g, x: q.at[0], y: q.at[1] };
      });
    },
    get colourMode() { return colourMode; },
    // a lantern-yellow pin for a selection that is not a building (gate, ATM, road, garden)
    pin(at) {
      pinAt = Array.isArray(at) ? at : null;
      if (!pinEl) {
        pinEl = el('g', { style: 'pointer-events:none' }, gOver);
        el('path', { d: 'M0 0C0 0 -11 -13.5 -11 -21a11 11 0 0 1 22 0c0 7.5 -11 21 -11 21z', fill: P.lantern || P.highlight, stroke: P.outline, 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, pinEl);
        el('circle', { cy: -21, r: 3.6, fill: P.paper, stroke: P.outline, 'stroke-width': 1.4 }, pinEl);
      }
      gOver.appendChild(pinEl);
      pinEl.setAttribute('display', pinAt ? 'inline' : 'none');
      if (pinAt) pinEl.setAttribute('transform', `translate(${f1(pinAt[0] * view.k)} ${f1(-pinAt[1] * view.k)})`);
      if (built) layoutLabels();          // the pinned place's name moves under the pin
    },
    on(ev, fn) { (listeners[ev] ||= []).push(fn); return api; },
    getView() { return api.view(); },
    view() { return { x: (W / 2 - view.tx) / view.k, y: -(H / 2 - view.ty) / view.k, zoom: view.k }; },
    // numbers for the perf budget: paints, last / worst paint ms, draw calls, layers, trees, dpr
    stats() {
      let chunks = 0; for (const L of scene?.layers || []) chunks += L.chunks.size;
      return { paints: perf.paints, lastPaintMs: Math.round(perf.lastMs * 10) / 10, paintCostMs: Math.round(perf.cost), maxPaintMs: Math.round(perf.maxMs * 10) / 10, backdropMs: Math.round(perf.backMs), calls: perf.calls,
        layers: scene?.layers.length || 0, chunks, trees: api.treeCount, treesFrom: api.treesFrom, dpr, quality, raster: cpu ? 'cpu' : 'gpu', frames: perf.frames,
        labels: labels ? labels.labels.length : 0, labelsShown: labels ? labels.placed.length : 0, nodes: container.getElementsByTagName('*').length, build: perf.build,
        worstLabelMs: Math.round(perf.labelMs), worstFrameMs: Math.round(perf.frameMs) };
    },
    treeCount: 0, treesFrom: null,
    drawn: null,
    // for dev pages and perf probes: the display list, the views, and a forced repaint
    debug: () => ({ scene, view, R, B, slots, perf, labels, covers: covers(), repaint: () => { paintMain(); return perf.lastMs; }, get ctx() { return R.g; } }),
  };

  const t0 = now();
  api.drawn = (async () => {
    // landmark ids: a few sure names and the ids the 3D landmarks module claims (the Main
    // Building, the library, the auditorium, the pool). Its own list is asked for only when the
    // 3D world is already loaded: importing it from here would fetch all of three.js for a map.
    const ids = new Set(data.buildings.filter((b) => LANDMARK_RE.test(b.name || '') || LANDMARK_IDS.includes(b.id)).map((b) => b.id));
    if (window.world) {
      try {
        const mod = await Promise.race([import('../world3d/landmarks.js'), new Promise((res) => setTimeout(() => res(null), 400))]);
        for (const id of (mod && mod.claimedIds && mod.claimedIds(data)) || []) if (byId.has(id)) ids.add(id);
      } catch { /* the 2D map works without it */ }
    }
    landmarkIds = ids;
    const t1 = now();
    const [kit, planted] = await Promise.all([loadKit(), plantTrees(data, { landmarkIds: ids })]);
    api.treeCount = planted.trees.length; api.treesFrom = planted.from;
    const t2 = now();
    scene = buildWorld(data, { trees: planted.trees, species: planted.species, kit, quality });
    applyColour();
    const t3 = now();
    labels = createLabels({ data, layer: gLabels, byId, landmarkIds });
    labels.build();
    perf.build = { trees: Math.round(t2 - t1), world: Math.round(t3 - t2), labels: Math.round(now() - t3) };
    built = true;
    resize();
    if (W && H) {
      if (pendingFly) { const a = pendingFly; pendingFly = null; flyTo(a[0], a[1], a[2], { ...a[3], duration: 0 }); }
      if (selected) highlight(selected);
      if (groupIds) highlightGroup(groupIds);
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      frame(); rest();
    }
    await new Promise((res) => requestAnimationFrame(() => res()));
    perf.build.ready = Math.round(now() - t0);
  })();
  return api;
}
