// Corrections to send back to OpenStreetMap: every fix a pack keeps in overrides.json that OSM itself
// lacks, as a list a person can work through in the OSM editor with their own account.
//
//   node tools/campus.mjs upstream <id>   ->  campuses/<id>/upstream.md (and --json to print it)
//
// Each item says what is wrong in OSM, where (lat/lon), the evidence the pack has for it, and links:
// the OSM element, the iD editor at that spot, a new OSM note there, plus a note text to paste.
// "ready" items rest on someone's own knowledge of the place, which OSM accepts; "verify first" items
// come from a source OSM may not copy (an official or Open Day map, Google): check them on the ground
// or on the editor's licensed imagery before editing. Nothing here talks to OSM: it only writes a list.
import fs from 'node:fs';
import { loadPack, readJSON } from './pack.mjs';

const OWN = /reported by|survey|on the ground|local knowledge|i (?:work|live|study) there|own photo/i;
const TYPES = { n: 'node', w: 'way', r: 'relation' };
const f6 = (n) => n.toFixed(6);

export function upstream(id) {
  const pack = loadPack(id);
  const ovr = fs.existsSync(pack.file('overrides.json')) ? readJSON(pack.file('overrides.json')) : {};
  const data = readJSON(pack.file('campus.json'));
  const { origin, metresPerDegree: mpd } = data.meta;
  const ll = ([x, y]) => [origin.lat + y / mpd.y, origin.lon + x / mpd.x];
  // node positions from the raw OSM extract: points the pack removed are no longer in campus.json
  const nodes = new Map();
  if (fs.existsSync(pack.file('raw/osm_campus.json'))) for (const e of readJSON(pack.file('raw/osm_campus.json')).elements) if (e.type === 'node') nodes.set(`n${e.id}`, [e.lat, e.lon]);
  const B = new Map(data.buildings.map(b => [b.id, b])), P = new Map(data.pois.map(p => [p.id, p]));
  const where = (oid) => (nodes.get(oid) || (B.get(oid) && ll(B.get(oid).centroid)) || (P.get(oid) && ll(P.get(oid).at)) || null);
  const osmRef = (oid) => (/^[nwr]\d+$/.test(oid) ? { type: TYPES[oid[0]], id: oid.slice(1) } : null);
  const items = [];
  const add = (it) => {
    if (!it.at) return;
    const evidence = it.evidence || '';
    const ready = OWN.test(it.source || '');                 // only the source decides, not the note
    const ref = it.ref ? osmRef(it.ref) : null;
    const [lat, lon] = it.at;
    items.push({
      ...it, at: [Number(f6(lat)), Number(f6(lon))], evidence, status: ready ? 'ready' : 'verify first', source: undefined,
      links: {
        ...(ref ? { element: `https://www.openstreetmap.org/${ref.type}/${ref.id}` } : {}),
        edit: ref ? `https://www.openstreetmap.org/edit?editor=id&${ref.type}=${ref.id}` : `https://www.openstreetmap.org/edit?editor=id#map=20/${f6(lat)}/${f6(lon)}`,
        note: `https://www.openstreetmap.org/note/new#map=19/${f6(lat)}/${f6(lon)}`,
      },
    });
  };
  const centre = (ring) => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];

  for (const a of ovr.add || []) {
    if (!a?.footprint || a.partOf) continue;   // parts go with their main building
    add({ what: 'missing building', name: a.name || null, ref: null, at: ll(centre(a.footprint)),
      change: `Draw the building${a.name ? ` and tag name=${a.name}` : ''}${a.levels ? `, building:levels=${a.levels}` : ''}.`, source: a.source, evidence: [a.source, a.note].filter(Boolean).join(' — ') });
  }
  for (const p of ovr.pois || []) {
    if (!p?.at) continue;
    add({ what: 'missing place', name: p.name || null, ref: null, at: ll(p.at), change: `Add a point (${p.kind})${p.name ? ` named ${p.name}` : ''}.${p.approx ? ' Position is approximate.' : ''}`, source: p.source, evidence: [p.source, p.note].filter(Boolean).join(' — ') });
  }
  for (const g of ovr.gates || []) {
    if (!g?.at || /^n\d+$/.test(g.id)) continue;           // gates on an OSM node are already there
    add({ what: 'missing gate', name: g.name || null, ref: null, at: ll(g.at), change: `Add an entrance (barrier=gate${g.name ? `, name=${g.name}` : ''}) on the campus edge.`, evidence: g.note || '' });
  }
  for (const [pid, p] of Object.entries(ovr.poiPatches || {})) {
    const ev = [p.source, p.note].filter(Boolean).join(' — ');
    const generic = p.name && p.name.toLowerCase() === String(P.get(pid)?.kind || '').toLowerCase();   // "ATM": OSM wants no such name
    if (p.remove) add({ what: 'wrong or duplicate point', name: null, ref: pid, at: where(pid), change: 'Delete the point, or move it to where the place really is.', source: p.source, evidence: ev });
    else if (p.name && !generic) add({ what: 'name missing', name: p.name, ref: pid, at: where(pid), change: `Tag name=${p.name}.`, source: p.source, evidence: ev });
  }
  for (const [bid, b] of Object.entries(ovr.buildings || {})) {
    if (!osmRef(bid)) continue;                              // Overture footprints are not in OSM
    const ev = [b.source, b.note].filter(Boolean).join(' — ');
    const tags = [b.name && `name=${b.name}`, b.levels && b.levels >= 1 && `building:levels=${b.levels}`].filter(Boolean);
    if (tags.length) add({ what: b.name ? 'name missing or wrong' : 'height missing', name: b.name || B.get(bid)?.name || null, ref: bid, at: where(bid), change: `Tag ${tags.join(', ')}.`, source: b.source, evidence: ev });
  }
  for (const rid of ovr.remove || []) if (osmRef(rid)) add({ what: 'not a building', name: null, ref: rid, at: where(rid), change: 'Check it: drop the building tag if it is not a building.', evidence: ovr._removeWhy?.[rid] || '' });

  items.sort((a, b) => (a.status === b.status ? 0 : a.status === 'ready' ? -1 : 1));
  const md = render(id, data.meta.name || id, items);
  fs.writeFileSync(pack.file('upstream.md'), md);
  return { id, file: pack.rel('upstream.md'), items };
}

