// The clock (owner: ui): a round map button whose hands show the time the 3D view is drawn at, and
// the dial it opens, one of two by screen (CSS picks):
//   phones:  the wheel: half of a 24-hour disc showing from the screen's edge, its rim painted
//            with the day's sky, the sun at noon, the moon at midnight, stars along the night; the
//            thumb turns it (it follows the thumb exactly, keeps turning a little after a flick,
//            and ticks each hour on phones that can buzz). In its middle, a small picture of
//            the campus under the sky of the time shown, and the time
//   desktop: the watch: a day-and-night window like a watch's, where a disc turns the sun up by
//            day and the moon and stars at night, over a short day bar; drag either, or scroll
//            (a mouse wheel steps 15 minutes, a trackpad glides)
// When the time is not now, a dot (wheel) or "Back to now" (watch) goes back.
//
//   const c = createClock({ onTime, anchor })
//   c.button, c.panel                 to place in the page
//   c.setTime(minutes, live, where)   minutes at the campus; live: following the clock; where: '' or 'at the campus'
//   c.setNow(minutes)                 where now is (the shell knows the campus clock)
//   c.setDay({ stops, marks })        stops: sky colours from midnight to midnight (even steps);
//                                     marks: { sunrise, sunset } in minutes (either may be null)
//   c.open(on?)  c.isOpen
//   onTime(minutes | null)            null: back to now
//   anchor()                          -> the round buttons' column (the wheel sits above it)
import { h } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const svg = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
const label = (min) => { const hr = Math.floor(min / 60), mn = min % 60; return `${(hr + 11) % 12 + 1}:${String(mn).padStart(2, '0')} ${hr < 12 ? 'am' : 'pm'}`; };
const pct = (min) => `${(min / 1440 * 100).toFixed(2)}%`;
const wrap = (m) => ((m % 1440) + 1440) % 1440;
const nearest = (a, prev) => { while (a - prev > 180) a -= 360; while (a - prev < -180) a += 360; return a; };
const hexRgb = (s) => { const n = parseInt(String(s).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// a sun (disc and rays), a crescent moon, a four-point star
function sunSvg(size = 24) {
  const s = svg('svg', { viewBox: '-12 -12 24 24', width: size, height: size, class: 'dial-sun', 'aria-hidden': 'true' });
  const rays = svg('g', { stroke: '#e8a33d', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; rays.append(svg('line', { x1: Math.sin(a) * 7.6, y1: Math.cos(a) * 7.6, x2: Math.sin(a) * 10.4, y2: Math.cos(a) * 10.4 })); }
  s.append(rays, svg('circle', { r: 5.6, fill: '#ffd36b', stroke: '#c9822b', 'stroke-width': 1.2 }));
  return s;
}
function moonSvg(size = 24) {
  const s = svg('svg', { viewBox: '-12 -12 24 24', width: size, height: size, class: 'dial-moon', 'aria-hidden': 'true' });
  s.append(svg('circle', { r: 9, fill: '#0e1530', opacity: 0.35 }),
    svg('path', { d: 'M3.2 -7.4 A7.8 7.8 0 1 0 6.9 4.6 A6 6 0 1 1 3.2 -7.4 Z', fill: '#f4ecd0', stroke: '#b9ae8a', 'stroke-width': 0.9 }));
  return s;
}
const star = (r) => { const p = `M0 ${-r} Q${r * 0.18} ${-r * 0.18} ${r} 0 Q${r * 0.18} ${r * 0.18} 0 ${r} Q${-r * 0.18} ${r * 0.18} ${-r} 0 Q${-r * 0.18} ${-r * 0.18} 0 ${-r} Z`; const s = svg('svg', { viewBox: `${-r} ${-r} ${2 * r} ${2 * r}`, width: 2 * r, height: 2 * r, 'aria-hidden': 'true' }); s.append(svg('path', { d: p, fill: 'currentColor' })); return s; };

// the wheel (phones): radius, and where things sit on it (px from its middle)
const R = 92, R_BAND = 78;
// the watch (desktop): its window and the turning disc behind it
const W = 180, R_BODY = 60;
// the campus's low skyline on the watch's horizon: trees, roofs and the Main Building's tower
const SKYLINE = 'M0 10 L0 6 Q6 2 12 5 Q18 1 24 5 L30 5 L30 3 L44 3 L44 5 Q52 0 60 5 L70 5 L70 2 L78 2 L78 5 L84 5 L84 -2 L86 -5 L88 -2 L88 5 L94 5 L94 2 L104 2 L104 5 Q112 1 120 5 Q128 2 136 5 L142 5 L142 3 L154 3 L154 5 Q162 1 170 5 Q176 3 180 6 L180 10 Z';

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

  const slider = (cls, ...kids) => h('div', { class: cls, role: 'slider', tabindex: '0', 'aria-label': 'Time of day at the campus', 'aria-valuemin': '0', 'aria-valuemax': '1439' }, ...kids);
  const backToNow = (ev) => { ev.stopPropagation(); onTime(null); };

  // ---- the wheel (phones). Its middle sits on the screen's edge; the marker points at the time
  // shown, straight in from the edge. Later times lie below the marker, so the day runs down the
  // visible half as on a clock face, and the wheel follows the thumb.
  const band = h('span', { class: 'wheel-band' });
  const wheelDeco = h('span', { class: 'wheel-deco', 'aria-hidden': 'true' });
  const wheelNow = h('button', { class: 'wheel-now', type: 'button', 'aria-label': 'Back to now', title: 'Back to now', onclick: backToNow });
  const wheel = h('div', { class: 'wheel-disc' }, band, wheelDeco, wheelNow);
  const marker = h('span', { class: 'wheel-marker', 'aria-hidden': 'true' });
  // the middle: the campus under the sky of the time shown (it does not turn)
  const SCENE = 124;
  const art = svg('svg', { class: 'scene-art', viewBox: `0 0 ${SCENE} ${SCENE}`, width: SCENE, height: SCENE, 'aria-hidden': 'true' });
  for (const [x, y, r] of [[30, 11, 1.3], [46, 16, 1.1], [16, 22, 1.2], [9, 62, 1.2], [21, 69, 1], [55, 64, 1.4]]) art.append(svg('path', { class: 'scene-star', d: `M${x} ${y - r * 2}Q${x} ${y} ${x + r * 2} ${y}Q${x} ${y} ${x} ${y + r * 2}Q${x} ${y} ${x - r * 2} ${y}Q${x} ${y} ${x} ${y - r * 2}Z` }));
  art.append(
    svg('path', { class: 'scene-ground', d: 'M0 84 Q8 80 14 83 Q20 78 26 82 L30 82 L30 76 L56 76 L56 82 Q62 80 70 84 L70 124 L0 124 Z' }),
    svg('path', { class: 'scene-ground', d: 'M38 76 L38 67 L41 64 L41 61 L43 57 L45 61 L45 64 L48 67 L48 76 Z' }),
    ...[[33, 79], [37, 79], [49, 79], [53, 79], [42, 68], [33, 72.5], [53, 72.5]].map(([x, y]) => svg('rect', { class: 'scene-lit', x, y, width: 2, height: 2.2, rx: 0.4 })));
  const sTime = h('b', { class: 'scene-time' }), sAmpm = h('span', { class: 'scene-ampm' });
  const scene = h('span', { class: 'wheel-scene' }, art, h('span', { class: 'scene-read' }, sTime, sAmpm));
  const wheelFace = slider('wheel', wheel, scene, marker);
  const edge = h('div', { class: 'dial-wheel' }, wheelFace);

  // ---- the watch (desktop)
  const disc = h('span', { class: 'watch-disc' });
  const wSun = sunSvg(30), wMoon = moonSvg(28);
  disc.append(h('i', { class: 'watch-body', style: `top:${-R_BODY}px` }, wSun), h('i', { class: 'watch-body', style: `top:${R_BODY}px` }, wMoon));
  [[-70, 34, 4], [-55, 50, 3], [-40, 40, 4.5], [-25, 56, 3], [-8, 44, 3.5], [70, 44, 3], [55, 30, 4], [42, 54, 3], [26, 38, 4], [10, 26, 3]].forEach(([deg, r, size]) => {
    const a = (deg + 180) * Math.PI / 180;                     // the stars ride the moon's half
    disc.append(h('i', { class: 'watch-star', style: `left:${Math.sin(a) * r}px;top:${-Math.cos(a) * r}px` }, star(size)));
  });
  const ground = svg('svg', { class: 'watch-ground', viewBox: `0 -6 ${W} 16`, width: W, height: 16, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  ground.append(svg('path', { d: SKYLINE }));
  const win = h('div', { class: 'watch-win', 'aria-hidden': 'true' }, disc, ground);
  const bar = h('span', { class: 'watch-bar' });
  const barMarks = h('span', { class: 'watch-marks', 'aria-hidden': 'true' });
  const barThumb = h('span', { class: 'watch-thumb' });
  const barNow = h('i', { class: 'watch-now', title: 'Now' });
  const barTicks = h('span', { class: 'watch-ticks', 'aria-hidden': 'true' }, [[0, '12a'], [360, '6a'], [720, '12p'], [1080, '6p'], [1440, '12a']].map(([m, t]) => h('i', { style: `left:${pct(m)}` }, t)));
  const dayBar = h('div', { class: 'watch-track' }, bar, barMarks, barNow, barThumb);
  const wTime = h('b', { class: 'watch-time' });
  const wWhere = h('span', { class: 'watch-where' });
  const wBack = h('button', { class: 'linkish watch-back', type: 'button', onclick: backToNow }, 'Back to now');
  const watchFace = slider('watch-face', win, h('div', { class: 'watch-read' }, wTime, wWhere, wBack), dayBar, barTicks);
  const watch = h('div', { class: 'dial-watch paper' }, watchFace);

  const panel = h('div', { class: 'dial', id: 'clock', role: 'dialog', 'aria-label': 'Time of day', hidden: true }, edge, watch);

  // ---- state
  let minutes = 0, live = true, nowMin = null, day = [360, 1080], stops = [], marks = {};
  let side = 1, wheelRot = 0, discRot = 0, dragging = null, glide = 0, where = '';
  const isDay = (m) => m >= day[0] && m < day[1];
  const snap = (m) => wrap(Math.round(m / 5) * 5);
  const step = (d) => onTime(wrap(Math.round(minutes / 15) * 15 + d));

  // the wheel's geometry. side 1: on the right edge, marker at 9 o'clock, the day running
  // anticlockwise; side -1 (left-handed): mirrored. Angles in degrees, clockwise from the top.
  const markerAngle = () => (side > 0 ? 270 : 90);
  const onWheel = (m) => -side * m * 0.25;                       // a time's angle on the wheel itself
  const placeOn = (el, m, r) => { const a = onWheel(m) * Math.PI / 180; el.style.left = `${R + Math.sin(a) * r}px`; el.style.top = `${R - Math.cos(a) * r}px`; };
  const upright = (el) => el.classList.add('upright');           // kept level as the wheel turns

  function drawWheel() {
    side = document.body.classList.contains('lefty') ? -1 : 1;
    edge.classList.toggle('left', side < 0);
    if (stops.length > 1) {
      const n = stops.length - 1, list = side > 0 ? stops.slice().reverse() : stops;
      band.style.background = `conic-gradient(${list.map((c, i) => `${c} ${(i / n * 360).toFixed(1)}deg`).join(', ')})`;
    }
    const glyphs = [];
    const add = (m, r, kids, cls, title) => { const el = h('i', { class: cls, title: title || null }, kids); placeOn(el, m, r); glyphs.push(el); return el; };
    for (let hr = 0; hr < 24; hr++) if (hr % 12) { const t = add(hr * 60, R - 4, null, hr % 6 ? 'wheel-tick' : 'wheel-tick big'); t.style.rotate = `${onWheel(hr * 60)}deg`; }
    upright(add(720, R_BAND, sunSvg(26), 'wheel-body'));
    upright(add(0, R_BAND, moonSvg(24), 'wheel-body'));
    const night = [[day[1] + 40, day[0] + 1440 - 40]];
    for (const [a, b] of night) for (let i = 0; i < 9; i++) {
      const m = a + ((b - a) * (i + 0.5)) / 9;
      if (Math.abs(wrap(m) - 0) < 70 || Math.abs(wrap(m) - 1440) < 70) continue;   // leave room round the moon
      add(wrap(m), R_BAND + (i % 2 ? 6 : -5), star(i % 3 ? 2.6 : 3.6), 'wheel-star');
    }
    for (const k of ['sunrise', 'sunset']) if (marks[k] != null) {
      const el = add(marks[k], R_BAND, null, 'wheel-rise', `${k === 'sunrise' ? 'Sunrise' : 'Sunset'} ${label(marks[k])}`);
      el.style.rotate = `${onWheel(marks[k])}deg`;
    }
    wheelDeco.replaceChildren(...glyphs);
    if (nowMin != null) placeOn(wheelNow, nowMin, R - 5);
  }
  // the wheel's turn for a time: that time under the marker
  const rotFor = (m) => markerAngle() + side * m * 0.25;
  const minutesFor = (rot) => snap((rot - markerAngle()) * 4 * side);

  // the watch's turn: the sun on the left horizon at sunrise, at the top at midday, on the right at sunset
  function turn(m) {
    const [a, b] = day, len = b - a;
    if (m >= a && m <= b) return -90 + ((m - a) / len) * 180;
    return 90 + (wrap(m - b) / (1440 - len)) * 180;
  }
  // the sky colour at a time (from the day's stops)
  function skyAt(m) {
    if (stops.length < 2) return null;
    const f = (m / 1440) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(f)), t = f - i;
    const A = hexRgb(stops[i]), B = hexRgb(stops[i + 1]);
    return A.map((v, k) => Math.round(v + (B[k] - v) * t));
  }

  // ---- input. Wheel: the thumb turns it. The angle is measured round the wheel's middle (from
  // its box, which does not turn) and only the change since the last move is applied, so the
  // wheel stays under the thumb; the value snaps to 5 minutes but the wheel does not. A flick
  // keeps it turning, slowing down. Watch: a sideways drag turns the window (its width is half
  // a day); the day bar takes the spot under the pointer. Both: a mouse wheel steps 15 minutes,
  // a trackpad glides; arrow keys step. The map is told at most once a frame.
  let pending = null, frame = 0, spin = 0;
  const emit = (m) => { pending = m; if (!frame) frame = requestAnimationFrame(() => { frame = 0; if (pending != null) { const v = pending; pending = null; if (v !== minutes || !live) onTime(v); } }); };
  const angleAt = (ev) => { const r = wheelFace.getBoundingClientRect(); return Math.atan2(ev.clientX - (r.left + r.width / 2), -(ev.clientY - (r.top + r.height / 2))) * 180 / Math.PI; };
  const alongBar = (ev) => { const r = dayBar.getBoundingClientRect(); return snap(Math.max(0, Math.min(1439, ((ev.clientX - r.left) / r.width) * 1440))); };
  const hourOf = (rot) => Math.floor(((rot - markerAngle()) * 4 * side) / 60);
  function turnTo(rot, speed = 0) {                              // the wheel to an angle, the value after it
    const before = hourOf(wheelRot);
    wheelRot = rot;
    wheel.style.setProperty('--rot', `${rot}deg`);
    if (hourOf(rot) !== before && Math.abs(speed) < 0.6 && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(4);
    emit(minutesFor(rot));
  }
  function settle() { wheel.classList.remove('free'); setTime(pending ?? minutes, live, where); }
  function press(el, ev, kind) {
    if (ev.target.closest('button')) return;
    cancelAnimationFrame(spin); spin = 0;
    dragging = { kind, x: ev.clientX, from: minutes, a: kind === 'wheel' ? angleAt(ev) : 0, v: 0, t: performance.now() };
    try { el.setPointerCapture(ev.pointerId); } catch {}
    panel.classList.add('dragging'); ev.preventDefault();
    if (kind === 'wheel') wheel.classList.add('free');
    if (kind === 'bar') emit(alongBar(ev));
  }
  function drag(ev) {
    if (!dragging) return;
    if (dragging.kind === 'wheel') {
      const a = angleAt(ev), now = performance.now();
      const d = ((a - dragging.a + 540) % 360) - 180, dt = Math.max(1, now - dragging.t);
      dragging.a = a; dragging.t = now;
      dragging.v = dragging.v * 0.6 + (d / dt) * 0.4;             // degrees per ms, smoothed
      turnTo(wheelRot + d, dragging.v);
    } else if (dragging.kind === 'bar') emit(alongBar(ev));
    else emit(snap(dragging.from + (ev.clientX - dragging.x) * (720 / W)));
  }
  function release() {
    if (!dragging) return;
    const g = dragging; dragging = null; panel.classList.remove('dragging');
    if (g.kind !== 'wheel') return;
    let v = performance.now() - g.t < 80 ? g.v : 0;
    if (Math.abs(v) < 0.08 || matchMedia('(prefers-reduced-motion: reduce)').matches) return settle();
    let last = performance.now();
    const go = (now) => {
      const dt = Math.min(40, now - last); last = now;
      v *= Math.pow(0.94, dt / 16);
      turnTo(wheelRot + v * dt, v);
      if (Math.abs(v) > 0.01) spin = requestAnimationFrame(go); else { spin = 0; settle(); }
    };
    spin = requestAnimationFrame(go);
  }
  wheelFace.addEventListener('pointerdown', (ev) => press(wheelFace, ev, 'wheel'));
  watchFace.addEventListener('pointerdown', (ev) => press(watchFace, ev, dayBar.contains(ev.target) ? 'bar' : 'turn'));
  for (const el of [wheelFace, watchFace]) {
    el.addEventListener('pointermove', drag);
    el.addEventListener('pointerup', release); el.addEventListener('pointercancel', release);
    el.addEventListener('wheel', (ev) => {
      ev.preventDefault();
      const d = Math.abs(ev.deltaX) > Math.abs(ev.deltaY) ? ev.deltaX : ev.deltaY;
      const notch = ev.deltaMode !== 0 || (Math.abs(d) >= 50 && Number.isInteger(d));
      if (notch) { if (d) step(Math.sign(d) * 15); return; }
      glide += d * 0.8;                                         // trackpad: about a minute per pixel
      if (Math.abs(glide) >= 5) { const m = Math.trunc(glide / 5) * 5; glide -= m; emit(wrap(Math.round((pending ?? minutes) / 5) * 5 + m)); }
    }, { passive: false });
    el.addEventListener('keydown', (ev) => {
      const d = { ArrowDown: 15, ArrowRight: 15, ArrowUp: -15, ArrowLeft: -15, PageDown: 60, PageUp: -60 }[ev.key];
      if (d) { step(d); ev.preventDefault(); }
      else if (ev.key === 'Home') { onTime(0); ev.preventDefault(); } else if (ev.key === 'End') { onTime(1435); ev.preventDefault(); }
      else if (ev.key === 'Escape') { open(false); button.focus(); }
    });
  }

  // where the dials sit: the wheel just above the round buttons; the watch beside the clock
  // button, its middle level with it when there is room
  function fit() {
    const root = panel.parentElement?.getBoundingClientRect() || { top: 0, height: innerHeight };
    const a = anchor?.(), b = button.getBoundingClientRect(), rb = root.top + root.height;
    if (a) panel.style.setProperty('--wheel-top', `${Math.max(40, a.getBoundingClientRect().top - root.top - 2 * R - 18)}px`);
    const hgt = watch.getBoundingClientRect().height;
    if (b.height && hgt) panel.style.setProperty('--watch-bottom', `${Math.max(12, rb - (b.top + b.height / 2) - hgt / 2)}px`);
  }
  addEventListener('resize', () => { if (!panel.hidden) fit(); });

  function setTime(min, isLive, at = '') {
    minutes = min; live = !!isLive; where = at;
    // the wheel: while a thumb or a flick turns it, it stays where they put it; else the nearest way round
    if (!(dragging?.kind === 'wheel' || spin)) { wheelRot = nearest(rotFor(min), wheelRot); wheel.style.setProperty('--rot', `${wheelRot}deg`); }
    const [hm, ap] = label(min).split(' ');
    sTime.textContent = hm; sAmpm.textContent = ap;
    // the watch
    discRot = nearest(turn(min), discRot);
    disc.style.transform = `rotate(${discRot}deg)`;
    const sky = skyAt(min);
    if (sky) {
      const lum = sky[0] * 0.3 + sky[1] * 0.59 + sky[2] * 0.11;
      for (const el of [win, scene]) {
        el.style.setProperty('--sky', `rgb(${sky})`);
        el.style.setProperty('--stars', String(Math.max(0, Math.min(1, (150 - lum) / 90))));
        el.classList.toggle('dark', lum < 110);
      }
    }
    barThumb.style.left = pct(min);
    wTime.textContent = label(min);
    wWhere.textContent = live ? (where ? `now, ${where}` : 'now') : where;
    wheelNow.hidden = barNow.hidden = wBack.hidden = live;
    edge.classList.toggle('night', !isDay(min));
    for (const el of [wheelFace, watchFace]) { el.setAttribute('aria-valuenow', String(min)); el.setAttribute('aria-valuetext', `${label(min)}${live ? ', now' : ''}${where ? ' ' + where : ''}`); }
    hourHand.setAttribute('transform', `rotate(${((min / 60) % 12) * 30})`);
    minHand.setAttribute('transform', `rotate(${(min % 60) * 6})`);
    button.classList.toggle('pinned', !live);
    button.title = `Time of day: ${label(min)}${live ? ' (now)' : ''}`;
  }
  function setNow(min) {
    nowMin = min;
    placeOn(wheelNow, min, R - 5);
    barNow.style.left = pct(min);
  }
  function setDay({ stops: s = [], marks: mk = {} } = {}) {
    stops = s; marks = mk;
    if (stops.length > 1) {
      const n = stops.length - 1;
      bar.style.background = `linear-gradient(90deg, ${stops.map((c, i) => `${c} ${(i / n * 100).toFixed(1)}%`).join(', ')})`;
    }
    if (marks.sunrise != null && marks.sunset != null) day = [marks.sunrise, marks.sunset];
    barMarks.replaceChildren(...['sunrise', 'sunset'].filter((k) => marks[k] != null)
      .map((k) => h('i', { class: 'watch-rise', style: `left:${pct(marks[k])}`, title: `${k === 'sunrise' ? 'Sunrise' : 'Sunset'} ${label(marks[k])}` })));
    drawWheel();
    setTime(minutes, live);
  }
  function open(on = panel.hidden) {
    panel.hidden = !on;
    button.setAttribute('aria-expanded', String(!!on));
    if (on) {
      if ((document.body.classList.contains('lefty') ? -1 : 1) !== side) { drawWheel(); wheelRot = rotFor(minutes); setTime(minutes, live); }
      fit(); requestAnimationFrame(fit);
    }
  }
  button.addEventListener('click', (ev) => { ev.stopPropagation(); open(); });
  document.addEventListener('pointerdown', (ev) => { if (!panel.hidden && !edge.contains(ev.target) && !watch.contains(ev.target) && !button.contains(ev.target)) open(false); });
  return { button, panel, setTime, setNow, setDay, open, get isOpen() { return !panel.hidden; } };
}
