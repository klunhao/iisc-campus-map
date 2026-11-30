// A screen-space overlay for the 2D map (owner: nav; generic, any module may use it).
//
// map2d draws one SVG: its drawing in campus metres, then its labels in screen pixels. This adds
// two empty groups to it and keeps them in step with the map's view, using only the public API
// (view(), on('move')) and the container's size:
//   under   right above the map's drawing and below its labels (lines, areas: labels stay legible)
//   g       above everything (pins, markers)
// A map whose SVG is built some other way gets a separate <svg> above it instead (both groups in it).
//
//   const ov = mapOverlay(map, container)       one per (map, container); calling again returns it
//   ov.under, ov.g             <g>s to draw into, in px from the container's top-left, no pointer events
//   ov.view()                  { x, y, zoom, w, h }: map centre (campus metres), px per metre, size
//   ov.toScreen(x, y)          -> [sx, sy]     ov.fromScreen(sx, sy) -> [x, y]
//   ov.onMove(fn(view)) -> off       after every pan / zoom / resize of the map (once per frame)
//   ov.onTap(fn(x, y, ev)) -> off    a tap (not a drag or a pinch) on the map, in campus metres
//   ov.remove()
//
// Screen x = w/2 + (x - view.x) * zoom, screen y = h/2 - (y - view.y) * zoom (north up), the same
// transform map2d applies to its drawing, so the overlay and the map never drift apart.
const NS = 'http://www.w3.org/2000/svg';
const overlays = new WeakMap();
const group = (cls) => { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', cls); g.setAttribute('pointer-events', 'none'); return g; };

export function mapOverlay(map, container) {
  const per = overlays.get(container);
  if (per && per.map === map && per.ov.g.isConnected) return per.ov;

  const under = group('m2d-ov-under'), g = group('m2d-ov');
  const base = [...container.children].find(c => c.tagName.toLowerCase() === 'svg');
  const art = base && base.firstElementChild && base.firstElementChild.tagName.toLowerCase() === 'g' ? base.firstElementChild : null;
  let own = null;
  if (art) { art.after(under); base.appendChild(g); }
  else {
    own = document.createElementNS(NS, 'svg');
    own.setAttribute('class', 'm2d-overlay'); own.setAttribute('aria-hidden', 'true');
    own.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;overflow:hidden;pointer-events:none';
    own.append(under, g);
    if (base) base.after(own); else container.appendChild(own);
  }

  let V = null;
  const read = (v) => {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    const s = v || (typeof map.view === 'function' ? map.view() : map.getView());
    V = { x: s.x, y: s.y, zoom: s.zoom || 1, w, h };
    return V;
  };
  const fns = new Set();
  let alive = true;
  map.on('move', (v) => { if (!alive) return; read(v); for (const fn of fns) { try { fn(V); } catch (err) { console.error(err); } } });

  // taps: short, still, one finger
  const taps = new Set();
  let down = null, multi = false;
  const local = (e) => { const r = container.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const onDown = (e) => { if (down) multi = true; else { down = { id: e.pointerId, p: local(e), t: performance.now() }; multi = false; } };
  const onUp = (e) => {
    if (!down || down.id !== e.pointerId) return;
    const d = down; down = null;
    if (multi || e.type === 'pointercancel' || !taps.size) return;
    const p = local(e);
    if (Math.hypot(p[0] - d.p[0], p[1] - d.p[1]) > 6 || performance.now() - d.t > 600) return;
    const [x, y] = ov.fromScreen(p[0], p[1]);
    for (const fn of [...taps]) fn(x, y, e);
  };
  container.addEventListener('pointerdown', onDown, { passive: true });
  container.addEventListener('pointerup', onUp, { passive: true });
  container.addEventListener('pointercancel', onUp, { passive: true });

  const ov = {
    under, g, svg: own || base,
    view: () => V || read(),
    toScreen(x, y) { const v = V || read(); return [v.w / 2 + (x - v.x) * v.zoom, v.h / 2 - (y - v.y) * v.zoom]; },
    fromScreen(sx, sy) { const v = V || read(); return [v.x + (sx - v.w / 2) / v.zoom, v.y - (sy - v.h / 2) / v.zoom]; },
    onMove(fn) { fns.add(fn); return () => fns.delete(fn); },
    onTap(fn) { taps.add(fn); return () => taps.delete(fn); },
    remove() {
      alive = false; fns.clear(); taps.clear(); under.remove(); g.remove(); if (own) own.remove(); overlays.delete(container);
      container.removeEventListener('pointerdown', onDown); container.removeEventListener('pointerup', onUp); container.removeEventListener('pointercancel', onUp);
    },
  };
  overlays.set(container, { map, ov });
  return ov;
}
