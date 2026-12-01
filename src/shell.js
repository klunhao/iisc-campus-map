// The map shell: both views (3D world, 2D map), search, the info card, camera, URL state.
// Both views are created lazily and kept alive; selection and camera carry over.
//
//   startCampusMap({ pack = 'campuses/iisc/', dataUrl, plugins = [], feedbackForm }) -> Promise<app>
//   pack: the campus pack folder (PACKS.md): config.json, campus.json (the data, unless dataUrl
//   says otherwise), style.json, photos. feedbackForm: the form behind "Help make this map"
//   (default: the pack's links.feedbackForm; with no form and no repo in the pack, no such panel).
//
// URL: ?view=3d|2d &b=<buildingId> &p=<poi/area/road id> &cam=<x,y,span | preset | name>
//      &q=low|medium|high  force a detail tier (else the Detail choice kept in this browser, else Auto)
//      &only=<module>[,<module>…]  module test: ground plus those (ground|nature|buildings|landmarks|
//      props|life), no UI   &ui=0 (hide UI)   &nowebgl=1 (test the fallback)   &probe=1 (tier probe headless)
// Loading: nothing of the 3D world (three.js and the world modules) loads until the 3D view is
// wanted: at once when the page opens on it, else on the first switch. Street furniture and campus
// life come after the 3D view's first frame (life not at all on the low tier). A device too weak
// for 3D (tier.js) opens on the 2D map.
//
// Plugins add features on top (directions, walk mode and floor plans live in an app repo). A plugin
// is an object; every field is optional:
//   name                    app.plugins[name] is the plugin, so plugins can find each other
//   setup(app)              once the data is in, before the first view; add card actions
//                           (app.ui.onAction) and round buttons (app.ui.addControl) here
//   select(entry) -> true   this tap is the plugin's (e.g. picking a point): the map does nothing
//   afterSelect(entry)      the selection changed
//   beforeView(v)           a view switch is about to happen
//   afterView(v)            a view has been shown (also on the first one)
//   afterSwitch(v)          a view switch has finished (may return a promise)
//   hidesCard() -> true     a panel of the plugin has taken the card's place
//   noGlow() -> true        no selection glow in 3D right now
//   busy() -> true          the plugin owns the screen (walk mode): no picking, keys, labels, camera in URL
//   url(params)             write the plugin's URL parameters (URLSearchParams)
//   escape() -> true        Escape was the plugin's
//   start(query)            after the first view is shown (read the plugin's URL parameters)
//
// app (also window.app): { pack, ui, data, index, state, device, webglOk, only, q, el3d, el2d, elUi, plugins,
//   search(text, n), select(entry | id, { fly }), switchView(v), buildWorld(), camFor(entry), setCam(cam),
//   syncUrl(), refreshGlow(), preloadThree(), settled(el), nextFrame(), coarse(), tier() }
import { createMap2D } from './map2d/map2d.js';
import { palette } from './palette.js';
import { buildIndex, search, nearby, along, makeLocator } from './ui/search.js';
import { createUI } from './ui/ui.js';
import { createPhotos } from './photos.js';
import { pack, loadPack, mergeInto } from './pack.js';
import { topicsFor, feedbackLink } from './feedback.js';
import { createPinPick } from './ui/pinpick.js';
import { campusClock, sunAt, lookAt } from './daylight.js';
import { mapOverlay } from './map2d/overlay.js';
import { detectDevice, isTier, tierRank } from './world3d/tier.js';
import { startPlacement } from './world3d/nature/place-async.js';

