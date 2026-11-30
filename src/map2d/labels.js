// Names on the 2D map (owner: map2d): buildings, landmarks with their pictograms (icons.js),
// green and blue places, roads, gates, places outside the wall and a few useful amenities.
// Screen-space SVG text in the map's label layer (a <g> translated to the view's offset), placed
// by priority with collision boxes; the selected building's name always shows, and the selection
// pin (a place that is not a building) takes the place of its name's pictogram or dot, the name
// moving under the pin, the way a picked place on a phone map reads.
//
//   const lab = createLabels({ data, layer, byId, landmarkIds })
//   lab.build()                       once, after the data is in
//   lab.layout(k, selected, clip, pin, avoid)  full placement (collisions, show and hide) at rest;
//                                     avoid: boxes (px from the layer's origin) names keep out of
//   lab.follow(k, selected, pin)      only move the names already shown (cheap: during a gesture)
//   lab.hit(px, py)                   id of the name under a point (px from the layer's origin), or null
// pin: [x, y] in campus metres or null.
import { palette as P } from '../palette.js';
import { ringArea, bboxOf, inPoly, pip, lineLength, along, f1 } from './geom.js';
import { icon } from './icons.js';

const NS = 'http://www.w3.org/2000/svg';
export const FONT = "'Iowan Old Style','Palatino Linotype',Palatino,'Book Antiqua',Georgia,serif";
const LANDMARK_RE = /^(Main Building|JRD Tata Memorial Library|JN Tata Auditorium|Faculty Club|Supercomputer Education and Research Centre|Centenary Visitors House)$/i;
const POI_KINDS = { restaurant: 'food', cafe: 'food', food_court: 'food', fast_food: 'food', bank: 'shop', atm: 'shop', post_office: 'shop', pharmacy: 'shop', books: 'shop', convenience: 'shop', stationery: 'shop', copyshop: 'shop', hairdresser: 'shop', library: 'place', theatre: 'place', memorial: 'place', artwork: 'place', bus_stop: 'place', kindergarten: 'place' };
const MAJOR = /^(trunk|primary|secondary|tertiary)/;
// pictograms: which place carries which drawing, until what zoom (px per m) it shows, and the
// name it goes by on the map
// scale: the drawing's size against the names (the Main Building is the hero); below: once the
// drawing gives way to the plan, the name moves this many metres south of the anchor so the plan
// (the tower, the statue's wall) stays in view
const ICONS = {
  w93585381: { icon: 'main', maxK: 1.55, scale: 1.32, below: 'footprint' },
  w37931109: { icon: 'library', maxK: 1.45, scale: 1.12 },
  w103539128: { icon: 'auditorium', maxK: 1.45, scale: 1.12 },
  w1319188521: { icon: 'gymkhana', maxK: 1.9, scale: 1.3, text: 'Gymkhana', type: 'lm', prio: 1.995e6, minK: 0 },
  n445607292: { icon: 'statue', maxK: 3.4, scale: 1.15, below: 10.5, type: 'b', prio: 1.99e6, minK: 0.75 },
};
const ICON_BY_NAME = [[/^Main Building$/i, 'w93585381'], [/^JRD Tata Memorial Library$/i, 'w37931109'], [/^JN Tata Auditorium$/i, 'w103539128'], [/^IISc Gymkhana$/i, 'w1319188521'], [/Tata Statue/i, 'n445607292']];
const TYPES = {
  lm: { fs: 13.5, w: 700, ls: 0.03, max: 16 }, hero: { fs: 16, w: 700, ls: 0.03, max: 16 }, gate: { fs: 10, w: 700, ls: 0.09, max: 20 },
  hood: { fs: 11.5, w: 500, ls: 0.2, max: 60, it: true }, b: { fs: 11.5, w: 600, ls: 0, max: 15 },
  area: { fs: 11.5, w: 500, ls: 0, max: 16, it: true }, water: { fs: 11.5, w: 500, ls: 0, max: 14, it: true },
  road: { fs: 10, w: 500, ls: 0.06, max: 60, it: true }, ctx: { fs: 10.5, w: 500, ls: 0.14, max: 60 },
  poi: { fs: 10, w: 500, ls: 0, max: 16 },
};
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const el = (name, attrs, parent) => {
  const e = document.createElementNS(NS, name);
  if (attrs) for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
};

