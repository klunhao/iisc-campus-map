// Small DOM helpers, icons and map-key glyphs for the app shell (owner: ui).
// Glyphs draw a place the way the maps draw it: a building with its own roof (tiled, flat
// terrace with a coloured fascia, tall glazed block, building site), a dot for a place, a
// patch for an area, a stroke for a road. Colours come from the palette and, for buildings,
// from styleOf(b) (src/world3d/buildings/style.js) once it has loaded, so a result row looks
// like the roof you see on the map.

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// The query's words, in bold where they start a word of the text ("phys" in "Department of Physics").
export function markMatch(text, query) {
  const toks = String(query || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/[^a-z0-9]+/).filter(t => t.length > 0);
  const src = String(text || '');
  if (!toks.length) return esc(src);
  const plain = src.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const marks = new Array(src.length).fill(false);
  const re = /[a-z0-9]+/g;
  let m;
  while ((m = re.exec(plain))) {
    let best = 0;
    for (const t of toks) if (m[0].startsWith(t) && t.length > best && (t.length > 1 || m.index === 0)) best = t.length;
    for (let i = 0; i < best; i++) marks[m.index + i] = true;
  }
  let out = '', open = false;
  for (let i = 0; i < src.length; i++) {
    if (marks[i] && !open) { out += '<b>'; open = true; }
    if (!marks[i] && open) { out += '</b>'; open = false; }
    out += esc(src[i]);
  }
  return open ? out + '</b>' : out;
}

const S = (inner, size = 20, vb = '0 0 20 20') => `<svg viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true" focusable="false">${inner}</svg>`;
const line = 'fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"';

export const ICON = {
  search: S(`<circle cx="8.6" cy="8.6" r="5.4" ${line}/><path d="M12.8 12.9l4.4 4.3" ${line}/>`, 18),
  close: S(`<path d="M5 5l10 10M15 5L5 15" ${line}/>`, 16),
  pencil: S(`<path d="M4 16l1-4 8-8 3 3-8 8-4 1zM11.5 5.5l3 3" ${line}/>`, 16),
  out: S(`<path d="M6 3H3v10h10v-3M9 3h4v4M13 3L7.5 8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`, 11, '0 0 16 16'),
  chevron: S(`<path d="M8 5l5 5-5 5" ${line}/>`, 14),
  pin: S(`<path d="M8 14.5S3.5 9.6 3.5 6.5a4.5 4.5 0 0 1 9 0c0 3.1-4.5 8-4.5 8z" ${line}/><circle cx="8" cy="6.5" r="1.6" fill="currentColor"/>`, 16),
  // walking route: two stops and the way between them
  route: S(`<path d="M5 15.5c3.200 0 2.600-6.500 5.300-8.200 1.700-1.100 3.500-.400 4.700-.300" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-dasharray="0.100 3.100"/><circle cx="5" cy="15.500" r="2" fill="currentColor"/><path d="M15.500 3.200v6.300" stroke="currentColor" stroke-width="1.600" stroke-linecap="round"/><path d="M15.500 3.200l3.200 1.300-3.200 1.300" fill="currentColor" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/>`, 16),
  // walk mode: a small person striding
  walker: S(`<circle cx="11.300" cy="3.600" r="1.700" fill="currentColor"/><path d="M7.400 17.600l2.300-5.400 2.300 2V17.600M6.200 10.300l1.400-3.600 3-.7 2 2.800 2.600 1.200M9.700 12.200l.9-5.500" ${line}/>`, 21),
  // floor plans: three stacked storeys
  floors: S(`<path d="M10 3.500l7 3.300-7 3.300-7-3.300z" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path d="M3 10.200l7 3.300 7-3.300M3 13.600l7 3.300 7-3.300" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linecap="round" stroke-linejoin="round"/>`, 16),
  // the other view
  view2d: S(`<path d="M3 5.500l4.500-2 5 2 4.500-2v11l-4.500 2-5-2-4.500 2z" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path d="M7.500 3.500v11M12.500 5.500v11" stroke="currentColor" stroke-width="1.300"/>`, 16),
  view3d: S(`<path d="M10 2.800l6.500 3.500v7.400L10 17.200l-6.500-3.500V6.300z" fill="none" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/><path d="M3.500 6.300L10 9.800l6.500-3.500M10 9.800v7.400" fill="none" stroke="currentColor" stroke-width="1.300" stroke-linejoin="round"/>`, 16),
};