export async function startCampusMap({ pack: packBase = 'campuses/iisc/', dataUrl = null, plugins = [], feedbackForm = null } = {}) {
dataUrl ||= new URL('campus.json', new URL(packBase.endsWith('/') ? packBase : `${packBase}/`, location.href)).href;

const timing = (window.__timing = {});
const mark = (k) => { if (!(k in timing)) timing[k] = Math.round(performance.now()); };
const q = new URLSearchParams(location.search);
const only = q.get('only') ? new Set(q.get('only').split(',').map(s => s.trim()).filter(Boolean)) : null;
const on = (m) => !only || only.has(m) || m === 'ground';   // which world modules to build
const el3d = document.getElementById('view3d'), el2d = document.getElementById('view2d'), elUi = document.getElementById('ui');
if (only || q.get('ui') === '0') document.body.classList.add('bare');

// ---- downloads first: the campus data (index.html preloads it), then the trees are placed in a
// worker as soon as its bytes are in (both views need them), and an address that asks for 3D
// fetches the world's modules now, while the device is being looked at
const dataP = fetch(dataUrl).then((r) => { if (!r.ok) throw new Error(`campus.json: HTTP ${r.status}`); return r.arrayBuffer(); });
const packP = loadPack(packBase);                   // config.json + style.json, small: in parallel with the data
const placedP = !only || only.has('nature') ? startPlacement(dataP.then((b) => b.slice(0)), packP) : null;   // the planting rules read the pack

// Optional modules, each fetched once (the promise is shared); a failure is reported, not fatal.
const LAZY = {
  world: () => Promise.all([import('./world3d/scene.js'), import('./world3d/ground.js'), import('./world3d/buildings.js'),
    import('./world3d/landmarks.js'), import('./world3d/nature.js'), import('./world3d/labels.js')]),
  props: () => import('./world3d/props.js'), life: () => import('./world3d/life.js'),
};
const lazy = {};
// three.js is two files (paths are relative to the page, which maps them in its importmap), the second found only once the first has been read: ask for both at once
const THREE_FILES = ['node_modules/three/build/three.core.js', 'node_modules/three/build/three.module.js', 'node_modules/three/examples/jsm/controls/OrbitControls.js', 'node_modules/three/examples/jsm/controls/MapControls.js', 'node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'];
function preloadThree() {
  if (preloadThree.done) return; preloadThree.done = true;
  for (const href of THREE_FILES) { const l = document.createElement('link'); l.rel = 'modulepreload'; l.href = href; document.head.appendChild(l); }
}
function load(name) {
  if (name === 'world' || name === 'props' || name === 'life') preloadThree();
  return (lazy[name] ||= LAZY[name]().catch((err) => { console.error(`the ${name} module did not load:`, err); lazy[name] = null; return null; }));
}
if (q.get('view') === '3d' && !q.has('nowebgl')) load('world');

// ---- the device and the detail tier ----
const device = detectDevice();
const webglOk = device.webgl && !q.has('nowebgl');
const DETAIL_KEY = 'campus-map.detail', COLOUR_KEY = 'campus-map.colour';
let detail = 'auto';
try { detail = localStorage.getItem(DETAIL_KEY) || 'auto'; } catch {}
if (detail !== 'auto' && !isTier(detail)) detail = 'auto';
const qTier = isTier(q.get('q')) ? q.get('q') : null;
const startTier = qTier || (detail !== 'auto' ? detail : device.tier);
const viewParam = q.get('view');

// back: where a close returns the camera to ('home', or a view saved before a search flight);
// a drag or a zoom clears it. atHome: the camera has not moved since the last trip home.
const state = {
  view: viewParam === '2d' || viewParam === '3d' ? viewParam : webglOk && (!device.weak || only) ? '3d' : '2d',   // a module test (&only=) is a 3D test
  key: { colour: 'use', group: null, ids: null, markers: null },   // the map key: 2D colours, a highlighted use, place markers
  sel: null, world: null, map: null, camDirty: false, lastCam: null, back: null, atHome: false, life: null, extras: null, labels: null,
};
const pending = {};                                  // view → promise while it is being built
const nextFrame = () => new Promise(r => requestAnimationFrame(() => r()));
// let the page breathe between long build steps (input, the loader)
const pause = () => (globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise((r) => setTimeout(r, 0)));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const coarse = () => !!window.matchMedia?.('(pointer: coarse)').matches;
// plugins: call a hook on each (a failing plugin is reported, not fatal); some() stops at the first true
const hook = (name, ...a) => { const out = []; for (const p of plugins) { if (typeof p[name] !== 'function') continue; try { out.push(p[name](...a)); } catch (err) { console.error(`plugin ${p.name || '?'} ${name} failed:`, err); } } return out; };
const some = (name, ...a) => plugins.some((p) => { try { return typeof p[name] === 'function' && !!p[name](...a); } catch (err) { console.error(`plugin ${p.name || '?'} ${name} failed:`, err); return false; } });
const busy = () => some('busy');

// a 3D start: fetch the world, the street furniture and (above the low tier) campus life while the data loads
if (state.view === '3d' && webglOk) { load('world'); if (on('props')) load('props'); if (on('life') && startTier !== 'low') load('life'); }

// the campus pack: before the UI and any view, which read it (src/pack.js)
try { await packP; } catch (err) { document.getElementById('ui').textContent = 'The campus pack did not load.'; throw err; }
if (pack.style.palette) mergeInto(palette, pack.style.palette);
// where help with the map goes (src/feedback.js): the pack's links; none, and the UI does not ask
const links = { ...pack.config.links, ...(feedbackForm ? { feedbackForm } : {}) };
const topics = topicsFor(links);
const photos = createPhotos(pack.config.photos ? pack.url(pack.config.photos) : null);
const ui = createUI(elUi, {
  palette,
  handlers: {
    pick: (e) => select(e, { fly: true }),
    close: () => close(),
    view: (v) => switchView(v),
    showOther: () => switchView(state.view === '3d' ? '2d' : '3d', { focus: state.sel }),
    locate: (e) => (e ? (e.loc ??= locate(e)) : ''),
    near: (e) => nearby(index, e, 3),
    along: (e) => along(index, e, 4),
    photos: (e) => photos.of(e),
    feedback: topics.length ? (e, topic) => feedbackLink(links, e, topic) : null,
    pinPick: topics.some(t => t.key === 'missing' || t.key === 'wrong') ? (e, topic) => startPinPick(e, topic) : null,
    topics, repos: links,
    home: () => goHome(),
    north: () => northUp(),
    center: () => { const c = getCam(); return c ? [c.x, c.y] : null; },
    detail: (lv) => setDetail(lv),
    time: (min) => setTimeOfDay(min),
    // the map key (src/ui/key.js)
    colourBy: (m) => { state.key.colour = m; try { localStorage.setItem(COLOUR_KEY, m); } catch {} state.map?.colourBy(m); },
    group: (use) => { state.key.group = use || null; state.key.ids = use ? data.buildings.filter((b) => b.use === use).map((b) => b.id) : null; applyKey(); },
    markers: (list) => { state.key.markers = list || null; applyKey(); },
  },
});
try { const c = localStorage.getItem(COLOUR_KEY); if (c === 'use' || c === 'era') state.key.colour = c; } catch {}
function applyKey() {
  state.map?.highlightGroup(state.key.ids);
  state.map?.markers(state.key.markers);
  state.labels?.markers(state.key.markers);
  if (state.view === '3d') state.world?.highlight(glow3d());
}
ui.setView(state.view);

// ---- "Something's missing or wrong": a pin on the 2D map first, then the form (ui/pinpick.js)
const toLatLon = (x, y) => { const M = data.meta; return [M.origin.lat + y / M.metresPerDegree.y, M.origin.lon + x / M.metresPerDegree.x]; };
function nearText(x, y) {
  const n = nearby(index, { id: null, at: [x, y] }, 1, 400)[0];
  if (!n) return '';
  const d = Math.round(n.d / 5) * 5;
  return d <= 5 && n.e.type === 'building' ? `at ${n.e.name}` : `${d} m from ${n.e.name}`;
}
let pinTopic = 'missing';
const pinPick = createPinPick({
  root: elUi,
  overlay: () => (state.map ? mapOverlay(state.map, el2d) : null),
  toLatLon, near: nearText,
  onDone: (e, pins) => { const u = feedbackLink(links, e, pinTopic, 'map', pins); if (u) window.open(u, '_blank', 'noopener'); },
});
plugins.push({ name: 'pinpick', select: () => pinPick.active, hidesCard: () => pinPick.active, escape: () => (pinPick.active ? (pinPick.cancel(), true) : false) });
async function startPinPick(e, topic) {
  pinTopic = topic || 'missing';
  if (state.sel) close({ quiet: true });
  if (state.view !== '2d') await switchView('2d', e?.at ? { focus: e } : {});
  if (!pinPick.start(e)) ui.toast?.('The map is still loading: try again in a moment.');
}
ui.setDetail(detail, startTier);
if (!webglOk) ui.disable3d(device.webgl ? '3D is off (nowebgl)' : '3D needs WebGL');
ui.setLoading('Drawing the campus');

let data;
try {
  data = JSON.parse(new TextDecoder().decode(await dataP));
} catch (err) {
  ui.setLoading('The campus data did not load. Check the connection and reload.');
  throw err;
}
mark('data');
window.campus = data;
const locate = makeLocator(data);
const index = buildIndex(data);
// ---- time of day (3D): now by default; ?time=HH:MM or the clock (its button and panel) picks a time at the campus
const clock = campusClock({ timezone: pack.config.timezone, lon: data.meta?.origin?.lon || 0 });
const parseHM = (s) => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m && +m[1] < 24 && +m[2] < 60 ? +m[1] * 60 + +m[2] : null; };
state.time = parseHM(q.get('time'));                         // minutes at the campus, or null = now
const timeDate = () => (state.time == null ? null : clock.dateAt(state.time));
function showTime() {
  const now = new Date();
  ui.setNow(clock.wallMinutes(now));
  ui.setTime(state.time ?? clock.wallMinutes(now), state.time == null, clock.sameAsViewer(now) ? '' : 'at the campus');
}
// the clock's day strip (the sky every half hour) and its Sunrise / Noon / Sunset / Night, for today at the campus
function showDay() {
  const o = data.meta?.origin || { lat: 0, lon: 0 }, alt = (m) => sunAt(clock.dateAt(m), o.lat, o.lon).alt * 180 / Math.PI;
  const stops = [];
  for (let m = 0; m <= 1440; m += 30) stops.push(lookAt(alt(m % 1440) * Math.PI / 180, palette).sky.mid);
  let sunrise = null, sunset = null, noon = 0, top = -90;
  for (let m = 0; m < 1440; m += 5) {
    const a = alt(m), b = alt(m + 5);
    if (a < -0.83 && b >= -0.83 && sunrise == null) sunrise = m + 5;
    if (a >= -0.83 && b < -0.83) sunset = m;
    if (a > top) { top = a; noon = m; }
  }
  const r5 = (m) => (m == null ? null : Math.round(m / 5) * 5 % 1440);
  ui.setDay({ stops, marks: { sunrise: r5(sunrise), noon: r5(noon), sunset: r5(sunset), night: sunset == null ? null : r5(Math.min(sunset + 150, 1435)) } });
}
function setTimeOfDay(min) {
  state.time = min == null ? null : Math.max(0, Math.min(1439, Math.round(min)));
  state.world?.setTime(timeDate());
  showTime();
  clearTimeout(setTimeOfDay.url); setTimeOfDay.url = setTimeout(syncUrl, 400);   // once the dial rests (Safari allows 100 URL changes per 30 s)
}
showTime(); showDay();
setInterval(() => { if (state.time == null) showTime(); }, 60000);
ui.setIndex(index);
ui.setKey(data, index).setColour(state.key.colour);
ui.setAttribution(data.meta?.attribution);
{
  const bs = data.buildings || [];
  ui.setMadeOf({ buildings: bs.length, known: bs.filter(b => /^(osm-height|osm-levels|override)$/.test(b.heightSource)).length,
    manual: bs.filter(b => b.source === 'manual').length, gapFill: bs.filter(b => b.source === 'overture').length });
}

