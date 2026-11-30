// Tree / shrub geometry and the shared foliage material (owner: nature).
//
// Crowns are painted clumps, not meshes. Every lobe of a crown is a small disc that the
// vertex shader turns to face the camera (and, in the shadow pass, the sun). The fragment
// shader shades each disc as a ball, its normal bent towards the lobe's direction from the
// crown centre, so a crown reads as one soft volume with a lit side, a half tone and a shade
// side, and its outline is a ring of round bumps, never facets. Lobes of one crown are drawn
// at nearly the same depth, so the ink pass outlines the crown, not every lobe in it.
// Trunks, limbs and palm fronds are ordinary geometry in the same mesh.
//
// Everything is a unit model (crown radius ~1) that instances scale: x/z by the crown
// radius in metres, y by radius × a height factor.
//
// Per-vertex data:
//   position  lobe centre (discs) or the vertex itself (bark, fronds)
//   normal    lobe direction from the crown centre (discs) or the surface normal
//   color     r = accent weight (flowers / sunlit tips), g = baked shade, b = bark (1) or leaf (0)
//   aSprite   xy = offset on the unit disc, z = lobe radius (0 = not a disc), w = lobe seed 0..1
// Per instance: instanceMatrix (yaw + scale), instanceColor = leaf colour,
//   iAccent = accent colour (rgb) and how much of it is bloom (w: 0 sunlit leaves … 1 in flower).
import * as THREE from 'three';
import { mulberry32 } from './rng.js';

export { mulberry32 };               // (kept here too for older imports; place.js takes it from rng.js)

