// Shared parts for the hostel models around Sarvam (not a model itself: not in index.json).
// Everything is in a model's local plan frame (u, v, h), like the kit. Evidence for what the
// blocks look like is in ref/models.md.
import { offsetRing, ringArea, PAT } from '../../../src/world3d/landmarks/kit.js';

export { offsetRing };

export const inPoly = ([x, y], r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
export const circle = ([cu, cv], r, n = 24) => Array.from({ length: n }, (_, i) => [cu + r * Math.cos(i / n * Math.PI * 2), cv + r * Math.sin(i / n * Math.PI * 2)]);
export const bounds = (r) => { const us = r.map((p) => p[0]), vs = r.map((p) => p[1]); return [Math.min(...us), Math.min(...vs), Math.max(...us), Math.max(...vs)]; };
const hash = (i) => { const x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); };

// The colours the hostel blocks share; a pack palette key (hostWall...) overrides each.
export function hostelColours(C0) {
  const c = (key, v) => C0['host' + key] || v;
  return {
    white: c('White', '#efece4'), cream: c('Cream', '#ecd58f'), tan: c('Tan', '#d8c193'), buff: c('Buff', '#e3c98f'),
    granite: c('Granite', '#8d8f8e'), trim: c('Trim', '#f6f2e8'), concrete: c('Concrete', '#c9c2b2'),
    glass: c('Glass', '#4f5a64'), frame: c('Frame', '#6f6a62'), door: c('Door', '#8a6a44'), rail: c('Rail', '#4b4d50'),
    tile: c('Tile', '#b9735a'), flatRoof: c('FlatRoof', '#c2ab8c'), pave: c('Pave', '#b5614d'), paver: c('Paver', '#a9a69f'),
    lawn: c('Lawn', '#8fae5a'), earth: c('Earth', '#c9a57c'), leaf: c('Leaf', '#6f9a4e'), leaf2: c('Leaf2', '#5f8a45'),
    trunk: c('Trunk', '#7d6650'), solar: c('Solar', '#3d4a63'), tank: c('Tank', '#2f3133'), sign: c('Sign', '#2f6db3'),
    signText: c('SignText', '#f6f4ef'), vent: c('Vent', '#3e3f42'),
    salmon: c('Salmon', '#e6b598'), salmonDark: c('SalmonDark', '#d39f83'), modern: c('Modern', '#e9e7e1'), whiteRoof: c('WhiteRoof', '#e4e1da'),
    brownRail: c('BrownRail', '#7a5038'), darkGlass: c('DarkGlass', '#39434d'), shutter: c('Shutter', '#8c8678'),
  };
}

// Grey granite block masonry, painted by the landmark material (no geometry).
export const stone = (k, colour) => k.pattern(colour, PAT.blocks);

// The body of a block: ground floor (o.base, or the wall colour), upper floors, a parapet and a
// flat roof. ring and holes are local rings. Returns the roof height.
export function shell(k, ring, holes, o) {
  const fl = o.fl || 3.2, h0 = o.h0 || 0, top = h0 + fl * o.floors, par = o.par ?? 0.8;
  const baseTop = o.base ? h0 + fl * (o.baseFloors || 1) : h0;
  if (o.base) k.prism(ring, h0, baseTop, o.base, holes);
  if (baseTop < top) k.prism(ring, baseTop, top, o.wall, holes);
  k.prism(offsetRing(ring, 0.12), top, top + 0.18, o.trim, holes);                      // roof slab edge
  // o.galleries: the holes are courts ringed by a roofed gallery (courtGallery draws their edge)
  const g = o.galleries ? 0 : 0.25;
  k.prism(ring, top + 0.18, top + par, o.parapet || o.wall, [offsetRing(ring, -0.25)]);
  if (!o.galleries) for (const h of holes) k.prism(offsetRing(h, 0.25), top + 0.18, top + par, o.parapet || o.wall, [h]);
  k.flat(offsetRing(ring, -0.25), top + 0.22, o.roof, holes.map((h) => offsetRing(h, g)));
  return top;
}