// ---- camera: one shape for both views: centre (campus metres) + span (metres of ground across the screen height) ----
const fovK = () => 2 * Math.tan(((state.world?.camera?.fov || 32) * Math.PI) / 360);   // 3D span ≈ dist × this
function getCam(v = state.view) {
  try {
    if (v === '3d' && state.world) {
      const w = state.world, g = w.getView?.();
      if (g) return { x: g.x, y: g.y, span: (g.dist || 500) * fovK() };
      const t = w.controls?.target, c = w.camera?.position;
      if (t && c) return { x: t.x, y: -t.z, span: c.distanceTo(t) * fovK() };
    }
    if (v === '2d' && state.map) {
      const g = state.map.getView?.();
      if (g) return { x: g.x, y: g.y, span: g.span || el2d.clientHeight / (g.zoom || 1) };
    }
  } catch {}
  return state.lastCam;
}
// Where to aim so that the point (x, y) shows in the middle of what the bars and the card leave
// free, for a 3D view { dist, azimuth, polar } or a 2D { zoom }.
function aimFor(x, y, o, v = state.view) {
  const ins = ui.insets(), W = innerWidth || 1, H = innerHeight || 1;
  const nx = (ins.l - ins.r) / W, ny = (ins.b - ins.t) / H;          // that middle, in clip space
  if (Math.abs(nx) < 0.01 && Math.abs(ny) < 0.01) return { x, y };
  if (v === '2d') return { x: x - (nx * W) / 2 / o.zoom, y: y - (ny * H) / 2 / o.zoom };
  const cam = state.world?.camera;
  const f = Math.tan(((cam?.fov || 32) * Math.PI) / 360), aspect = W / H, pol = o.polar, D = o.dist;
  // scene.js shifts the lens down as the camera tilts towards the horizon (the target sits lower)
  const s = clamp((pol - 1.05) / 0.27, 0, 1), shift = 0.18 * s * s * (3 - 2 * s);
  const elev = Math.PI / 2 - pol, dl = Math.atan((ny + 2 * shift) * f);
  const ang = Math.max(0.04, elev - dl);                            // the ray to the point, below the horizon
  const Hc = D * Math.cos(pol), sP = Hc / Math.tan(ang), d = sP - D * Math.sin(pol);
  const depth = (Hc / Math.sin(ang)) * Math.cos(dl);
  const lat = nx * f * aspect * depth;
  const ux = Math.sin(o.azimuth), uy = -Math.cos(o.azimuth);       // ground direction towards the camera
  const rx = Math.cos(o.azimuth), ry = Math.sin(o.azimuth);        // screen right, on the ground
  return { x: x + d * ux - lat * rx, y: y + d * uy - lat * ry };
}
function setCam(cam, v = state.view) {
  if (!cam) return;
  if (cam.preset) {
    if (v === '3d') return state.world?.preset?.(cam.preset);
    const main = cam.preset === 'main' && index.byId.get(pack.config.hero);   // no hero: the whole campus
    if (!main) return state.map?.fit?.();
    cam = camFor(main);
  }
  state.lastCam = cam;
  const span = clamp(cam.span || 400, 60, 2600);
  if (v === '3d' && state.world) {
    const g = state.world.getView();
    const o = { dist: span / fovK(), azimuth: cam.az ?? g.azimuth, polar: cam.az != null ? 1.12 : clamp(g.polar, 0.75, 1.1) };
    const t = cam.focus ? aimFor(cam.x, cam.y, o, '3d') : cam;
    state.world.flyTo(t.x, t.y, o);
  }
  if (v === '2d' && state.map) {
    const zoom = (el2d.clientHeight || innerHeight) / span;          // px per metre
    const t = cam.focus ? aimFor(cam.x, cam.y, { zoom }, '2d') : cam;
    state.map.flyTo(t.x, t.y, zoom);
  }
}
// span is measured along the screen height, so a tall phone needs more of it to fit the same width
const portraitK = () => clamp(innerHeight / Math.max(1, innerWidth), 1, 1.8);
// Buildings whose front is known (the pack's style.json camera.fronts): 3D camera azimuth, 0 = seen from the south, PI = from the north.
const FRONT = pack.style.camera?.fronts || {};
// a building fills a good part of the screen; a gate, an ATM or a bench is shown with its surroundings
const camFor = (e) => ({ x: e.at[0], y: e.at[1], span: clamp((e.size || 40) * 2.2, e.type === 'building' ? 150 : 280, 620) * portraitK(), az: FRONT[e.buildingId], focus: true });