class Builder {
  constructor(seed = 1) {
    this.pos = []; this.nor = []; this.col = []; this.spr = []; this.idx = []; this.lobes = [];
    this.rand = mulberry32(seed);
  }
  // one painted clump: acc = how much accent (flowers / sun) it carries, shade = darker (< 1) or lighter
  lobe(x, y, z, r, o = {}) {
    const f = o.f ?? 3;                                    // enough rim points for the bumps to stay round
    this.lobes.push({ x, y, z, r, acc: o.acc ?? 1, shade: o.shade ?? 1, seg: o.seg ? Math.max(o.seg, f * 2) : Math.max(16, Math.min(28, f * 3 + 1)), lump: o.lump ?? 0.07, f, seed: o.seed ?? this.rand() });
    return this;
  }
  // n lobes round a ring at height y, a little irregular
  ring(n, radius, y, r, o = {}) {
    const a0 = o.a0 ?? this.rand() * 6.283, jr = o.jr ?? 0.07, jy = o.jy ?? 0.04, js = o.js ?? 0.1;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * Math.PI * 2 + (this.rand() - 0.5) * 0.4;
      const rr = radius * (1 + (this.rand() - 0.5) * 2 * jr);
      this.lobe(Math.cos(a) * rr, y + (this.rand() - 0.5) * 2 * jy, Math.sin(a) * rr, r * (1 + (this.rand() - 0.5) * 2 * js), o);
    }
    return this;
  }
  // tapered tube between two points (bark unless leaf: true)
  limb(x0, y0, z0, x1, y1, z1, r0, r1, sides = 5, o = {}) {
    const base = this.pos.length / 3;
    const d = new THREE.Vector3(x1 - x0, y1 - y0, z1 - z0).normalize();
    const u = new THREE.Vector3(1, 0, 0); if (Math.abs(d.x) > 0.9) u.set(0, 0, 1);
    const a = new THREE.Vector3().crossVectors(d, u).normalize();
    const b = new THREE.Vector3().crossVectors(d, a).normalize();
    const bark = o.leaf ? 0 : 1, acc = o.acc ?? 0;
    for (let k = 0; k < 2; k++) {
      const r = k ? r1 : r0, ox = k ? x1 : x0, oy = k ? y1 : y0, oz = k ? z1 : z0;
      for (let i = 0; i < sides; i++) {
        const t = (i / sides) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        const nx = a.x * c + b.x * s, ny = a.y * c + b.y * s, nz = a.z * c + b.z * s;
        this.pos.push(ox + nx * r, oy + ny * r, oz + nz * r);
        this.nor.push(nx, ny, nz);
        this.col.push(acc, (o.shade ?? 1) * (k ? 0.95 : 0.8), bark);
        this.spr.push(0, 0, 0, 0);
      }
    }
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      this.idx.push(base + i, base + j, base + sides + i, base + j, base + sides + j, base + sides + i);
    }
    return this;
  }
  // a palm frond: a tapered strip bent along an arc, with a raised midrib (double sided)
  frond(cx, cz, angle, y0, len, droop, width, seg = 4) {
    const base = this.pos.length / 3;
    const ca = Math.cos(angle), sa = Math.sin(angle);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg;
      const out = len * (t * (1 - 0.25 * t * droop));
      const y = y0 + len * (0.42 * Math.sin(t * Math.PI * 0.62) - droop * t * t * 0.75);
      const w = width * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.12))) * (1 - 0.75 * t * t);
      for (const side of [-1, 1]) {
        this.pos.push(cx + ca * out - sa * w * side, y - 0.04 * len * t, cz + sa * out + ca * w * side);
        this.nor.push(ca * 0.25, 1, sa * 0.25);
        this.col.push(0.2 + 0.8 * t, 0.86 + 0.16 * (1 - t), 0);
        this.spr.push(0, 0, 0, 0);
      }
      this.pos.push(cx + ca * out, y + 0.05 * len * (1 - t), cz + sa * out);
      this.nor.push(ca * 0.2, 1, sa * 0.2);
      this.col.push(0.15 + 0.6 * t, 1.0, 0);
      this.spr.push(0, 0, 0, 0);
    }
    for (let i = 0; i < seg; i++) {
      const p = base + i * 3, q = p + 3;
      this.idx.push(p, p + 2, q, p + 2, q + 2, q, p + 2, p + 1, q + 2, p + 1, q + 1, q + 2);
    }
    return this;
  }
  // a stiff palmyra fan: a short stalk from (x, y, z) towards (azimuth, elevation), opening into
  // a round, ragged-edged fan (a circular sector, its rim alternately long and short)
  fan(x, y, z, az, el, stalk, rad, spread = 1.25, n = 9) {
    const dx = Math.cos(el) * Math.cos(az), dy = Math.sin(el), dz = Math.cos(el) * Math.sin(az);
    const sx = -Math.sin(az), sz = Math.cos(az);
    const nx = -sz * dy, ny = sz * dx - sx * dz, nz = sx * dy;           // side × direction: the fan's face
    const tx = x + dx * stalk, ty = y + dy * stalk, tz = z + dz * stalk;
    const base = this.pos.length / 3;
    this.pos.push(tx, ty, tz); this.nor.push(nx, ny, nz); this.col.push(0.2, 0.86, 0); this.spr.push(0, 0, 0, 0);
    for (let i = 0; i < n; i++) {
      const p = (i / (n - 1) - 0.5) * 2 * spread, r = rad * (i % 2 ? 0.84 : 1.04), c = Math.cos(p), s = Math.sin(p);
      this.pos.push(tx + (dx * c + sx * s) * r, ty + dy * c * r - 0.12 * rad * s * s, tz + (dz * c + sz * s) * r);
      this.nor.push(nx + dx * 0.3, ny + 0.3, nz + dz * 0.3);
      this.col.push(0.75 + 0.25 * (i % 2), 1.0, 0); this.spr.push(0, 0, 0, 0);
    }
    for (let i = 0; i + 1 < n; i++) this.idx.push(base, base + 1 + i, base + 2 + i);
    return this;
  }
  build({ up = 0.35 } = {}) {
    // lobes: baked shade from height in the crown, normal = direction from the crown centre
    let minY = 1e9, maxY = -1e9, cx = 0, cy = 0, cz = 0;
    const L = this.lobes, nL = L.length;
    for (const l of L) { minY = Math.min(minY, l.y - l.r * 0.6); maxY = Math.max(maxY, l.y + l.r * 0.6); cx += l.x; cy += l.y; cz += l.z; }
    if (nL) { cx /= nL; cy /= nL; cz /= nL; }
    let bx0 = 1e9, by0 = 1e9, bz0 = 1e9, bx1 = -1e9, by1 = -1e9, bz1 = -1e9;
    for (let i = 0; i < this.pos.length; i += 3) {
      bx0 = Math.min(bx0, this.pos[i]); by0 = Math.min(by0, this.pos[i + 1]); bz0 = Math.min(bz0, this.pos[i + 2]);
      bx1 = Math.max(bx1, this.pos[i]); by1 = Math.max(by1, this.pos[i + 1]); bz1 = Math.max(bz1, this.pos[i + 2]);
    }
    for (const l of L) {
      let nx = l.x - cx, ny = (l.y - cy) * 1.15 + up * Math.hypot(l.x - cx, l.z - cz) * 0.3 + up * 0.25, nz = l.z - cz;
      const nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-4) { nx = 0; ny = 1; nz = 0; } else { nx /= nl; ny /= nl; nz /= nl; }
      const t = (l.y - minY) / Math.max(1e-3, maxY - minY);
      const shade = (0.84 + 0.2 * Math.pow(Math.min(1, Math.max(0, t)), 0.8)) * l.shade;
      const base = this.pos.length / 3;
      const ph = l.seed * 6.283, ph2 = l.seed * 17.3;
      for (let i = -1; i < l.seg; i++) {
        const a = (i / l.seg) * Math.PI * 2;
        const rho = i < 0 ? 0 : 1 + l.lump * (0.62 * Math.sin(l.f * a + ph) + 0.38 * Math.sin((l.f + 2) * a + ph2));
        this.pos.push(l.x, l.y, l.z); this.nor.push(nx, ny, nz); this.col.push(l.acc, shade, 0);
        this.spr.push(i < 0 ? 0 : Math.cos(a) * rho, i < 0 ? 0 : Math.sin(a) * rho, l.r, l.seed);
      }
      for (let i = 0; i < l.seg; i++) this.idx.push(base, base + 1 + i, base + 1 + ((i + 1) % l.seg));
      const R = l.r * (1 + l.lump);
      bx0 = Math.min(bx0, l.x - R); by0 = Math.min(by0, l.y - R); bz0 = Math.min(bz0, l.z - R);
      bx1 = Math.max(bx1, l.x + R); by1 = Math.max(by1, l.y + R); bz1 = Math.max(bz1, l.z + R);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute('aSprite', new THREE.Float32BufferAttribute(this.spr, 4));
    g.setIndex(this.idx);
    // bounds include the discs (the vertex shader grows them), so culling stays right
    g.boundingBox = new THREE.Box3(new THREE.Vector3(bx0, by0, bz0), new THREE.Vector3(bx1, by1, bz1));
    g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
    g.userData.height = by1;
    g.userData.crownY = nL ? cy : by1 * 0.7;
    return g;
  }
}

