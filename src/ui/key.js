// The map key and index (owner: ui): a panel in the spirit of a printed campus map's legend
// and "search by groups" index, made for the web.
//
//   createKey({ data, index, palette, handlers }) -> key
//     handlers  group(use | null)       a building use was chosen in the key: highlight them all
//               markers(list | null)    places to mark on the maps: [{ id, at, icon }]
//               colourBy('use' | 'era') the 2D map's building colours
//               pick(entry)             an index entry was chosen: select it and fly there
//   key.el  key.open()  key.close()  key.toggle()  key.isOpen  key.setColour(mode)
//
// Key tab: what the colours mean (by use, or by era), each use a row with its count: a tap
// highlights those buildings in both views and lists them; places (food, ATMs, toilets, post,
// parking, bus stops, health) put a marker on each. Index tab: every named place by group
// (departments, by division where the data has them; offices, housing, food, …, gates).
import { h, ICON, glyphSvg } from './dom.js';
import { uses } from '../uses.js';
import { pack } from '../pack.js';

const ink = '#3d3a35';
const S = (inner) => `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" focusable="false">${inner}</svg>`;
const st = `fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"`;
// small pictograms for the places rows and the map markers (no letters except the P of parking)
export const PLACE_ICON = {
  food: S(`<path d="M6 3v5.500a2 2 0 0 0 4 0V3M8 3v14M14 17V3c-2 1.500-2.500 4-2.500 7H14" ${st}/>`),
  atm: S(`<rect x="2.500" y="5.500" width="15" height="9" rx="1.500" ${st}/><circle cx="10" cy="10" r="2" ${st}/>`),
  toilets: S(`<circle cx="6.500" cy="4.500" r="1.600" fill="currentColor"/><circle cx="13.500" cy="4.500" r="1.600" fill="currentColor"/><path d="M6.500 7.500v9M4.800 8.500h3.400M13.500 7.500l-2.500 6h5zM13.500 13.500v3" ${st}/>`),
  post: S(`<rect x="3" y="5" width="14" height="10" rx="1.200" ${st}/><path d="M3.500 5.800l6.500 5 6.500-5" ${st}/>`),
  parking: S(`<path d="M7 16V4h4a3.500 3.500 0 0 1 0 7H7" ${st}/>`),
  bus: S(`<rect x="4" y="3" width="12" height="12" rx="2" ${st}/><path d="M4 9.500h12M6.500 15v2M13.500 15v2" ${st}/><circle cx="7" cy="12.300" r=".9" fill="currentColor"/><circle cx="13" cy="12.300" r=".9" fill="currentColor"/>`),
  health: S(`<path d="M8 3.500h4v4.500h4.500v4H12v4.500H8V12H3.500V8H8z" ${st}/>`),
};
const PLACES = [
  { key: 'food', label: 'Cafes and food stalls', kinds: /^(restaurant|fast_food|food_court|cafe|kiosk|ice_cream)$/ },
  { key: 'atm', label: 'ATMs and banks', kinds: /^(atm|bank)$/ },
  { key: 'toilets', label: 'Toilets', kinds: /^toilets$/ },
  { key: 'post', label: 'Post', kinds: /^(post_box|post_office)$/ },
  { key: 'parking', label: 'Parking', kinds: /^(parking|motorcycle_parking)$/ },
  { key: 'bus', label: 'Bus stops', kinds: /^bus_stop$/ },
  { key: 'health', label: 'Health', kinds: /^(pharmacy|clinic|doctors|hospital)$/ },
];
// Department groups for the index (b.division in the data): the pack's order (config.json
// divisions) first, then any others the data has, by name. No divisions at all: one plain list.
function divisionsOf(buildings) {
  const listed = pack.config.divisions || [];
  const found = [...new Set(buildings.map((b) => b.division).filter(Boolean))];
  return [...listed, ...found.filter((d) => !listed.includes(d)).sort((a, b) => a.localeCompare(b))];
}

const swatch = (c) => h('span', { class: 'key-sw', style: `background:${c}` });