const SCENE_PRESETS = ['overview', 'main', 'campus', 'top'];
function parseCam(s) {
  if (!s) return null;
  if (SCENE_PRESETS.includes(s)) return { preset: s };   // scene.js frames these itself
  const n = s.split(',').map(Number);
  if (n.length >= 2 && n.every(Number.isFinite)) return { x: n[0], y: n[1], span: n[2] || 400 };
  const hit = search(index, s, 1)[0];                // presets by name: cam=main, cam=library, cam=gymkhana …
  return hit ? camFor(hit) : null;
}

// ---- detail ----
// Auto: the tier tier.js picked, stepped down by the 3D view's frame-time probe; Low / Medium / High stick.
function setDetail(lv) {
  detail = lv;
  try { localStorage.setItem(DETAIL_KEY, lv); } catch {}
  const w = state.world;
  if (w) w.setAuto(lv === 'auto', lv === 'auto' ? device.tier : lv);
  ui.setDetail(lv, w?.ctx.quality || (lv === 'auto' ? device.tier : lv));
  // the shapes are made once, at the tier the 3D view opened on: more of them needs a reload
  if (w && state.builtTier && tierRank(lv === 'auto' ? device.tier : lv) > tierRank(state.builtTier)) ui.toast('Reload the page to see all of the extra detail.');
}

