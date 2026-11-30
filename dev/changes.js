// Dev view (?changes=1): what changed in the campus data since the last commit, drawn on the map.
// Reads .shots/changes-<pack>.json, written by `node tools/changes.mjs <pack> [ref]`. Not published.
//   green = added, orange = changed, red dashed = removed. Outlines show in the 2D map; the list
//   works in both views (a row flies to the place).
import { mapOverlay } from '../src/map2d/overlay.js';

const NS = 'http://www.w3.org/2000/svg';
const COL = { added: '#12a150', changed: '#e07b00', removed: '#d6336c' };
const CSS = `
.chg{position:absolute;left:12px;top:84px;z-index:30;width:270px;max-height:calc(100% - 230px);display:flex;flex-direction:column;background:#fffdf7;border:1.5px solid #3d3a35;border-radius:10px;font:13px/1.35 system-ui,sans-serif;color:#2b2925;box-shadow:0 2px 0 #3d3a35}
.chg h3{margin:0;padding:8px 10px;font-size:13px;display:flex;gap:8px;align-items:center;border-bottom:1px solid #d9d0bd}
.chg h3 span{flex:1}.chg h3 button{border:0;background:none;cursor:pointer;font-size:15px;padding:0 4px}
.chg ul{list-style:none;margin:0;padding:4px 0;overflow:auto}
.chg li{padding:5px 10px;cursor:pointer;display:grid;grid-template-columns:10px 1fr;gap:2px 8px}
.chg li:hover{background:#f3ead8}
.chg i{width:10px;height:10px;border-radius:2px;margin-top:4px}
.chg small{grid-column:2;color:#6b665c}
.chg.min ul{display:none}`;

export function changesPlugin() {
  let data = null, ov = null, panel = null, app = null;
  const el = (n, a = {}) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; };
  function draw() {
    if (!ov || !data) return;
    ov.g.querySelectorAll('.chg-mark').forEach(n => n.remove());
    for (const it of data.items) {
      const c = COL[it.change], g = el('g', { class: 'chg-mark' });
      if (it.ring) g.append(el('polygon', { points: it.ring.map(p => ov.toScreen(p[0], p[1]).join(',')).join(' '), fill: c, 'fill-opacity': it.change === 'added' ? 0.45 : 0.12, stroke: c, 'stroke-width': 3, 'stroke-dasharray': it.change === 'removed' ? '6 4' : '' }));
      const [sx, sy] = ov.toScreen(it.at[0], it.at[1]);
      if (!it.ring) g.append(el('circle', { cx: sx, cy: sy, r: 7, fill: c, stroke: '#fff', 'stroke-width': 2 }));
      g.append(el('circle', { cx: sx, cy: sy, r: 16, fill: 'none', stroke: c, 'stroke-width': 2, 'stroke-opacity': 0.7 }));
      ov.g.append(g);
    }
  }
  function attach() {
    if (ov || !window.map2d) return;
    ov = mapOverlay(window.map2d, app.el2d); ov.onMove(draw); draw();
  }
  function list() {
    const style = document.createElement('style'); style.textContent = CSS; document.head.append(style);
    panel = document.createElement('div'); panel.className = 'chg';
    const n = (c) => data.items.filter(i => i.change === c).length;
    panel.innerHTML = `<h3><span>Changes since ${data.ref}: ${n('added')} added, ${n('changed')} changed${n('removed') ? `, ${n('removed')} removed` : ''}</span><button title="Fold">–</button></h3><ul></ul>`;
    panel.querySelector('button').onclick = () => panel.classList.toggle('min');
    const ul = panel.querySelector('ul');
    for (const it of data.items) {
      const li = document.createElement('li');
      const dot = document.createElement('i'); dot.style.background = COL[it.change];
      const b = document.createElement('b'); b.textContent = `${it.name || it.id} · ${it.change} ${it.type}`;
      li.append(dot, b);
      if (it.what.length) { const s = document.createElement('small'); s.textContent = it.what.join(' · '); li.append(s); }
      li.onclick = () => { if (app.index.byId.has(it.id)) app.select(it.id, { fly: true }); else app.setCam?.({ x: it.at[0], y: it.at[1], span: 250 }); };
      ul.append(li);
    }
    app.elUi.append(panel);
  }
  return {
    name: 'changes',
    async setup(a) {
      app = a;
      const id = app.pack.id;
      try { data = await (await fetch(`.shots/changes-${id}.json`, { cache: 'no-store' })).json(); }
      catch { console.warn(`changes: no .shots/changes-${id}.json (run: node tools/changes.mjs ${id})`); }
    },
    afterView(v) { if (!data) return; if (!panel) list(); if (v === '2d') attach(); },
    afterSwitch(v) { if (data && v === '2d') attach(); },
  };
}
