// The info card (owner: ui): what a place is, where it is, what is inside and around it, and
// what you can do next. Desktop: a paper card under the search box. Phones: a bottom sheet that
// can be dragged down to close.
//
// Photos (handlers.photos, src/photos.js) come in a strip under the facts once they are known,
// each with its credit and licence; a photo opens its source page. At the foot a link opens
// "Help make this map" about this place (handlers.contribute).
//
// Action buttons come from the shell's registry (ui.onAction): 'directions' and 'floors' are
// placed first with their own icons; any other registered action follows with its label.
import { h, ICON, glyphFor } from './dom.js';
import { shortName } from './search.js';

const UNNAMED = { 'Being built': 'Building site', Administration: 'Office building', Services: 'Service building', Residence: 'Residence', Housing: 'House or quarters' };
const LEGACY = /\b(osm|map no|storey|eave|ridge|height|footprint|overture|grid|centroid|fascia|official map|tagged?|building=|spelling|marker)/i;

function osmUrl(id) {
  const m = /^([wrn])(\d+)/.exec(id || '');
  return m ? `https://www.openstreetmap.org/${{ w: 'way', r: 'relation', n: 'node' }[m[1]]}/${m[2]}` : null;
}
// Floors, only where they were mapped or counted from photos, never when estimated.
function floorsText(b) {
  if (!b || b.tags?.building === 'construction') return '';
  const lv = b.levels ? Math.round(b.levels) : null;
  if (!lv || !/^(osm-levels|override|osm-height)$/.test(b.heightSource || '')) return '';
  if (b.heightSource === 'osm-height' && !b.tags?.['building:levels']) return '';
  return `${lv} floor${lv === 1 ? '' : 's'}`;
}
// One plain sentence about a building, when the data has one a visitor can use: the OSM
// description, or the "Name: what it is" part of a data note. Mapping notes are left out.
function blurbOf(e) {
  const b = e.b;
  if (!b) return '';
  const d = b.tags?.description;
  if (d && d.length < 160 && !LEGACY.test(d)) return d.replace(/\.?$/, '.');
  const note = String(b.note || '').replace(/\s*\([^()]*\b(map|no\.|osm)\b[^()]*\)/gi, '').trim();
  const i = note.indexOf(': ');                       // "J.N. Tata Auditorium: 750-seat raked auditorium, …"
  const sentence = /[a-z0-9]{2}\.\s/;                 // a full stop ("J.N." is not one)
  if (i < 3 || i > 100 || sentence.test(note.slice(0, i))) return '';
  let body = note.slice(i + 2);
  const cut = body.search(/\s\((?=[^)]*\b(map|osm|no\.|open day)\b)/i);   // "(2019 map no. 145, …)"
  if (cut > 0) body = body.slice(0, cut);
  body = body.replace(/\.$/, '').trim();
  if (!body || LEGACY.test(body) || body.length > 150 || sentence.test(body)) return '';
  // "Guest house", "campus shop": nothing the kind above the title does not say already
  const k = (e.kindText || '').toLowerCase().replace(/s$/, '');
  if (k && body.split(/\s+/).length <= 3 && body.toLowerCase().includes(k)) return '';
  return body.charAt(0).toUpperCase() + body.slice(1) + '.';
}

