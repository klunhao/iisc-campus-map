// The clock (owner: ui): a round map button whose hands show the time the 3D view is drawn at, and
// the dial it opens: a thin line of the campus's day hugging the side of the screen, midnight at
// the top, painted in its own sky colours, with stars along the night and a half sun on the
// horizon at sunrise and sunset. The thumb is the sun by day and the moon by night; drag it (or
// scroll, or the arrow keys) and the map changes as you go. A small pill says the time; the notch
// marks the time now, and tapping it goes back to now.
//
//   const c = createClock({ onTime, anchor })
//   c.button, c.panel                 to place in the page
//   c.setTime(minutes, live, where)   minutes at the campus; live: following the clock; where: '' or 'at the campus'
//   c.setDay({ stops, marks })        stops: sky colours from midnight to midnight (even steps);
//                                     marks: { sunrise, sunset } in minutes (either may be null)
//   c.open(on?)  c.isOpen
//   onTime(minutes | null)            null: back to now
//   anchor()                          -> the element the dial ends above (the round buttons)
import { h } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const label = (min) => { const hr = Math.floor(min / 60), mn = min % 60; return `${(hr + 11) % 12 + 1}:${String(mn).padStart(2, '0')} ${hr < 12 ? 'am' : 'pm'}`; };
const pct = (min) => `${(min / 1440 * 100).toFixed(2)}%`;