// --- the species models ---------------------------------------------------------------
// near: full models; far: two to four big lobes for distant trees and the woods outside;
// mid: the far models with rounder lobes, for near trees on the low tier; tiny: one or two
// lobes on a stick, for trees only a few pixels across (sooner on the low tier).
export function makeGeometries() {
  const near = {}, far = {}, mid = {}, farDef = {};   // farDef: (lobe options) => the far model

  // RAIN TREE (Samanea saman): a huge umbrella, much wider than tall, on a short trunk that
  // splits into long sweeping limbs (the tunnels of Gulmohar Marg and the old avenues)
  {
    const b = new Builder(11);
    b.limb(0, 0, 0, 0.03, 0.4, 0.01, 0.085, 0.066, 6);
    for (const [x, z] of [[0.6, 0.14], [-0.5, 0.36], [-0.16, -0.58], [0.34, -0.42]]) b.limb(0.03, 0.36, 0, x, 0.84, z, 0.048, 0.024, 5);
    b.ring(3, 0.34, 0.82, 0.36, { acc: 0.1, shade: 0.84 });          // underside, so the crown is not see-through
    b.ring(7, 0.7, 0.9, 0.37, { acc: 0.55, jr: 0.08, jy: 0.05 });
    b.ring(4, 0.37, 1.1, 0.4, { acc: 0.85 });
    b.lobe(0.02, 1.22, -0.02, 0.36, { acc: 1 });
    near.rain = b.build();
    farDef.rain = (F) => new Builder(12).limb(0, 0, 0, 0.03, 0.62, 0, 0.085, 0.06, 3)
      .ring(3, 0.5, 0.92, 0.52, { ...F, acc: 0.6 }).lobe(0, 1.05, 0, 0.66, { ...F, acc: 1 }).build();
  }
  // GULMOHAR (Delonix regia): a flat, spreading umbrella, airy at the edge; flame orange in bloom
  {
    const b = new Builder(21);
    b.limb(0, 0, 0, 0.02, 0.5, 0.01, 0.075, 0.058, 6);
    for (const [x, z] of [[0.56, 0.1], [-0.42, 0.4], [-0.1, -0.56]]) b.limb(0.02, 0.46, 0, x, 0.8, z, 0.042, 0.022, 5);
    b.ring(7, 0.72, 0.88, 0.3, { acc: 0.8, jy: 0.04, lump: 0.09, f: 4 });
    b.ring(4, 0.38, 0.97, 0.33, { acc: 0.95, lump: 0.09, f: 4 });
    b.lobe(0, 1.04, 0, 0.3, { acc: 1, lump: 0.09, f: 4 });
    near.gulmohar = b.build();
    farDef.gulmohar = (F) => new Builder(22).limb(0, 0, 0, 0.02, 0.6, 0, 0.075, 0.05, 3)
      .ring(3, 0.55, 0.9, 0.42, { ...F, acc: 0.85 }).lobe(0, 0.98, 0, 0.5, { ...F, acc: 1 }).build();
  }
  // DOME: dense round crowns (mahogany, mango, mahua, neem, copper pod)
  {
    const b = new Builder(31);
    b.limb(0, 0, 0, 0, 0.72, 0, 0.1, 0.075, 6);
    b.lobe(0, 1.3, 0, 0.6, { acc: 0.6 });
    b.ring(5, 0.55, 1.1, 0.42, { acc: 0.45 });
    b.ring(3, 0.33, 1.6, 0.42, { acc: 0.9 });
    b.lobe(0.05, 1.86, -0.03, 0.32, { acc: 1 });
    near.dome = b.build();
    farDef.dome = (F) => new Builder(32).limb(0, 0, 0, 0, 0.8, 0, 0.1, 0.07, 3)
      .lobe(0, 1.32, 0, 0.78, { ...F, acc: 0.7 }).ring(2, 0.3, 1.66, 0.5, { ...F, acc: 1 }).build();
  }
  // OVAL: upright, rounder on top (tabebuia, orchid tree, arjuna)
  {
    const b = new Builder(41);
    b.limb(0, 0, 0, 0, 0.95, 0, 0.09, 0.066, 6);
    b.limb(0, 0.85, 0, 0.3, 1.35, 0.1, 0.04, 0.022, 4); b.limb(0, 0.85, 0, -0.25, 1.4, -0.15, 0.04, 0.022, 4);
    b.lobe(0, 1.72, 0, 0.56, { acc: 0.75 });
    b.ring(4, 0.48, 1.36, 0.42, { acc: 0.6 });
    b.ring(4, 0.45, 1.96, 0.4, { acc: 0.9 });
    b.ring(2, 0.17, 2.4, 0.35, { acc: 1 });
    near.oval = b.build();
    farDef.oval = (F) => new Builder(42).limb(0, 0, 0, 0, 1.0, 0, 0.09, 0.06, 3)
      .lobe(0, 1.55, 0, 0.66, { ...F, acc: 0.8 }).lobe(0.04, 2.15, -0.02, 0.5, { ...F, acc: 1 }).build();
  }
  // AIRY: an open crown of separate clumps on visible branches (jacaranda, pink cassia)
  {
    const b = new Builder(51);
    b.limb(0, 0, 0, 0.03, 0.74, 0, 0.08, 0.06, 6);
    const tips = [[0.56, 1.42, 0.16], [-0.5, 1.52, -0.2], [0.1, 1.76, -0.5], [-0.16, 1.34, 0.56], [0.04, 2.0, 0.08]];
    for (const [x, y, z] of tips) {
      b.limb(0.03, 0.7, 0, x * 0.85, y - 0.12, z * 0.85, 0.042, 0.02, 4);
      b.lobe(x, y, z, 0.34, { acc: 0.95, lump: 0.1, f: 4 });
      b.lobe(x * 0.72 + 0.12, y - 0.2, z * 0.72 - 0.1, 0.25, { acc: 0.7, lump: 0.1, f: 4 });
    }
    near.airy = b.build();
    farDef.airy = (F) => new Builder(52).limb(0, 0, 0, 0.03, 0.9, 0, 0.08, 0.05, 3)
      .ring(3, 0.42, 1.5, 0.42, { ...F, acc: 0.9 }).lobe(0, 1.95, 0, 0.38, { ...F, acc: 1 }).build();
  }
  // COLUMN: the drooping "false ashoka" (Polyalthia longifolia), a narrow dark flame
  {
    const b = new Builder(61);
    b.limb(0, 0, 0, 0, 0.32, 0, 0.13, 0.11, 5);              // hidden by the skirt: a trunk inside a lobe would show through it
    const ys = [0.95, 1.6, 2.24, 2.86, 3.45, 3.98, 4.46, 4.86, 5.16], rs = [0.9, 0.98, 0.96, 0.9, 0.82, 0.7, 0.57, 0.43, 0.3];
    ys.forEach((y, i) => b.lobe((b.rand() - 0.5) * 0.14, y, (b.rand() - 0.5) * 0.14, rs[i], { acc: 0.15 + 0.85 * (i / 8), lump: 0.1, f: 5 }));
    near.column = b.build();
    farDef.column = (F) => new Builder(62)
      .lobe(0, 1.3, 0, 0.98, { ...F, acc: 0.3 }).lobe(0, 2.6, 0, 0.92, { ...F, acc: 0.6 }).lobe(0, 3.7, 0, 0.72, { ...F, acc: 0.8 }).lobe(0, 4.6, 0, 0.44, { ...F, acc: 1 }).build();
  }
  // SILVER OAK (Grevillea robusta): tall, narrow and ragged: a spire of overlapping feathery
  // clumps (widest a third of the way up), never two in a row on one side
  {
    const b = new Builder(71);
    b.limb(0, 0, 0, 0, 2.4, 0, 0.13, 0.09, 5); b.limb(0, 2.4, 0, 0.05, 5.4, 0, 0.09, 0.035, 5);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = 1.55 + t * 3.95;
      const w = 0.4 * Math.sin(Math.PI * Math.min(1, 0.3 + t * 0.8)) + 0.05;
      const a = i * 2.39996 + 0.5, x = Math.cos(a) * w * 0.8, z = Math.sin(a) * w * 0.8;
      if (i % 2 === 0 && i < n - 3) b.limb(0, y - 0.3, 0, x * 0.85, y - 0.06, z * 0.85, 0.028, 0.014, 3);
      b.lobe(x, y, z, 0.45 - 0.2 * t + 0.08 * (b.rand() - 0.5), { acc: 0.3 + 0.7 * t, lump: 0.13, f: 6 });
    }
    b.lobe(0.03, 5.72, 0, 0.22, { acc: 1, lump: 0.13, f: 6 });
    near.silveroak = b.build();
    farDef.silveroak = (F) => new Builder(72).limb(0, 0, 0, 0, 2.0, 0, 0.13, 0.08, 3)
      .lobe(0, 2.35, 0, 0.6, { ...F, acc: 0.5 }).lobe(0.08, 3.4, 0, 0.56, { ...F, acc: 0.7 }).lobe(-0.04, 4.4, 0.04, 0.46, { ...F, acc: 0.9 }).lobe(0, 5.3, 0, 0.32, { ...F, acc: 1 }).build();
  }
  // EUCALYPTUS ("Nilagiri"): a tall pale trunk and a few loose, hanging blue-grey clusters
  // high up, with sky between them
  {
    const b = new Builder(81);
    b.limb(0, 0, 0, 0.08, 2.8, 0.04, 0.12, 0.085, 5); b.limb(0.08, 2.8, 0.04, 0.02, 5.2, -0.02, 0.085, 0.035, 5);
    const cl = [[0.44, 4.0, 0.16, 0.38], [-0.38, 4.5, -0.12, 0.37], [0.06, 5.22, 0.08, 0.36], [0.2, 4.62, -0.42, 0.3]];
    for (const [x, y, z, r] of cl) {
      b.limb(0.06, y - 0.75, 0.02, x * 0.8, y - 0.12, z * 0.8, 0.036, 0.016, 3);
      b.lobe(x, y, z, r, { acc: 0.7, lump: 0.15, f: 5 });
      b.lobe(x + 0.2 * Math.sign(x || 1), y - 0.18, z + 0.1, r * 0.72, { acc: 0.45, lump: 0.15, f: 5 });
      b.lobe(x - 0.12 * Math.sign(x || 1), y + 0.17, z - 0.1, r * 0.74, { acc: 1, lump: 0.15, f: 5 });
    }
    near.eucalyptus = b.build();
    farDef.eucalyptus = (F) => new Builder(82).limb(0, 0, 0, 0.06, 4.2, 0.02, 0.12, 0.05, 3)
      .lobe(0.3, 4.05, 0.05, 0.46, { ...F, acc: 0.7 }).lobe(-0.28, 4.6, 0.0, 0.44, { ...F, acc: 0.9 }).lobe(0.04, 5.25, 0, 0.4, { ...F, acc: 1 }).build();
  }
  // CASUARINA: tall, thin, soft grey-green cone of feathery tufts, tighter towards the tip
  {
    const b = new Builder(91);
    b.limb(0, 0, 0, 0, 5.4, 0, 0.1, 0.03, 5);
    const n = 11;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), y = 1.3 + 4.25 * (1 - Math.pow(1 - t, 1.4)), a = i * 2.39996, o = 0.12 * (1 - t);
      b.lobe(Math.cos(a) * o, y, Math.sin(a) * o, 0.66 * (1 - 0.7 * t), { acc: 0.3 + 0.7 * t, lump: 0.17, f: 8 });
    }
    near.casuarina = b.build();
    farDef.casuarina = (F) => new Builder(92).limb(0, 0, 0, 0, 1.45, 0, 0.1, 0.06, 3)
      .lobe(0, 1.9, 0, 0.8, { ...F, acc: 0.4 }).lobe(0, 3.15, 0, 0.64, { ...F, acc: 0.7 }).lobe(0, 4.25, 0, 0.46, { ...F, acc: 0.9 }).lobe(0, 5.15, 0, 0.27, { ...F, acc: 1 }).build();
  }
  // TIERED: the pagoda of the Indian almond ("badam") and kadamba: flat whorls of branches
  {
    const b = new Builder(101);
    b.limb(0, 0, 0, 0, 2.1, 0, 0.09, 0.05, 5);                // ends below the top clump
    const tiers = [[0.98, 0.68, 0.32, 5, 0.45], [1.54, 0.5, 0.29, 4, 0.7], [2.02, 0.3, 0.26, 3, 0.9]];
    for (const [y, R, r, n, acc] of tiers) {
      const a0 = b.rand() * 6.283;
      for (let i = 0; i < n; i++) {
        const a = a0 + (i / n) * Math.PI * 2 + (b.rand() - 0.5) * 0.3, x = Math.cos(a) * R, z = Math.sin(a) * R;
        b.limb(0, y - 0.06, 0, x * 0.82, y - 0.1, z * 0.82, 0.028, 0.014, 3);
        b.lobe(x, y + (b.rand() - 0.5) * 0.06, z, r * (0.9 + b.rand() * 0.2), { acc, lump: 0.08, f: 4 });
      }
    }
    b.lobe(0, 2.36, 0, 0.22, { acc: 1 });
    near.tiered = b.build();
    farDef.tiered = (F) => new Builder(102).limb(0, 0, 0, 0, 1.3, 0, 0.09, 0.055, 3)
      .ring(2, 0.42, 1.0, 0.42, { ...F, acc: 0.5, a0: 0.3 }).ring(2, 0.26, 1.56, 0.34, { ...F, acc: 0.75, a0: 1.9 }).lobe(0, 2.06, 0, 0.27, { ...F, acc: 1 }).build();
  }
  // COCONUT: a leaning, slightly curved trunk and a crown of drooping feathery fronds
  const palm = (seed, pts, rad, nFronds, len, droop, width, seg, sides, crown) => {
    const b = new Builder(seed);
    for (let i = 0; i + 1 < pts.length; i++) b.limb(...pts[i], ...pts[i + 1], rad[i], rad[i + 1], sides);
    const top = pts[pts.length - 1];
    if (crown) crown(b, top);
    const r = mulberry32(seed + 7);
    for (let i = 0; i < nFronds; i++) {
      b.frond(top[0], top[2], (i / nFronds) * Math.PI * 2 + r() * 0.35, top[1] - 0.02, len * (0.9 + r() * 0.22), droop * (0.8 + r() * 0.5) + (i % 2) * 0.22, width, seg);
    }
    return b.build();
  };
  near.coconut = palm(111, [[0, 0, 0], [0.06, 1.6, 0.02], [0.18, 3.2, 0.05], [0.34, 4.7, 0.08]], [0.13, 0.105, 0.09, 0.08], 11, 1.65, 0.95, 0.27, 4, 5,
    (b, t) => b.lobe(t[0], t[1] - 0.08, t[2], 0.2, { acc: 0.1, shade: 0.8, seg: 8 }));
  // (far and tiny palms: trunks 0.6 as thick and crowns about 1.5x, so a row of them reads as
  // crowns on stems, not a fence of posts)
  far.coconut = palm(112, [[0, 0, 0], [0.12, 2.4, 0.03], [0.34, 4.7, 0.08]], [0.078, 0.06, 0.048], 6, 2.3, 1.0, 0.4, 2, 3);
  // ROYAL PALM (the drive of the Gymkhana and of gardens): straight smooth grey column, green crownshaft
  near.royal = palm(121, [[0, 0, 0], [0, 0.5, 0], [0, 2.6, 0], [0, 4.4, 0]], [0.17, 0.15, 0.14, 0.12], 10, 1.55, 0.75, 0.25, 4, 6,
    (b, t) => { b.limb(t[0], t[1] - 0.02, t[2], t[0], t[1] + 0.7, t[2], 0.115, 0.1, 6, { leaf: true, acc: 0.3 }); t[1] += 0.7; });
  far.royal = palm(122, [[0, 0, 0], [0, 4.4, 0]], [0.096, 0.072], 6, 2.15, 0.8, 0.37, 2, 3,
    (b, t) => { b.limb(t[0], t[1], t[2], t[0], t[1] + 0.7, t[2], 0.11, 0.1, 3, { leaf: true }); t[1] += 0.7; });
  // PALMYRA ("tala"): a tall straight dark trunk and a round head of stiff fan leaves
  {
    const b = new Builder(131);
    b.limb(0, 0, 0, 0, 4.3, 0, 0.16, 0.13, 6);
    b.lobe(0, 4.3, 0, 0.42, { acc: 0, shade: 0.62, lump: 0.2, f: 9 });           // skirt of old leaves
    b.lobe(0, 4.86, 0, 0.5, { acc: 0.4, shade: 0.86, lump: 0.18, f: 9 });          // the dense heart of the head
    // a ball of stiff fans all round, the lower ones drooping: a ragged starburst
    for (let i = 0; i < 18; i++) {
      const t = (i + 0.5) / 18, el = -0.75 + t * 2.1, az = i * 2.39996;
      b.fan(Math.cos(az) * 0.08, 4.86 + Math.sin(el) * 0.1, Math.sin(az) * 0.08, az, el, 0.28, 0.5 - 0.08 * t);
    }
    near.tala = b.build();
    farDef.tala = (F) => new Builder(132).limb(0, 0, 0, 0, 4.4, 0, 0.096, 0.078, 3)
      .lobe(0, 4.85, 0, 1.2, { ...F, acc: 0.8, lump: 0.2, f: 7 }).build();
  }

  for (const [k, def] of Object.entries(farDef)) { far[k] = def({ seg: 9, lump: 0.05 }); mid[k] = def({ seg: 14, lump: 0.05 }); }
  mid.coconut = far.coconut; mid.royal = far.royal;

  // TINY: the simplest level, for trees a few pixels across: one or two lobes on a 3-sided stick
  const T = { seg: 7, lump: 0.05 };                         // a few pixels across: a heptagon reads round
  const tiny = {};
  const stick = (seed, h, r0 = 0.09, r1 = 0.06) => new Builder(seed).limb(0, 0, 0, 0, h, 0, r0, r1, 3);
  tiny.rain = stick(14, 0.36, 0.085).lobe(0, 1.0, 0, 0.8, { ...T, acc: 0.8 }).build();
  tiny.gulmohar = stick(24, 0.34, 0.075).lobe(0, 0.95, 0, 0.72, { ...T, acc: 0.9 }).build();
  tiny.dome = stick(34, 0.8, 0.1).lobe(0, 1.4, 0, 0.88, { ...T, acc: 0.8 }).build();
  tiny.oval = stick(44, 1.0).lobe(0, 1.55, 0, 0.7, { ...T, acc: 0.8 }).lobe(0, 2.2, 0, 0.45, { ...T, acc: 1 }).build();
  tiny.airy = stick(54, 0.9, 0.08).lobe(0, 1.62, 0, 0.74, { ...T, acc: 0.9 }).build();
  tiny.column = new Builder(64).lobe(0, 1.7, 0, 1.0, { ...T, acc: 0.4 }).lobe(0, 3.6, 0, 0.72, { ...T, acc: 0.8 }).build();
  tiny.silveroak = stick(74, 2.6, 0.13).lobe(0, 3.0, 0, 0.66, { ...T, acc: 0.6 }).lobe(0, 4.6, 0, 0.48, { ...T, acc: 1 }).build();
  tiny.eucalyptus = stick(84, 4.0, 0.12, 0.06).lobe(0.12, 4.3, 0, 0.56, { ...T, acc: 0.8 }).lobe(-0.06, 5.1, 0, 0.42, { ...T, acc: 1 }).build();
  tiny.casuarina = stick(94, 2.0, 0.1, 0.05).lobe(0, 2.4, 0, 0.8, { ...T, acc: 0.5 }).lobe(0, 4.2, 0, 0.5, { ...T, acc: 1 }).build();
  tiny.tiered = stick(104, 0.9, 0.09, 0.07).lobe(0, 1.2, 0, 0.56, { ...T, acc: 0.6 }).lobe(0, 1.92, 0, 0.38, { ...T, acc: 1 }).build();
  tiny.coconut = new Builder(114).limb(0, 0, 0, 0.34, 4.7, 0.08, 0.078, 0.048, 3).lobe(0.34, 4.72, 0.08, 0.93, { seg: 7, lump: 0.2, f: 6, acc: 0.8 }).build();
  tiny.royal = stick(124, 5.0, 0.096, 0.072).lobe(0, 5.25, 0, 0.9, { seg: 7, lump: 0.2, f: 6, acc: 0.8 }).build();
  tiny.tala = stick(134, 4.4, 0.096, 0.078).lobe(0, 4.85, 0, 1.08, { seg: 7, lump: 0.2, f: 7, acc: 0.8 }).build();

  // shrub / hedge / flower clump: three low lobes
  const shrub = new Builder(141)
    .lobe(0, 0.62, 0, 0.6, { acc: 1, seg: 8, lump: 0.1, f: 4 })
    .lobe(0.46, 0.46, 0.12, 0.46, { acc: 0.75, seg: 8, lump: 0.1, f: 4 })
    .lobe(-0.4, 0.48, -0.18, 0.48, { acc: 0.75, seg: 8, lump: 0.1, f: 4 })
    .build({ up: 0.6 });

  // round-ish ground patch (blob shadow, petal carpet), in XZ at y = 0
  let patch;
  {
    const N = 12, pos = [0, 0, 0], idx = [];
    for (let i = 0; i < N; i++) {
      const t = (i / N) * Math.PI * 2, rr = 1 + 0.12 * Math.sin(t * 3 + 0.6) + 0.07 * Math.sin(t * 5 + 2.1);
      pos.push(Math.cos(t) * rr, 0, Math.sin(t) * rr);
      idx.push(0, 1 + ((i + 1) % N), 1 + i);
    }
    patch = new THREE.BufferGeometry();
    patch.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    patch.setIndex(idx); patch.computeVertexNormals();
  }
  return { near, far, mid, tiny, shrub, patch };
}