// ---- the 3D world ----
// One module failing must not take the others down (and must show up as an error).
function addPart(world, name, fn) {
  if (!on(name)) return null;
  try { const o = fn(); if (o) world.add(o); mark(name); return o || null; } catch (err) { console.error(`${name} module failed:`, err); return null; }
}
// campus life: not on the low tier; loaded and built the first time the tier allows it
let lifeP = null;
function ensureLife() {
  const w = state.world;
  if (!w || state.life || lifeP || !on('life') || !state.extrasDone) return;
  if (w.ctx.quality === 'low' && !only?.has('life')) return;
  lifeP = load('life').then((m) => { if (m && !state.life) state.life = addPart(w, 'life', () => m.buildLife(data, w.ctx)); });
}
function buildWorld() {
  return (pending['3d'] ||= (async () => {
    if (!webglOk) throw new Error('no-webgl');
    const mods = await load('world');
    if (!mods) throw new Error('the 3D modules did not load');
    const [{ createWorld }, { buildGround }, { buildBuildings }, { buildLandmarks, claimedIds, loadLandmarks }, { buildNature }, { createLabels3D }] = mods;
    mark('modules');
    const landmarksP = on('landmarks') ? loadLandmarks() : null;   // the pack's own models, when it has any
    const propsP = on('props') ? load('props') : null;
    const why = qTier ? 'address' : detail !== 'auto' ? 'chosen' : device.reasons.join(', ');
    const world = await createWorld(el3d, data, { tier: startTier, auto: !qTier && detail === 'auto', why, time: timeDate() });
    window.world = world;
    state.builtTier = world.ctx.quality;              // buildings, landmarks and the city keep this tier's detail
    mark('world');
    // props draws the gates and the water towers itself, so ground and buildings must know first
    const props = propsP ? await propsP : null;
    const skip = [];
    await landmarksP;
    try { if (on('landmarks')) skip.push(...claimedIds(data)); } catch (err) { console.error('landmarks claimedIds failed:', err); }
    try { if (props) skip.push(...props.claimedIds(data)); } catch (err) { console.error('props claimedIds failed:', err); }
    world.ctx.skipIds = new Set(skip);
    world.ctx.propsDrawGates = !!props;
    // the four parts, with a breath for the page between them; the trees come from the placement
    // worker (started when the data arrived), else nature places them itself
    addPart(world, 'ground', () => buildGround(data, world.ctx));
    await pause();
    if (placedP && on('nature')) { const placed = await placedP; if (placed) world.ctx.naturePlaced = placed; mark('placed'); }
    addPart(world, 'nature', () => buildNature(data, world.ctx));            // publishes ctx.natureTrees for props
    await pause();
    addPart(world, 'buildings', () => buildBuildings(data, world.ctx));
    await pause();
    addPart(world, 'landmarks', () => buildLandmarks(data, world.ctx));
    // After the first frame: the street furniture, built in short steps (on low only the big
    // fixtures: the small furniture waits for walk mode), then campus life (above the low tier),
    // which builds itself in a few short steps. window.__ready (tools/shot.mjs) waits for the furniture.
    state.extras = new Promise((resolve) => {
      let done = false;
      world.onFrame(() => {
        if (done) return;
        done = true; mark('frame1');
        setTimeout(async () => {
          if (props) {
            try {
              const g = props.buildPropsAsync ? await props.buildPropsAsync(data, world.ctx) : props.buildProps(data, world.ctx);
              if (g) await (world.addAsync ? world.addAsync(g) : world.add(g));   // its few new shaders built first
              mark('props');
            } catch (err) { console.error('props module failed:', err); }
          }
          state.extrasDone = true;
          resolve();
          ensureLife();
        }, 0);
      });
    });
    world.on('time', ({ night }) => { state.night = night > 0.5; document.body.classList.toggle('night', state.night && state.view === '3d'); });
    world.on('tier', (t) => { ui.setDetail(detail, t); state.labels?.refresh(); ensureLife(); });
    // names over the 3D world; a tap on a name selects it like a tap on the building
    const labels = only ? null : createLabels3D(world, data, el3d);
    state.labels = labels; window.labels3d = labels;
    labels?.markers(state.key.markers);
    if (labels) world.onFrame(() => { if (!busy()) labels.update(); });
    // compass: camera azimuth straight from the camera (no allocation per frame)
    const cp = world.camera.position, tg = world.controls.target;
    world.onFrame(() => { if (state.view === '3d') ui.setCompass(Math.atan2(cp.x - tg.x, cp.z - tg.z)); });
    world.on('select', (id, pt) => {
      if (busy()) return;
      if (!id && pt && labels) { const hit = labels.hit(pt.x, pt.y); if (hit && index.byId.has(hit.id)) return select(index.byId.get(hit.id)); }
      const e = id ? index.byId.get(id) || null : null;
      if (e) select(e); else if (state.sel) close({ quiet: true });
    });
    state.world = world;
    ui.setDetail(detail, world.ctx.quality);
    return world;
  })());
}
function buildMap() {
  return (pending['2d'] ||= (async () => {
    const map = createMap2D(el2d, data);
    window.map2d = map;
    map.on('select', (id) => { const e = id ? index.byId.get(id) || null : null; if (e) select(e); else if (state.sel) close({ quiet: true }); });
    state.map = map;
    map.colourBy(state.key.colour); map.highlightGroup(state.key.ids); map.markers(state.key.markers);
    await map.drawn;
    mark('map');
    return map;
  })());
}