// Window bays along every long enough edge of a ring, on each floor from o.from (default 0):
// glass with a frame, a sill and a sunshade. o.small: little square openings (stone ground floors).
// o.skip(i, len): leave an edge blank.
export function windows(k, ring, o, { hole = false } = {}) {
  const fl = o.fl || 3.2, h0 = o.h0 || 0, pitch = o.pitch || 3.3, w = o.w || 1.3, hh = o.hh || 1.35, sill = o.sill ?? 1.0;
  k.edges(ring, (len, i) => {
    if (len < (o.minLen || 3) || (o.skip && o.skip(i, len))) return;
    const n = Math.max(1, Math.round(len / pitch)), p = len / n;
    for (let f = o.from || 0; f < o.floors; f++) {
      const h = h0 + f * fl, small = o.small && f < (o.smallFloors || 1);
      if (!k.lod) { k.box(p * 0.25, len - p * 0.25, -0.02, 0.04, h + sill + (small ? 0.5 : 0), h + sill + (small ? 1.1 : hh), o.glass); continue; }
      for (let j = 0; j < n; j++) {
        const c = (j + 0.5) * p;
        if (small) { k.box(c - 0.4, c + 0.4, -0.02, 0.05, h + 1.5, h + 2.3, o.glass); continue; }
        k.box(c - w / 2, c + w / 2, -0.02, 0.05, h + sill, h + sill + hh, o.glass);
        if (k.lod > 1) {
          k.box(c - 0.03, c + 0.03, 0.05, 0.08, h + sill, h + sill + hh, o.frame || o.trim);
          k.box(c - w / 2 - 0.1, c + w / 2 + 0.1, 0, 0.12, h + sill - 0.1, h + sill, o.trim);
        }
        if (o.shade !== false) k.box(c - w / 2 - 0.25, c + w / 2 + 0.25, 0, o.shade || 0.5, h + sill + hh + 0.08, h + sill + hh + 0.18, o.trim);
      }
    }
  }, { hole });
}

// An open gallery round a circular court: the building's hole is the rooms' wall, at radius
// r + depth; floor slabs reach in to r, on round columns, with a low wall on the upper floors.
export function courtGallery(k, centre, r, depth, o) {
  const fl = o.fl || 3.2, [cu, cv] = centre, seg = k.lod > 1 ? 32 : k.lod ? 20 : 12;
  const outer = circle(centre, r + depth + 0.02, seg), inner = circle(centre, r, seg);
  for (let f = 1; f <= o.floors; f++) k.prism(outer, f * fl - 0.18, f * fl + (f === o.floors ? 0.18 : 0), o.trim, [inner]);
  k.prism(outer, o.floors * fl + 0.18, o.floors * fl + 0.22, o.roof, [inner]);                                                          // the roof over the gallery
  k.prism(circle(centre, r + 0.14, seg), o.floors * fl + 0.18, o.floors * fl + (o.par ?? 0.8), o.wall, [circle(centre, r - 0.1, seg)]);   // roof parapet round the court
  for (let f = 1; f < o.floors; f++) k.prism(circle(centre, r + 0.12, seg), f * fl, f * fl + 0.95, o.wall, [inner]);                  // gallery wall
  const n = o.columns || 12;
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n * Math.PI * 2, u = cu + (r + 0.2) * Math.cos(a), v = cv + (r + 0.2) * Math.sin(a);
    k.cyl(u, v, 0, o.floors * fl, 0.2, 0.2, o.column || o.trim, k.lod > 1 ? 12 : 6);
    if (k.lod) for (let f = 0; f < o.floors; f++) {                     // a door in the shade behind each bay
      const du = (r + depth) * Math.cos(a), dv = (r + depth) * Math.sin(a);
      k.frame(cu + du, cv + dv, a * 180 / Math.PI + 90, () => k.box(-0.45, 0.45, -0.06, 0.06, f * fl + 0.05, f * fl + 2.1, o.door));
    }
  }
  k.cyl(cu, cv, 0, 0.04, r + depth, r + depth, o.floor || o.trim, seg);                  // gallery floor
  k.cyl(cu, cv, 0.04, 0.07, r - 0.3, r - 0.3, o.lawn, seg);                               // the court's lawn
}