// --- foliage material: painted lobes, soft toon bands, accent colour, wind --------------
let gradTex = null;
function fallbackGradient() {
  if (!gradTex) {
    const d = new Uint8Array([150, 188, 222, 245, 255]);
    gradTex = new THREE.DataTexture(d, d.length, 1, THREE.RedFormat);
    gradTex.minFilter = gradTex.magFilter = THREE.NearestFilter;
    gradTex.needsUpdate = true;
  }
  return gradTex;
}

const V_PARS = `
  attribute vec4 aSprite;
  uniform float uTime; uniform float uHeight; uniform float uSway; uniform float uCrownY; uniform float uFlat;
  float nHash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
// wind: the crown sways with height (squared), in slow gusts; each tree has its own phase
const V_SWAY = `
  #ifdef USE_INSTANCING
    vec2 nW = vec2(instanceMatrix[3].x, instanceMatrix[3].z);
    float nPh = nW.x * 0.021 + nW.y * 0.017;
    float nH = clamp(position.y / uHeight, 0.0, 1.0);
    float nK = nH * nH * uSway;
    float nGust = 0.6 + 0.4 * sin(uTime * 0.31 + nPh * 0.5);
    transformed.x += (sin(uTime * 1.25 + nPh) + 0.35 * sin(uTime * 2.9 + nPh * 1.7 + position.z * 2.0)) * nK * nGust;
    transformed.z += (cos(uTime * 1.05 + nPh * 1.3) * 0.7 + 0.3 * sin(uTime * 3.3 + position.x * 2.0 + nPh)) * nK * nGust;
  #endif`;