export function createCard({ palette, handlers, actions, styleOf }) {
  const el = h('section', { class: 'card paper', hidden: true, 'aria-label': 'Selected place', tabindex: '-1' });
  const phone = window.matchMedia?.('(max-width: 640px)');
  let current = null, opts = {};

  function title(e) {
    if (e.name) return e.name;
    if (e.type === 'building') return UNNAMED[e.kindText] || (/building$/i.test(e.kindText) ? 'Unnamed building' : `Unnamed ${e.kindText.toLowerCase()}`);
    return e.kindText || 'Place';
  }
  function facts(e) {
    const out = [];
    const loc = handlers.locate?.(e) || '';
    if (e.type === 'building') {
      if (e.partOf) out.push(`Part of the ${e.partOf.replace(/^the /i, '')} works`);
      const f = floorsText(e.b);
      if (f) out.push(f);
      if (loc) out.push(loc);
    } else if (e.type === 'poi') {
      if (e.host?.name) out.push(`In ${e.host.kindText === 'Department' ? 'the ' : ''}${shortName(e.host)}`);
      else if (e.where && !/^onto /.test(e.where) && !(loc && /^near /.test(e.where))) out.push(e.where.charAt(0).toUpperCase() + e.where.slice(1));
      if (loc) out.push(loc);
    } else if (e.type === 'area') {
      if (loc) out.push(loc);
    } else if (e.type === 'road' && e.outside) out.push('Runs along the campus wall');
    return out;
  }
  function row(o, min) {
    return h('li', {}, h('button', { class: 'near-row', type: 'button', onclick: () => handlers.pick?.(o) },
      h('span', { class: 'glyph', html: glyphFor(o, palette, styleOf()) }),
      h('span', { class: 'near-name' }, shortName(o)),
      min ? h('span', { class: 'near-min' }, `${min} min`) : null,
      h('span', { class: 'near-go', html: ICON.chevron })));
  }

  // the photo strip: filled in when the place's photos are known, if the card still shows it
  function photoStrip(e) {
    const sec = h('div', { class: 'sec photos', hidden: true });
    Promise.resolve(handlers.photos?.(e)).then((list) => {
      if (current !== e || !list?.length) return;
      const H = 128;
      sec.append(h('ul', { class: 'photo-strip', 'aria-label': 'Photos' }, list.map((p) => {
        const w = p.w && p.h ? Math.round((H * p.w) / p.h) : H;
        const lic = p.licenseUrl ? h('a', { href: p.licenseUrl, target: '_blank', rel: 'noopener license' }, p.license) : p.license;
        return h('li', { style: `width:${w}px` }, h('figure', {},
          h('a', { href: p.source || p.src, target: '_blank', rel: 'noopener', title: p.source ? 'The full photo and its licence' : 'The photo' },
            h('img', { src: p.src, alt: p.caption || '', width: w, height: H, loading: 'lazy', decoding: 'async' })),
          h('figcaption', {},
            h('span', { class: 'cap', title: p.caption || null }, [p.caption, p.year].filter(Boolean).join(', ')),
            h('span', { class: 'by' }, p.author ? `${p.author} · ` : '', lic))));
      })));
      sec.hidden = false;
    }).catch((err) => console.error('photos failed:', err));
    return sec;
  }

  function show(e, o = {}) {
    opts = o; current = e;
    el.replaceChildren();
    el.style.transform = '';
    if (!e) { el.hidden = true; return; }
    // the kind over the title, unless the title already is the kind ("ATM", "Toilets")
    const kind = e.name ? [e.kindText, e.short].filter(Boolean).join(' · ') : '';
    const f = facts(e), blurb = blurbOf(e);
    const inside = e.type === 'building' && e.inside?.length ? e.inside : null;
    const near = e.type === 'road' ? (handlers.along?.(e) || []).map(x => ({ e: x })) : handlers.near?.(e) || [];
    const osm = osmUrl(e.type === 'poi' && e.kind === 'tenant' ? e.buildingId : e.id);

    // actions: the registered ones that apply here, then the other view
    const btns = [];
    const order = ['directions', 'floors', ...[...actions.keys()].filter(k => k !== 'directions' && k !== 'floors')];
    for (const name of order) {
      const a = actions.get(name);
      if (!a) continue;
      let ok = true;
      try { ok = a.available ? !!a.available(e) : true; } catch { ok = false; }
      if (!ok) continue;
      const icon = a.icon || ICON[{ directions: 'route' }[name] || name] || '';
      btns.push(h('button', { class: `btn${btns.length ? '' : ' primary'}`, type: 'button', 'data-action': name, onclick: () => { try { a.fn(e); } catch (err) { console.error(`${name} action failed:`, err); } } },
        icon ? h('span', { class: 'btn-icon', html: icon }) : null, a.label || name));
    }
    const other = o.view === '3d' ? '2d' : '3d';
    if (other === '2d' || o.can3d !== false) {
      btns.push(h('button', { class: `btn${btns.length ? ' quiet' : ' primary'}`, type: 'button', onclick: () => handlers.showOther?.() },
        h('span', { class: 'btn-icon', html: other === '2d' ? ICON.view2d : ICON.view3d }), other === '2d' ? 'On the 2D map' : 'In 3D'));
    }

    el.append(...[
      // the head is the sheet's handle on phones: drag it down to close
      h('div', { class: 'sheet-head' },
        h('div', { class: 'grip', 'aria-hidden': 'true' }),
        h('button', { class: 'icon-btn card-close', type: 'button', 'aria-label': 'Close', title: 'Close (Esc)', html: ICON.close, onclick: () => handlers.close?.() }),
        h('p', { class: 'eyebrow' }, h('span', { class: 'glyph', html: glyphFor(e, palette, styleOf()) }), kind ? h('span', {}, kind) : null),
        h('h2', { class: `card-title${e.name ? '' : ' unnamed'}` }, title(e))),
      f.length ? h('p', { class: 'facts' }, f.join(' · ')) : null,
      blurb ? h('p', { class: 'blurb' }, blurb) : null,
      photoStrip(e),
      inside ? h('div', { class: 'sec' }, h('p', { class: 'sec-label' }, 'Inside'),
        h('ul', { class: 'chips' }, inside.slice(0, 8).map(i => h('li', { title: i.name }, i.name.replace(/^(the )?department of /i, ''))), inside.length > 8 ? h('li', { class: 'more' }, `+${inside.length - 8} more`) : null)) : null,
      near.length ? h('div', { class: 'sec' }, h('p', { class: 'sec-label' }, e.type === 'road' ? 'Along it' : 'Nearby'),
        h('ul', { class: 'near' }, near.map(n => row(n.e, n.min)))) : null,
      h('div', { class: 'card-actions' }, btns,
        osm ? h('a', { class: 'link', href: osm, target: '_blank', rel: 'noopener', title: 'This place on OpenStreetMap' }, 'OSM ', h('span', { html: ICON.out })) : null),
      handlers.contribute ? h('p', { class: 'card-foot' }, 'Know this place? ',
        h('button', { class: 'linkish', type: 'button', 'data-contribute': '', onclick: () => handlers.contribute(e) }, 'Add details, a photo or a fix')) : null,
    ].filter(Boolean));
    el.hidden = false;
    el.scrollTop = 0;
  }

  // phones: drag the sheet down by its head to close it (the rest of the sheet scrolls)
  let drag = null;
  el.addEventListener('pointerdown', (ev) => {
    if (!phone?.matches || ev.button > 0 || !ev.target.closest('.sheet-head') || ev.target.closest('button, a')) return;
    drag = { id: ev.pointerId, y0: ev.clientY, dy: 0 };
  });
  el.addEventListener('pointermove', (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    drag.dy = Math.max(0, ev.clientY - drag.y0);
    if (drag.dy > 6) { el.style.transition = 'none'; el.style.transform = `translateY(${drag.dy}px)`; try { el.setPointerCapture(ev.pointerId); } catch {} }
  });
  const end = (ev) => {
    if (!drag || ev.pointerId !== drag.id) return;
    const dy = drag.dy; drag = null;
    el.style.transition = '';
    if (dy > 70) handlers.close?.(); else el.style.transform = '';
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);

  return {
    el, show,
    refresh() { if (current) show(current, opts); },
    get entry() { return current; },
  };
}
