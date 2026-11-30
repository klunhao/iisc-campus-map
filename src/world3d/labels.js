// Place names over the 3D world: a screen-space DOM layer fed by data.labels, in the same
// serif and paper halo as the 2D map. Labels are projected while the camera moves (every other
// frame, and once more when it stops), shown by priority and zoom, culled where they collide or
// would sit under the app's round buttons and name card, and faded with distance. Only the
// names on screen are layers of their own (will-change); hidden ones are not painted at all.
// A wide view shows a budget of names (12, 5 on a phone: the Library and the Main Building
// always), picked by priority and then nearness to the middle of the screen; a long name that
// would take three lines goes by its short form (SERC, ICWaR) beyond 300 m of view, and in full
// close up or when picked. A road's name never lies across a building (it moves along its road),
// and a building cut away at a floor (floors3d.js sets world.cutawayId) loses its floating name.
// Also draws the pin for a selection that is not a building (gate, ATM, road, garden).
//
//   const labels = createLabels3D(world, data, host)
//   labels.update()              call once per frame (world.onFrame)
//   labels.select(entry | null)  search-index entry: forces its label on, pins non-buildings
//   labels.hit(clientX, clientY) -> { id, kind } | null   (label under a tap)
import { palette as P } from '../palette.js';

const FONT = "'Iowan Old Style','Palatino Linotype',Palatino,'URW Palladio L','Book Antiqua',Georgia,serif";
const short = (name) => { let s = name.trim().replace(/^Department of /i, ''); if (s.length > 30) s = s.replace(/\s*\([^)]*\)/g, ''); return s.replace(/\s*,\s*IISc$/i, ''); };

function injectStyle() {
  if (document.getElementById('l3d-style')) return;
  const halo = P.paper, h = (r) => [[r, 0], [-r, 0], [0, r], [0, -r], [r * 0.7, r * 0.7], [-r * 0.7, r * 0.7], [r * 0.7, -r * 0.7], [-r * 0.7, -r * 0.7]].map(([x, y]) => `${x}px ${y}px 0 ${halo}`).join(',');
  const s = document.createElement('style'); s.id = 'l3d-style';
  s.textContent = `
.l3d{position:absolute;inset:0;overflow:hidden;pointer-events:none;font-family:${FONT};color:${P.text}}
.l3d-l{position:absolute;left:0;top:0;white-space:pre;text-align:center;font-size:12px;line-height:1.14;font-weight:600;text-shadow:${h(1.6)},0 0 4px ${halo};visibility:hidden;opacity:0}
.l3d-on{visibility:visible;will-change:transform,opacity}
.l3d-lm{font-size:14.5px;font-weight:700;letter-spacing:.03em}
.l3d-hero{font-size:16.5px}
.l3d-hero::after,.l3d-pinned::after{content:'';display:block;width:1.5px;height:16px;margin:2px auto 0;background:${P.outlineSoft};box-shadow:0 0 0 1px ${halo}}
.l3d-area{font-style:italic;font-weight:500;color:#3f6a4a}
.l3d-water{font-style:italic;font-weight:500;color:#3d7386}
.l3d-road{font-size:10.5px;font-style:italic;font-weight:500;letter-spacing:.05em;color:#7a6248}
.l3d-site{font-style:italic;font-weight:500;color:#7a6a4a}
.l3d-gate{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${P.gate || '#b4553f'}}
.l3d-gate::before{content:'';display:block;width:9px;height:7px;margin:0 auto 2px;border:2px solid ${P.gate || '#b4553f'};border-bottom:0;border-radius:2px 2px 0 0;background:${halo}}
.l3d-gate.l3d-closed{color:#9a8a7c;font-weight:600}
.l3d-gate.l3d-closed::before{border-color:#9a8a7c;border-style:dashed}
.l3d-sel{color:#8f3d2c}
.l3d-pin{position:absolute;left:0;top:0;width:26px;height:34px;margin:-33px 0 0 -13px;opacity:0;will-change:transform;filter:drop-shadow(1.5px 2px 0 rgba(61,58,53,.25))}
`;
  document.head.appendChild(s);
}