// Compass needle (rotated by the shell) with an N drawn as strokes, so no font is needed.
export const compassSvg = (P) => S(`<g class="needle"><path d="M0 -6.800L2.800 0.400H-2.800Z" fill="${P.roof?.admin || '#b4553f'}" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>`
  + `<path d="M0 7.600L2.800 0.400H-2.800Z" fill="${P.paper || '#f3ead8'}" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>`
  + `<path d="M-1.700 -8.300V-11.900L1.700 -8.300V-11.900" fill="none" stroke="currentColor" stroke-width="1.100" stroke-linecap="round" stroke-linejoin="round"/></g>`, 32, '-12.500 -12.500 25 25');

// Home: the Main Building's front with its tower, the campus emblem (and the favicon's).
export const homeSvg = (P) => S(`<path d="M3.200 17.300v-5.600h15.600v5.600z" fill="${P.plaster || '#f4e7cf'}" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/>`
  + `<path d="M2.200 11.900l2.800-2.500h12l2.800 2.500z" fill="${P.roofTile?.[0] || '#c96f53'}" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/>`
  + `<path d="M8.700 17.300V8.200h4.600v9.100" fill="${P.plaster || '#f4e7cf'}" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/>`
  + `<path d="M8.200 8.400L11 4.300l2.800 4.100z" fill="${P.roofTile?.[0] || '#c96f53'}" stroke="currentColor" stroke-width="1.200" stroke-linejoin="round"/>`
  + `<path d="M11 4.300V2.300" stroke="currentColor" stroke-width="1.100" stroke-linecap="round"/><path d="M10 17.300v-3h2v3" fill="none" stroke="currentColor" stroke-width="1"/>`, 27, '0 0 22 20');

