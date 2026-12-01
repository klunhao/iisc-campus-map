// The clock (owner: ui): a round map button whose hands show the time the 3D view is drawn at, and
// beside it a slim vertical day bar: midnight at the top, the day going down, painted in the
// campus's own sky colours. Drag along it (or scroll, or the arrow keys) and the map changes as you
// go; a small pill on the bar says the time. Under it: Now, and the detail level (a tap steps
// Auto, Low, Medium, High).
//
//   const c = createClock({ onTime, onDetail, touch })
//   c.button, c.panel                 to place in the page
//   c.setTime(minutes, live, where)   minutes at the campus; live: following the clock; where: '' or 'at the campus'
//   c.setDay({ stops, marks })        stops: sky colours from midnight to midnight (even steps);
//                                     marks: { sunrise, sunset } in minutes (either may be null)
//   c.setDetail(level, now)           level: auto | low | medium | high; now: the tier Auto chose
//   c.open(on?)  c.isOpen
//   onTime(minutes | null)            null: back to now;  onDetail(level)
import { h } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const LEVELS = ['auto', 'low', 'medium', 'high'];
const NAME = { auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High' };
const label = (min) => { const hr = Math.floor(min / 60), mn = min % 60; return `${(hr + 11) % 12 + 1}:${String(mn).padStart(2, '0')} ${hr < 12 ? 'am' : 'pm'}`; };

export function createClock({ onTime, onDetail, touch }) {
  // ---- the button: a small clock face, its hands at the time shown
  const face = svg('svg', { viewBox: '-12 -12 24 24', width: 24, height: 24, 'aria-hidden': 'true' });
  face.append(svg('circle', { r: 9.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7 }));
  for (let i = 0; i < 12; i += 3) { const a = (i / 12) * Math.PI * 2; face.append(svg('line', { x1: Math.sin(a) * 7.6, y1: -Math.cos(a) * 7.6, x2: Math.sin(a) * 8.6, y2: -Math.cos(a) * 8.6, stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' })); }
  const hourHand = svg('line', { x1: 0, y1: 0, x2: 0, y2: -4.6, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' });
  const minHand = svg('line', { x1: 0, y1: 0, x2: 0, y2: -7, stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
  face.append(hourHand, minHand, svg('circle', { r: 1.2, fill: 'currentColor' }));
  const button = h('button', { class: 'ctl clock-btn paper', type: 'button', 'aria-label': 'Time of day', title: 'Time of day', 'aria-expanded': 'false', 'aria-controls': 'clock' });
  button.append(face);

  // ---- the day bar
  const pill = h('span', { class: 'clk-pill' });
  const thumb = h('span', { class: 'clk-thumb' }, pill);
  const sunMarks = h('span', { class: 'clk-marks', 'aria-hidden': 'true' });
  const bar = h('div', { class: 'clk-bar', role: 'slider', tabindex: '0', 'aria-label': 'Time of day at the campus', 'aria-valuemin': '0', 'aria-valuemax': '1439', 'aria-orientation': 'vertical' }, sunMarks, thumb);
  const ticks = h('div', { class: 'clk-ticks', 'aria-hidden': 'true' }, ['12a', '6a', '12p', '6p', '12a'].map((t) => h('span', {}, t)));
  const nowBtn = h('button', { class: 'clk-small', type: 'button', onclick: () => onTime(null) }, 'Now');
  let level = 'auto';
  const detailBtn = h('button', { class: 'clk-small clk-detail', type: 'button', title: 'Detail: tap for the next level',
    onclick: () => { level = LEVELS[(LEVELS.indexOf(level) + 1) % LEVELS.length]; onDetail?.(level); } });
  const panel = h('div', { class: 'clock paper', id: 'clock', role: 'dialog', 'aria-label': 'Time of day', hidden: true },
    h('div', { class: 'clk-track' }, bar, ticks), nowBtn, detailBtn);

  let minutes = 0, dragging = false;
  const place = () => { const t = minutes / 1440; thumb.style.top = `${(t * 100).toFixed(2)}%`; };
  const fromY = (y) => { const r = bar.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1439, ((y - r.top) / r.height) * 1440)) / 5) * 5 % 1440; };
  const step = (d) => onTime(((Math.round(minutes / 15) * 15 + d) % 1440 + 1440) % 1440);
  bar.addEventListener('pointerdown', (ev) => { dragging = true; bar.setPointerCapture(ev.pointerId); onTime(fromY(ev.clientY)); ev.preventDefault(); });
  bar.addEventListener('pointermove', (ev) => { if (dragging) onTime(fromY(ev.clientY)); });
  const stop = () => { dragging = false; };
  bar.addEventListener('pointerup', stop); bar.addEventListener('pointercancel', stop);
  bar.addEventListener('wheel', (ev) => { ev.preventDefault(); const d = Math.sign(ev.deltaY || ev.deltaX); if (d) step(d * 15); }, { passive: false });
  bar.addEventListener('keydown', (ev) => {
    const d = { ArrowDown: 15, ArrowRight: 15, ArrowUp: -15, ArrowLeft: -15, PageDown: 60, PageUp: -60 }[ev.key];
    if (d) { step(d); ev.preventDefault(); }
    else if (ev.key === 'Home') { onTime(0); ev.preventDefault(); } else if (ev.key === 'End') { onTime(1435); ev.preventDefault(); }
  });

  function setTime(min, live, at = '') {
    minutes = min;
    place();
    pill.textContent = label(min);
    bar.setAttribute('aria-valuenow', String(min)); bar.setAttribute('aria-valuetext', `${label(min)}${live ? ', now' : ''}${at ? ' ' + at : ''}`);
    nowBtn.setAttribute('aria-pressed', String(!!live));
    nowBtn.title = live ? `Following the clock${at ? ' ' + at : ''}` : 'Back to the time now';
    hourHand.setAttribute('transform', `rotate(${((min / 60) % 12) * 30})`);
    minHand.setAttribute('transform', `rotate(${(min % 60) * 6})`);
    button.classList.toggle('pinned', !live);
    button.title = `Time of day: ${label(min)}${live ? ' (now)' : ''}`;
  }
  function setDay({ stops = [], marks = {} } = {}) {
    if (stops.length > 1) bar.style.background = `linear-gradient(180deg, ${stops.map((c, i) => `${c} ${(i / (stops.length - 1) * 100).toFixed(1)}%`).join(', ')})`;
    sunMarks.replaceChildren(...['sunrise', 'sunset'].filter((k) => marks[k] != null).map((k) => h('i', { style: `top:${(marks[k] / 1440 * 100).toFixed(2)}%`, title: `${k === 'sunrise' ? 'Sunrise' : 'Sunset'} ${label(marks[k])}` })));
  }
  function setDetail(lv, now) {
    level = LEVELS.includes(lv) ? lv : 'auto';
    detailBtn.textContent = level === 'auto' && now ? `Auto · ${NAME[now] || now}` : NAME[level];
    detailBtn.setAttribute('aria-label', `Detail: ${detailBtn.textContent}. Tap for the next level`);
  }
  function open(on = panel.hidden) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(!!on));
    if (on) place();
  }
  button.addEventListener('click', (ev) => { ev.stopPropagation(); open(); });
  document.addEventListener('pointerdown', (ev) => { if (!panel.hidden && !panel.contains(ev.target) && !button.contains(ev.target)) open(false); });
  setDetail('auto');
  return { button, panel, setTime, setDay, setDetail, open, get isOpen() { return !panel.hidden; } };
}