// A block of recessed balconies, as on the tall new hostels: piers and floor slabs on the outer
// line, railings between, the rooms' doors and windows set back in the shade. Short edges
// (stair and lift towers) are plain, o.tower colour, and rise above the roof.
export function balconyBlock(k, ring, holes, o) {
  const fl = o.fl || 3.1, n = o.floors, top = fl * n, rec = o.rec || 1.2, bay = o.bay || 3.6, par = o.par ?? 0.9, short = o.short || 7.5;
  const inner = offsetRing(ring, -rec), innerHoles = holes.map((h) => offsetRing(h, rec));
  k.prism(ring, 0, fl, o.base || o.wall, holes);
  k.prism(inner, fl, top, o.back, innerHoles);
  k.prism(ring, top - 0.05, top + 0.2, o.trim, holes);
  k.prism(offsetRing(ring, 0.06), top + 0.2, top + par, o.trim, [offsetRing(ring, -0.3)]);
  for (const h of holes) k.prism(offsetRing(h, 0.3), top + 0.2, top + par, o.trim, [offsetRing(h, -0.06)]);
  k.flat(offsetRing(ring, -0.3), top + 0.3, o.roof, holes.map((h) => offsetRing(h, 0.3)));
  const face = (len, inCourt) => {
    if (len < short && !inCourt) {
      const th = top + par + (o.towerUp ?? 1.6);
      k.box(0, len, -rec - 1.2, 0.08, 0, th, o.tower || o.wall);
      k.box(-0.1, len + 0.1, -rec - 1.3, 0.14, th, th + 0.25, o.trim);
      if (k.lod && len > 1.8) for (let f = 1; f < n; f++) k.box(len / 2 - 0.3, len / 2 + 0.3, 0.08, 0.1, f * fl + 1.2, f * fl + 1.8, o.vent);
      return;
    }
    const nb = Math.max(1, Math.round(len / bay)), pitch = len / nb;
    for (let j = 0; j <= nb; j++) {
      const w = j === 0 || j === nb ? 0.45 : 0.32, u0 = j === 0 ? 0 : j === nb ? len - w : j * pitch - w / 2;
      k.box(u0, u0 + w, -rec, 0.04, fl, top, o.wall);
    }
    for (let f = 1; f <= n; f++) k.box(0, len, -rec, 0.06, f * fl - 0.12, f * fl + 0.16, o.trim);
    for (let f = 1; f < n; f++) {
      const h = f * fl;
      if (k.lod) {
        k.box(0.3, len - 0.3, -0.08, -0.02, h + 0.98, h + 1.05, o.rail);
        k.box(0.3, len - 0.3, -0.08, -0.02, h + 0.5, h + 0.54, o.rail);
        if (k.lod > 1) for (let u = 0.6; u < len - 0.4; u += 0.9) k.box(u - 0.025, u + 0.025, -0.08, -0.02, h + 0.16, h + 1.0, o.rail);
        for (let j = 0; j < nb; j++) {
          const c = (j + 0.5) * pitch;
          k.box(c - pitch * 0.32, c - pitch * 0.32 + 0.9, -rec - 0.02, -rec + 0.02, h + 0.16, h + 2.3, o.door);
          k.box(c + pitch * 0.02, c + pitch * 0.32, -rec - 0.02, -rec + 0.02, h + 0.95, h + 2.2, o.glass);
        }
      } else k.box(0.3, len - 0.3, -0.06, -0.02, h + 0.16, h + 1.0, o.rail);
    }
    if (k.lod) { const nw = Math.max(1, Math.round(len / bay)); for (let j = 0; j < nw; j++) k.box((j + 0.5) * len / nw - 0.7, (j + 0.5) * len / nw + 0.7, -0.02, 0.05, 1.0, 2.3, o.glass); }   // ground floor windows
  };
  k.edges(ring, (len) => face(len, false));
  for (const h of holes) k.edges(h, (len) => face(len, true), { hole: true });
  return top;
}

// Rows of solar panels on a flat roof, off the edges and the courts.
export function solar(k, ring, holes, top, colour) {
  if (!k.lod) return;
  const keep = offsetRing(ring, -2.2), out = holes.map((h) => offsetRing(h, 2.2)), [u0, v0, u1, v1] = bounds(keep);
  for (let v = v0 + 1; v < v1; v += 2.6) for (let u = u0 + 1; u < u1; u += 1.9) {
    if (!inPoly([u, v], keep) || out.some((h) => inPoly([u, v], h))) continue;
    if (((Math.floor(u / 9) + Math.floor(v / 7)) & 3) === 3) continue;
    k.taper(u, v, top + 0.4, top + 0.75, 1.7, 1.1, 1.7, 0.7, colour);
  }
}