// ---------------------------------------------------------------- glyphs
// shape: 'tile' | 'flat' | 'modern' | 'site' | 'shelter' | 'dot' | 'gate' | 'area' | 'road'
export function glyphSvg(shape, c = {}, size = 20) {
  const ink = c.ink || '#3d3a35', k = 'stroke-width="1.200" stroke-linejoin="round"';
  switch (shape) {
    case 'tile': return S(`<rect x="3.500" y="9.200" width="13" height="7.300" rx=".8" fill="${c.wall}" stroke="${ink}" ${k}/><path d="M2.300 9.800L6 5.200h8l3.700 4.600z" fill="${c.roof}" stroke="${ink}" ${k}/>`, size);
    case 'flat': return S(`<rect x="3" y="6.500" width="14" height="10" rx=".8" fill="${c.wall}" stroke="${ink}" ${k}/><rect x="3" y="6.500" width="14" height="2.600" fill="${c.fascia || c.roof}" stroke="${ink}" ${k}/><path d="M6 12.200h2.400M10.600 12.200H14" stroke="${ink}" stroke-width="1.100" stroke-linecap="round" opacity=".55"/>`, size);
    case 'modern': return S(`<rect x="5" y="2.800" width="10" height="13.700" rx=".8" fill="${c.wall}" stroke="${ink}" ${k}/><path d="M5 6.700h10M5 10.400h10" stroke="${c.glass || '#9fc3d3'}" stroke-width="2.200"/><rect x="5" y="2.800" width="10" height="13.700" rx=".8" fill="none" stroke="${ink}" ${k}/>`, size);
    case 'site': return S(`<rect x="3" y="7" width="14" height="9.500" rx="1.200" fill="${c.roof}" stroke="${c.edge || ink}" stroke-width="1.600" stroke-dasharray="2.400 1.600"/><path d="M6.500 16V9.500M13.500 16V9.500M6.500 11.500h7" stroke="${ink}" stroke-width="1.100" opacity=".6"/>`, size);
    case 'shelter': return S(`<path d="M2.500 8.500h15" stroke="${ink}" stroke-width="2.600" stroke-linecap="round"/><path d="M2.500 8.500h15" stroke="${c.roof}" stroke-width="1.200" stroke-linecap="round"/><path d="M5 9.500v6.500M15 9.500v6.500" stroke="${ink}" stroke-width="1.300"/>`, size);
    case 'gate': return S(`<path d="M4.500 16.500V8.300a5.500 5.500 0 0 1 11 0v8.200" fill="none" stroke="${c.gate || '#b4553f'}" stroke-width="2.300" stroke-linecap="round"/><path d="M3 16.500h14" stroke="${ink}" stroke-width="1.200" stroke-linecap="round"/>`, size);
    case 'area': return S(`<path d="M4 7.500C6 3.500 13 3 16 6.500s1.500 8-3 9.500S2.500 12.500 4 7.500z" fill="${c.fill}" stroke="${ink}" ${k}/>`, size);
    case 'road': return S(`<path d="M3 15C7 13 7 7 17 5" fill="none" stroke="${ink}" stroke-width="4.600" stroke-linecap="round"/><path d="M3 15C7 13 7 7 17 5" fill="none" stroke="${c.road || '#f4ecdc'}" stroke-width="2.600" stroke-linecap="round"/>`, size);
    case 'pin': return S(`<path d="M10 18.200S4.200 11.600 4.200 7.800a5.800 5.800 0 0 1 11.600 0c0 3.800-5.800 10.400-5.800 10.400z" fill="${c.fill || '#ffd166'}" stroke="${ink}" ${k}/><circle cx="10" cy="7.800" r="2" fill="${c.paper || '#f3ead8'}" stroke="${ink}" stroke-width="1.100"/>`, size);
    default: return S(`<circle cx="10" cy="10" r="4.200" fill="${c.fill || '#ffb347'}" stroke="${ink}" ${k}/>`, size);
  }
}

// The glyph for a search entry. `styleOf` is optional (loaded lazily).
export function glyphFor(e, P, styleOf) {
  const ink = P.outline || '#3d3a35';
  if (!e) return glyphSvg('dot', { ink });
  if (e.type === 'building' || (e.type === 'poi' && e.kind === 'tenant' && e.host?.b)) {
    const b = e.b || e.host?.b;
    let s = null;
    try { s = styleOf && b ? styleOf(b) : null; } catch { s = null; }
    if (s) {
      const shape = s.gen === 'site' ? 'site' : s.gen === 'shelter' ? 'shelter' : s.gen === 'modern' ? 'modern' : s.roof === 'tile' ? 'tile' : 'flat';
      const R = P.buildingsRefiner || {};
      return glyphSvg(shape, { ink, wall: s.wall, roof: s.roofColour, fascia: s.fascia || s.roofColour, glass: R.modern?.glassTop, edge: P.hoarding });
    }
    const kind = b?.kind || e.kind;
    if (b?.tags?.building === 'construction') return glyphSvg('site', { ink, roof: P.area?.construction || '#dfe0b4', edge: P.hoarding });
    return glyphSvg('tile', { ink, wall: P.building?.[kind] || '#eadfcf', roof: P.roof?.[kind] || '#b59a82' });
  }
  if (e.type === 'area') return glyphSvg('area', { ink, fill: P.area?.[e.kind === 'residential_area' ? 'residential' : e.kind] || '#bcd98e' });
  if (e.type === 'road') return glyphSvg('road', { ink, road: P.road });
  if (e.kind === 'gate') return glyphSvg('gate', { ink, gate: P.gate });
  return glyphSvg('dot', { ink, fill: P.lantern || P.highlight || '#ffd166' });
}