// a disc vertex moves out from the lobe centre in view space (so the disc faces whoever
// renders it: the camera, or the sun in the shadow pass)
const V_DISC = (main) => `
  if (aSprite.z > 0.0) {
    #ifdef USE_INSTANCING
      float nS = length(instanceMatrix[0].xyz);
      float nRot = nHash(instanceMatrix[3].xz) * 6.2832 + aSprite.w * 6.2832;
    #else
      float nS = 1.0; float nRot = aSprite.w * 6.2832;
    #endif
    float nC = cos(nRot), nSn = sin(nRot);
    vec2 nOff = vec2(nC * aSprite.x - nSn * aSprite.y, nSn * aSprite.x + nC * aSprite.y);
    float nRad = aSprite.z * nS * (1.0 + 0.03 * sin(uTime * 1.7 + aSprite.w * 40.0 + nRot));
    mvPosition.xy += nOff * nRad;
    gl_Position = projectionMatrix * mvPosition;
    ${main ? 'vDisc = vec3(nOff, 1.0); vSeed = aSprite.w;' : ''}
  }${main ? ` else { vDisc = vec3(0.0); vSeed = 0.0; }
  // the whole tree is squashed in depth towards its crown centre (same map for every vertex,
  // so it still hides itself correctly): the ink outlines the crown, not each lobe in it
  #ifdef USE_INSTANCING
    vec4 nCc = modelViewMatrix * (instanceMatrix * vec4(0.0, uCrownY, 0.0, 1.0));
    vec4 nCp = projectionMatrix * vec4(mvPosition.xy, mix(nCc.z, mvPosition.z, uFlat), 1.0);
    gl_Position.z = nCp.z / nCp.w * gl_Position.w;
  #endif` : ''}`;