// a sun (disc and rays) and a crescent moon, 24 px
function sunSvg() {
  const s = svg('svg', { viewBox: '-12 -12 24 24', width: 24, height: 24, class: 'dial-sun', 'aria-hidden': 'true' });
  const rays = svg('g', { stroke: '#e8a33d', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rays.append(svg('line', { x1: Math.sin(a) * 7.6, y1: Math.cos(a) * 7.6, x2: Math.sin(a) * 10.4, y2: Math.cos(a) * 10.4 })); }
  s.append(rays, svg('circle', { r: 5.6, fill: '#ffd36b', stroke: '#c9822b', 'stroke-width': 1.2 }));
  return s;
}
function moonSvg() {
  const s = svg('svg', { viewBox: '-12 -12 24 24', width: 24, height: 24, class: 'dial-moon', 'aria-hidden': 'true' });
  s.append(svg('circle', { r: 9, fill: '#0e1530', opacity: 0.35 }),
    svg('path', { d: 'M3.2 -7.4 A7.8 7.8 0 1 0 6.9 4.6 A6 6 0 1 1 3.2 -7.4 Z', fill: '#f4ecd0', stroke: '#b9ae8a', 'stroke-width': 0.9 }));
  return s;
}
const star = (r) => { const p = `M0 ${-r} Q${r * 0.18} ${-r * 0.18} ${r} 0 Q${r * 0.18} ${r * 0.18} 0 ${r} Q${-r * 0.18} ${r * 0.18} ${-r} 0 Q${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`; const s = svg('svg', { viewBox: `${-r} ${-r} ${2 * r} ${2 * r}`, width: 2 * r, height: 2 * r, 'aria-hidden': 'true' }); s.append(svg('path', { d: p, fill: 'currentColor' })); return s; };
const horizon = () => { const s = svg('svg', { viewBox: '-8 -6 16 8', width: 16, height: 8, 'aria-hidden': 'true' }); s.append(svg('path', { d: 'M-4.5 1 A4.5 4.5 0 0 1 4.5 1 Z', fill: '#ffc977', stroke: '#c9822b', 'stroke-width': 0.9 }), svg('line', { x1: -7.5, y1: 1.2, x2: 7.5, y2: 1.2, stroke: 'currentColor', 'stroke-width': 1.1, 'stroke-linecap': 'round' })); return s; };

export function createClock({ onTime, anchor }) {
  // ---- the button: a small clock face, its hands at the time shown
  const face = svg('svg', { viewBox: '-12 -12 24 24', width: 24, height: 24, 'aria-hidden': 'true' });
  face.append(svg('circle', { r: 9.5, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.7 }));
  for (let i = 0; i < 12; i += 3) { const a = (i / 12) * Math.PI * 2; face.append(svg('line', { x1: Math.sin(a) * 7.6, y1: -Math.cos(a) * 7.6, x2: Math.sin(a) * 8.6, y2: -Math.cos(a) * 8.6, stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' })); }
  const hourHand = svg('line', { x1: 0, y1: 0, x2: 0, y2: -4.6, stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round' });
  const minHand = svg('line', { x1: 0, y1: 0, x2: 0, y2: -7, stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linecap': 'round' });
  face.append(hourHand, minHand, svg('circle', { r: 1.2, fill: 'currentColor' }));
  const button = h('button', { class: 'ctl clock-btn paper', type: 'button', 'aria-label': 'Time of day', title: 'Time of day', 'aria-expanded': 'false', 'aria-controls': 'clock' });
  button.append(face);

  // ---- the dial
  const line = h('span', { class: 'dial-line' });
  const deco = h('span', { class: 'dial-deco', 'aria-hidden': 'true' });
  const ticks = h('span', { class: 'dial-ticks', 'aria-hidden': 'true' }, [[360, '6a'], [720, '12p'], [1080, '6p']].map(([m, t]) => h('i', { style: `top:${pct(m)}` }, t)));
  const nowMark = h('button', { class: 'dial-now', type: 'button', 'aria-label': 'Back to now', title: 'Back to now', onclick: (ev) => { ev.stopPropagation(); onTime(null); } });
  const pill = h('span', { class: 'dial-pill' });
  const sun = sunSvg(), moon = moonSvg();
  const thumb = h('span', { class: 'dial-thumb' }, sun, moon, pill);
  const track = h('div', { class: 'dial-track', role: 'slider', tabindex: '0', 'aria-label': 'Time of day at the campus', 'aria-valuemin': '0', 'aria-valuemax': '1439', 'aria-orientation': 'vertical' },
    line, deco, ticks, nowMark, thumb);
  const panel = h('div', { class: 'dial', id: 'clock', role: 'dialog', 'aria-label': 'Time of day', hidden: true }, track);

  let minutes = 0, live = true, dragging = false, day = [360, 1080];
  const isDay = (m) => m >= day[0] && m < day[1];
  const fromY = (y) => { const r = track.getBoundingClientRect(); return Math.round(Math.max(0, Math.min(1439, ((y - r.top) / r.height) * 1440)) / 5) * 5 % 1440; };
  const step = (d) => onTime(((Math.round(minutes / 15) * 15 + d) % 1440 + 1440) % 1440);
  track.addEventListener('pointerdown', (ev) => { if (ev.target === nowMark) return; dragging = true; track.setPointerCapture(ev.pointerId); onTime(fromY(ev.clientY)); ev.preventDefault(); });
  track.addEventListener('pointermove', (ev) => { if (dragging) onTime(fromY(ev.clientY)); });
  const stop = () => { dragging = false; panel.classList.remove('dragging'); };
  track.addEventListener('pointerdown', () => panel.classList.add('dragging'));
  track.addEventListener('pointerup', stop); track.addEventListener('pointercancel', stop);
  track.addEventListener('wheel', (ev) => { ev.preventDefault(); const d = Math.sign(ev.deltaY || ev.deltaX); if (d) step(d * 15); }, { passive: false });
  track.addEventListener('keydown', (ev) => {
    const d = { ArrowDown: 15, ArrowRight: 15, ArrowUp: -15, ArrowLeft: -15, PageDown: 60, PageUp: -60 }[ev.key];
    if (d) { step(d); ev.preventDefault(); }
    else if (ev.key === 'Home') { onTime(0); ev.preventDefault(); } else if (ev.key === 'End') { onTime(1435); ev.preventDefault(); }
  });

  // the dial runs from under the top bar down to just above the round buttons
  function fit() {
    const a = anchor?.();
    if (!a) return;
    const top = a.getBoundingClientRect().top, H = panel.parentElement?.getBoundingClientRect() || { top: 0, height: innerHeight };
    panel.style.setProperty('--dial-bottom', `${Math.max(80, H.top + H.height - top + 14)}px`);
  }
  addEventListener('resize', () => { if (!panel.hidden) fit(); });

  function setTime(min, isLive, at = '') {
    minutes = min; live = !!isLive;
    thumb.style.top = pct(min);
    pill.textContent = label(min);
    const d = isDay(min); sun.style.display = d ? '' : 'none'; moon.style.display = d ? 'none' : '';
    nowMark.hidden = live;
    track.setAttribute('aria-valuenow', String(min)); track.setAttribute('aria-valuetext', `${label(min)}${live ? ', now' : ''}${at ? ' ' + at : ''}`);
    hourHand.setAttribute('transform', `rotate(${((min / 60) % 12) * 30})`);
    minHand.setAttribute('transform', `rotate(${(min % 60) * 6})`);
    button.classList.toggle('pinned', !live);
    button.title = `Time of day: ${label(min)}${live ? ' (now)' : ''}`;
  }
  // where the notch for now sits (the shell knows the campus clock)
  function setNow(min) { nowMark.style.top = pct(min); }
  function setDay({ stops = [], marks = {} } = {}) {
    if (stops.length > 1) line.style.background = `linear-gradient(180deg, ${stops.map((c, i) => `${c} ${(i / (stops.length - 1) * 100).toFixed(1)}%`).join(', ')})`;
    if (marks.sunrise != null && marks.sunset != null) day = [marks.sunrise, marks.sunset];
    const glyphs = [];
    // stars over the night: a few before dawn, a few after dusk
    const night = [[0, day[0] - 50], [day[1] + 50, 1440]];
    const spots = [0.12, 0.38, 0.62, 0.86];
    for (const [a, b] of night) if (b - a > 60) spots.forEach((f, i) => glyphs.push(h('i', { class: `dial-star s${i % 3}`, style: `top:${pct(a + (b - a) * f)}` }, star(i % 2 ? 3 : 4.2))));
    for (const k of ['sunrise', 'sunset']) if (marks[k] != null) glyphs.push(h('i', { class: 'dial-rise', style: `top:${pct(marks[k])}`, title: `${k === 'sunrise' ? 'Sunrise' : 'Sunset'} ${label(marks[k])}` }, horizon()));
    deco.replaceChildren(...glyphs);
    setTime(minutes, live);
  }
  function open(on = panel.hidden) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(!!on));
    if (on) fit();
  }
  button.addEventListener('click', (ev) => { ev.stopPropagation(); open(); });
  document.addEventListener('pointerdown', (ev) => { if (!panel.hidden && !panel.contains(ev.target) && !button.contains(ev.target)) open(false); });
  return { button, panel, setTime, setNow, setDay, open, get isOpen() { return !panel.hidden; } };
}