// Show a view, building it on first use. `cam` is where to look; `first` marks the page load.
async function showView(v, { cam = null, first = false } = {}) {
  state.view = v;
  ui.setView(v);
  if (!some('hidesCard')) ui.showCard(state.sel);    // first, so a selection is framed beside it
  el3d.hidden = v !== '3d'; el2d.hidden = v !== '2d';
  document.body.classList.toggle('night', !!state.night && v === '3d');
  const built = v === '3d' ? state.world : state.map;
  if (!built) {
    ui.setLoading(v === '3d' ? (first ? 'Drawing the campus' : 'Building the 3D campus') : 'Drawing the map', { cover: first });
    await nextFrame(); await nextFrame();            // let the loader paint before the heavy build
    try {
      if (v === '3d') {
        const world = await buildWorld();
        if (cam && !cam.preset) { world._flown = true; setCam(cam, '3d'); }
        world.ready({ until: state.extras });
        await new Promise(r => { let done = false; world.onFrame(() => { if (!done) { done = true; r(); } }); setTimeout(r, 4000); });
        if (cam && !cam.preset) setCam(cam, '3d');   // in case ready() refit the camera
      } else {
        await buildMap();
        if (cam) setCam(cam, '2d');
      }
    } catch (err) {
      if (v !== '3d') { ui.setLoading('The map could not be drawn.'); throw err; }
      const noGl = err.message === 'no-webgl';
      if (!noGl) console.error('3D view failed, falling back to 2D:', err);
      ui.disable3d(noGl ? '3D needs WebGL' : '3D is not available');
      ui.toast(noGl ? '3D needs WebGL, which this browser is not offering. Showing the 2D map instead.'
        : 'The 3D view could not start here. Showing the 2D map instead.', 9000);
      el3d.replaceChildren();
      pending['3d'] = null;
      return showView('2d', { cam, first });
    }
    ui.setLoading(null);
  } else {
    built.resize?.();
    if (cam) setCam(cam, v);
  }
  state.world?.setActive?.(v === '3d');              // lets the 3D loop rest while hidden
  const id = state.sel?.buildingId || null;
  (v === '3d' ? state.world : state.map)?.highlight(v === '3d' ? glow3d() : id);
  markSelection();
  if (v === '2d') { ui.setCompass(0); window.__ready = true; }
  hook('afterView', v);
  syncUrl();
}

