// What changed in a pack's built data since a git commit, for the dev view (?changes=1).
//
//   node tools/changes.mjs <id> [ref]        ref defaults to HEAD
//
// Compares campuses/<id>/campus.json in the working tree with the same file at <ref> and writes
// .shots/changes-<id>.json: buildings and points added, changed or removed, each with where it is
// and what changed. dev/changes.js draws that file on the map.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [id, ref = 'HEAD'] = process.argv.slice(2);
if (!id) { console.error('usage: node tools/changes.mjs <id> [ref]'); process.exit(2); }
const rel = `campuses/${id}/campus.json`;
const now = JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const old = JSON.parse(execFileSync('git', ['show', `${ref}:${rel}`], { cwd: ROOT, maxBuffer: 1 << 28 }).toString());

const B_FIELDS = ['name', 'short', 'kind', 'use', 'division', 'levels', 'height', 'depts', 'places', 'aliases', 'map2019', 'construction', 'partOf', 'footprint'];
const P_FIELDS = ['name', 'kind', 'aliases', 'at'];
const show = (v) => (v == null ? 'none' : Array.isArray(v) ? v.join(', ') : String(v));
function fieldDiff(a, b, fields) {
  const out = [];
  for (const f of fields) {
    if (JSON.stringify(a[f] ?? null) === JSON.stringify(b[f] ?? null)) continue;
    if (f === 'footprint') { out.push('outline changed'); continue; }
    if (Array.isArray(b[f]) || Array.isArray(a[f])) {
      const was = new Set(a[f] || []), is = new Set(b[f] || []);
      const plus = [...is].filter(x => !was.has(x)), minus = [...was].filter(x => !is.has(x));
      out.push(`${f}: ${[plus.length && `+ ${plus.join(', ')}`, minus.length && `− ${minus.join(', ')}`].filter(Boolean).join('; ')}`);
    } else out.push(`${f}: ${show(a[f])} → ${show(b[f])}`);
  }
  return out;
}
function diff(type, was, is, fields, shape) {
  const A = new Map(was.map(x => [x.id, x])), items = [];
  for (const x of is) {
    const o = A.get(x.id); A.delete(x.id);
    if (!o) items.push({ type, change: 'added', id: x.id, name: x.name || null, what: [x.note].filter(Boolean), ...shape(x) });
    else { const what = fieldDiff(o, x, fields); if (what.length) items.push({ type, change: 'changed', id: x.id, name: x.name || o.name || null, what, ...shape(x) }); }
  }
  for (const o of A.values()) items.push({ type, change: 'removed', id: o.id, name: o.name || null, what: [], ...shape(o) });
  return items;
}
const items = [
  ...diff('building', old.buildings, now.buildings, B_FIELDS, b => ({ ring: b.footprint, at: b.centroid })),
  ...diff('place', old.pois, now.pois, P_FIELDS, p => ({ at: p.at })),
];
const order = { added: 0, changed: 1, removed: 2 };
items.sort((a, b) => order[a.change] - order[b.change] || (a.type < b.type ? -1 : a.type > b.type ? 1 : 0));
const out = path.join(ROOT, '.shots', `changes-${id}.json`);
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify({ pack: id, ref, items }));
const n = (c) => items.filter(i => i.change === c).length;
console.log(`changes ${id} since ${ref}: ${n('added')} added, ${n('changed')} changed, ${n('removed')} removed -> ${path.relative(ROOT, out)}`);
for (const i of items) console.log(`  ${i.change.padEnd(7)} ${i.type.padEnd(8)} ${i.id}  ${i.name || '(no name)'}${i.change === 'changed' ? `  [${i.what.join(' | ')}]` : ''}`);
console.log(`open:  ?view=2d&pack=${id}&changes=1`);