function render(id, name, items) {
  const esc = (s) => String(s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const row = (it) => `| ${it.what} | ${esc(it.name) || '—'} | ${it.at.join(', ')} | ${esc(it.change)} | ${esc(it.evidence).slice(0, 220)} | [edit](${it.links.edit}) · [note](${it.links.note})${it.links.element ? ` · [element](${it.links.element})` : ''} |`;
  const table = (list) => (list.length ? ['| What | Name | Lat, lon | Change in OSM | Evidence | Links |', '| --- | --- | --- | --- | --- | --- |', ...list.map(row)].join('\n') : 'None.');
  const ready = items.filter(i => i.status === 'ready'), verify = items.filter(i => i.status !== 'ready');
  return `# Corrections to send to OpenStreetMap: ${name}

Written by \`node tools/campus.mjs upstream ${id}\` from \`overrides.json\`; do not edit by hand. Each row is a fix this map keeps locally that OpenStreetMap does not have yet. Fixing it in OSM fixes it for everyone (and for this map: after \`fetch\` and \`build\`, the override can go).

How to send them:

- **Edit** (needs a free OSM account): the edit link opens the iD editor at the spot. Make the change, save with a comment such as "IISc: add U Block (local knowledge)".
- **Note** (no account needed): the note link opens a new note at the spot; paste what is wrong. Local mappers pick notes up.
- Only add what you know from being there, or what you can see on the editor's own imagery. **Never copy from Google Maps or from an official or printed campus map**: OSM cannot take data under their copyright. That is why the "Verify first" rows must be checked on the ground before editing.
- One place per edit, by hand. Mass or scripted uploads need the OSM community's approval first.

## Ready to send (${ready.length}): from someone who knows the place

${table(ready)}

## Verify first (${verify.length}): from a source OSM cannot copy

${table(verify)}
`;
}