// One tree; s scales it.
export function tree(k, u, v, s, C, i = 0) {
  k.cyl(u, v, 0, 6 * s, 0.32 * s, 0.2 * s, C.trunk, k.lod ? 7 : 5);
  k.sphere(u, v, 8 * s, 4 * s, i % 3 ? C.leaf : C.leaf2, k.lod > 1 ? 10 : k.lod ? 8 : 6, k.lod > 1 ? 7 : k.lod ? 6 : 4);
  if (k.lod) k.sphere(u + 1.8 * s, v - 1.1 * s, 7 * s, 2.8 * s, i % 2 ? C.leaf2 : C.leaf, 7, 5);
}

// The wood these blocks stand in: a pattern of trees over a box (local [u0, v0, u1, v1]), kept
// `gap` metres off the rings in `keepOff` and out of the circles in `open` ([u, v, r]).
// A pattern, not a survey.
export function wood(k, box, keepOff, open, C, { step = 12, gap = 4, seed = 0 } = {}) {
  if (k.sharedGround) return;
  const grown = keepOff.map((r) => offsetRing(r, ringArea(r) ? gap : 0));
  let i = seed;
  for (let x = box[0]; x <= box[2]; x += step) for (let y = box[1]; y <= box[3]; y += step) {
    i++;
    const u = x + (hash(i) - 0.5) * step * 0.7, v = y + (hash(i + 99) - 0.5) * step * 0.7, s = 0.8 + hash(i + 7) * 0.4;
    if (grown.some((r) => inPoly([u, v], r)) || open.some(([a, c, r]) => Math.hypot(u - a, v - c) < r) || (!k.lod && i % 3)) continue;
    tree(k, u, v, s, C, i);
  }
}

// A sign board over a doorway, on the wall plane v = 0 of the current frame.
export function board(k, u, h, w, C, colour) {
  k.box(u - w / 2, u + w / 2, 0.02, 0.12, h, h + 0.55, colour || C.sign);
  if (k.lod) k.box(u - w / 2 + 0.25, u + w / 2 - 0.25, 0.12, 0.14, h + 0.2, h + 0.35, C.signText);
}

// A hostel of ring blocks round circular courts (Ashwini, Bharani): the outline with a round
// court in each ring, an open gallery round each court, windows outside, a doorway with its
// name board. spec: { courts: [[x, y]...] (campus metres), r, depth, floors, door: [x, y] }
export function ringHostel(k, C0, b, toLocal, spec) {
  const C = hostelColours(C0), fl = 3.2, floors = spec.floors || 2;
  stone(k, C.granite);
  const fp = b.footprint.map(toLocal), courts = spec.courts.map(toLocal);
  const holes = courts.map((c) => circle(c, spec.r + spec.depth, k.lod > 1 ? 32 : k.lod ? 20 : 12));
  k.prism(offsetRing(fp, 0.5), 0, 0.3, C.granite);                                            // plinth
  const o = { fl, floors, wall: C.white, trim: C.trim, roof: C.tile, glass: C.glass, frame: C.frame, door: C.door, lawn: C.lawn, floor: C.pave, galleries: true };
  k.lift(0.3, () => {
    shell(k, fp, holes, o);
    windows(k, fp, { ...o, pitch: 3.4, shade: 0.55 });
    for (const c of courts) courtGallery(k, c, spec.r, spec.depth, { ...o, columns: spec.columns || 12 });
  });
  for (const c of courts) tree(k, c[0] + 1.5, c[1] - 1, 0.55, C, 1);
  if (spec.door) doorway(k, fp, toLocal(spec.door), C);
  return C;
}

// A plain hostel block on its outline (and courts, when the outline has them): plinth, walls
// with window bays on every side, flat roof. spec: { floors, wall, base, roof, parapet, door:
// [x, y] (campus metres), boardColour, frame: [x0, y0, x1, y1], seed, open: [[x, y, r]...] }
export function plainHostel(k, C0, b, toLocal, spec) {
  const C = hostelColours(C0), fl = spec.fl || 3.2;
  stone(k, C.granite);
  const fp = (spec.ring || b.footprint).map(toLocal), holes = (spec.holes || (spec.ring ? [] : b.holes) || []).map((h) => h.map(toLocal));
  const o = { fl, floors: spec.floors, wall: C[spec.wall || 'white'], base: spec.base ? C[spec.base] : null, trim: C.trim, roof: C[spec.roof || 'flatRoof'],
    parapet: spec.parapet ? C[spec.parapet] : null, glass: C.glass, frame: C.frame, small: !!spec.base && spec.small !== false, pitch: spec.pitch || 3.3 };
  k.prism(offsetRing(fp, 0.4), 0, 0.3, C.granite, holes);
  k.lift(0.3, () => {
    shell(k, fp, holes, o);
    windows(k, fp, o);
    for (const h of holes) windows(k, h, o, { hole: true });
  });
  for (const h of holes) k.flat(h, 0.05, C.pave);
  if (spec.door) doorway(k, fp, toLocal(spec.door), C, spec.boardColour);
  if (spec.frame) {
    const [x0, y0] = toLocal([spec.frame[0], spec.frame[1]]), [x1, y1] = toLocal([spec.frame[2], spec.frame[3]]);
    wood(k, [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)], [fp], [...(spec.open || []).map(([x, y, r]) => [...toLocal([x, y]), r]), ...(spec.door ? [[...toLocal(spec.door), 8]] : [])], C, { seed: spec.seed || 0 });
  }
  return { C, fp, holes, top: 0.3 + fl * spec.floors };
}

