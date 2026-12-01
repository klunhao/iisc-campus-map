// The clock (owner: ui): a round map button whose hands show the time the 3D view is drawn at, and
// its panel: the time in big digits (scroll on them for 15 minutes either way), a strip of the
// campus's day in its own sky colours to drag along, Sunrise / Noon / Sunset / Night, Now, and the
// Detail setting (passed in: it belongs with "how the 3D view looks").
//
//   const c = createClock({ onTime, detailRow, touch })
//   c.button, c.panel                 to place in the page
//   c.setTime(minutes, live, where)   minutes at the campus; live: following the clock; where: '' or 'at the campus'
//   c.setDay({ stops, marks })        stops: sky colours through the day (even steps from midnight);
//                                     marks: { sunrise, noon, sunset, night } in minutes (any may be null)
//   c.open(on?)  c.isOpen
//   onTime(minutes | null)            null: back to now
import { h, ICON } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const STEP = 15;

export function createClock({ onTime, detailRow, touch }) {
  // ---- the button: a small clock face
  const face = svg('svg', { viewBox: '-12 -12 24 24', width: 24, height: 24, 'aria-hidden': 'true' });
  face.append(svg('circle', { r: 9.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7 }));
  for (let i = 0; i < 12; i += 3) { const a = (i / 12) * Math.PI * 2; face.append(svg('line', { x1: Math.sin(a) * 7.6, y1: -Math.cos(a) * 7.6, x2: Math.sin(a) * 8.6, y2: -Math.cos(a) * 8.6, stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' })); }
  const hourHand = svg('line', { x1: 0, y1: 0, x2: 0, y2: -4.6, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' });
  const minHand = svg('line', { x1: 0, y1: 0, x2: 0, y2: -7, stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
  face.append(hourHand, minHand, svg('circle', { r: 1.2, fill: 'currentColor' }));
  const button = h('button', { class: 'ctl clock-btn paper', type: 'button', 'aria-label': 'Time of day and detail', title: 'Time of day and detail', 'aria-expanded': 'false', 'aria-controls': 'clock' });
  button.append(face);

  // ---- the panel
  const digits = h('span', { class: 'clk-digits' });
  const ampm = h('span', { class: 'clk-ampm' });
  const where = h('span', { class: 'clk-where' });
  const display = h('div', { class: 'clk-display', title: touch ? '' : 'Scroll to change the time' }, h('div', { class: 'clk-time' }, digits, ampm), where);
  const range = h('input', { type: 'range', min: '0', max: '1439', step: '5', class: 'clk-range', 'aria-label': 'Time of day at the campus',
    oninput: (ev) => onTime(Number(ev.target.value)) });
  const ticks = h('div', { class: 'clk-ticks', 'aria-hidden': 'true' }, ['12a', '6a', '12p', '6p', '12a'].map((t) => h('span', {}, t)));
  const nowBtn = h('button', { class: 'seg', type: 'button', onclick: () => onTime(null) }, 'Now');
  const chip = (label) => h('button', { class: 'clk-chip', type: 'button', hidden: true }, label);
  const chips = { sunrise: chip('Sunrise'), noon: chip('Noon'), sunset: chip('Sunset'), night: chip('Night') };
  const panel = h('div', { class: 'clock paper', id: 'clock', role: 'dialog', 'aria-label': 'Time of day and detail', hidden: true },
    h('button', { class: 'icon-btn help-close', type: 'button', 'aria-label': 'Close', html: ICON.close, onclick: () => open(false) }),
    display,
    h('div', { class: 'clk-strip' }, range, ticks),
    h('div', { class: 'clk-chips' }, Object.values(chips), nowBtn),
    detailRow);

  let minutes = 0;
  display.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const d = Math.sign(ev.deltaY || ev.deltaX) * STEP;
    if (d) onTime(((Math.round(minutes / STEP) * STEP + d) % 1440 + 1440) % 1440);
  }, { passive: false });

  function setTime(min, live, at = '') {
    minutes = min;
    const hr = Math.floor(min / 60), mn = min % 60;
    digits.textContent = `${(hr + 11) % 12 + 1}:${String(mn).padStart(2, '0')}`;
    ampm.textContent = hr < 12 ? 'am' : 'pm';
    where.textContent = live ? `Now${at ? ' ' + at : ''}` : at || '';
    if (document.activeElement !== range) range.value = String(min);
    nowBtn.setAttribute('aria-pressed', String(!!live));
    hourHand.setAttribute('transform', `rotate(${((min / 60) % 12) * 30})`);
    minHand.setAttribute('transform', `rotate(${mn * 6})`);
    button.classList.toggle('pinned', !live);
  }
  function setDay({ stops = [], marks = {} } = {}) {
    if (stops.length > 1) range.style.setProperty('--day', `linear-gradient(90deg, ${stops.map((c, i) => `${c} ${(i / (stops.length - 1) * 100).toFixed(1)}%`).join(', ')})`);
    for (const [k, b] of Object.entries(chips)) {
      const m = marks[k];
      b.hidden = m == null;
      b.onclick = m == null ? null : () => onTime(m);
    }
  }
  function open(on = panel.hidden) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(!!on));
  }
  button.addEventListener('click', (ev) => { ev.stopPropagation(); open(); });
  document.addEventListener('pointerdown', (ev) => { if (!panel.hidden && !panel.contains(ev.target) && !button.contains(ev.target)) open(false); });
  return { button, panel, setTime, setDay, open, get isOpen() { return !panel.hidden; } };
}