let switching = Promise.resolve();
function switchView(v, { focus = null } = {}) {
  hook('beforeView', v);
  if (v === state.view && !focus) return switching;
  if (v === '3d' && !webglOk) return switching;
  const cam = focus ? camFor(focus) : getCam() || (state.sel ? camFor(state.sel) : null);
  if (focus || state.camDirty) state.camDirty = true;
  state.back = null; state.atHome = false;
  return (switching = switching.then(() => showView(v, { cam }))
    .then(() => Promise.all(hook('afterSwitch', v)))
    .catch((e) => console.error(e)));
}

// ---- selection ----
// places that are not a building (gates, ATMs, roads, gardens) get a pin in both views
function markSelection() {
  const e = state.sel;
  state.labels?.select(e);
  state.map?.pin?.(e && !(e.type === 'building') ? e.at : null);
}
function viewNow() {
  if (state.view === '3d' && state.world) { const g = state.world.getView(); return { view: '3d', x: g.x, y: g.y, dist: g.dist, azimuth: g.azimuth, polar: g.polar }; }
  if (state.view === '2d' && state.map) { const g = state.map.view(); return { view: '2d', x: g.x, y: g.y, zoom: g.zoom }; }
  return null;
}
function flyBack(b) {
  if (!b || b.view !== state.view) return false;
  if (b.view === '3d') state.world?.flyTo(b.x, b.y, { dist: b.dist, azimuth: b.azimuth, polar: b.polar });
  else state.map?.flyTo(b.x, b.y, b.zoom);
  state.atHome = !!b.atHome;
  return true;
}
// whole campus. Again from there: the whole campus straight from the south-south-east (scene preset)
function goHome() {
  state.camDirty = true; state.back = null;
  ui.hintHome(false);
  if (state.view === '2d') { state.map?.fit?.(); state.atHome = true; return; }
  const w = state.world; if (!w) return;
  if (state.atHome) { w.preset('campus'); state.atHome = false; return; }
  w.preset('overview');
  state.atHome = true;
}
function northUp() {
  const w = state.world; if (!w || state.view !== '3d') return;
  const g = w.getView();
  if (Math.abs(Math.atan2(Math.sin(g.azimuth), Math.cos(g.azimuth))) < 0.01) return;
  w.flyTo(g.x, g.y, { dist: g.dist, azimuth: 0, polar: g.polar, duration: 0.8 });
  state.camDirty = true; state.atHome = false;
}
// zoomed in far enough that "whole campus" is worth pointing out after a close
function zoomedIn() {
  if (state.view === '3d') return (state.world?.getView().dist || 9999) < 800;
  const c = getCam(); return !!c && c.span < 1100;
}
// a place tapped under the card slides into the free part of the screen (same zoom, turn, tilt)
function reveal(e) {
  const ins = ui.insets();
  if (!e?.at || (!ins.l && !ins.b)) return;
  const W = innerWidth, H = innerHeight;
  let sx, sy;
  if (state.view === '3d' && state.world) {
    const w = state.world, p = new w.ctx.THREE.Vector3(e.at[0], 2, -e.at[1]).project(w.camera);
    if (p.z > 1) return;
    sx = (p.x * 0.5 + 0.5) * W; sy = (-p.y * 0.5 + 0.5) * H;
  } else if (state.view === '2d' && state.map) {
    const g = state.map.view();
    sx = W / 2 + (e.at[0] - g.x) * g.zoom; sy = H / 2 - (e.at[1] - g.y) * g.zoom;
  } else return;
  if (sx > ins.l + 16 && sy < H - ins.b - 16 && sy > ins.t) return;
  if (state.view === '3d') {
    const g = state.world.getView(), o = { dist: g.dist, azimuth: g.azimuth, polar: g.polar, duration: 0.7 };
    const t = aimFor(e.at[0], e.at[1], o, '3d');
    state.world.flyTo(t.x, t.y, o);
  } else {
    const g = state.map.view(), t = aimFor(e.at[0], e.at[1], { zoom: g.zoom }, '2d');
    state.map.flyTo(t.x, t.y, g.zoom);
  }
  state.camDirty = true; state.atHome = false;
}
// the 3D selection glow (the selected building, else the use chosen in the map key), unless a
// plugin has it off (a floors cutaway, walk mode)
const glow3d = () => (some('noGlow') ? null : state.sel?.buildingId || state.key.ids || null);
function select(entry, { fly = false } = {}) {
  if (some('select', entry || null)) return;         // a plugin took this tap (e.g. picking a point)
  state.sel = entry || null;
  const id = state.sel?.buildingId || null;
  hook('afterSelect', state.sel);
  state.world?.highlight(glow3d()); state.map?.highlight(id);
  markSelection();
  ui.showCard(state.sel);
  if (state.sel && fly) {
    if (!state.back) { const v = viewNow(); state.back = v && { ...v, atHome: state.atHome }; }   // a close comes back here
    state.camDirty = true; state.atHome = false;
    setCam(camFor(state.sel));
  } else if (state.sel) reveal(state.sel);
  syncUrl();
}
// Close the card. After a search flight the camera goes back to where it was; when the visitor
// has moved it since, the "whole campus" button says what it does instead.
function close({ quiet = false } = {}) {
  const back = state.back;
  state.back = null;
  select(null);
  if (quiet) return;
  if (back === 'home') return goHome();
  if (flyBack(back)) return;
  if (zoomedIn()) ui.hintHome(true);
}