// Steps, a canopy on two columns and a name board on the edge of `fp` nearest to `d` (local).
export function doorway(k, fp, d, C, boardColour) {
  const n = fp.length;
  let pick = 0, dist = Infinity;
  for (let i = 0; i < n; i++) { const p = fp[i], q = fp[(i + 1) % n], dd = Math.hypot((p[0] + q[0]) / 2 - d[0], (p[1] + q[1]) / 2 - d[1]); if (dd < dist) { dist = dd; pick = i; } }
  k.edges(fp, (len, i) => {
    if (i !== pick) return;
    const c = len / 2;
    k.box(c - 2.2, c + 2.2, 0, 2.6, 0, 0.3, C.granite);
    for (let s = 0; s < 2; s++) k.box(c - 2.2, c + 2.2, 2.6 + s * 0.35, 2.95 + s * 0.35, 0, 0.3 - (s + 1) * 0.1, C.granite);
    k.box(c - 1.0, c + 1.0, -0.05, 0.06, 0.3, 2.6, C.glass);
    k.box(c - 2.4, c + 2.4, 0, 2.8, 3.0, 3.25, C.trim);
    for (const du of [-2.0, 2.0]) k.cyl(c + du, 2.4, 0.3, 3.0, 0.2, 0.2, C.frame, 8);
    if (k.study) {
      k.box(c-2.16,c+2.16,0,0.17,0.3,2.96,C.trim);
      k.box(c-1.17,c+1.17,0.17,0.18,0.3,2.6,C.glass);
      k.box(c-2.1,c+2.1,2.6,2.79,3.25,3.92,C.sign);
      k.text(k.study,c,3.4,0.37,2.79,0.03,'#fff9ed');
      for (const u of [c-1.58,c+1.58]) {
        for (const v of [0.48,1.56,2.58,3.21]) k.cyl(u,v,0.1,1.16,0.045,0.045,C.rail,6);
        for (const h of [0.68,1.12]) k.box(u-0.05,u+0.05,0.4,3.26,h,h+0.065,C.rail);
      }
      for (const x of [-1,0,1]) k.box(c+x-0.04,c+x+0.04,0.18,0.23,0.3,2.6,C.door);
      return;
    }
    board(k, c, 3.3, 3.2, C, boardColour || C.trim);
    if (k.lod && !boardColour) k.box(c - 1.3, c + 1.3, 0.12, 0.15, 3.48, 3.68, C.frame);
  });
}

// A rectangular wing under a pitched tile roof (the older departments): box = [u0, v0, u1, v1]
// local, ridge along its long side. o: { floors, fl, wall, roof, trim, glass, frame, hip (true for
// hipped ends), h0 }. Returns the eaves height.
export function gableWing(k, box, o) {
  const [u0, v0, u1, v1] = box, fl = o.fl || 3.4, h0 = o.h0 || 0, top = h0 + fl * o.floors, ring = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const along = (u1 - u0) >= (v1 - v0), span = along ? v1 - v0 : u1 - u0, rise = Math.max(1.6, span * 0.28);
  k.prism(ring, h0, top, o.wall);
  windows(k, ring, { fl, h0, floors: o.floors, glass: o.glass, trim: o.trim, frame: o.frame, pitch: o.pitch || 3.4, shade: 0.4 });
  const hip = o.hip ? span / 2 : 0;
  k.roof(u0, u1, v0, v1, top, top + rise, along ? 'u' : 'v', o.roof, { hipA: hip, hipB: hip, gable: o.wall, over: 0.6 });
  return top;
}