function wrap(text, max) {
  const words = text.split(/\s+/), lines = [];
  let cur = '';
  for (const w of words) {
    if (cur && (cur + ' ' + w).length > max) { lines.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w;
  }
  if (cur) lines.push(cur);
  if (lines.length > 1 && lines[lines.length - 1].length < 4) { const last = lines.pop(); lines[lines.length - 1] += ' ' + last; }
  return lines;
}
function shortName(name) {
  let s = name.trim().replace(/^Department of /i, '');
  if (s.length > 30) s = s.replace(/\s*\([^)]*\)/g, '');
  return s.replace(/\s*,\s*IISc$/i, '');
}
// on a phone a building name that would take three lines goes by its short form (SERC, ICWaR)
const phoneWidth = () => typeof window !== 'undefined' && window.innerWidth < 520;
function nameOf(text, alt, phone) {
  const s = shortName(text);
  return phone && alt && alt !== s && wrap(s, TYPES.b.max).length >= 3 ? alt : s;
}
export const labelScale = (k) => clamp(0.94 + 0.07 * Math.log2(k), 0.84, 1.22);

export function createLabels({ data, layer, byId, landmarkIds }) {
  const labels = [], placed = [];
  const bb = data.meta.bbox;
  const mctx = document.createElement('canvas').getContext('2d');
  const iconFor = (id, text) => ICONS[id] ? id : (ICON_BY_NAME.find(([re]) => re.test(text || '')) || [])[1] || null;

  function addLabel(L) {
    const T = TYPES[L.type];
    L.lines = wrap(L.text, T.max).slice(0, 4);
    mctx.font = `${T.it ? 'italic ' : ''}${T.w} ${T.fs}px ${FONT}`;
    L.w = Math.max(...L.lines.map((s) => mctx.measureText(s).width + s.length * T.ls * T.fs));
    L.lh = T.fs * 1.14; L.h = L.lines.length * L.lh; L.fs = T.fs;
    L.minK ??= 0; L.oy ??= 0; L.angle ??= 0; L.on = false; L.tf = ''; L.icOn = null;
    if (L.icon) { L.ic = icon(L.icon); L.gap = 3.5; if (!L.ic) L.icon = null; }
    if (L.ic) {
      const I = Object.values(ICONS).find((q) => q.icon === L.icon) || {};
      L.icS = I.scale || 1;
      const b = I.below === 'footprint' ? byId.get(L.id) : null;
      L.below = b ? L.y - bboxOf(b.footprint)[1] : typeof I.below === 'number' ? I.below : 0;
    }
    labels.push(L);
    return L;
  }
  function labelEl(L) {
    if (L.el) return L.el;
    const g = el('g', { class: `m2d-l m2d-l-${L.type}` });
    if (L.ic) {
      L.icEl = el('g', { class: 'm2d-ic', transform: `translate(0 ${f1(-(L.gap + L.h / 2))}) scale(${L.icS})` }, g);
      L.icEl.innerHTML = L.ic.svg;
    }
    if (L.dot) L.dotEl = el('circle', { r: 3.4, cy: -L.oy, fill: L.dot, stroke: P.outline, 'stroke-width': 1, style: 'paint-order:normal' }, g);
    const t = el('text', null, g);
    L.lines.forEach((s, i) => { const ts = el('tspan', { x: 0, y: f1(-(L.lines.length - 1) * L.lh / 2 + i * L.lh + L.fs * 0.34) }, t); ts.textContent = s; });
    layer.appendChild(g);
    return (L.el = g);
  }

  function build() {
    const rank = [], phone = phoneWidth();
    const src = Array.isArray(data.labels) && data.labels.length ? data.labels : null;
    if (src) {
      // data.labels: { text, at, kind: 'building'|'area'|'road', priority (1 = most important), id, areaKind?, angle? }
      const roadById = new Map(data.roads.map((r) => [r.id, r])), ctxById = new Map((data.context?.roads || []).map((r) => [r.id, r]));
      for (const l of src) {
        const at = l.at, pr = l.priority ?? 2;
        if (!l.text || !Array.isArray(at) || l.areaKind === 'gate') continue;     // gates: from data.pois below, in their own style
        const ic = iconFor(l.id, l.text);
        if (l.kind === 'building' || (!l.kind && byId.has(l.id))) {
          const b = byId.get(l.id) || null, bonus = b ? { academic: 1.6, hall: 2.2, admin: 1.8, amenity: 1.2, residential: 0.3, utility: 0.4 }[b.kind] || 0.6 : 1;
          rank.push({ text: nameOf(l.text, l.short || b?.short, phone), x: at[0], y: at[1], id: b ? b.id : null, p1: pr <= 1, score: (4 - pr) * 1e5 + (b ? Math.min(9e4, Math.abs(ringArea(b.footprint)) * bonus) : 0), b, ic });
        } else if (l.kind === 'road') {
          const inside = roadById.get(l.id), r = inside || ctxById.get(l.id);
          if (!inside && /flyover|underpass|circle/i.test(l.text)) continue;
          let ang = (-(l.angle || 0) * 180) / Math.PI;
          while (ang > 90) ang -= 180; while (ang < -90) ang += 180;
          const outerRoad = !inside && /^(Dr\. )?CV Raman Road$|^MS Ramaiah Road$|^New BEL Road$/i.test(l.text);
          addLabel({ type: inside ? 'road' : 'ctx', text: inside ? l.text : l.text.replace(/^Dr\. /i, '').toUpperCase(), x: at[0], y: at[1], angle: ang, len: r ? lineLength(r.line) : 1e4, fit: true, id: l.id || null,
            prio: (inside ? 2e5 : outerRoad ? 8e5 : 3e5) - pr, minK: inside ? (pr <= 2 ? 1.05 : 1.5) : outerRoad ? 0 : pr <= 2 ? 0.3 : 0.4 });
        } else if (ic && ICONS[ic].type) {
          const I = ICONS[ic];
          addLabel({ type: I.type, text: I.text || l.text, x: at[0], y: at[1], id: l.id, icon: I.icon, iconMaxK: I.maxK, prio: I.prio, minK: I.minK });
        } else {
          const wet = l.areaKind === 'water' || l.areaKind === 'fountain', built = /residential|commercial|construction/.test(l.areaKind || '');
          addLabel({ type: wet ? 'water' : 'area', text: l.text, x: at[0], y: at[1], id: l.id || null, prio: 5e5 + (4 - pr) * 1e4, minK: pr <= 1 ? 0.3 : pr === 2 && !built ? 0.55 : 1.05 });
        }
      }
    } else {
      const seen = new Map();
      for (const b of data.buildings) {
        if (!b.name) continue;
        const area = Math.abs(ringArea(b.footprint)), list = seen.get(b.name) || [];
        const twin = list.find((o) => Math.hypot(o.b.centroid[0] - b.centroid[0], o.b.centroid[1] - b.centroid[1]) < 220);
        const bonus = { academic: 1.6, hall: 2.2, admin: 1.8, amenity: 1.2, residential: 0.3, utility: 0.4 }[b.kind] || 0.6;
        const rec = { text: shortName(b.label || b.name), x: b.centroid[0], y: b.centroid[1], id: b.id, score: area * bonus, b, ic: iconFor(b.id, b.name) };
        if (twin) { if (area > Math.abs(ringArea(twin.b.footprint))) Object.assign(twin, rec); continue; }
        list.push(rec); seen.set(b.name, list); rank.push(rec);
      }
    }
    for (const q of rank) if (q.id && landmarkIds.has(q.id)) q.score += 1e7 + (/^Main Building$/i.test(q.text) ? 1e7 : 0);
    rank.sort((a, b) => b.score - a.score);
    rank.forEach((q, i) => {
      const lm = q.id && landmarkIds.has(q.id), hero = /^Main Building$/i.test(q.text);
      const I = q.ic && ICONS[q.ic] && !ICONS[q.ic].type ? ICONS[q.ic] : null;
      addLabel({ type: hero ? 'hero' : lm ? 'lm' : 'b', text: q.text, x: q.x, y: q.y, id: q.id, prio: (lm ? 2e6 : 1e6) - i, icon: I ? I.icon : null, iconMaxK: I ? I.maxK : 0,
        minK: lm || q.p1 || (!src && i < 6) ? 0 : 0.16 + i * 0.015 });
    });

    if (!src) {
      // named green and blue places
      const names = new Set();
      for (const a of data.areas) {
        if (!a.name) continue;
        const area = Math.abs(ringArea(a.ring)), b = bboxOf(a.ring);
        let x = (b[0] + b[2]) / 2, y = (b[1] + b[3]) / 2;
        if (!inPoly(x, y, a.ring, a.holes)) { x = a.ring.reduce((s, p) => s + p[0], 0) / a.ring.length; y = a.ring.reduce((s, p) => s + p[1], 0) / a.ring.length; }
        const key = a.name + '|' + Math.round(x / 150) + '|' + Math.round(y / 150);
        if (names.has(key)) continue; names.add(key);
        const ic = iconFor(a.id, a.name);
        if (ic && ICONS[ic].type) { const I = ICONS[ic]; addLabel({ type: I.type, text: I.text || a.name, x, y, id: a.id, icon: I.icon, iconMaxK: I.maxK, prio: I.prio, minK: I.minK }); continue; }
        const built = a.kind === 'residential' || a.kind === 'commercial' || a.kind === 'construction';
        addLabel({ type: a.kind === 'water' || a.kind === 'fountain' ? 'water' : 'area', text: a.name, x, y, id: a.id, prio: 5e5 + Math.min(area, 4e4), minK: built ? 0.55 : area > 12000 ? 0.3 : area > 3000 ? 0.6 : 1.1 });
      }
      // road names, laid along the road
      const roadLabel = (roads, type, minK, prio, filter) => {
        const best = new Map();
        for (const r of roads) {
          if (!r.name || (filter && !filter(r))) continue;
          const len = lineLength(r.line), cur = best.get(r.name);
          if (!cur || len > cur.len) best.set(r.name, { r, len });
        }
        for (const [name, { r, len }] of best) {
          const p = along(r.line, len / 2);
          let ang = (Math.atan2(-p.uy, p.ux) * 180) / Math.PI;
          if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
          addLabel({ type, text: type === 'ctx' ? name.toUpperCase() : name, x: p.x, y: p.y, angle: ang, len, fit: true, prio, minK });
        }
      };
      roadLabel(data.roads, 'road', 1.5, 2e5);
      roadLabel(data.context?.roads || [], 'ctx', 0.3, 3e5, (r) => {
        if (!MAJOR.test(r.kind) || /flyover|underpass|circle/i.test(r.name)) return false;
        const m = r.line[r.line.length >> 1];
        return m[0] > bb[0] - 500 && m[0] < bb[2] + 500 && m[1] > bb[1] - 500 && m[1] < bb[3] + 500;
      });
    }
    // the statue is a POI in OSM: give it its pictogram even when data.labels leaves it out
    if (!labels.some((L) => L.icon === 'statue')) {
      const st = (data.pois || []).find((p) => /tata statue/i.test(p.name || ''));
      if (st) { const I = ICONS.n445607292; addLabel({ type: I.type, text: st.name, x: st.at[0], y: st.at[1], id: st.id, icon: I.icon, iconMaxK: I.maxK, prio: I.prio, minK: I.minK }); }
    }
    // gates: "which gate do I enter by" is the first question. The main ones (data priority 1)
    // rank under the landmarks and over every other name; the side gates name themselves from
    // a closer zoom, a closed one closer still. The name sits above the gate's dot, or below it,
    // or beside it, wherever it is free.
    for (const p of data.pois || []) {
      if (p.kind !== 'gate' || !p.name) continue;
      const pr = p.closed ? 3 : p.priority ?? 1;
      const L = addLabel({ type: 'gate', text: p.name.replace(/^IISc /i, '').toUpperCase(), x: p.at[0], y: p.at[1], id: p.id,
        prio: 1.5e6 - pr * 100 + (/^main gate$/i.test(p.name) ? 50 : 0), minK: pr <= 1 ? 0 : pr === 2 ? 0.75 : 1.2 });
      const dy = L.h / 2 + 5, dx = L.w / 2 + 8;
      L.oy = -dy; L.alts = [[0, dy], [dx, 0], [-dx, 0]];
    }
    // named places outside the wall (lakes, parks), in quiet italics
    for (const a of data.context?.areas || []) {
      if (!a.name || !/^(water|park|wood)$/.test(a.kind) || /lawn|volleyball/i.test(a.name)) continue;
      const q = bboxOf(a.ring); if ((q[2] - q[0]) * (q[3] - q[1]) < 9000) continue;
      addLabel({ type: a.kind === 'water' ? 'water' : 'hood', text: a.kind === 'water' ? a.name : a.name.toUpperCase(), x: (q[0] + q[2]) / 2, y: (q[1] + q[3]) / 2, prio: 2.5e5, minK: 0.25 });
    }
    // a few useful places
    const taken = new Set(data.buildings.filter((b) => b.name).map((b) => b.name.toLowerCase()));
    const poiSeen = new Set();
    for (const p of data.pois || []) {
      const cat = POI_KINDS[p.kind];
      if (!cat || !p.name || taken.has(p.name.toLowerCase()) || /tata statue/i.test(p.name) || !data.boundary.some((r) => pip(p.at[0], p.at[1], r))) continue;
      const key = p.name + '|' + Math.round(p.at[0] / 60) + '|' + Math.round(p.at[1] / 60);
      if (poiSeen.has(key)) continue; poiSeen.add(key);
      const dot = cat === 'food' ? P.highlight : cat === 'shop' ? P.paper : P.area.fountain;
      addLabel({ type: 'poi', text: p.name, x: p.at[0], y: p.at[1], oy: -12, dot, id: p.id, prio: 1e5 + (cat === 'food' ? 50 : cat === 'place' ? 80 : 0), minK: cat === 'place' ? 1.5 : 2 });
    }
    labels.sort((a, b) => b.prio - a.prio);
  }

  // where a label goes at zoom k: its transform and its collision box (px from the layer origin);
  // with pin, just under the pin's tip, without its pictogram or dot
  function geometry(L, k, s, pin, alt) {
    if (pin) {
      const cx = pin[0] * k, cy = -pin[1] * k + (L.h / 2 + 5) * s, hw = (L.w * s) / 2 + 4, hh = (L.h * s) / 2 + 4;
      return { withIcon: false, bare: true, box: [cx - hw, cy - hh, cx + hw, cy + hh, L], tf: `translate(${f1(cx)} ${f1(cy)}) scale(${s.toFixed(3)})` };
    }
    const withIcon = !alt && !!(L.ic && k < L.iconMaxK);
    const oy = alt ? alt[1] : withIcon ? L.gap + L.h / 2 : L.below ? (L.below * k) / s + L.h / 2 + 3 : L.oy;
    const cx = L.x * k + (alt ? alt[0] * s : 0), cy = -L.y * k + oy * s, pad = 4;
    const lines = L.lines.length;
    let hw = (Math.max(L.w, withIcon ? L.ic.w * L.icS : 0) * s) / 2 + pad, hh = (L.h * s) / 2 + pad - (lines > 1 ? 1 : 0);
    if (L.angle) { const a = (L.angle * Math.PI) / 180, c = Math.abs(Math.cos(a)), sn = Math.abs(Math.sin(a)); [hw, hh] = [hw * c + hh * sn, hw * sn + hh * c]; }
    const y0 = withIcon ? cy - (oy + L.ic.h * L.icS) * s - pad : cy - hh;
    const y1 = L.dot ? Math.max(cy + hh, -L.y * k + 5) : cy + hh;
    return { withIcon, box: [cx - hw, y0, cx + hw, y1, L], tf: `translate(${f1(cx)} ${f1(cy)})${L.angle ? ` rotate(${f1(L.angle)})` : ''} scale(${s.toFixed(3)})` };
  }
  function show(L, g, force) {
    const e = labelEl(L);
    if (g.tf !== L.tf) { e.setAttribute('transform', g.tf); L.tf = g.tf; }
    if (L.icEl && L.icOn !== g.withIcon) { L.icEl.setAttribute('display', g.withIcon ? 'inline' : 'none'); L.icOn = g.withIcon; }
    if (L.dotEl && L.dotOn !== !g.bare) { L.dotEl.setAttribute('display', g.bare ? 'none' : 'inline'); L.dotOn = !g.bare; }
    if (!L.on) { e.classList.add('on'); L.on = true; }
    if (L.sel !== !!force) { e.classList.toggle('m2d-l-sel', !!force); L.sel = !!force; }
  }
  function hide(L) { if (L.on) { L.el.classList.remove('on'); L.on = false; } }

  // clip: the screen in the layer's px [x0, y0, x1, y1]; names that would be cut by its edge wait
  // until the view moves them in (no half names along the frame)
  // the name that belongs to the pinned place: the selected building's when the pin is on it (a
  // tenant inside it), else a name anchored on the pin's point (places, gates) or the green or
  // blue place the pin was put on (the search pins an area at the mean of its outline's points)
  const areaById = new Map((data.areas || []).map((a) => [a.id, a]));
  const centres = new Map();
  const centreOf = (a) => {
    let c = centres.get(a);
    if (!c) { let x = 0, y = 0; for (const p of a.ring) { x += p[0]; y += p[1]; } centres.set(a, (c = [x / a.ring.length, y / a.ring.length])); }
    return c;
  };
  const PIN = { id: null };
  let pinnedL = null;
  function pinnedLabel(pin, k, forced) {
    if (!pin) return null;
    if (forced) return Math.hypot(forced.x - pin[0], forced.y - pin[1]) * k < 60 ? forced : null;
    for (const L of labels) {
      if (!L.id) continue;
      if (Math.hypot(L.x - pin[0], L.y - pin[1]) < 0.6) return L;
      const a = areaById.get(L.id), c = a && centreOf(a);
      if (c && Math.hypot(c[0] - pin[0], c[1] - pin[1]) < 0.6) return L;
    }
    return null;
  }
  const pinBox = (pin, k) => [pin[0] * k - 12, -pin[1] * k - 35, pin[0] * k + 12, -pin[1] * k + 2, PIN];

  function layout(k, selected, clip, pin, avoid) {
    const s = labelScale(k);
    placed.length = 0;
    const forced = (selected && labels.find((L) => L.id === selected)) || null;
    pinnedL = pinnedLabel(pin, k, forced);
    if (pin) placed.push(pinBox(pin, k));
    const first = forced || pinnedL;
    if (first) { first.alt = null; const g = geometry(first, k, s, first === pinnedL ? pin : null); placed.push(g.box); show(first, g, true); }
    const free = (b) => {
      if (clip && (b[0] < clip[0] || b[2] > clip[2] || b[1] < clip[1] || b[3] > clip[3])) return false;
      for (const q of placed) if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) return false;
      if (avoid) for (const q of avoid) if (b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]) return false;
      return true;
    };
    for (const L of labels) {
      if (L === first) continue;
      L.alt = null;
      if (k < L.minK || (L.fit && L.len * k < L.w * s + 14)) { hide(L); continue; }
      let g = geometry(L, k, s);
      if (!free(g.box)) {
        g = null;
        for (const a of L.alts || []) { const g2 = geometry(L, k, s, null, a); if (free(g2.box)) { g = g2; L.alt = a; break; } }
        if (!g) { hide(L); continue; }
      }
      placed.push(g.box);
      show(L, g, false);
    }
  }
  // during a gesture: keep the same names, just move them (no collision pass)
  function follow(k, selected, pin) {
    const s = labelScale(k);
    placed.length = 0;
    if (pin) placed.push(pinBox(pin, k));
    for (const L of labels) {
      if (!L.on) continue;
      const pinned = !!pin && L === pinnedL;
      if (!pinned && L.fit && L.len * k < L.w * s + 14) { hide(L); continue; }
      const g = geometry(L, k, s, pinned ? pin : null, L.alt);
      placed.push(g.box);
      show(L, g, (selected && L.id === selected) || pinned);
    }
  }
  function hit(px, py) {
    for (const q of placed) if (q[4].id && px > q[0] && px < q[2] && py > q[1] && py < q[3]) return q[4].id;
    return null;
  }
  return { labels, placed, build, layout, follow, hit };
}
