// Campus roads from OSM ways: widths, flags, joining ways into streets, cutting at the campus edge.
import { same, closed, segX, dp, lineLen } from './geom.mjs';

export const ROAD_WIDTH = { motorway: 14, trunk: 12, primary: 11, secondary: 9, tertiary: 8, residential: 6, unclassified: 6, service: 4.5, living_street: 5, track: 3, footway: 2, path: 1.6, pedestrian: 4, steps: 2, cycleway: 2, motorway_link: 7, trunk_link: 7, primary_link: 6.5, secondary_link: 6, tertiary_link: 5.5 };
export function roadOf(e, id, isContext, P) { // P: lat/lon point -> local metres
  const t = e.tags || {}; const kind = t.highway;
  let width = ROAD_WIDTH[kind] || (isContext ? 6 : 3);
  const w = parseFloat(t.width); const lanes = parseInt(t.lanes, 10);
  if (w > 0 && w < 30) width = w;
  else if (kind === 'service') { if (/driveway|parking_aisle|alley/.test(t.service || '')) width = 3.5; else if (t.name) width = 6; if (lanes === 1) width = Math.min(width, 4); }
  const r = { id, kind, name: t.name || null, width, line: e.geometry.map(P) };
  if (t.bridge && t.bridge !== 'no') r.bridge = true;
  if (t.tunnel && t.tunnel !== 'no') r.tunnel = true;
  if (t.covered === 'yes') r.covered = true;
  const layer = parseInt(t.layer, 10); if (layer) r.layer = layer; else if (r.bridge) r.layer = 1; else if (r.tunnel) r.layer = -1;
  if (!isContext && /^(unpaved|dirt|sand|ground|earth|gravel|grass|rock)$/.test(t.surface || '')) r.unpaved = true;
  if (t.oneway === 'yes') r.oneway = true;
  return r;
}
// Join ways that continue each other (same kind/name/width/flags, meeting at a node where no
// third way ends) so each street is one polyline; shared nodes keep the network connected.
export function mergeRoads(roads) {
  const key = (p) => p[0] + ',' + p[1];
  const sig = (r) => [r.kind, r.name, r.width, r.bridge, r.tunnel, r.covered, r.layer, r.unpaved, r.oneway].join('|');
  const ends = new Map(); // node -> count of way ends
  const touch = new Map(); // node -> count of ways passing (any vertex)
  for (const r of roads) { for (const p of [r.line[0], r.line[r.line.length - 1]]) ends.set(key(p), (ends.get(key(p)) || 0) + 1); for (const p of new Set(r.line.slice(1, -1).map(key))) touch.set(p, (touch.get(p) || 0) + 1); }
  const live = roads.map(r => ({ ...r, line: r.line.slice() })); let merged = true;
  const bySig = new Map(); for (const r of live) { const s = sig(r); if (!bySig.has(s)) bySig.set(s, []); bySig.get(s).push(r); }
  const out = [];
  for (const group of bySig.values()) {
    merged = true;
    while (merged) {
      merged = false;
      outer: for (let i = 0; i < group.length; i++) for (let j = i + 1; j < group.length; j++) {
        const a = group[i], b = group[j]; if (a.oneway || closed(a.line) || closed(b.line)) { if (a.oneway && !same(a.line[a.line.length - 1], b.line[0]) && !same(b.line[b.line.length - 1], a.line[0])) continue; if (closed(a.line) || closed(b.line)) continue; }
        const A0 = a.line[0], A1 = a.line[a.line.length - 1], B0 = b.line[0], B1 = b.line[b.line.length - 1];
        const ok = (p) => ends.get(key(p)) === 2 && !touch.get(key(p));
        let line = null;
        if (same(A1, B0) && ok(A1)) line = a.line.concat(b.line.slice(1));
        else if (same(B1, A0) && ok(A0)) line = b.line.concat(a.line.slice(1));
        else if (!a.oneway && same(A1, B1) && ok(A1)) line = a.line.concat(b.line.slice(0, -1).reverse());
        else if (!a.oneway && same(A0, B0) && ok(A0)) line = b.line.slice().reverse().concat(a.line.slice(1));
        if (!line) continue;
        a.line = line; group.splice(j, 1); merged = true; break outer;
      }
    }
    out.push(...group);
  }
  return out;
}
// Simplify a line but never drop a vertex that another way also uses (junctions keep the network connected).
export function dpKeep(line, tol, isShared) {
  if (!tol || line.length < 3) return line; const o = [line[0]]; let a = 0;
  for (let i = 1; i < line.length; i++) if (i === line.length - 1 || isShared(line[i])) { o.push(...dp(line.slice(a, i + 1), tol).slice(1)); a = i; }
  return o;
}
export function sharedNodes(roads) { const c = new Map(); for (const r of roads) for (const k of new Set(r.line.map(p => p[0] + ',' + p[1]))) c.set(k, (c.get(k) || 0) + 1); return (p) => c.get(p[0] + ',' + p[1]) > 1; }
export function components(roads) { // connected components by shared vertices
  const parent = new Map(); const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
  for (const r of roads) { const ks = r.line.map(p => p[0] + ',' + p[1]); for (const k of ks) if (!parent.has(k)) parent.set(k, k); for (let i = 1; i < ks.length; i++) parent.set(find(ks[i]), find(ks[0])); }
  const comp = new Map(); for (const r of roads) { const c = find(r.line[0][0] + ',' + r.line[0][1]); comp.set(c, (comp.get(c) || 0) + lineLen(r.line)); }
  return [...comp.values()].sort((a, b) => b - a);
}
// Cut a polyline into the pieces for which keep(midpoint) is true, splitting at crossings of `edges`.
export function cutLine(line, edges, keep) {
  const pieces = []; let cur = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i]; const ts = [0, 1];
    for (const [c, d] of edges) { const t = segX(a, b, c, d); if (t != null) ts.push(t); }
    ts.sort((x, y) => x - y);
    for (let k = 1; k < ts.length; k++) {
      if (ts[k] - ts[k - 1] < 1e-9) continue;
      const p = [a[0] + (b[0] - a[0]) * ts[k - 1], a[1] + (b[1] - a[1]) * ts[k - 1]], q = [a[0] + (b[0] - a[0]) * ts[k], a[1] + (b[1] - a[1]) * ts[k]];
      if (keep([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2])) { if (!cur.length) cur.push(p); cur.push(q); } else if (cur.length) { pieces.push(cur); cur = []; }
    }
  }
  if (cur.length) pieces.push(cur);
  return pieces.filter(p => p.length > 1 && lineLen(p) > 3);
}
