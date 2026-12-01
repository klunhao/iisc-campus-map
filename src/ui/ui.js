// App shell DOM (owner: ui): search, view switch, info card, map controls (compass, whole campus,
// help), the help with the map key, attribution, loader and toast. No framework; colours come
// from palette.js and reach CSS as variables.
//
//   createUI(root, { palette, handlers }) -> ui
//     handlers  pick(entry)  close()  view('3d'|'2d')  showOther()  home()  north()
//               locate(entry) -> 'On Gulmohar Marg · about 6 min walk from Main Gate'
//               near(entry) -> [{ e, min }]   along(roadEntry) -> [entry]
//               center() -> [x, y]  where the camera looks (alike results come nearest first)
//               detail('auto' | 'low' | 'medium' | 'high')
//   ui.showCard(entry | null)             the info card; the search field shows the place's name
//   ui.onAction(name, fn, opts) -> off    a button on the card. 'directions' and 'floors' come first
//                                         with their own icons; opts { label, icon: svg, available(entry) }
//   ui.addControl({ name, icon, label, onClick, only3d, help }) -> button
//                                         a round button above the compass (plugins: walk, directions);
//                                         help: a line in the help, after the round icon
//   ui.insets() -> { l, t, r, b }         screen px the bars, the card and a floor plan cover: frame a selection
//                                         in what is left
//   ui.setCompass(rad)                    camera azimuth: the needle turns so it points north
//   ui.setView(v)  ui.setDetail(level, now?)  ui.hintHome(on)  ui.setIndex(index)  ui.setAttribution(text)
//   ui.setTime(minutes, live, where)  the clock button and panel (handlers.time(minutes | null));
//   ui.setDay({ stops, marks })       its day strip colours and Sunrise / Noon / Sunset / Night
//   ui.setMadeOf({ buildings, known, manual, gapFill })  "How this map is made" in the help, from the data
//   ui.setLoading(text, { cover })  ui.toast(text, ms)  ui.disable3d(reason)  ui.focusSearch()
//   ui.setQuery(text)  ui.closePopups() -> true when one was open  ui.isTyping()
//   ui.contribute(entry | null)          open "Help make this map", about that place
//   ui.setKey(data, index) -> key        the map key and index panel (key.js) and its round button;
//                                         handlers group(use) markers(list) colourBy(mode) for it
import { search, shortName } from './search.js';
import { h, ICON, compassSvg, homeSvg, glyphSvg, glyphFor, markMatch } from './dom.js';
import { createClock } from './clock.js';
import { createCard } from './card.js';
import { createContribute } from './contribute.js';
import { createKey } from './key.js';
import { pack } from '../pack.js';

export function applyPalette(palette) {
  const s = document.documentElement.style;
  const p = palette || {};
  s.setProperty('--paper', p.paper || '#f3ead8');
  s.setProperty('--ink', p.text || p.outline || '#3d3a35');
  s.setProperty('--accent', p.highlight || '#ffb347');
  s.setProperty('--line', p.roadEdge || '#d9c9a8');
  s.setProperty('--sky', p.sky?.top || '#9fd3e6');
  s.setProperty('--leaf', p.area?.wood || '#8fbf7a');
  s.setProperty('--water', p.area?.water || '#8cc9d9');
  s.setProperty('--roof', p.roof?.academic || '#c96f53');
  s.setProperty('--lantern', p.lantern || '#ffd166');
}

// What most visitors look for, as chips under the empty search field: the pack's own picks
// (config.json quick: { label, find } goes to that place, { label, ask } searches a word), else
// the campus's main building and the everyday words. A chip that finds nothing here is left out.
const QUICK = [{ label: 'Library', ask: 'library' }, { label: 'Food', ask: 'food' }, { label: 'Toilets', ask: 'toilets' },
  { label: 'ATM', ask: 'atm' }, { label: 'Parking', ask: 'parking' }];