/**
 * shared: { uTime: {value} }
 * height: model height (sway grows with height²), sway: tip travel in model units,
 * trunk: bark colour, crownY: crown centre height in model units, receive: take shadows.
 * The matching shadow-pass material is in material.userData.depth (set it as the mesh's
 * customDepthMaterial).
 */
export function foliageMaterial(shared, { height = 2.7, sway = 0.05, doubleSide = false, rim = 0.07, crown = 0.42, trunk = '#7a5a43', crownY = 1.5, flat = 0.035, receive = false, gradientMap = null } = {}) {
  const m = new THREE.MeshToonMaterial({ color: 0xffffff, vertexColors: true, gradientMap: gradientMap || fallbackGradient(), side: doubleSide ? THREE.DoubleSide : THREE.FrontSide });
  m.shadowSide = THREE.DoubleSide;                       // the discs face the sun in the shadow pass
  const uni = {
    uTime: shared.uTime, uTrunk: { value: new THREE.Color(trunk) }, uHeight: { value: height }, uSway: { value: sway },
    uRim: { value: rim }, uCrown: { value: crown }, uCrownY: { value: crownY }, uFlat: { value: flat },
  };
  m.userData.uniforms = uni;
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        ${V_PARS}
        attribute vec4 iAccent;
        varying vec4 vAcc; varying vec3 vData; varying vec3 vDisc; varying float vSeed;`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = instanceColor.rgb;
          vAcc = iAccent;
        #else
          vColor.rgb = vec3(0.45, 0.62, 0.4); vAcc = vec4(0.85, 0.9, 0.6, 0.0);
        #endif
        vData = color.rgb;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${V_SWAY}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        ${V_DISC(true)}`);
    let lights = THREE.ShaderChunk.lights_fragment_begin;
    if (!receive) lights = lights.replaceAll('receiveShadow )', 'false )');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform vec3 uTrunk; uniform float uRim; uniform float uCrown;
        varying vec4 vAcc; varying vec3 vData; varying vec3 vDisc; varying float vSeed;
        float nH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float nNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(nH(i), nH(i + vec2(1.0, 0.0)), f.x), mix(nH(i + vec2(0.0, 1.0)), nH(i + vec2(1.0, 1.0)), f.x), f.y); }`)
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        {
          vec3 nCol = diffuseColor.rgb;
          vec3 nL = vec3(0.0, 1.0, 0.0);
          #if NUM_DIR_LIGHTS > 0
            nL = directionalLights[0].direction;
          #endif
          if (vDisc.z > 0.5) {
            vec2 d = vDisc.xy;
            // the lobe is a ball (its light bands bent a little, as if brushed), leaning on the crown's shape
            vec2 w = d + 0.08 * vec2(sin(d.y * 5.3 + vSeed * 31.0), sin(d.x * 4.7 + vSeed * 17.0));
            float l2 = min(dot(w, w), 0.94);
            normal = normalize(mix(vec3(w, sqrt(1.0 - l2)), normal, uCrown));
            float sun = dot(normal, nL);
            // soft blobs (a warped low wave, not a grid) break up where the accent begins
            vec2 q = d * 2.7 + vSeed * 37.0;
            float dab = nNoise(q) * 1.4 + nNoise(q * 2.3 + 5.1) * 0.6 - 1.0;
            // accent: flowers in patches over the crown (more on the sunny side, some clumps
            // fuller than others), or sunlit tips on leaves
            float m = vAcc.w > 0.01
              ? vData.x * (0.2 + 0.8 * vAcc.w) * (0.7 + 0.6 * sun) * (0.65 + 0.7 * fract(vSeed * 7.31))
              : vData.x * 0.8 * smoothstep(0.2, 0.8, sun);
            m = smoothstep(0.4, 0.6, m + 0.22 * dab);
            nCol = mix(nCol, vAcc.rgb, m);
            nCol *= 1.0 - uRim * smoothstep(0.5, 1.0, dot(d, d)) * (0.6 - 0.4 * d.y);
          } else {
            nCol = mix(mix(nCol, vAcc.rgb, vData.x * 0.55 * smoothstep(-0.3, 0.6, dot(normal, nL))), uTrunk, vData.z);
          }
          diffuseColor.rgb = nCol * vData.y;
        }`)
      .replace('#include <lights_fragment_begin>', lights);
  };
  m.customProgramCacheKey = () => 'nature-lobes-5' + (receive ? 'r' : '');
  // shadow pass: the same discs (facing the sun) and the same wind
  const depth = new THREE.MeshDepthMaterial();
  depth.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
        ${V_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        ${V_SWAY}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        ${V_DISC(false)}`);
  };
  depth.customProgramCacheKey = () => 'nature-lobes-depth-4';
  m.userData.depth = depth;
  return m;
}
