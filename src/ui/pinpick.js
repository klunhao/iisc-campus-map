// Pin picking for "Something's missing or wrong" (owner: ui): before the feedback form opens, the
// person taps the 2D map where the place is. One pin or several (one report about a few missing
// places); tapping a pin again takes it away. "Next" opens the form with the pins attached.
//
//   const pp = createPinPick({ root, overlay, toLatLon, near, onDone, onEnd })
//   pp.start(entry | null)   entry: the place the report is about (it is in the wrong spot), or null
//   pp.cancel()   pp.active
//   overlay()            -> the 2D map's overlay (map2d/overlay.js), made when the 2D view is up
//   toLatLon(x, y)       -> [lat, lon]
//   near(x, y)           -> "40 m from Sarvam Complex" | "in Sarvam Complex" | ''
//   onDone(entry, pins)  pins: [{ x, y, lat, lon, near }]; called from the button's click, so it may open a tab
//   onEnd()              picking is over (done or cancelled)
import { h } from './dom.js';

const NS = 'http://www.w3.org/2000/svg';
const MAX = 12;
const svg = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };

export function createPinPick({ root, overlay, toLatLon, near, onDone, onEnd }) {
  let entry = null, pins = [], ov = null, offTap = null, offMove = null;
  const title = h('b', { class: 'pp-title' });
  const hint = h('span', { class: 'pp-hint' });
  const count = h('span', { class: 'pp-count' });
  const undo = h('button', { class: 'btn quiet', type: 'button', onclick: () => { pins.pop(); update(); } }, 'Undo');
  const cancelBtn = h('button', { class: 'btn quiet', type: 'button', onclick: () => cancel() }, 'Cancel');
  const next = h('button', { class: 'btn primary', type: 'button', onclick: () => finish() });
  const bar = h('div', { class: 'pinpick paper', role: 'dialog', 'aria-label': 'Mark the place on the map', hidden: true },
    title, hint, h('div', { class: 'pp-row' }, count, undo, cancelBtn, next));
  root.append(bar);

  function draw() {
    if (!ov) return;
    ov.g.querySelectorAll('.pp-pin').forEach(n => n.remove());
    pins.forEach((p, i) => {
      const [sx, sy] = ov.toScreen(p.x, p.y);
      const g = svg('g', { class: 'pp-pin', transform: `translate(${sx},${sy})` });
      g.append(svg('path', { d: 'M0 0 C-3 -8 -11 -12 -11 -21 a11 11 0 0 1 22 0 C11 -12 3 -8 0 0z', fill: '#e8553e', stroke: '#3d3a35', 'stroke-width': 1.6 }));
      const t = svg('text', { x: 0, y: -17, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#fff', 'font-family': 'system-ui, sans-serif' });
      t.textContent = String(i + 1); g.append(t);
      ov.g.append(g);
    });
  }
  function update() {
    const n = pins.length;
    count.textContent = n ? `${n} pin${n > 1 ? 's' : ''}` : 'No pin yet';
    undo.disabled = !n;
    next.textContent = n ? 'Next: describe it' : 'Skip the pin';
    hint.textContent = entry
      ? `Tap the map where ${entry.name || 'it'} really is.`
      : n >= MAX ? `That's the most for one report (${MAX}).`
        : 'Tap the map where it is. Several places missing? Drop a pin on each; tap a pin to take it away.';
    draw();
  }
  function tap(x, y) {
    if (!ov) return;
    const [sx, sy] = ov.toScreen(x, y);
    const hit = pins.findIndex(p => { const [px, py] = ov.toScreen(p.x, p.y); return Math.hypot(px - sx, py - 12 - sy) < 16; });
    if (hit >= 0) pins.splice(hit, 1);
    else if (entry) pins = [{ x, y }];                    // a place that moved has one right spot
    else if (pins.length < MAX) pins.push({ x, y });
    update();
  }
  function attach() {
    ov = overlay();
    if (!ov) return false;
    offTap = ov.onTap(tap); offMove = ov.onMove(draw);
    return true;
  }
  function start(e = null) {
    end();
    entry = e; pins = [];
    title.textContent = e ? `Where is ${e.name || 'this place'} really?` : 'Mark it on the map';
    if (!attach()) return false;
    bar.hidden = false; document.body.classList.add('pinning');
    update();
    return true;
  }
  function end() {
    offTap?.(); offMove?.(); offTap = offMove = null;
    if (ov) ov.g.querySelectorAll('.pp-pin').forEach(n => n.remove());
    const was = !bar.hidden;
    bar.hidden = true; document.body.classList.remove('pinning');
    if (was) onEnd?.();
  }
  function finish() {
    const out = pins.map(p => { const [lat, lon] = toLatLon(p.x, p.y); return { x: p.x, y: p.y, lat, lon, near: near(p.x, p.y) }; });
    const e = entry; end();
    onDone(e, out);
  }
  function cancel() { end(); }
  return { start, cancel, get active() { return !bar.hidden; } };
}