function quickFor(index) {
  const c = pack.config;
  const hero = index.byId.get(c.hero);
  const picks = Array.isArray(c.quick) ? c.quick : [...(hero?.name ? [{ label: shortName(hero), find: hero.id }] : []), ...QUICK];
  const place = (name) => index.byId.get(name) || search(index, name, 1)[0];
  return picks.filter((p) => p && p.label && (p.find ? place(p.find) : p.ask && search(index, p.ask, 1).length))
    .map((p) => ({ label: p.label, ask: p.ask, place: p.find ? place(p.find) : null }));
}

// The page's own name and description: index.html is the same for every campus.
function namePage(c) {
  const who = c.short || c.name;
  if (!who) return;
  document.title = `${who} Campus`;
  const full = (c.name || who).replace(/^the /i, '');
  document.querySelector('meta[name="description"]')?.setAttribute('content',
    `An illustrated 3D and 2D map of the ${full} campus${c.city ? `, ${c.city}` : ''}, drawn in code from OpenStreetMap data.`);
}

export function createUI(root, { palette, handlers }) {
  applyPalette(palette);
  const P = palette || {};
  const C = pack.config;
  namePage(C);
  let index = { items: [], byId: new Map() }, quick = [];
  let view = '3d', can3d = true, results = [], active = -1, shown = '', current = null;
  const touch = !!window.matchMedia?.('(hover: none)').matches;
  const phone = window.matchMedia?.('(max-width: 640px)');
  const actions = new Map();
  // each building's own roof in the glyphs, once the style module (shared with the maps) is in
  let styleOf = null;

  // ---------------------------------------------------------------- search
  const input = h('input', {
    type: 'search', class: 'search-input', placeholder: C.short ? `Search ${C.short}` : 'Search the campus', autocomplete: 'off', spellcheck: 'false',
    enterkeyhint: 'search', role: 'combobox', 'aria-expanded': 'false', 'aria-controls': 'results', 'aria-autocomplete': 'list',
    'aria-label': 'Search buildings, departments and places',
  });
  const clearBtn = h('button', { class: 'icon-btn search-clear', type: 'button', 'aria-label': 'Clear', hidden: true, html: ICON.close });
  const list = h('ul', { class: 'results', id: 'results', role: 'listbox', 'aria-label': 'Places', hidden: true });
  const searchEl = h('div', { class: 'search paper' },
    h('label', { class: 'search-row' }, h('span', { class: 'search-icon', html: ICON.search }), input, clearBtn), list);

  // a press keeps the field focused, so the list stays open however long it lasts; the pick happens
  // on click, so a finger scrolling the list never picks what it started on (a pan sends no mousedown)
  const keepFocus = (el) => el.addEventListener('mousedown', (ev) => ev.preventDefault());
  const chip = (label, fn) => {
    const b = h('button', { type: 'button', class: 'chip' }, label);
    keepFocus(b);
    b.addEventListener('click', fn);
    return b;
  };
  const quickChips = () => quick.map((p) => chip(p.label, () => (p.place ? choose(p.place) : ask(p.ask))));
  const ask = (text) => { input.value = text; renderResults(); input.focus(); };
  const limit = () => (phone?.matches ? 6 : 7);

  function subOf(e, via) {
    const bits = [];
    if (via) bits.push(`also called ${via}`);
    const kind = e.short && !(e.name || '').includes(e.short) ? `${e.kindText} · ${e.short}` : e.kindText;
    if (kind) bits.push(kind);
    if (e.where) bits.push(e.where);
    return bits.join(' · ');
  }
  function renderResults() {
    const raw = input.value, q = raw.trim();
    clearBtn.hidden = !raw;
    list.replaceChildren();
    results = []; active = -1;
    if (!q || raw === shown) {
      // empty (or still showing the selected place): what most visitors look for
      if (document.activeElement !== input) return closeResults();
      if (!quick.length) return closeResults();
      list.append(h('li', { class: 'quick', role: 'presentation' }, quickChips()));
      return openResults();
    }
    let center = null;
    try { center = handlers.center?.() || null; } catch { center = null; }
    results = search(index, q, limit(), { near: center });
    const via = results.via || new Map();
    if (!results.length) {
      list.append(h('li', { class: 'none', role: 'presentation' },
        h('p', {}, 'Nothing called “', h('b', {}, q), '” on the map.'),
        quick.length ? h('div', { class: 'quick' }, h('span', { class: 'try' }, 'Try'), quickChips().slice(0, 4)) : null));
      return openResults();
    }
    active = 0;
    results.forEach((e, i) => {
      const sub = subOf(e, via.get(e));
      const li = h('li', { class: 'result', role: 'option', id: `res-${i}`, 'aria-selected': i === active ? 'true' : 'false' },
        h('span', { class: 'glyph', html: glyphFor(e, P, styleOf) }),
        h('span', { class: 'result-text' },
          h('span', { class: 'result-name', html: markMatch(e.name || e.kindText, q) }),
          sub ? h('span', { class: 'result-sub' }, sub) : null));
      keepFocus(li);
      li.addEventListener('click', () => choose(results[i]));
      list.append(li);
    });
    openResults();
    markActive();
  }
  function markActive() {
    [...list.querySelectorAll('.result')].forEach((li, i) => li.setAttribute('aria-selected', i === active ? 'true' : 'false'));
    if (active >= 0) { input.setAttribute('aria-activedescendant', `res-${active}`); list.querySelector(`#res-${active}`)?.scrollIntoView({ block: 'nearest' }); }
    else input.removeAttribute('aria-activedescendant');
  }
  function openResults() { list.hidden = false; input.setAttribute('aria-expanded', 'true'); }
  function closeResults() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  function choose(e) {
    if (!e) return;
    closeResults(); input.blur();
    handlers.pick?.(e);
  }
  input.addEventListener('input', renderResults);
  input.addEventListener('focus', () => { if (input.value && input.value === shown) input.select(); renderResults(); });
  input.addEventListener('blur', () => setTimeout(() => { if (document.activeElement !== input) closeResults(); }, 120));
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
      if (!results.length) return;
      ev.preventDefault();
      active = (active + (ev.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length; markActive();
    } else if (ev.key === 'Enter') { ev.preventDefault(); if (results.length) choose(results[Math.max(active, 0)]); }
    else if (ev.key === 'Escape') {
      ev.stopPropagation();
      if (!list.hidden) closeResults();
      else { if (input.value !== shown) { input.value = shown; clearBtn.hidden = !shown; } input.blur(); }
    }
  });
  clearBtn.addEventListener('click', () => {
    const wasSel = !!current && input.value === shown;
    input.value = ''; clearBtn.hidden = true;
    if (wasSel) handlers.close?.();
    input.focus(); renderResults();
  });

  // ---------------------------------------------------------------- view switch
  const b3 = h('button', { type: 'button', class: 'seg', 'aria-pressed': 'true', title: 'Illustrated 3D view', onclick: () => handlers.view?.('3d') }, '3D');
  const b2 = h('button', { type: 'button', class: 'seg', 'aria-pressed': 'false', title: 'Flat map', onclick: () => handlers.view?.('2d') }, '2D');
  const switchEl = h('div', { class: 'switch paper', role: 'group', 'aria-label': 'View' }, b3, b2);

  // ---------------------------------------------------------------- info card
  const card = createCard({
    palette: P, actions, styleOf: () => styleOf,
    handlers: {
      pick: (e) => handlers.pick?.(e), close: () => handlers.close?.(), showOther: () => handlers.showOther?.(),
      locate: (e) => handlers.locate?.(e) || '',
      near: (e) => { try { return handlers.near?.(e) || []; } catch (err) { console.error(err); return []; } },
      along: (e) => { try { return handlers.along?.(e) || []; } catch (err) { console.error(err); return []; } },
      photos: (e) => handlers.photos?.(e) || [],
      contribute: handlers.feedback ? (e) => openContribute(e) : null,
    },
  });
  // the card's box without its slide-in (offsets ignore transforms); null while it is not laid out
  // (closed, or hidden by another panel such as the directions card)
  const cardBox = () => {
    const el = card.el;
    if (el.hidden || !el.offsetHeight) return null;
    return { top: el.offsetTop, left: el.offsetLeft, right: el.offsetLeft + el.offsetWidth, width: el.offsetWidth };
  };
  const sheetVar = () => {
    const r = phone?.matches ? cardBox() : null;
    root.style.setProperty('--sheet', `${r ? Math.max(0, Math.round(root.clientHeight - r.top)) : 0}px`);
  };
  if (window.ResizeObserver) new ResizeObserver(sheetVar).observe(card.el);
  // another panel can hide the card by a class on the root (directions on phones): measure again then
  if (window.MutationObserver) new MutationObserver(sheetVar).observe(root, { attributes: true, attributeFilter: ['class'] });
  addEventListener('resize', sheetVar);
  function showCard(e) {
    current = e || null;
    card.show(current, { view, can3d });
    root.classList.toggle('has-card', !!current);
    sheetVar();
    // the field names the place (short form; the whole name on hover)
    if (document.activeElement !== input) {
      const was = input.value === shown;
      shown = current ? shortName(current) || current.kindText || '' : '';
      if (current?.short && shown.length > (phone?.matches ? 22 : 32)) shown = current.short;   // "SERC" fits the field
      if (was || current) { input.value = shown; clearBtn.hidden = !shown; }
      input.title = current?.name || '';
    }
  }

  // ---------------------------------------------------------------- map controls
  const compassBtn = h('button', { class: 'ctl compass paper', type: 'button', 'aria-label': 'Turn north up', title: touch ? 'North up' : 'North up (N)', html: compassSvg(P), onclick: () => { if (view === '3d') handlers.north?.(); } });
  const needle = compassBtn.querySelector('.needle');
  let needleDeg = 0;
  const homeHint = h('span', { class: 'ctl-hint paper', 'aria-hidden': 'true', hidden: true }, 'Whole campus');
  const homeBtn = h('button', { class: 'ctl home paper', type: 'button', 'aria-label': 'Whole campus', title: touch ? 'Whole campus' : 'Whole campus (H)', html: homeSvg(P), onclick: () => { hintHome(false); handlers.home?.(); } });
  const helpBtn = h('button', { class: 'ctl help-btn paper', type: 'button', 'aria-label': 'Help and map key', 'aria-expanded': 'false', 'aria-controls': 'help' }, '?');
  // round buttons that plugins add (walk mode, directions) go above the compass
  const keyBtn = h('button', { class: 'ctl key-btn paper', type: 'button', 'aria-label': 'Map key and index', title: 'Map key and index', 'aria-expanded': 'false', 'aria-controls': 'key', hidden: true,
    html: '<svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><rect x="3" y="4" width="4" height="3" rx=".6" fill="currentColor"/><rect x="3" y="8.5" width="4" height="3" rx=".6" fill="currentColor" opacity=".6"/><rect x="3" y="13" width="4" height="3" rx=".6" fill="currentColor" opacity=".35"/><path d="M9.5 5.5h7.500M9.5 10h7.500M9.5 14.500h7.500" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/></svg>' });
  const controls = h('div', { class: 'controls' }, keyBtn, compassBtn, h('span', { class: 'ctl-wrap' }, homeHint, homeBtn), helpBtn);
  const only3dBtns = [];
  // camera azimuth (0 = looking north): the needle turns the other way so it keeps pointing north
  function setCompass(rad) {
    const d = Math.round((rad * 180) / Math.PI);
    if (d !== needleDeg) { needleDeg = d; needle.setAttribute('transform', `rotate(${d})`); compassBtn.classList.toggle('turned', Math.abs(d) > 1); }
  }
  let hintTimer = 0;
  function hintHome(on) {
    clearTimeout(hintTimer);
    homeHint.hidden = !on;
    if (on) hintTimer = setTimeout(() => { homeHint.hidden = true; }, 4500);
  }

  // ---------------------------------------------------------------- help: how to, settings (the map key has its own panel, key.js)
  // the clock (3D): its round button and the day dial along the screen's edge (clock.js)
  const clock = createClock({ onTime: (m) => handlers.time?.(m), anchor: () => controls });
  controls.insertBefore(clock.button, compassBtn);

  // settings: detail. Auto picks a tier for this device and steps down if frames are slow;
  // Low / Medium / High stick in this browser.
  const LEVELS = ['auto', 'low', 'medium', 'high'], LEVEL_NAME = { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' };
  const detailBtns = LEVELS.map((v) => h('button', { type: 'button', class: 'seg', 'data-level': v, onclick: () => { setDetail(v); handlers.detail?.(v); } }, LEVEL_NAME[v]));
  function setDetail(lv, now) {
    for (const b of detailBtns) {
      b.setAttribute('aria-pressed', String(b.dataset.level === lv));
      if (b.dataset.level === 'auto') b.textContent = lv === 'auto' && now && LEVEL_NAME[now] ? `Auto (${LEVEL_NAME[now]})` : 'Auto';
    }
  }
  setDetail('auto');

  // settings: which side the round buttons sit on (left-handed: left), kept in this browser
  const HAND_KEY = 'campus-map.hand';
  let hand = 'right';
  try { if (localStorage.getItem(HAND_KEY) === 'left') hand = 'left'; } catch {}
  const handBtns = ['left', 'right'].map((v) => h('button', { type: 'button', class: 'seg', 'data-hand': v, onclick: () => setHand(v) }, v === 'left' ? 'Left' : 'Right'));
  function setHand(v) {
    hand = v; document.body.classList.toggle('lefty', v === 'left');
    for (const b of handBtns) b.setAttribute('aria-pressed', String(b.dataset.hand === v));
    try { localStorage.setItem(HAND_KEY, v); } catch {}
  }
  setHand(hand);
  const prefs = h('div', { class: 'prefs' },
    h('span', { class: 'detail-label', id: 'detail-label' }, 'Detail (3D)'),
    h('div', { class: 'segs', role: 'group', 'aria-labelledby': 'detail-label' }, detailBtns),
    h('span', { class: 'detail-label', id: 'hand-label' }, 'Buttons on the'),
    h('div', { class: 'segs', role: 'group', 'aria-labelledby': 'hand-label' }, handBtns));

  // install as an app: Chrome's offer (main.js keeps it) behind our button; on iPhone and iPad,
  // Safari has no offer, so say how. Once per browser, a small bar says it can be installed.
  const INSTALL_KEY = 'campus-map.install';
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installBtn = h('button', { class: 'btn primary install', type: 'button', hidden: true, onclick: () => install() }, 'Install the map as an app');
  const iosTip = 'To install: tap Share, then Add to Home Screen.';
  const installTip = h('p', { class: 'install-tip', hidden: true }, iosTip);
  const bar = h('div', { class: 'install-bar paper', role: 'status', hidden: true },
    h('span', {}, ios ? `Keep the map on your home screen. ${iosTip}` : 'Keep the map on your home screen, it opens offline too.'),
    ios ? null : h('button', { class: 'btn primary', type: 'button', onclick: () => install() }, 'Install'),
    h('button', { class: 'icon-btn', type: 'button', 'aria-label': 'Not now', html: ICON.close, onclick: () => hideBar(true) }));
  function hideBar(forGood) { bar.hidden = true; if (forGood) try { localStorage.setItem(INSTALL_KEY, 'off'); } catch {} }
  async function install() {
    const p = window.__installPrompt; if (!p) return;
    window.__installPrompt = null;
    p.prompt();
    try { await p.userChoice; } catch {}
    hideBar(true); refreshInstall();
  }
  function refreshInstall() {
    const can = !standalone() && (!!window.__installPrompt || ios);
    installBtn.hidden = !can || ios; installTip.hidden = !(can && ios);
    let off = false; try { off = localStorage.getItem(INSTALL_KEY) === 'off'; } catch {}
    if (!can) bar.hidden = true;
    else if (!off && bar.hidden && !bar.dataset.shown) { bar.dataset.shown = '1'; setTimeout(() => { if (!standalone()) bar.hidden = false; }, 6000); }
  }
  addEventListener('campus-install', refreshInstall);
  addEventListener('appinstalled', () => { window.__installPrompt = null; hideBar(true); refreshInstall(); });
  refreshInstall();
  const credit = h('span', {}, '© OpenStreetMap contributors (ODbL)');
  // "How this map is made": filled from the data (setMadeOf), hidden until then
  const madeOf = h('details', { class: 'made', hidden: true });
  const howText = (with3d) => (touch ? 'Drag to move, pinch to zoom.' : 'Drag to move, scroll to zoom.')
    + (with3d ? (touch ? ' In 3D, two fingers turn and tilt.' : ' In 3D, right-drag turns and tilts.') : '');
  const howTo = h('p', { class: 'help-first' }, howText(true));
  const walkHelp = h('p', { hidden: true });          // plugins' round buttons, explained
  const help = h('div', { class: 'help paper', id: 'help', role: 'dialog', 'aria-label': 'Help and map key', hidden: true },
    h('button', { class: 'icon-btn help-close', type: 'button', 'aria-label': 'Close help', html: ICON.close, onclick: () => setHelp(false) }),
    howTo,
    h('p', {}, `${touch ? 'Tap' : 'Click'} a building or a name to see what it is.`),
    walkHelp,
    h('p', {}, h('span', { class: 'help-ico', html: keyBtn.innerHTML }), ` ${C.text?.keyHelp || 'The map key: what the colours mean, and every department, residence and place to eat by group.'}`),
    h('p', {}, h('span', { class: 'help-ico', html: clock.button.innerHTML }), ' The time of day in 3D: drag the sun or moon along the line by the edge to see the campus at dawn, dusk or night. Tap the dot to come back to now.'),
    prefs, installBtn, installTip,
    touch ? null : h('p', { class: 'keys' }, [['/', 'search'], ['Esc', 'back'], ['N', 'north up'], ['H', 'whole campus']].map(([k, t]) => h('span', {}, h('kbd', {}, k), ` ${t}`))),
    madeOf,
    handlers.feedback ? h('p', { class: 'feedback' }, 'Seen something wrong? ',
      h('button', { class: 'linkish', type: 'button', 'data-contribute': '', onclick: () => openContribute(null) }, 'Help make this map')) : null,
    h('p', { class: 'credit' }, 'Drawn in code from open map data. ', credit, C.photos ? '. Photos from Wikimedia Commons and visitors, credited on each.' : '.'));
  let key = null;
  keyBtn.addEventListener('click', () => { if (!key) return; key.toggle(); keyBtn.setAttribute('aria-expanded', String(key.isOpen)); root.classList.toggle('has-key', key.isOpen); if (key.isOpen) setHelp(false); });
  const setHelp = (open) => { if (open) clock.open(false); help.hidden = !open; helpBtn.setAttribute('aria-expanded', String(open)); root.classList.toggle('has-help', open); };
  helpBtn.addEventListener('click', (ev) => { ev.stopPropagation(); setHelp(help.hidden); });
  clock.button.addEventListener('click', () => { if (clock.isOpen) setHelp(false); });
  document.addEventListener('pointerdown', (ev) => { if (!help.hidden && !help.contains(ev.target) && !helpBtn.contains(ev.target)) setHelp(false); });

  // ---------------------------------------------------------------- caption, frame, loader, toast
  // the caption: the campus's name and city (the pack's config.json), the data credit
  // the map data's credit, which its licence (ODbL) asks to keep in sight: one faint line
  const attribution = h('p', { class: 'attribution' },
    h('a', { href: 'https://www.openstreetmap.org/copyright', target: '_blank', rel: 'noopener' }, '© OpenStreetMap contributors'));
  const frameEl = h('div', { class: 'frame', 'aria-hidden': 'true' });
  const loaderText = h('p', { class: 'loader-text' }, 'Drawing the campus');
  const loader = h('div', { class: 'loader', role: 'status' },
    h('div', { class: 'loader-inner' }, h('p', { class: 'loader-title' }, C.short ? [C.short, C.city].filter(Boolean).join(' ') : C.name || ''), loaderText,
      h('div', { class: 'lanterns', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))));
  const toastEl = h('div', { class: 'toast paper', role: 'status', hidden: true });
  let toastTimer;

  // ---------------------------------------------------------------- help make this map (contribute.js)
  const contribute = handlers.feedback ? createContribute({ topics: handlers.topics || [], repos: handlers.repos || {}, link: (e, t) => handlers.feedback(e, t), pick: handlers.pinPick || null }) : null;
  function openContribute(e) { if (!contribute) return; setHelp(false); key?.close(); contribute.open(e); }
  // the sticker: an invitation on the bare map (hidden while a card or a panel is up); × puts it
  // away in this browser, the caption's Contribute link stays
  const STICKER_KEY = 'campus-map.sticker';
  let stickerOff = false;
  try { stickerOff = localStorage.getItem(STICKER_KEY) === 'off'; } catch {}
  const sticker = contribute && !stickerOff ? h('div', { class: 'contrib-sticker' },
    h('button', { class: 'sticker-go', type: 'button', 'data-contribute': '', onclick: () => openContribute(null) },
      h('span', { class: 'sticker-ico', html: ICON.pencil }), h('span', {}, 'Help map the campus')),
    h('button', { class: 'sticker-x', type: 'button', 'aria-label': 'Hide this', title: 'Hide this', html: ICON.close,
      onclick: () => { sticker.remove(); try { localStorage.setItem(STICKER_KEY, 'off'); } catch {} } })) : null;

  const top = h('div', { class: 'top' }, searchEl, switchEl);
  root.append(frameEl, top, card.el, help, clock.panel, bar, controls, attribution, ...(contribute ? [contribute.el] : []), ...(sticker ? [sticker] : []), toastEl, loader);

  import('../world3d/buildings/style.js').then((m) => {
    styleOf = m.styleOf;
    card.refresh();
    if (!list.hidden && results.length) renderResults();
  }).catch(() => {});

  return {
    showCard,
    addControl({ name, icon = '', label = name, onClick, only3d = false, help = '' }) {
      const b = h('button', { class: `ctl ${name}-btn paper`, type: 'button', 'aria-label': label, title: label, html: ICON[icon] || icon, onclick: () => onClick?.() });
      controls.insertBefore(b, keyBtn);
      if (only3d) { only3dBtns.push(b); b.hidden = view !== '3d' || !can3d; }
      if (help) { walkHelp.hidden = false; walkHelp.append(h('span', { class: 'help-ico', html: ICON[icon] || icon }), ` ${help} `); }
      return b;
    },
    onAction(name, fn, opts = {}) {
      if (typeof fn !== 'function') throw new Error(`ui.onAction(${name}): fn must be a function`);
      const label = opts.label || { directions: 'Directions', floors: 'Floors' }[name] || name;
      actions.set(name, { fn, label, icon: opts.icon, available: opts.available });
      card.refresh();
      return () => { if (actions.get(name)?.fn === fn) { actions.delete(name); card.refresh(); } };
    },
    insets() {
      const W = innerWidth, H = innerHeight;
      const t = Math.min(H * 0.4, top.getBoundingClientRect().bottom + 8);
      let l = 0, b = 0;
      const r = cardBox();
      if (r) {
        if (phone?.matches || r.width > W * 0.6) b = Math.min(H * 0.62, Math.max(0, H - r.top + 8));
        else l = Math.min(W * 0.5, r.right + 10);
      }
      // an open floor plan (src/floors): a column on the right, or a sheet at the bottom on phones
      let rr = 0;
      const fp = root.querySelector(':scope > .fl-panel, :scope > .key-panel:not([hidden])')?.getBoundingClientRect();
      if (fp && fp.width && fp.height) {
        if (fp.width > W * 0.6) b = Math.max(b, Math.min(H * 0.7, H - fp.top + 8));
        else if (fp.left > W / 2) rr = Math.min(W * 0.5, W - fp.left + 10);
      }
      return { l, t, r: rr, b };
    },
    setAttribution(text) { if (text) credit.textContent = text; },
    setTime: clock.setTime,
    setNow: clock.setNow,
    setDay: clock.setDay,
    setMadeOf({ buildings = 0, known = 0, manual = 0, gapFill = 0 } = {}) {
      if (!buildings) return;
      const pct = (n) => `${Math.round((100 * n) / buildings)}%`;
      madeOf.replaceChildren(h('summary', {}, 'How this map is made'),
        h('p', {}, 'Building outlines and names come from OpenStreetMap, the map volunteers draw.',
          gapFill ? ` Where it had none, outlines traced from satellite images fill in (${gapFill}).` : '',
          manual ? ` A few (${manual}) were added by hand from the campus's own map.` : ''),
        h('p', {}, `Heights: ${known} of ${buildings} buildings have a mapped or counted height. The rest (${pct(buildings - known)}) are estimated from their size and use, so a block can be a floor off. Nothing was surveyed.`),
        h('p', {}, 'The famous buildings are modelled by hand from photos. Everything is drawn in code: no 3D models or images.'));
      madeOf.hidden = false;
    },
    setIndex(ix) { index = ix || index; quick = quickFor(index); },
    setKey(data, ix) {
      key?.el.remove();
      key = createKey({ data, index: ix, palette: P, handlers: { ...handlers, closed: () => { keyBtn.setAttribute('aria-expanded', 'false'); root.classList.remove('has-key'); } } });
      root.insertBefore(key.el, controls);
      keyBtn.hidden = false;
      return key;
    },
    get key() { return key; },
    setCompass,
    setView(v) {
      view = v;
      b3.setAttribute('aria-pressed', String(v === '3d')); b2.setAttribute('aria-pressed', String(v === '2d'));
      root.dataset.view = v;
      compassBtn.disabled = v !== '3d';
      compassBtn.title = v === '3d' ? (touch ? 'North up' : 'North up (N)') : 'North is up';
      for (const b of only3dBtns) b.hidden = v !== '3d' || !can3d;
      clock.button.hidden = v !== '3d' || !can3d;
      if (clock.button.hidden) clock.open(false);
      if (v !== '3d') setCompass(0);
      card.refresh();
    },
    setDetail,
    hintHome,
    setLoading(text, { cover = true } = {}) {
      if (!text) { loader.classList.add('gone'); setTimeout(() => { if (loader.classList.contains('gone')) loader.hidden = true; }, 450); return; }
      loaderText.textContent = text;
      loader.hidden = false; loader.classList.toggle('light', !cover);
      void loader.offsetWidth; loader.classList.remove('gone');
    },
    toast(msg, ms = 6000) {
      toastEl.textContent = msg; toastEl.hidden = false;
      clearTimeout(toastTimer);
      if (ms) toastTimer = setTimeout(() => { toastEl.hidden = true; }, ms);
    },
    disable3d(reason) { can3d = false; b3.disabled = true; b3.title = reason; clock.button.hidden = true; clock.open(false); for (const b of only3dBtns) b.hidden = true; howTo.textContent = howText(false); card.refresh(); },
    focusSearch() { input.focus(); input.select(); },
    setQuery(text) { input.value = text || ''; shown = input.value; clearBtn.hidden = !input.value; },
    closePopups() {
      let was = false;
      if (!help.hidden) { setHelp(false); was = true; }
      if (clock.isOpen) { clock.open(false); was = true; }
      if (key?.isOpen) { key.close(); was = true; }
      if (contribute?.isOpen) { contribute.close(); was = true; }
      if (!list.hidden) { closeResults(); input.blur(); was = true; }
      return was;
    },
    isTyping: () => document.activeElement === input,
    contribute: (e) => openContribute(e || null),
  };
}