export function createKey({ data, index, palette: P = {}, handlers = {} }) {
  const byB = new Map(index.items.filter((e) => e.type === 'building').map((e) => [e.id, e]));
  const tenants = new Map();                         // building id -> its departments and offices (index entries)
  for (const e of index.items) if (e.type === 'poi' && e.kind === 'tenant' && e.buildingId) (tenants.get(e.buildingId) || tenants.set(e.buildingId, []).get(e.buildingId)).push(e);
  const label = (e) => e.name || e.short || e.kindText;
  const named = (b) => byB.get(b.id)?.name;
  const sortByName = (a, b) => label(a).localeCompare(label(b));
  const USES = uses();

  let open = false, tab = 'key', group = null, place = null, colour = 'use';
  const entryBtn = (e, sub = false) => h('li', {}, h('button', { type: 'button', class: sub ? 'key-entry sub' : 'key-entry', onclick: () => handlers.pick?.(e) }, label(e)));

  // ---------------------------------------------------------------- key tab
  const segs = ['use', 'era'].map((m) => h('button', { type: 'button', class: 'seg', 'data-mode': m, 'aria-pressed': String(m === colour), onclick: () => { setColour(m); handlers.colourBy?.(m); } }, m === 'use' ? 'By use' : 'By era'));
  const colourRow = h('div', { class: 'key-colour' }, h('span', { class: 'key-label', id: 'key-colour-label' }, 'Colour'), h('div', { class: 'segs', role: 'group', 'aria-labelledby': 'key-colour-label' }, segs));
  const colourNote = h('p', { class: 'key-note' }, 'Building colours on the 2D map. Tap a row to find them on either map.');

  const useRows = USES.map((u) => {
    const bs = data.buildings.filter((b) => (b.use || 'other') === u.key);
    if (!bs.length) return null;
    const list = h('ul', { class: 'key-list', hidden: true }, bs.map((b) => byB.get(b.id)).filter((e) => e && e.name).sort(sortByName).map((e) => entryBtn(e)));
    const btn = h('button', { type: 'button', class: 'key-row', 'aria-expanded': 'false', onclick: () => chooseGroup(group === u.key ? null : u.key) },
      swatch(u.colour), h('span', { class: 'key-name' }, u.label), h('span', { class: 'key-count' }, String(bs.length)));
    return { key: u.key, el: h('li', {}, btn, list.children.length ? list : null), btn, list };
  }).filter(Boolean);

  const placeRows = PLACES.map((p) => {
    const pois = (data.pois || []).filter((q) => p.kinds.test(q.kind) && Array.isArray(q.at));
    if (!pois.length) return null;
    const entries = pois.map((q) => index.byId.get(q.id)).filter(Boolean);
    const list = h('ul', { class: 'key-list', hidden: true }, entries.filter((e) => e.name && e.name !== e.kindText).sort(sortByName).map((e) => entryBtn(e)));
    const btn = h('button', { type: 'button', class: 'key-row', 'aria-expanded': 'false', onclick: () => choosePlace(place === p.key ? null : p.key) },
      h('span', { class: 'key-ico', html: PLACE_ICON[p.key] }), h('span', { class: 'key-name' }, p.label), h('span', { class: 'key-count' }, String(pois.length)));
    return { key: p.key, el: h('li', {}, btn, list.children.length ? list : null), btn, list, markers: pois.map((q) => ({ id: q.id, at: q.at, icon: PLACE_ICON[p.key] })) };
  }).filter(Boolean);

  // by era: the roofs as both maps draw them (src/world3d/buildings/style.js)
  const R = P.buildingsRefiner || {};
  const era = (shape, c, name, sub) => h('li', { class: 'key-era' }, h('span', { class: 'glyph', html: glyphSvg(shape, { ink: P.outline || ink, ...c }) }),
    h('span', { class: 'key-name' }, name, sub ? h('span', { class: 'key-sub' }, sub) : null));
  const eraList = h('ul', { class: 'key-rows' },
    era('tile', { wall: R.heritage?.walls?.[0] || P.plaster, roof: P.roofTile?.[0] || '#c96f53' }, 'Tiled roof', '1910s–50s style'),
    era('flat', { wall: R.midcentury?.walls?.[0] || '#f1e2bd', fascia: R.midcentury?.fascia?.teal || '#5d9e9a' }, 'Flat roof', '1960s–80s style'),
    era('modern', { wall: R.modern?.walls?.[0] || '#f5f0e7', glass: R.modern?.glassTop }, 'Tall block', 'since 2010'),
    era('site', { roof: P.area?.construction || '#dfe0b4', edge: P.hoarding }, 'Being built'));
  const useList = h('ul', { class: 'key-rows' }, useRows.map((r) => r.el));
  const areaList = h('ul', { class: 'key-rows' },
    era('gate', { gate: P.gate }, 'Gate'), era('area', { fill: P.area?.wood || '#8fbf7a' }, 'Woods'), era('area', { fill: P.area?.water || '#8cc9d9' }, 'Water'),
    era('pin', { fill: P.lantern, paper: P.paper }, 'Selected place'));
  const keyTab = h('div', { class: 'key-tab' },
    colourRow, colourNote,
    h('h3', { class: 'key-h' }, 'Buildings'), useList, eraList,
    h('h3', { class: 'key-h' }, 'Places'), h('ul', { class: 'key-rows' }, placeRows.map((r) => r.el)),
    h('h3', { class: 'key-h' }, 'On the map'), areaList);

  // ---------------------------------------------------------------- index tab
  const section = (title, entries, kids) => h('section', { class: 'idx-sec' }, h('h3', { class: 'key-h' }, title), entries?.length ? h('ul', { class: 'key-list' }, entries) : null, kids || null);
  const withTenants = (b) => {
    const e = byB.get(b.id); if (!e?.name) return [];
    return [entryBtn(e), ...(tenants.get(b.id) || []).sort(sortByName).map((t) => entryBtn(t, true))];
  };
  const academic = data.buildings.filter((b) => b.use === 'academic' && named(b));
  const divisions = divisionsOf(academic);
  const divs = [...divisions, null].map((d) => {
    const bs = academic.filter((b) => (b.division || null) === d).sort((a, c) => named(a).localeCompare(named(c)));
    if (!bs.length) return null;
    const list = h('ul', { class: 'key-list' }, bs.flatMap(withTenants));
    return divisions.length ? h('div', { class: 'idx-div' }, h('h4', { class: 'idx-dh' }, d || `Other ${USES[0].label.toLowerCase()}`), list) : list;
  });
  const indexTab = h('div', { class: 'key-tab', hidden: true },
    section(USES[0].label, null, divs),
    USES.filter((u) => u.key !== 'academic' && u.key !== 'other').map((u) => {
      const bs = data.buildings.filter((b) => b.use === u.key && named(b)).sort((a, c) => named(a).localeCompare(named(c)));
      return bs.length ? section(u.label, bs.flatMap(withTenants)) : null;
    }),
    section('Gates', index.items.filter((e) => e.kind === 'gate').sort(sortByName).map((e) => entryBtn(e))));

  // ---------------------------------------------------------------- panel
  const tabs = ['key', 'index'].map((t) => h('button', { type: 'button', role: 'tab', class: 'key-tabbtn', 'aria-selected': String(t === tab), onclick: () => setTab(t) }, t === 'key' ? 'Key' : 'Index'));
  const el = h('div', { class: 'key-panel paper', id: 'key', role: 'dialog', 'aria-label': 'Map key and index', hidden: true },
    h('div', { class: 'key-head' }, h('div', { class: 'key-tabs', role: 'tablist' }, tabs),
      h('button', { class: 'icon-btn key-close', type: 'button', 'aria-label': 'Close the key', html: ICON.close, onclick: () => close() })),
    h('div', { class: 'key-body' }, keyTab, indexTab));

  function setTab(t) {
    tab = t;
    tabs.forEach((b, i) => b.setAttribute('aria-selected', String(['key', 'index'][i] === t)));
    keyTab.hidden = t !== 'key'; indexTab.hidden = t !== 'index';
  }
  function setColour(m) {
    colour = m === 'era' ? 'era' : 'use';
    for (const b of segs) b.setAttribute('aria-pressed', String(b.dataset.mode === colour));
    useList.hidden = colour !== 'use'; eraList.hidden = colour !== 'era';
    colourNote.textContent = colour === 'use' ? 'Building colours on the 2D map. Tap a row to find them on either map.' : 'Building colours on the 2D map: roofs by the generation they were built in.';
  }
  function chooseGroup(k) {
    group = k;
    for (const r of useRows) { const on = r.key === k; r.btn.setAttribute('aria-expanded', String(on)); r.btn.classList.toggle('on', on); r.list.hidden = !on; }
    handlers.group?.(k);
  }
  function choosePlace(k) {
    place = k;
    let markers = null;
    for (const r of placeRows) { const on = r.key === k; r.btn.setAttribute('aria-expanded', String(on)); r.btn.classList.toggle('on', on); r.list.hidden = !on; if (on) markers = r.markers; }
    handlers.markers?.(markers);
  }
  function openKey() { open = true; el.hidden = false; }
  function close() {
    open = false; el.hidden = true;
    if (group) chooseGroup(null);
    if (place) choosePlace(null);
    handlers.closed?.();
  }
  setColour(colour);

  return {
    el,
    open: openKey, close,
    toggle() { if (open) close(); else openKey(); },
    get isOpen() { return open; },
    setColour,
  };
}