// the Main Building's name stands on its tower, the leader ending on the finial
// (landmarks/main-building.js: MAIN.origin, the tower at u -0.6 v 1.2, finial 36.2 m)
const HERO_ID = 'w93585381', HERO_AT = [161.97, -435.77], HERO_H = 36.5;

export function createLabels3D(world, data, host) {
  injectStyle();
  const THREE = world.ctx.THREE, cam = world.camera;
  const layer = document.createElement('div'); layer.className = 'l3d'; layer.setAttribute('aria-hidden', 'true');
  host.appendChild(layer);
  const byB = new Map((data.buildings || []).map((b) => [b.id, b]));
  const mctx = document.createElement('canvas').getContext('2d');
  const items = [];
  const wrap = (text, max) => { const out = []; let cur = ''; for (const w of text.split(/\s+/)) { if (cur && (cur + ' ' + w).length > max) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; } if (cur) out.push(cur); return out.slice(0, 3); };
  // one way of writing a name: its lines and box
  function variant(o, text) {
    const fs = o.cls.includes('hero') ? 16.5 : o.cls.includes('lm') ? 14.5 : o.cls.includes('road') ? 10.5 : o.cls.includes('gate') ? 11 : 12;
    const lines = wrap(text, o.cls.includes('road') ? 40 : 17);
    mctx.font = `${/area|water|road|site/.test(o.cls) ? 'italic ' : ''}600 ${fs}px ${FONT}`;
    const w = Math.max(...lines.map((l) => mctx.measureText(o.cls.includes('gate') ? l.toUpperCase() : l).width * (o.cls.includes('gate') ? 1.12 : 1.04))) + 6;
    return { txt: lines.join('\n'), w, hh: lines.length * fs * 1.14 + (o.cls.includes('hero') ? 18 : 0) + (o.cls.includes('gate') ? 11 : 0), n: lines.length };
  }
  function add(o) {
    o.full = variant(o, o.text);
    o.alt = o.brief && o.brief !== o.text && o.full.n >= 3 ? variant(o, o.brief) : null;   // the short form, for three-line names
    o.cur = o.full; o.w = o.full.w; o.hh = o.full.hh; o.txt = o.full.txt;
    o.el = null; o.op = 0; o.px = o.py = NaN; o.box = null; o.sx = o.sy = o.opv = o.rank = 0; o.v = new THREE.Vector3(o.x, o.h, -o.y);
    items.push(o); return o;
  }
  function setBrief(o, on) {
    const w = on && o.alt ? o.alt : o.full;
    if (o.cur === w) return;
    o.cur = w; o.w = w.w; o.hh = w.hh; o.txt = w.txt;
    if (o.el) o.el.textContent = w.txt;
  }
  // a road's name is never printed across a building (Kadamba Path runs along the Main
  // Building's front steps): it moves along its road to the nearest spot 10 m clear of every
  // footprint, or is left out
  const fps = (data.buildings || []).filter((b) => b.footprint?.length > 2).map((b) => {
    const bb = [1e9, 1e9, -1e9, -1e9];
    for (const p of b.footprint) { bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]); }
    return { r: b.footprint, bb };
  });
  const clearOf = (x, y, m) => {
    for (const f of fps) {
      if (x < f.bb[0] - m || x > f.bb[2] + m || y < f.bb[1] - m || y > f.bb[3] + m) continue;
      const r = f.r; let inside = false;
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const a = r[i], b = r[j], dx = b[0] - a[0], dy = b[1] - a[1];
        if ((a[1] > y) !== (b[1] > y) && x < (dx * (y - a[1])) / dy + a[0]) inside = !inside;
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        if (Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy) < m) return false;
      }
      if (inside) return false;
    }
    return true;
  };
  const roadAt = (id, at) => {
    if (clearOf(at[0], at[1], 10)) return at;
    const r = (data.roads || []).find((q) => q.id === id);
    let best = null, bd = Infinity;
    for (let i = 1; r?.line && i < r.line.length; i++) {
      const a = r.line[i - 1], b = r.line[i], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8));
      for (let k = 0; k <= n; k++) {
        const x = a[0] + ((b[0] - a[0]) * k) / n, y = a[1] + ((b[1] - a[1]) * k) / n, d = Math.hypot(x - at[0], y - at[1]);
        if (d < bd && clearOf(x, y, 10)) { bd = d; best = [x, y]; }
      }
    }
    return best;
  };
  const LM = /^(Main Building|JRD Tata Memorial Library|JN Tata Auditorium|Faculty Club|Centenary Visitors House|Main Guest House)$/i;
  for (const l of data.labels || []) {
    if (!l.text || !Array.isArray(l.at)) continue;
    const pr = l.priority ?? 2;
    if (l.kind === 'area' && l.areaKind === 'gate') continue;     // gates are named from data.pois below
    if (l.kind === 'building') {
      const b = byB.get(l.id), hero = /^Main Building$/i.test(l.text), site = b?.tags?.building === 'construction';
      // the Main Building's name stands on its tower's finial, the rest over their roofs
      const tower = hero && l.id === HERO_ID, at = tower ? HERO_AT : l.at;
      add({ id: l.id, kind: 'building', text: short(l.text), brief: l.short || b?.short || null, x: at[0], y: at[1], h: tower ? HERO_H : hero ? 37.6 : (site ? 4 : (b?.height || 8)) + 5, pr: hero ? 0 : pr,
        cls: hero ? 'l3d-lm l3d-hero' : LM.test(l.text) ? 'l3d-lm' : site ? 'l3d-site' : '', always: hero || /Tata Memorial Library/i.test(l.text) });
    } else if (l.kind === 'road') {
      const inside = (data.roads || []).some((r) => r.id === l.id);
      if (!inside && /flyover|underpass|circle/i.test(l.text)) continue;
      const at = roadAt(l.id, l.at); if (!at) continue;
      add({ id: l.id, kind: 'road', text: l.text, x: at[0], y: at[1], h: 1.5, pr: inside ? Math.max(2, pr) + 1 : pr + 1, cls: 'l3d-road' });
    } else {
      const wet = l.areaKind === 'water' || l.areaKind === 'fountain', site = l.areaKind === 'construction';
      add({ id: l.id, kind: 'area', text: site && !/construction/i.test(l.text) ? `${l.text} (under construction)` : l.text, x: l.at[0], y: l.at[1], h: l.areaKind === 'wood' ? 20 : 3, pr, cls: wet ? 'l3d-water' : site ? 'l3d-site' : 'l3d-area' });
    }
  }
  // gates by the data's priority: 1 always (the main ways in), 2 a little closer, 3 close up; a
  // closed gate is drawn muted
  for (const p of data.pois || []) {
    if (p.kind !== 'gate' || !p.name) continue;
    const pr = Math.min(3, Math.max(1, p.priority ?? 1));
    add({ id: p.id, kind: 'poi', text: p.name.replace(/^IISc /i, ''), x: p.at[0], y: p.at[1], h: 6, pr: pr + (p.closed ? 1 : 0), cls: 'l3d-gate' + (p.closed ? ' l3d-closed' : ''), always: pr === 1 && !p.closed });
  }
  items.sort((a, b) => a.pr - b.pr);

  const pin = document.createElement('div'); pin.className = 'l3d-pin';
  pin.innerHTML = `<svg viewBox="0 0 26 34" width="26" height="34"><path d="M13 33C13 33 2 19.500 2 12a11 11 0 0 1 22 0c0 7.500-11 21-11 21z" fill="${P.lantern || '#ffd166'}" stroke="${P.outline}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="13" cy="12" r="3.6" fill="${P.paper}" stroke="${P.outline}" stroke-width="1.4"/></svg>`;
  layer.appendChild(pin);
  let marks = [];                                       // the map key's places: [{ el, x, y }]
  let pinAt = null, forced = null, extra = null, dirty = true, stale = false, odd = false, lastCut = null;
  const v = new THREE.Vector3(), placed = [], cand = [], last = new Float64Array(10);
  const byRank = (a, b) => a.rank - b.rank;
  // the app's fixed controls (the round buttons, the name card) keep names from under them;
  // their boxes are read at most once a second (and when the size changes)
  let keepOut = [], keepAt = -1e9, keepW = 0, keepH = 0;
  function keepOutRects(W, H) {
    const now = performance.now();
    if (now - keepAt < 1000 && keepW === W && keepH === H) return keepOut;
    keepAt = now; keepW = W; keepH = H;
    const hr = host.getBoundingClientRect(), list = [];
    for (const el of document.querySelectorAll('#ui .controls .ctl, #ui .attribution')) {
      const r = el.getBoundingClientRect();
      if (r.width && r.height) list.push([r.left - hr.left - 4, r.top - hr.top - 4, r.right - hr.left + 4, r.bottom - hr.top + 4]);
    }
    return (keepOut = list);
  }

  function elOf(o) {
    if (o.el) return o.el;
    const e = document.createElement('div'); e.className = 'l3d-l ' + o.cls; e.textContent = o.txt;
    layer.appendChild(e); return (o.el = e);
  }
  function hide(o) { if (o.op !== 0 && o.el) { o.el.classList.remove('l3d-on'); o.op = 0; } }

  // the view as ten numbers (lens, position, direction, size): no string built per frame
  function viewChanged(W, H) {
    const e = cam.matrixWorld.elements, pe = cam.projectionMatrix.elements;
    const n0 = pe[9], n1 = pe[5], n2 = e[12], n3 = e[13], n4 = e[14], n5 = e[8], n6 = e[9], n7 = e[10];
    if (Math.abs(n0 - last[0]) < 1e-4 && Math.abs(n1 - last[1]) < 1e-4 && Math.abs(n2 - last[2]) < 0.05 && Math.abs(n3 - last[3]) < 0.05
      && Math.abs(n4 - last[4]) < 0.05 && Math.abs(n5 - last[5]) < 1e-4 && Math.abs(n6 - last[6]) < 1e-4 && Math.abs(n7 - last[7]) < 1e-4
      && W === last[8] && H === last[9]) return false;
    last[0] = n0; last[1] = n1; last[2] = n2; last[3] = n3; last[4] = n4; last[5] = n5; last[6] = n6; last[7] = n7; last[8] = W; last[9] = H;
    return true;
  }
  function update() {
    const W = host.clientWidth, H = host.clientHeight; if (!W || !H) return;
    const cutId = world.cutawayId || null;
    if (cutId !== lastCut) { lastCut = cutId; dirty = true; }
    // moving: every other frame; once still, one more pass if the last move was skipped
    if (viewChanged(W, H)) { if (!dirty && (odd = !odd)) { stale = true; return; } }
    else if (!dirty && !stale) return;
    dirty = false; stale = false;
    const tgt = world.controls.target, dist = cam.position.distanceTo(tgt), span = dist * 2 * Math.tan((cam.fov * Math.PI) / 360);
    const small = W < 520 ? 1 : 0;                          // phones: one tier fewer, so names do not crowd
    const thin = world.ctx?.quality === 'low' && span < 520 ? 1 : 0;   // low detail: fewer names close in too
    const maxPr = Math.max(1, (span < 330 ? 4 : span < 520 ? 3 : span < 1100 ? 2 : 1) - small - thin);
    const fade0 = dist * 1.5 + 120, fade1 = dist * 2.3 + 260;
    const brief = span > 300, budget = span > 500 ? (small ? 5 : 12) : 1e9;
    placed.length = 0;
    const ko = keepOutRects(W, H);
    // where a name would stand on screen, and how strongly (false: off screen or faded out)
    const project = (o, force) => {
      v.copy(o.v).project(cam);
      if (v.z > 1 || v.z < -1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) return false;
      const d = cam.position.distanceTo(o.v);
      o.opv = force ? 1 : 1 - Math.min(1, Math.max(0, (d - fade0) / (fade1 - fade0)));
      if (o.opv < 0.05) return false;
      o.sx = (v.x * 0.5 + 0.5) * W; o.sy = (-v.y * 0.5 + 0.5) * H;
      return true;
    };
    const show = (o, force) => {
      const sx = o.sx, sy = o.sy;
      const x0 = sx - o.w / 2, y0 = sy - o.hh, box = o.box || (o.box = [0, 0, 0, 0, o]);
      box[0] = x0 - 3; box[1] = y0 - 2; box[2] = x0 + o.w + 3; box[3] = sy + 2;
      if (!force && (x0 < 8 || x0 + o.w > W - 8 || y0 < (small ? 62 : 14))) return hide(o), false;   // never cut by the frame or under the search box
      if (!force) for (const q of placed) if (box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]) return hide(o), false;
      if (!force) for (const q of ko) if (box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]) return hide(o), false;
      placed.push(box);
      const el = elOf(o), px = Math.round(sx), py = Math.round(sy);
      if (px !== o.px || py !== o.py) { el.style.transform = `translate(${px}px,${py}px) translate(-50%,-100%)`; o.px = px; o.py = py; }
      const op = Math.round(o.opv * 10) / 10;
      if (op !== o.op) { if (o.op === 0) el.classList.add('l3d-on'); el.style.opacity = String(op); o.op = op; }
      return true;
    };
    // the picked name first (in full), then the rest: the ones that always show, then by
    // priority and nearness to the middle of the screen, up to the view's budget
    if (forced) { setBrief(forced, false); if (forced.id !== cutId && project(forced, true)) show(forced, true); else hide(forced); }
    cand.length = 0;
    for (const o of items) {
      if (o === forced) continue;
      if (o.id === cutId || (!o.always && o.pr > maxPr)) { hide(o); continue; }
      setBrief(o, brief);
      if (!project(o, false)) { hide(o); continue; }
      const dx = o.sx - W / 2, dy = o.sy - H / 2;
      o.rank = (o.always ? 0 : o.pr + 1) * 1e8 + dx * dx + dy * dy;
      cand.push(o);
    }
    cand.sort(byRank);
    let shown = 0;
    for (const o of cand) {
      if (shown >= budget && !o.always) { hide(o); continue; }
      if (show(o, false)) shown++;
    }
    if (extra && extra !== forced) hide(extra);
    if (pinAt) {
      v.set(pinAt[0], 1.5, -pinAt[1]).project(cam);
      const ok = v.z < 1 && v.z > -1;
      pin.style.opacity = ok ? '1' : '0';
      if (ok) pin.style.transform = `translate(${Math.round((v.x * 0.5 + 0.5) * W)}px,${Math.round((-v.y * 0.5 + 0.5) * H)}px)`;
    } else pin.style.opacity = '0';
    for (const m of marks) {
      v.set(m.x, 2, -m.y).project(cam);
      const ok = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      m.el.style.opacity = ok ? '1' : '0';
      if (ok) m.el.style.transform = `translate(${Math.round((v.x * 0.5 + 0.5) * W)}px,${Math.round((-v.y * 0.5 + 0.5) * H)}px)`;
    }
  }

  return {
    update,
    select(entry) {
      if (forced) { forced.el?.classList.remove('l3d-sel', 'l3d-pinned'); }
      if (extra) { extra.el?.remove(); extra = null; }
      forced = null; pinAt = null; dirty = true;
      if (!entry) return;
      const bid = entry.buildingId && entry.type === 'building' ? entry.buildingId : null;
      forced = items.find((o) => o.id === (bid || entry.id)) || null;
      if (!bid && !forced?.cls.includes('gate')) pinAt = entry.at;
      if (!forced && entry.name) {
        const b = bid && byB.get(bid);
        extra = forced = add({ id: entry.id, kind: entry.type, text: short(entry.name), x: entry.at[0], y: entry.at[1], h: b ? (b.height || 8) + 5 : 14, pr: 9, cls: b ? '' : 'l3d-pinned' });
        items.pop();                                        // not part of the regular set
      }
      elOf(forced).classList.add('l3d-sel');
    },
    hit(cx, cy) {
      const r = host.getBoundingClientRect(), x = cx - r.left, y = cy - r.top;
      for (const q of placed) if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) return { id: q[4].id, kind: q[4].kind };
      return null;
    },
    refresh() { dirty = true; },
    // the map key's places: [{ id, at: [x, y], icon: svg }] or null
    markers(list) {
      for (const m of marks) m.el.remove();
      marks = (list || []).map((q) => {
        const el = document.createElement('div'); el.className = 'l3d-mark'; el.innerHTML = q.icon || ''; el.style.opacity = '0';
        layer.appendChild(el);
        return { el, x: q.at[0], y: q.at[1] };
      });
      dirty = true;
    },
  };
}