// ---- URL ----
function syncUrl() {
  const u = new URLSearchParams(location.search);
  u.set('view', state.view);
  u.delete('b'); u.delete('p');
  if (state.sel) u.set(state.sel.type === 'building' ? 'b' : 'p', state.sel.id);
  if (state.time == null) u.delete('time'); else u.set('time', `${String(Math.floor(state.time / 60)).padStart(2, '0')}:${String(state.time % 60).padStart(2, '0')}`);
  hook('url', u);
  if (state.camDirty && !busy()) {
    const c = getCam();
    if (c) u.set('cam', [c.x, c.y, c.span].map(Math.round).join(','));
  }
  const next = '?' + u.toString().replace(/%2C/g, ',').replace(/%3A/gi, ':').replace(/%7E/gi, '~');
  if (next !== location.search) history.replaceState(null, '', next + location.hash);
}
// The camera has no change event in the contract, so sample it; write once it has settled.
// A drag or a zoom by the visitor also means: no automatic trip back on close.
let lastSample = '';
const touched = () => { state.camDirty = true; state.back = null; state.atHome = false; };
for (const el of [el3d, el2d]) for (const ev of ['pointerdown', 'wheel']) el.addEventListener(ev, touched, { passive: true });
setInterval(() => {
  if (busy() || !state.camDirty || document.hidden) return;
  const c = getCam();
  if (!c) return;
  const s = [c.x, c.y, c.span].map(Math.round).join(',');
  if (s === lastSample) syncUrl();
  lastSample = s;
}, 700);

// ---- keys ----
addEventListener('keydown', (ev) => {
  if (busy()) return;                                // e.g. walk mode has its own keys (Esc exits it)
  if (ev.key === 'Escape') {
    if (ui.closePopups()) return;
    if (some('escape')) return;                      // an open plugin panel first, then the card
    if (state.sel) close();
    return;
  }
  if (ev.metaKey || ev.ctrlKey || ev.altKey || ui.isTyping() || ev.target?.closest?.('input, textarea, select, [contenteditable]')) return;
  if (ev.key === '/') { ev.preventDefault(); ui.focusSearch(); }
  else if (ev.key === 'n' || ev.key === 'N') northUp();
  else if (ev.key === 'h' || ev.key === 'H') goHome();
});
addEventListener('resize', () => { state.map?.resize?.(); });

// Panels opened by plugins may still be unstyled (their stylesheet loads with them) or sliding
// in: wait for the stylesheets, then until the box holds still for a few frames (at most ~1 s).
async function settled(el) {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const frame = () => Promise.race([nextFrame(), sleep(60)]);
  const sheets = [...document.querySelectorAll('link[rel="stylesheet"]')].filter((l) => !l.sheet)
    .map((l) => new Promise((r) => { l.addEventListener('load', r, { once: true }); l.addEventListener('error', r, { once: true }); }));
  await Promise.race([Promise.all(sheets), sleep(1500)]);
  let last = '', same = 0;
  for (let i = 0; i < 40 && same < 3; i++) {
    await frame();
    const r = el?.isConnected ? el.getBoundingClientRect() : null;
    const k = r ? [r.left, r.top, r.width, r.height].map(Math.round).join() : '';
    same = k === last ? same + 1 : 0; last = k;
  }
}

const app = window.app = { pack,
  ui, data, index, state, device, webglOk, only, q, el3d, el2d, elUi,
  plugins: Object.fromEntries(plugins.filter((p) => p.name).map((p) => [p.name, p])),
  search: (text, n = 8) => search(index, text, n),
  select: (x, o) => select(typeof x === 'string' ? index.byId.get(x) || null : x, o),
  switchView: (v, o) => switchView(v, o),
  buildWorld, camFor, setCam: (cam, v) => setCam(cam, v), syncUrl,
  refreshGlow: () => { if (state.view === '3d') state.world?.highlight(glow3d()); },
  preloadThree, settled, nextFrame, coarse,
  tier: () => state.world?.ctx.quality || startTier,
};
hook('setup', app);

// ---- start ----
const startSel = index.byId.get(q.get('b')) || index.byId.get(q.get('p')) || null;
if (startSel) state.sel = startSel;
const urlCam = parseCam(q.get('cam'));
if (urlCam && !urlCam.preset) state.camDirty = true;
if (startSel && !urlCam) state.back = 'home';        // a shared link: closing it shows the whole campus
state.atHome = !startSel && (!urlCam || urlCam.preset === 'overview');
await showView(state.view, { cam: urlCam || (startSel ? camFor(startSel) : null), first: true });
mark('shown');
hook('start', q);
return app;
}
