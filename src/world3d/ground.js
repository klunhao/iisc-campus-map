// Ground of the illustrated world (owner: look).
// buildGround(data, ctx) -> Group with only a handful of draw calls:
//   base      big disc, city beige near the campus fading to paper colour (writes depth)
//   context   the city outside the wall as a quiet painted backdrop: parks and lakes, a soft
//             built-up tone along the streets, light street lanes, all fading into the paper
//   city      low houses in rows along the streets (walls + hipped tile roofs) and avenue
//             trees on the main roads: generic massing, nothing to pick, fading with distance
//   fill/far  (only with &farcity=1) for low views only (gone in map views): generic houses
//             in the unmapped gaps next to the campus, then block masses and tree clumps out
//             to the horizon
//   campus    the campus "island": soft rim, meadow base, landuse fills with darker rims,
//             construction plots (worn ground, scrub, bare earth round the works, tracks),
//             car parks (paved bays), pitch markings, roads (cased ribbons with filleted
//             bends), footways, dashed paths, laddered steps
//   contact   a soft cool shade multiplied onto the ground at the foot of every building
//   wall      the compound wall along the OSM boundary, open where roads cross it, sheet
//             hoardings round construction plots, gate posts
// All flat layers live in ONE mesh each, drawn back to front WITHOUT depth writes: the
// order of triangles in the index buffer is the paint order, so there is no z-fighting at
// any zoom. They sit between Y 0.02 and 0.2; things from other modules go at Y >= 0.25.
// Geometry comes straight from data/campus.json (OSM); nothing on the campus is invented or
// moved. The city houses and street trees outside the wall are generic backdrop.
// Detail tiers (ctx.quality at build): high a quiet 3D city just outside the wall (houses
// within about 600 m, washed towards the ground and fading out before they stop, one ring of
// street trees 25-70 m off the wall), no fill/far (those only with &farcity=1); medium and low
// no 3D city at all, one painted built-up band along the streets without edge lines; low also
// no park rims, no footway edges, plain dashes, coarser caps and scrub. City meshes hide if the
// tier drops below high.

const VEHICLE = new Set(['service', 'residential', 'unclassified', 'tertiary', 'secondary', 'primary', 'living_street', 'trunk']);
const MAJOR = new Set(['trunk', 'primary', 'secondary', 'trunk_link', 'primary_link']);
const AREA_ORDER = ['residential', 'commercial', 'construction', 'parking', 'scrub', 'grass', 'park', 'garden', 'wood', 'playground', 'pitch', 'water', 'fountain'];
const TAU = Math.PI * 2;

export function buildGround(data, ctx) {
  const { THREE, palette } = ctx;
  const LR = palette.lookRefiner || {};
  // detail tier (CONTRACT.md "simple, clean, fast"), decided at build: low has no 3D city
  // outside the wall and plainer painted streets; medium a thinner near city and no far city
  const tier = ctx.quality === 'low' || ctx.quality === 'medium' ? ctx.quality : 'high';
  const low = tier === 'low';
  // the city outside the wall: on high, houses and one-lobe street trees close to the wall,
  // then the painted ground fading to paper; on medium and low only the painted band (calmer,
  // and ~130k triangles less). The far city to the horizon (fill houses, block masses, tree
  // clumps: ~700k triangles, busy) is kept only behind &farcity=1.
  const farCity = tier === 'high' && typeof location !== 'undefined' && /[?&]farcity=1/.test(location.search);
  const mid = !farCity, plainCity = tier !== 'high';
  const CAP = low ? 4 : 8;                             // segments of a round cap or bend
  const group = new THREE.Group(); group.name = 'ground';
  const colCache = new Map();
  const C = (hex) => { let c = colCache.get(hex); if (!c) colCache.set(hex, c = new THREE.Color(hex)); return c; };
  const mix = (a, b, t) => C(a).clone().lerp(C(b), t);
  const bb = data.meta?.bbox || [-760, -950, 760, 950];
  const ccx = (bb[0] + bb[2]) / 2, ccy = (bb[1] + bb[3]) / 2;
  // 0 near the campus, 1 where the land has become paper
  const fade = (x, y) => { const r = Math.hypot(x - ccx, (y - ccy) * 0.82); const t = Math.min(1, Math.max(0, (r - 1050) / 1500)); return t * t * (3 - 2 * t); };
  const cityGround = LR.cityGround || palette.groundOutside;

  // ---- tiny mesh builder: positions (flat, at height h), colours, indices -----------------
  function builder() {
    const pos = [], col = [], idx = [];
    const B = {
      pos, col, idx, h: 0.05, fadeTo: null,
      v(x, y, c) {
        pos.push(x, B.h, -y);
        if (B.fadeTo) { const f = fade(x, y); col.push(c.r + (B.fadeTo.r - c.r) * f, c.g + (B.fadeTo.g - c.g) * f, c.b + (B.fadeTo.b - c.b) * f); }
        else col.push(c.r, c.g, c.b);
        return pos.length / 3 - 1;
      },
      tri(a, b, c) { idx.push(a, b, c); },
      mesh(name, order, opts) {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        const nrm = new Float32Array(pos.length); for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
        g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
        g.setIndex(idx);
        const m = new THREE.Mesh(g, ctx.material(null, { vertexColors: true, ...opts }));
        m.name = name; m.renderOrder = order; m.userData.shadow = 'receive'; m.receiveShadow = true;
        m.frustumCulled = false; m.matrixAutoUpdate = false;
        return m;
      },
    };
    return B;
  }

  // ---- polygon fill (earcut via ShapeGeometry) ------------------------------------------
  function fill(B, ring, holes, c) {
    if (!ring || ring.length < 3) return;
    let g; try { g = new THREE.ShapeGeometry(ctx.shape(ring, holes || [])); } catch { return; }
    const p = g.attributes.position, ix = g.index, base = [];
    for (let i = 0; i < p.count; i++) base.push(B.v(p.getX(i), p.getY(i), c));
    for (let i = 0; i < ix.count; i += 3) B.tri(base[ix.getX(i)], base[ix.getX(i + 1)], base[ix.getX(i + 2)]);
    g.dispose();
  }

  // ---- polyline helpers -------------------------------------------------------------------
  // round every bend with a small arc (max radius r), so ribbons look drawn, not kinked;
  // points move by centimetres to a few metres at most, only at the corner itself
  function fillet(line, r) {
    const n = line.length; if (n < 3) return line;
    const out = [line[0]];
    for (let i = 1; i < n - 1; i++) {
      const a = line[i - 1], p = line[i], b = line[i + 1];
      const la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
      if (la < 1e-3 || lb < 1e-3) continue;
      const ux = (p[0] - a[0]) / la, uy = (p[1] - a[1]) / la, vx = (b[0] - p[0]) / lb, vy = (b[1] - p[1]) / lb;
      const dot = ux * vx + uy * vy;
      if (dot > 0.985) { out.push(p); continue; }                         // nearly straight
      const d = Math.min(r, la * 0.45, lb * 0.45);
      const s = [p[0] - ux * d, p[1] - uy * d], e = [p[0] + vx * d, p[1] + vy * d];
      const steps = dot < 0.5 ? 5 : 3;
      for (let k = 0; k <= steps; k++) { const t = k / steps, m = 1 - t; out.push([m * m * s[0] + 2 * m * t * p[0] + t * t * e[0], m * m * s[1] + 2 * m * t * p[1] + t * t * e[1]]); }
    }
    out.push(line[n - 1]);
    return out;
  }
  function disc(B, x, y, r, c, seg = 10) {
    const o = B.v(x, y, c); let prev = B.v(x + r, y, c);
    for (let i = 1; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; const cur = B.v(x + Math.cos(a) * r, y + Math.sin(a) * r, c); B.tri(o, prev, cur); prev = cur; }
  }
  // an irregular painted patch (star-shaped, so a fan from the centre fills it)
  function blob(B, x, y, r, c, seed, seg = 14) {
    const o = B.v(x, y, c); let first = -1, prev = -1;
    for (let i = 0; i <= seg; i++) {
      const a = ((i % seg) / seg) * TAU;
      const k = 0.74 + 0.26 * (0.5 + 0.5 * Math.sin(a * 3 + seed) * Math.cos(a * 2 - seed * 1.7));
      const cur = i === seg ? first : B.v(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, c);
      if (i === 0) first = cur; else B.tri(o, prev, cur);
      prev = cur;
    }
  }
  // ribbon along a polyline: mitred joins, optional round caps, optional sideways offset
  // (positive = to the left of the direction of travel), closed for rings
  function ribbon(B, line, w, c, { caps = true, closed = false, offset = 0 } = {}) {
    const n = line.length; if (n < 2) return;
    const hw = w / 2; let pl = -1, pr = -1, fl = -1, fr = -1;
    const count = closed ? n + 1 : n;
    for (let k = 0; k < count; k++) {
      const i = k % n, p = line[i];
      const a = closed ? line[(i - 1 + n) % n] : line[Math.max(0, i - 1)], b = closed ? line[(i + 1) % n] : line[Math.min(n - 1, i + 1)];
      let d1x = p[0] - a[0], d1y = p[1] - a[1], d2x = b[0] - p[0], d2y = b[1] - p[1];
      let l1 = Math.hypot(d1x, d1y), l2 = Math.hypot(d2x, d2y);
      if (l1 < 1e-6) { d1x = d2x; d1y = d2y; l1 = l2; } if (l2 < 1e-6) { d2x = d1x; d2y = d1y; l2 = l1; }
      if (l1 < 1e-6) continue;
      d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
      let nx = -(d1y + d2y), ny = d1x + d2x; const nl = Math.hypot(nx, ny);
      if (nl < 1e-6) { nx = -d1y; ny = d1x; } else { nx /= nl; ny /= nl; }
      const cosHalf = Math.max(0.42, nx * -d1y + ny * d1x);
      const m = 1 / cosHalf, cxp = p[0] + nx * offset * m, cyp = p[1] + ny * offset * m;
      const L = B.v(cxp + nx * hw * m, cyp + ny * hw * m, c), R = B.v(cxp - nx * hw * m, cyp - ny * hw * m, c);
      if (k === 0) { fl = L; fr = R; }
      if (pl >= 0) { B.tri(pr, R, L); B.tri(pr, L, pl); }
      pl = L; pr = R;
      if (!closed && cosHalf < 0.75 && k > 0 && k < n - 1) disc(B, cxp, cyp, hw, c, CAP);   // sharp bend: round it
    }
    if (caps && !closed && !offset) { disc(B, line[0][0], line[0][1], hw, c, CAP); disc(B, line[n - 1][0], line[n - 1][1], hw, c, CAP); }
  }
  // cut a polyline into dashes (on, off in metres)
  function dashes(line, on, off) {
    const out = []; let cur = [line[0]], drawing = true, left = on;
    for (let i = 1; i < line.length; i++) {
      let a = line[i - 1]; const b = line[i]; let seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
      while (seg > left) {
        const t = left / seg, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
        if (drawing) { cur.push(p); out.push(cur); cur = []; } else cur = [p];
        seg -= left; a = p; drawing = !drawing; left = drawing ? on : off;
      }
      left -= seg; if (drawing) cur.push(b);
    }
    if (drawing && cur.length > 1) out.push(cur);
    return out;
  }
  const lineLen = (l) => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
  // move every vertex of a ring inwards by d (simple mitre inset, fine for pitches)
  function inset(ring, d) {
    const n = ring.length; let area = 0;
    for (let i = 0; i < n; i++) { const p = ring[i], q = ring[(i + 1) % n]; area += p[0] * q[1] - q[0] * p[1]; }
    const sgn = area > 0 ? 1 : -1, out = [];
    for (let i = 0; i < n; i++) {
      const a = ring[(i - 1 + n) % n], p = ring[i], b = ring[(i + 1) % n];
      let d1x = p[0] - a[0], d1y = p[1] - a[1], d2x = b[0] - p[0], d2y = b[1] - p[1];
      const l1 = Math.hypot(d1x, d1y) || 1, l2 = Math.hypot(d2x, d2y) || 1; d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
      let nx = -(d1y + d2y), ny = d1x + d2x; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;
      const m = 1 / Math.max(0.5, nx * -d1y + ny * d1x);
      out.push([p[0] + nx * d * m * sgn, p[1] + ny * d * m * sgn]);
    }
    return out;
  }
  const boxOf = (ring) => { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); } return [x0, y0, x1, y1]; };
  const seeded = (s) => { let sd = (Math.abs(Math.round(s)) % 2147483646) + 1; return () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; };
  const idSeed = (id) => { let h = 7; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) % 2147483647; return h; };
  // smooth value noise in [0, 1] (scale in metres), for painted patches
  const hash2 = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
  const vnoise = (x, y, sc, s) => {
    const fx = x / sc, fy = y / sc, i = Math.floor(fx), j = Math.floor(fy), u = fx - i, v = fy - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v);
    const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s);
    return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
  };

  // =========================================================================================
  // 1. base: a big disc, city beige near the campus, paper far away
  // =========================================================================================
  // A soft watercolour wash runs over it (greener and drier patches a few hundred metres
  // across), so open land between the streets reads as painted country, not an empty sheet.
  {
    const B = builder(); B.h = -0.5; B.fadeTo = C(palette.paper);
    const radii = [0]; for (let r = 60; r <= 2900; r += low ? 120 : 70) radii.push(r); radii.push(3400, 4000, 13000);
    const SEG = low ? 72 : 112, c0 = C(cityGround), cv = new THREE.Color();
    const wetC = mix(LR.cityPark || palette.area.grass, cityGround, 0.42), dryC = mix(LR.siteEarth || palette.area.construction, cityGround, 0.62);
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    let prev = null;
    for (const r of radii) {
      const ringIdx = [];
      for (let s = 0; s < SEG; s++) {
        const a = (s / SEG) * TAU, x = ccx + Math.cos(a) * r, y = ccy + (Math.sin(a) * r) / 0.82;
        const g = vnoise(x, y, 330, 11) * 0.65 + vnoise(x, y, 115, 23) * 0.35, d = vnoise(x, y, 250, 37);
        cv.copy(c0).lerp(wetC, ss(0.5, 0.76, g)).lerp(dryC, ss(0.58, 0.82, d) * 0.4);
        ringIdx.push(B.v(x, y, cv));
      }
      if (prev) for (let s = 0; s < SEG; s++) { const s2 = (s + 1) % SEG; B.tri(prev[s], ringIdx[s], ringIdx[s2]); B.tri(prev[s], ringIdx[s2], prev[s2]); }
      prev = ringIdx;
    }
    group.add(B.mesh('ground-base', -100, {}));
  }

  // city streets worth drawing as streets (flyovers and underpasses would double the road)
  const cityRoads = (data.context?.roads || []).filter(r => r.line?.length > 1 && !/^(footway|path|steps|cycleway|track|pedestrian|bridleway)$/.test(r.kind));
  const isLink = (r) => /_link$/.test(r.kind) || /flyover|underpass/i.test(r.name || '');

  // =========================================================================================
  // 2. context: what lies outside the campus, quieter and fading into the paper
  //    parks and lakes, then a soft built-up tone along every street (so blocks read as
  //    blocks and open grounds stay open), then the streets as light lanes on top
  // =========================================================================================
  {
    const B = builder(); B.h = 0.02; B.fadeTo = C(palette.paper);
    const visible = (pts) => pts.some(p => fade(p[0], p[1]) < 0.97);
    const roads = cityRoads.filter(r => visible(r.line));
    const blockSoft = C(LR.cityBlockSoft || palette.contextBlock), block = C(LR.cityBlock || palette.contextBlock);
    if (!plainCity) for (const r of roads) { if (isLink(r)) continue; const w = r.width || 6; ribbon(B, r.line, w + 46, blockSoft, { caps: true }); }
    for (const r of roads) { if (isLink(r)) continue; const w = r.width || 6; ribbon(B, r.line, w + (plainCity ? 36 : 30), plainCity ? mix(LR.cityBlock || palette.contextBlock, LR.cityBlockSoft || palette.contextBlock, 0.4) : block, { caps: !low }); }
    for (const kind of AREA_ORDER) for (const a of data.context?.areas || []) {
      if (a.kind !== kind || !visible(a.ring)) continue;
      const base = kind === 'park' || kind === 'grass' || kind === 'garden' ? (LR.cityPark || palette.area[kind]) : (palette.area[kind] || palette.area.grass);
      const c = kind === 'water' ? mix(palette.water?.shallow || base, cityGround, 0.22)
        : kind === 'wood' ? mix(base, cityGround, 0.42) : mix(base, cityGround, 0.3);
      fill(B, a.ring, a.holes, c);
      if (!low) ribbon(B, a.ring, kind === 'water' ? 1.6 : 1.2, kind === 'water' ? mix(palette.water?.deep || base, cityGround, 0.35) : mix(palette.areaEdge?.[kind] || base, cityGround, 0.35), { closed: true });
    }
    const major = roads.filter(r => MAJOR.has(r.kind)), minor = roads.filter(r => !MAJOR.has(r.kind));
    const edge = C(LR.cityStreetEdge || palette.roadEdge);
    // (medium and low: no edge lines on the side streets; pale lanes on the built-up band read
    // well enough. The main roads keep a kerb line on medium and high, so the gates open onto a street)
    if (!plainCity) for (const r of minor) ribbon(B, r.line, (r.width || 6) + 1.8, edge, { caps: false });
    if (!low) for (const r of major) ribbon(B, fillet(r.line, 8), (r.width || 10) + 3.2, edge, { caps: false });
    for (const r of minor) ribbon(B, r.line, r.width || 6, C(LR.cityStreet || palette.contextRoad), { caps: false });
    for (const r of major) ribbon(B, fillet(r.line, 8), r.width || 10, C(LR.cityStreetMajor || palette.contextRoadMajor), { caps: false });
    group.add(B.mesh('ground-context', -95, { depthWrite: false }));
  }

  // =========================================================================================
  // 2b. the city as a quiet backdrop: rows of low houses along the streets outside the wall
  //     and avenue trees on the main roads. Generic massing only (no data for it, nothing to
  //     pick); thinner and paler with distance until it is paper.
  // =========================================================================================
  const cityMeshes = [];
  if (!plainCity) {
    const MAXR = mid ? 1400 : 2250;
    // the houses thin out and pale over the last 420 m, so the city ends in the haze, not in a cut
    const edgeFade = (x, y) => { const t = Math.min(1, Math.max(0, (Math.hypot(x - ccx, (y - ccy) * 0.82) - (MAXR - 420)) / 420)); return mid ? t * t * (3 - 2 * t) : 0; };
    // an occupancy grid (2.5 m cells) over the city: road cores, houses, trees, the campus
    // and the mapped parks / lakes / woods (which the nature module plants)
    const CS = 2.5, gx0 = ccx - MAXR - 60, gy0 = ccy - MAXR / 0.82 - 60;
    const gnx = Math.ceil((2 * MAXR + 120) / CS), gny = Math.ceil((2 * MAXR / 0.82 + 120) / CS);
    const grid = new Uint8Array(gnx * gny);
    const ROAD = 1, HOUSE = 4, TREE = 8, CAMPUS = 16, AREA = 32;
    const gget = (x, y) => { const i = Math.floor((x - gx0) / CS), j = Math.floor((y - gy0) / CS); return i < 0 || j < 0 || i >= gnx || j >= gny ? 255 : grid[j * gnx + i]; };
    const gset = (x, y, bit) => { const i = Math.floor((x - gx0) / CS), j = Math.floor((y - gy0) / CS); if (i >= 0 && j >= 0 && i < gnx && j < gny) grid[j * gnx + i] |= bit; };
    const gdisc = (x, y, r, bit) => {                   // cells whose centre lies within r
      const i0 = Math.max(0, Math.floor((x - r - gx0) / CS)), i1 = Math.min(gnx - 1, Math.floor((x + r - gx0) / CS));
      const j0 = Math.max(0, Math.floor((y - r - gy0) / CS)), j1 = Math.min(gny - 1, Math.floor((y + r - gy0) / CS));
      const r2 = r * r;
      for (let j = j0; j <= j1; j++) { const cy = gy0 + (j + 0.5) * CS - y; for (let i = i0; i <= i1; i++) { const cx = gx0 + (i + 0.5) * CS - x; if (cx * cx + cy * cy <= r2) grid[j * gnx + i] |= bit; } }
    };
    const raster = (ring, bit) => {                     // scanline fill of a polygon into the grid
      let y0 = 1e9, y1 = -1e9; for (const p of ring) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const xs = [];
      for (let j = Math.max(0, Math.floor((y0 - gy0) / CS)); j <= Math.min(gny - 1, Math.floor((y1 - gy0) / CS)); j++) {
        const y = gy0 + (j + 0.5) * CS; xs.length = 0;
        for (let i = 0, k = ring.length - 1; i < ring.length; k = i++) { const a = ring[k], b = ring[i]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + ((y - a[1]) * (b[0] - a[0])) / (b[1] - a[1])); }
        xs.sort((p, q) => p - q);
        for (let m = 0; m + 1 < xs.length; m += 2) {
          const i0 = Math.max(0, Math.floor((xs[m] - gx0) / CS)), i1 = Math.min(gnx - 1, Math.floor((xs[m + 1] - gx0) / CS));
          for (let i = i0; i <= i1; i++) grid[j * gnx + i] |= bit;
        }
      }
    };
    for (const ring of data.boundary || []) raster(ring, CAMPUS);
    for (const a of data.context?.areas || []) raster(a.ring, AREA);
    const inReach = (x, y) => Math.hypot(x - ccx, (y - ccy) * 0.82) < MAXR;
    for (const r of cityRoads) {
      const core = Math.max(1.3, (r.width || 6) / 2 - 0.3);
      for (let i = 1; i < r.line.length; i++) {
        const a = r.line[i - 1], b = r.line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (!inReach(a[0], a[1]) && !inReach(b[0], b[1])) continue;
        const n = Math.max(1, Math.ceil(L / 1.5));
        for (let k = 0; k <= n; k++) gdisc(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, core, ROAD);
      }
    }
    const rnd = seeded(4711);
    const houses = [], trees = [];
    // a plot fits when no sample on a 2 m lattice over it lands on a road, a house, the campus or a park
    const fits = (x, y, ux, uy, w, d, mask) => {
      const hw = w / 2 - 0.5, hd = d / 2 - 0.5, ns = Math.max(1, Math.ceil(hw / 2)), nt = Math.max(1, Math.ceil(hd / 2));
      for (let a = -ns; a <= ns; a++) for (let b = -nt; b <= nt; b++) {
        const s = (a / ns) * hw, t = (b / nt) * hd;
        if (gget(x + ux * s - uy * t, y + uy * s + ux * t) & mask) return false;
      }
      return true;
    };
    const claim = (x, y, ux, uy, w, d) => {
      for (let s = -w / 2 + 0.8; s <= w / 2 - 0.8; s += 1.5) for (let t = -d / 2 + 0.8; t <= d / 2 - 0.8; t += 1.5) gset(x + ux * s - uy * t, y + uy * s + ux * t, HOUSE);
      gset(x, y, HOUSE);
    };

    // --- houses: rows of two to five adjoining plots, a gap, another row ----------------
    for (const r of cityRoads) {
      if (isLink(r)) continue;
      const big = MAJOR.has(r.kind), midR = /^tertiary/.test(r.kind), hwR = (r.width || 6) / 2;
      for (let i = 1; i < r.line.length; i++) {
        const a = r.line[i - 1], b = r.line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 10) continue;
        if (!inReach(a[0], a[1]) && !inReach(b[0], b[1])) continue;
        const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        for (const side of [-1, 1]) {
          let d = 2 + rnd() * 4;
          while (d < L - 5) {
            const rowN = 2 + Math.floor(rnd() * 4), setback = (big ? 2.6 : midR ? 1.9 : 1.4) + rnd() * 1.4;
            const tall = rnd() < (big ? 0.08 : 0.03);      // now and then a small apartment block
            for (let k = 0; k < rowN && d < L - 4; k++) {
              const w = tall ? 13 + rnd() * 8 : big ? 8 + rnd() * 6 : midR ? 7 + rnd() * 5 : 6 + rnd() * 4.5;
              const dp = tall ? 13 + rnd() * 5 : big ? 10 + rnd() * 5 : 8 + rnd() * 5;
              if (d + w > L - 1.5) break;
              const off = hwR + setback + dp / 2;
              const x = a[0] + ux * (d + w / 2) - uy * off * side, y = a[1] + uy * (d + w / 2) + ux * off * side;
              d += w + 0.2;
              if (!inReach(x, y)) continue;
              const f = fade(x, y), e = edgeFade(x, y);
              if (f > 0.9 || rnd() < f * 0.7 || rnd() < e) continue;   // thinner towards the paper
              if (!fits(x, y, ux, uy, w, dp, ROAD | HOUSE | CAMPUS | AREA)) continue;
              claim(x, y, ux, uy, w, dp);
              const storeys = tall ? 4 + Math.floor(rnd() * 3) : 1 + Math.floor(Math.pow(rnd(), 1.5) * (big ? 4 : 3));
              const H = Math.max(2.8, storeys * 3.1 + 0.5 - f * 1.5);
              houses.push({ x, y, ux, uy, w, dp, H, f, e, wall: rnd(), roof: rnd(), hip: !tall && storeys <= 2 && rnd() < 0.22 });
            }
            d += 3 + rnd() * (big ? 7 : 10);
          }
        }
      }
    }

    // --- trees: avenues on the main roads, a tree now and then on the side streets -------
    const DIRS = Array.from({ length: 8 }, (_, k) => [Math.cos((k * TAU) / 8), Math.sin((k * TAU) / 8)]);
    const campusWithin = (x, y, rs) => { for (const r of rs) for (const [dx, dy] of DIRS) if (gget(x + dx * r, y + dy * r) & CAMPUS) return true; return false; };
    const plant = (x, y, s, f) => {
      if (!inReach(x, y) || f > 0.88) return;
      if (gget(x, y) & (ROAD | CAMPUS | AREA | TREE | HOUSE)) return;
      if (mid && (campusWithin(x, y, [12, 25]) || !campusWithin(x, y, [45, 70]))) return;
      if ((gget(x + 2.5, y) | gget(x - 2.5, y) | gget(x, y + 2.5) | gget(x, y - 2.5)) & TREE) return;
      gdisc(x, y, 2.2, TREE);
      trees.push({ x, y, s: s * (1 - f * 0.2), f, h: 0.85 + rnd() * 0.3, c: rnd(), rot: rnd() * TAU });
    };
    for (const r of cityRoads) {
      if (isLink(r)) continue;
      const big = MAJOR.has(r.kind), midR = /^tertiary/.test(r.kind), hwR = (r.width || 6) / 2;
      const step = big ? 12 : midR ? 18 : 30, keep = big ? (mid ? 0.55 : 0.9) : midR ? (mid ? 0.35 : 0.62) : (mid ? 0.1 : 0.24);
      for (let i = 1; i < r.line.length; i++) {
        const a = r.line[i - 1], b = r.line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 6) continue;
        if (!inReach(a[0], a[1]) && !inReach(b[0], b[1])) continue;
        const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
        for (const side of [-1, 1]) {
          for (let d = rnd() * step; d < L; d += step * (0.8 + rnd() * 0.4)) {
            if (rnd() > keep) continue;
            const off = hwR + (big ? 1.2 : 0.9) + rnd() * 0.5;
            const x = a[0] + ux * d - uy * off * side, y = a[1] + uy * d + ux * off * side;
            plant(x, y, big ? 3.6 + rnd() * 1.4 : 3.0 + rnd() * 1.2, fade(x, y));
          }
        }
      }
    }

    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3(), cc = new THREE.Color();
    const paper = C(palette.paper), ground = C(cityGround);
    const fin = (m, name, shadow) => {
      m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.name = name; m.userData.shadow = shadow; m.matrixAutoUpdate = false;
      m.computeBoundingSphere(); m.frustumCulled = true;          // (the instances' own bounds)
      group.add(m); cityMeshes.push(m);
    };
    if (houses.length) {
      // walls and flat terrace in one box (vertex colour greys the terrace a touch); no floor
      const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
      { const keep = []; const ix = g.index, n = g.attributes.normal;
        for (let i = 0; i < ix.count; i += 3) if (n.getY(ix.getX(i)) > -0.5) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
        g.setIndex(keep);
        const p = g.attributes.position, col = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) { const top = n.getY(i) > 0.5; col[i * 3] = top ? 0.94 : 1; col[i * 3 + 1] = top ? 0.93 : 1; col[i * 3 + 2] = top ? 0.95 : 1; }
        g.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
      const walls = (LR.cityWall || [palette.plaster]).map(C), roofs = (LR.cityRoof || [palette.roofFlat]).map(C), tiles = (palette.roofTile || [palette.roof.academic]).map(C);
      const m = new THREE.InstancedMesh(g, ctx.material(null, { vertexColors: true }), houses.length);
      const hips = houses.filter(h => h.hip);
      const rg = new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1, true); rg.rotateY(Math.PI / 4); rg.translate(0, 0.5, 0);
      const mr = hips.length ? new THREE.InstancedMesh(rg, ctx.material('#ffffff', { flat: true }), hips.length) : null;
      let hi = 0;
      houses.forEach((h, i) => {
        q4.setFromAxisAngle(up, Math.atan2(h.uy, h.ux)); ps.set(h.x, 0, -h.y); sc.set(h.w, h.H, h.dp);
        m.setMatrixAt(i, m4.compose(ps, q4, sc));
        // walls: a cream family; flat roofs are the same plaster seen from above
        cc.copy(walls[Math.floor(h.wall * walls.length) % walls.length]).lerp(roofs[Math.floor(h.roof * roofs.length) % roofs.length], 0.35).lerp(ground, 0.4).lerp(paper, Math.min(1, 0.24 + h.f * 0.66 + h.e * 0.6));
        m.setColorAt(i, cc);
        if (h.hip) {
          ps.y = h.H; sc.set(h.w + 0.9, 1.5 + Math.min(h.w, h.dp) * 0.15, h.dp + 0.9);
          mr.setMatrixAt(hi, m4.compose(ps, q4, sc));
          mr.setColorAt(hi, cc.copy(tiles[Math.floor(h.roof * tiles.length) % tiles.length]).lerp(ground, 0.4).lerp(paper, Math.min(1, 0.26 + h.f * 0.64 + h.e * 0.6)));
          hi++;
        }
      });
      fin(m, 'ground-city', 'receive');
      if (mr) fin(mr, 'ground-city-roofs', 'receive');
      group.userData.cityBlocks = houses.length;
    }
    if (trees.length) {
      // a soft lobed crown on a short trunk (unit crown radius, scaled per tree); smooth
      // sphere normals so the toon ramp paints it round even with few facets
      const lobe = (x, y, z, r) => {
        const s = new THREE.IcosahedronGeometry(r, 0); const p = s.attributes.position, n = s.attributes.normal;
        for (let i = 0; i < p.count; i++) { const vx = p.getX(i), vy = p.getY(i), vz = p.getZ(i), l = Math.hypot(vx, vy, vz) || 1; n.setXYZ(i, vx / l, vy / l, vz / l); }
        s.scale(1, 0.78, 1); s.translate(x, y, z); return s;
      };
      // two lobes (one on medium): a far backdrop, read as a soft round crown either way
      const parts = mid ? [lobe(0, 1.5, 0, 1.06)] : [lobe(0, 1.55, 0, 1), lobe(0.48, 1.36, 0.28, 0.76)];
      const crownG = ctx.merge(parts); parts.forEach(p => p.dispose());
      const trunkG = new THREE.CylinderGeometry(0.075, 0.11, 1.1, mid ? 3 : 4, 1, true); trunkG.translate(0, 0.55, 0);
      const crown = new THREE.InstancedMesh(crownG, ctx.material('#ffffff', {}), trees.length);
      const trunk = new THREE.InstancedMesh(trunkG, ctx.material('#ffffff', {}), trees.length);
      const leaves = (LR.cityTree || palette.tree.leaf).map(C), bark = C(LR.cityTrunk || palette.tree.trunk);
      trees.forEach((t, i) => {
        q4.setFromAxisAngle(up, t.rot); ps.set(t.x, 0, -t.y); sc.set(t.s, t.s * t.h, t.s);
        m4.compose(ps, q4, sc); crown.setMatrixAt(i, m4); trunk.setMatrixAt(i, m4);
        crown.setColorAt(i, cc.copy(leaves[Math.floor(t.c * leaves.length) % leaves.length]).lerp(paper, 0.06 + t.f * 0.72));
        trunk.setColorAt(i, cc.copy(bark).lerp(paper, 0.1 + t.f * 0.7));
      });
      fin(crown, 'ground-city-trees', mid ? 'receive' : undefined);
      fin(trunk, 'ground-city-trunks', 'receive');
      group.userData.cityTrees = trees.length;
    }

    // =========================================================================================
    // 2c. the unmapped city: Bengaluru goes on to the horizon beyond the mapped streets, and
    //     fills the gaps between them. Generic houses near the campus, block masses and tree
    //     clumps further out, for the low views only: they rise out of the paper as the camera
    //     tilts towards the horizon and are gone in map views, so the map still shows only
    //     mapped streets and ends on clean paper. Distance fog does the rest.
    // =========================================================================================
    if (!mid) {
      // on a jittered street grid: house plots next to the campus, then block masses (a city
      // block each) coarser towards the horizon; inside the mapped streets they fill only the
      // backs of the blocks and the unmapped gaps, never a street, park or the campus
      const R0 = 640, R1 = 6400, RN = 1800, rnd = seeded(9157);
      const blocks = [], clumps = [];
      const shells = [[R0, RN, 22], [RN, 3000, 54], [3000, 4600, 74], [4600, R1, 104]];
      const busy = (x, y) => gget(x, y) & (ROAD | HOUSE | CAMPUS | AREA);
      const rot0 = 0.12, cr = Math.cos(rot0), sr = Math.sin(rot0);
      for (const [ra, rb, S] of shells) {
        const ext = rb / 0.82 + S;
        for (let gy = -ext; gy <= ext; gy += S) for (let gx = -ext; gx <= ext; gx += S) {
          const jx = gx + (rnd() - 0.5) * S * 0.42, jy = gy + (rnd() - 0.5) * S * 0.42, u = rnd(), v = rnd(), t = rnd();
          const x = ccx + jx * cr - jy * sr, y = ccy + jx * sr + jy * cr;
          const r = Math.hypot(x - ccx, (y - ccy) * 0.82);
          if (r < ra || r >= rb) continue;
          const n = vnoise(x, y, 520, 71) * 0.7 + vnoise(x, y, 160, 72) * 0.3;
          if (n < 0.3 + Math.max(0, (r - 5200) / 4000) && (r < 2000 || t > 0.45)) continue;   // open grounds near by; far off they are parks
          const f = fade(x, y), w = S * (0.5 + u * 0.34), d = S * (0.4 + v * 0.34);
          const rot = rot0 + (vnoise(x, y, 640, 74) - 0.5) * 0.7 + (t - 0.5) * 0.08;   // each quarter has its own grid
          if (r < RN && t > 0.9) continue;                         // a gap now and then
          if (r < MAXR + 60) {
            const c = Math.cos(rot), sn = Math.sin(rot), ux = c * (w * 0.5 + 0.8), uy = sn * (w * 0.5 + 0.8), vx = -sn * (d * 0.5 + 0.8), vy = c * (d * 0.5 + 0.8);
            if (busy(x, y) || busy(x + ux + vx, y + uy + vy) || busy(x - ux - vx, y - uy - vy) || busy(x + ux - vx, y + uy - vy) || busy(x - ux + vx, y - uy + vy)) continue;
          }
          const near = r < RN;
          if (near) { if (n > 0.72) continue; blocks.push({ x, y, w, d, h: 3.4 + Math.pow(v, 2) * 6.5 + (u > 0.96 ? 7 : 0), rot, c: u, c2: t, f, near }); continue; }
          if (n > 0.72 || n < 0.3 || t < 0.12) clumps.push({ x, y, s: S * (0.26 + u * 0.18), rot: v * TAU, c: t * 7 % 1, f });
          else blocks.push({ x, y, w, d, h: 6 + Math.pow(v, 2.2) * 17 + (u > 0.97 ? 22 : 0), rot, c: u, c2: t, f, near });
        }
      }
      const rise = { value: 0 }, paperC = { value: C(palette.paper).clone() };
      // each block also stays flat (and is not drawn) within ~1 km of the camera: generic
      // masses are a far texture, never a close-up; the mapped streets' houses are there
      const farMat = (far) => {
        const m = new THREE.MeshToonMaterial({ color: '#ffffff', gradientMap: ctx.gradientMap });
        m.onBeforeCompile = (sh) => {
          sh.uniforms.uRise = rise; sh.uniforms.uPaperC = paperC;
          sh.vertexShader = 'uniform float uRise;\nvarying float vRise;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 riseO = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vRise = uRise${far ? ' * smoothstep(820.0, 1000.0, distance(riseO.xz, cameraPosition.xz))' : ''};
    transformed.y *= vRise;`);
          sh.fragmentShader = 'varying float vRise;\nuniform vec3 uPaperC;\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
    if (vRise < 0.5) discard;              // a low slab would still catch ink at grazing angles
    diffuseColor.rgb = mix(uPaperC, diffuseColor.rgb, smoothstep(0.5, 1.0, vRise));`);
        };
        m.customProgramCacheKey = () => 'farcity' + (far ? 'f' : 'n');
        return m;
      };
      const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), ps = new THREE.Vector3(), sc = new THREE.Vector3(), cc = new THREE.Color();
      const paper = C(palette.paper), walls = (LR.cityWall || [palette.plaster]).map(C), tiles = (palette.roofTile || [palette.roof.academic]).map(C), leaves = (LR.cityTree || palette.tree.leaf).map(C);
      const meshes = [];
      if (blocks.length) {
        // a box without a floor; the flat roof a touch greyer than the walls (as the mapped houses)
        const g = new THREE.BoxGeometry(1, 1, 1); g.translate(0, 0.5, 0);
        const keep = [], ix = g.index, nrm = g.attributes.normal;
        for (let i = 0; i < ix.count; i += 3) if (nrm.getY(ix.getX(i)) > -0.5) keep.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2));
        g.setIndex(keep);
        const vc = new Float32Array(g.attributes.position.count * 3);
        for (let i = 0; i < g.attributes.position.count; i++) { const top = nrm.getY(i) > 0.5; vc[i * 3] = top ? 0.94 : 1; vc[i * 3 + 1] = top ? 0.93 : 1; vc[i * 3 + 2] = top ? 0.95 : 1; }
        g.setAttribute('color', new THREE.BufferAttribute(vc, 3));
        const roofsN = (LR.cityRoof || [palette.roofFlat]).map(C);
        for (const near of [true, false]) {
          const list = blocks.filter(b => b.near === near); if (!list.length) continue;
          const mat = farMat(!near); mat.vertexColors = true;
          const m = new THREE.InstancedMesh(g, mat, list.length);
          list.forEach((b, i) => {
            q4.setFromAxisAngle(up, b.rot); ps.set(b.x, 0, -b.y); sc.set(b.w, b.h, b.d);
            m.setMatrixAt(i, m4.compose(ps, q4, sc));
            cc.copy(walls[Math.floor(b.c * walls.length) % walls.length]);
            if (near) cc.lerp(roofsN[Math.floor(b.c2 * roofsN.length) % roofsN.length], 0.35).lerp(paper, 0.24 + b.f * 0.66);   // as the mapped houses
            else { if (b.c2 < 0.3) cc.lerp(tiles[Math.floor(b.c2 * 10 * tiles.length) % tiles.length], 0.35); cc.lerp(paper, 0.3 + b.f * 0.35); }
            m.setColorAt(i, cc);
          });
          m.name = near ? 'ground-fill-houses' : 'ground-far-city'; meshes.push(m);
        }
      }
      if (clumps.length) {
        const g = new THREE.IcosahedronGeometry(1, 0); const p = g.attributes.position, n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) { const l = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) || 1; n.setXYZ(i, p.getX(i) / l, p.getY(i) / l, p.getZ(i) / l); }
        g.scale(1, 0.62, 1); g.translate(0, 0.5, 0);
        const m = new THREE.InstancedMesh(g, farMat(true), clumps.length);
        clumps.forEach((t, i) => {
          q4.setFromAxisAngle(up, t.rot); ps.set(t.x, 0, -t.y); sc.set(t.s * 1.3, t.s * 0.95, t.s * 1.1);
          m.setMatrixAt(i, m4.compose(ps, q4, sc));
          m.setColorAt(i, cc.copy(leaves[Math.floor(t.c * leaves.length) % leaves.length]).lerp(paper, 0.22 + t.f * 0.3));
        });
        m.name = 'ground-far-trees'; meshes.push(m);
      }
      for (const m of meshes) {
        m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.userData.shadow = false; m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false;
        group.add(m);
      }
      // rise with the view: flat and paper for map views, standing in low views
      const cam = ctx.camera, tgt = ctx.controls?.target;
      if (meshes.length && cam && tgt) ctx.onFrame(() => {
        const dy = cam.position.y - tgt.y, dx = cam.position.x - tgt.x, dz = cam.position.z - tgt.z;
        const t = Math.min(1, Math.max(0, (Math.acos(Math.min(1, dy / (Math.hypot(dx, dy, dz) || 1))) - 0.96) / 0.18));
        rise.value = t * t * (3 - 2 * t);
        const vis = rise.value > 0.002 && ctx.quality === 'high';      // a backdrop for the top tier only
        for (let i = 0; i < meshes.length; i++) meshes[i].visible = vis;
      });
      group.userData.fillHouses = blocks.filter(b => b.near).length; group.userData.farBlocks = blocks.length - group.userData.fillHouses; group.userData.farClumps = clumps.length;
    }
    // the tier can drop while running (Auto): the streets' houses and trees go then
    if (cityMeshes.length && ctx.onFrame) {
      let shown = true;
      ctx.onFrame(() => { const on = ctx.quality === 'high'; if (on !== shown) { shown = on; for (const m of cityMeshes) m.visible = on; } });
    }
  }

  // =========================================================================================
  // 3. the campus island
  // =========================================================================================
  const pipR = (x, y, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if ((p[1] > y) !== (q[1] > y) && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
  const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1; const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const ringD = (x, y, ring) => { let d = 1e9; for (let i = 0; i < ring.length; i++) d = Math.min(d, segD(x, y, ring[i], ring[(i + 1) % ring.length])); return d; };
  {
    const B = builder(); B.h = 0.04;
    const rings = data.boundary || [];
    const roadsAll = data.roads || [];

    // --- a construction plot: worn ground, scrub where nothing is being built, bare earth
    //     round the works, tracks in from the nearest road, sand and gravel heaps
    function sitePlot(a) {
      const ring = a.ring, holes = a.holes || [], [x0, y0, x1, y1] = boxOf(ring);
      const rnd = seeded(idSeed(a.id) + 17);
      const ground = C(LR.siteGround || palette.area.construction), scrub = C(LR.siteScrub || palette.area.scrub);
      const earth = C(LR.siteEarth || palette.siteEarth || '#cdb98f'), track = C(LR.siteTrack || palette.siteEarth || '#cdb98f');
      const inside = (x, y) => pipR(x, y, ring) && !holes.some(h => pipR(x, y, h));
      const works = (data.buildings || []).filter(b => b.tags?.building === 'construction' && b.footprint?.length > 2 && inside(b.centroid[0], b.centroid[1]));
      const wBox = works.map(w => boxOf(w.footprint));
      const nearWorks = (x, y) => { let d = 1e9; works.forEach((w, i) => { const [bx0, by0, bx1, by1] = wBox[i]; if (x < bx0 - 40 || x > bx1 + 40 || y < by0 - 40 || y > by1 + 40) return; d = Math.min(d, pipR(x, y, w.footprint) ? 0 : ringD(x, y, w.footprint)); }); return d; };
      fill(B, ring, holes, ground);
      // a band of meadow just inside the hoarding, so the plot sits in the campus, not on it
      const sg = ringSign(ring);
      ribbon(B, ring, 4, mix(LR.siteGround || palette.area.construction, palette.ground, 0.5), { closed: true, offset: 2 * sg });
      // scrub and grass where the ground has been left alone: overlapping soft patches in a
      // slow noise field, so they merge into one worn lawn instead of reading as dots
      const step = 8.5, midC = ground.clone().lerp(scrub, 0.5), cores = [], ns = idSeed(a.id) % 9973;
      for (let y = y0 + step * 0.5; y < y1; y += step) for (let x = x0 + step * 0.5; x < x1; x += step) {
        const px = x + (rnd() - 0.5) * step * 0.9, py = y + (rnd() - 0.5) * step * 0.9;
        const n = vnoise(px, py, 58, ns) * 0.7 + vnoise(px, py, 19, ns + 7) * 0.3;
        if (n < 0.47) continue;
        const r = 4.5 + rnd() * 4 + (n - 0.47) * 16;
        if (!inside(px, py) || ringD(px, py, ring) < r * 0.8 + 2.5 || nearWorks(px, py) < r * 0.8 + 7) continue;
        cores.push([px, py, r, rnd() * 10]);
      }
      for (const [px, py, r, s] of cores) blob(B, px, py, r * 1.32, midC, s, low ? 8 : 16);
      for (const [px, py, r, s] of cores) blob(B, px, py, r, scrub, s + 2.3, low ? 8 : 16);
      // bare earth aprons where the work is, kept inside the hoarding
      for (const w of works) {
        let dmin = 1e9; for (const p of w.footprint) dmin = Math.min(dmin, ringD(p[0], p[1], ring));
        const ws = ringSign(w.footprint), wide = Math.max(2, Math.min(16, dmin - 1)), narrow = Math.max(1.5, Math.min(9, dmin - 1));
        ribbon(B, w.footprint, wide, ground.clone().lerp(earth, 0.5), { closed: true, offset: -wide / 2 * ws });
        ribbon(B, w.footprint, narrow, earth, { closed: true, offset: -narrow / 2 * ws });
      }
      // tracks from the nearest vehicle road to each piece of work
      for (const w of works) {
        const [cx, cy] = w.centroid; let best = null, bd = 1e9;
        for (const r of roadsAll) {
          if (!VEHICLE.has(r.kind)) continue;
          for (let i = 1; i < r.line.length; i++) {
            const p = r.line[i - 1], q = r.line[i], dx = q[0] - p[0], dy = q[1] - p[1], l2 = dx * dx + dy * dy || 1;
            const t = Math.max(0, Math.min(1, ((cx - p[0]) * dx + (cy - p[1]) * dy) / l2)), qx = p[0] + t * dx, qy = p[1] + t * dy;
            const d = Math.hypot(cx - qx, cy - qy); if (d < bd) { bd = d; best = [qx, qy]; }
          }
        }
        if (!best || bd > 220) continue;
        // from where the line to the works crosses the plot edge, to the footprint
        const pts = []; const n = Math.ceil(bd / 2);
        for (let k = 0; k <= n; k++) { const x = best[0] + ((cx - best[0]) * k) / n, y = best[1] + ((cy - best[1]) * k) / n; if (inside(x, y) && ringD(x, y, ring) > 1.5 && !pipR(x, y, w.footprint)) pts.push([x, y]); }
        if (pts.length < 2) continue;
        ribbon(B, pts, 4.2, track, { caps: true });
        if (low) continue;                                // (low: the track without its ruts)
        const L = Math.hypot(pts[pts.length - 1][0] - pts[0][0], pts[pts.length - 1][1] - pts[0][1]) || 1, ux = (pts[pts.length - 1][0] - pts[0][0]) / L, uy = (pts[pts.length - 1][1] - pts[0][1]) / L;
        for (const s of [-1, 1]) for (const dsh of dashes(pts.map(p => [p[0] - uy * s * 0.85, p[1] + ux * s * 0.85]), 5, 1.4)) ribbon(B, dsh, 0.45, earth.clone().lerp(C(palette.stepsDark || '#c9b388'), 0.35), { caps: false });
      }
      // heaps by the works: sand, gravel, brick stacks (flat paint; the site props are 3D)
      const heapC = [C(LR.siteSand || '#ead8a8'), C(LR.siteGravel || '#cbc5b8'), C(LR.siteBrick || '#c98a6c')];
      if (!low) for (const w of works) {
        const f = w.footprint; let placed = 0;
        for (let i = 0; i < f.length && placed < 3; i++) {
          if (rnd() < 0.5) continue;
          const p = f[i], q = f[(i + 1) % f.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 8) continue;
          const t = 0.3 + rnd() * 0.4, nx = (q[1] - p[1]) / L * ringSign(f), ny = -(q[0] - p[0]) / L * ringSign(f);
          const x = p[0] + (q[0] - p[0]) * t + nx * 5.5, y = p[1] + (q[1] - p[1]) * t + ny * 5.5;
          if (!inside(x, y) || ringD(x, y, ring) < 4 || pipR(x, y, f)) continue;
          const c = heapC[Math.floor(rnd() * 3)];
          blob(B, x, y, 2.4 + rnd() * 1.6, c.clone().lerp(earth, 0.35), rnd() * 9, 11);
          blob(B, x, y, 1.5 + rnd() * 0.9, c, rnd() * 9, 9);
          placed++;
        }
      }
    }

    // --- a car park: paved, kerbed, with bays where the props module parks the cars ------
    function parkingLot(a) {
      const ring = a.ring, pave = C(LR.parkPave || palette.area.parking), kerb = C(LR.parkKerb || palette.areaEdge.parking), line = C(LR.parkLine || palette.roadLine);
      fill(B, ring, a.holes, pave);
      ribbon(B, ring, 0.9, kerb, { closed: true, offset: 0.45 * ringSign(ring) });
      // same frame as props/place.js: the longest edge sets the bay direction, rows on the
      // long sides with noses out, 2.6 m bays centred on the middle of the lot
      let best = 0, bi = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > best) { best = l; bi = i; } }
      const p = ring[bi], q = ring[(bi + 1) % ring.length], ux = (q[0] - p[0]) / best, uy = (q[1] - p[1]) / best;
      let t0 = 1e9, t1 = -1e9, s0 = 1e9, s1 = -1e9;
      for (const v of ring) { const s = v[0] * ux + v[1] * uy, t = -v[0] * uy + v[1] * ux; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); }
      const depth = t1 - t0, sm = (s0 + s1) / 2, P = (s, t) => [s * ux - t * uy, s * uy + t * ux];
      const ok = (s, t) => { const [x, y] = P(s, t); return pipR(x, y, ring) && ringD(x, y, ring) > 0.35; };
      if (depth < 6) {                                   // a two-wheeler strip: one painted edge line
        const tm = (t0 + t1) / 2, seg = []; for (let s = s0; s <= s1; s += 1) if (ok(s, tm)) seg.push(P(s, tm));
        if (seg.length > 1) ribbon(B, seg, 0.22, line, { caps: false });
        return;
      }
      const rows = depth >= 14 ? [[t0, 1], [t1, -1]] : [[t0, 1]];
      for (const [te, dir] of rows) {
        const a0 = te + dir * 0.4, a1 = te + dir * 5.3;     // bay from the kerb to the aisle
        let sMin = 1e9, sMax = -1e9;
        for (let k = -40; k <= 40; k++) {
          const s = sm + (k + 0.5) * 2.6; if (s < s0 || s > s1) continue;
          if (!ok(s, a0) || !ok(s, a1)) continue;
          ribbon(B, [P(s, a0), P(s, a1)], 0.2, line, { caps: false });
          sMin = Math.min(sMin, s); sMax = Math.max(sMax, s);
        }
        if (sMax > sMin) ribbon(B, [P(sMin, a1), P(sMax, a1)], 0.2, line, { caps: false });
      }
    }

    // soft rim outside the wall, then the meadow base, then a slightly deeper band inside it
    for (const ring of rings) ribbon(B, ring, 9, mix(palette.paperShade, cityGround, 0.25), { closed: true, offset: -3.5 });
    for (const ring of rings) fill(B, ring, [], C(palette.ground));
    // a soft darker band just inside the wall, so the campus shape reads against the paper
    for (const ring of rings) {
      const sg = ringSign(ring);
      ribbon(B, ring, 16, mix(palette.ground, palette.islandShade, 0.45), { closed: true, offset: 8 * sg });
      ribbon(B, ring, 7, mix(palette.ground, palette.islandShade, 0.9), { closed: true, offset: 3.5 * sg });
    }
    // landuse, each kind its own colour, with a slightly darker painted rim
    B.h = 0.06;
    for (const kind of AREA_ORDER) for (const a of data.areas || []) {
      if (a.kind !== kind) continue;
      if (kind === 'construction') { sitePlot(a); continue; }
      if (kind === 'parking') { parkingLot(a); continue; }
      // residential land on this campus is leafy quarters: a soft lawn green, not a beige slab
      const resi = kind === 'residential';
      const c = resi ? C(LR.residential || palette.area[kind]) : C(palette.area[kind] || palette.area.grass);
      const e = resi ? C(LR.residentialEdge || palette.areaEdge[kind]) : C(palette.areaEdge?.[kind] || palette.roadEdge);
      fill(B, a.ring, a.holes, c);
      if (resi) {                                        // melts into the meadow: a wide soft rim
        const sg = ringSign(a.ring);
        ribbon(B, a.ring, 6, mix(LR.residential || palette.area[kind], palette.ground, 0.6), { closed: true, offset: 3 * sg });
        continue;
      }
      const rimW = kind === 'water' || kind === 'fountain' ? 1.6 : kind === 'wood' ? 2.4 : 1.1;
      ribbon(B, a.ring, rimW, e, { closed: true, offset: kind === 'wood' ? 0 : rimW / 2 * ringSign(a.ring) });
      for (const h of a.holes || []) ribbon(B, h, rimW, e, { closed: true });
      if (kind === 'pitch' && a.ring.length >= 4) {
        const line = C(palette.pitchLine), inn = inset(a.ring, 2.2);
        ribbon(B, inn, 0.55, line, { closed: true });
        if (inn.length === 4) {                           // rectangular court: halfway line
          const e0 = Math.hypot(inn[1][0] - inn[0][0], inn[1][1] - inn[0][1]), e1 = Math.hypot(inn[2][0] - inn[1][0], inn[2][1] - inn[1][1]);
          const k = e0 > e1 ? 0 : 1, mid = (p, q2) => [(p[0] + q2[0]) / 2, (p[1] + q2[1]) / 2];
          ribbon(B, [mid(inn[k], inn[k + 1]), mid(inn[(k + 2) % 4], inn[(k + 3) % 4])], 0.55, line, { caps: false });
        }
      }
    }
    // roads and paths
    B.h = 0.09;
    const roads = data.roads || [];
    const veh = roads.filter(r => VEHICLE.has(r.kind)), foot = roads.filter(r => r.kind === 'footway' || r.kind === 'cycleway' || r.kind === 'pedestrian');
    const paths = roads.filter(r => r.kind === 'path' || r.kind === 'track' || r.kind === 'bridleway'), steps = roads.filter(r => r.kind === 'steps');
    const vehL = veh.map(r => ({ r, l: fillet(r.line, 7) })), footL = foot.map(r => ({ r, l: fillet(r.line, 2.5) }));
    if (!low) for (const { r, l } of footL) ribbon(B, l, (r.width || 2) + 0.9, C(palette.footwayEdge));
    for (const { r, l } of vehL) ribbon(B, l, (r.width || 4.5) + 1.6, C(palette.roadEdge));
    for (const { r, l } of footL) ribbon(B, l, r.width || 2, C(palette.footway));
    for (const r of paths) {
      const l = fillet(r.line, 2.5), w = Math.min(r.width || 1.6, 2.2);
      if (lineLen(l) < 7) { ribbon(B, l, w, C(palette.path)); continue; }
      for (const d of dashes(l, 3.4, 2.2)) ribbon(B, d, w, C(palette.path), { caps: !low });
    }
    for (const { r, l } of vehL) ribbon(B, l, r.width || 4.5, C(palette.road));
    for (const r of steps) {
      const w = (r.width || 2) + 0.6;
      ribbon(B, r.line, w + 0.7, C(palette.stepsDark), { caps: false });
      ribbon(B, r.line, w, C(palette.steps), { caps: false });
      if (low) continue;
      // treads: short bars across the flight
      for (let i = 1; i < r.line.length; i++) {
        const a = r.line[i - 1], b = r.line[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5) continue;
        const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, n = Math.max(1, Math.round(L / 1.1));
        for (let k = 0; k < n; k++) {
          const t = (k + 0.5) / n * L, px = a[0] + ux * t, py = a[1] + uy * t;
          ribbon(B, [[px - uy * w / 2, py + ux * w / 2], [px + uy * w / 2, py - ux * w / 2]], 0.34, C(palette.stepsDark), { caps: false });
        }
      }
    }
    group.add(B.mesh('ground-campus', -90, { depthWrite: false }));
  }

  // =========================================================================================
  // 3b. contact shade: a soft cool band multiplied onto the ground at the foot of every
  //     building (and into courtyards), so blocks sit on the land instead of hovering
  // =========================================================================================
  {
    const pos = [], col = [], idx = [];
    const shade = new THREE.Color(1, 1, 1).lerp(C(LR.contactShade || palette.light.shadowTint), 0.62), white = new THREE.Color(1, 1, 1);
    const H = 0.205;
    const band = (ring, w, dirSign) => {                 // dirSign +1: band to the left of travel
      const n = ring.length; if (n < 3) return;
      const o = pos.length / 3;
      for (let i = 0; i < n; i++) {
        const a = ring[(i - 1 + n) % n], p = ring[i], b = ring[(i + 1) % n];
        let d1x = p[0] - a[0], d1y = p[1] - a[1], d2x = b[0] - p[0], d2y = b[1] - p[1];
        const l1 = Math.hypot(d1x, d1y) || 1, l2 = Math.hypot(d2x, d2y) || 1; d1x /= l1; d1y /= l1; d2x /= l2; d2y /= l2;
        let nx = -(d1y + d2y), ny = d1x + d2x; const nl = Math.hypot(nx, ny);
        if (nl < 1e-6) { nx = -d1y; ny = d1x; } else { nx /= nl; ny /= nl; }
        const m = Math.min(1.8, 1 / Math.max(0.3, nx * -d1y + ny * d1x)) * dirSign;
        pos.push(p[0], H, -p[1], p[0] + nx * w * m, H, -(p[1] + ny * w * m));
        col.push(shade.r, shade.g, shade.b, white.r, white.g, white.b);
      }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, a0 = o + i * 2, b0 = o + j * 2; idx.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); }
    };
    for (const b of data.buildings || []) {
      if (b.tags?.building === 'roof' || !b.footprint || b.footprint.length < 3) continue;
      const w = Math.max(1.3, Math.min(3.4, 1.1 + (b.height || 6) * 0.11));
      band(b.footprint, w, -ringSign(b.footprint));                    // outwards
      for (const h of b.holes || []) band(h, w * 0.8, ringSign(h));   // into the courtyard
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      // one pass: a transparent double-sided material is otherwise drawn twice (back, then front)
      const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, forceSinglePass: true }));
      m.name = 'ground-contact'; m.renderOrder = -80; m.userData.shadow = false; m.frustumCulled = false; m.matrixAutoUpdate = false;
      group.add(m);
    }
  }

  // =========================================================================================
  // 4. compound wall on the boundary, open where a road goes through
  // =========================================================================================
  {
    let H = 2.3, T = 0.8, wallC = C(palette.boundary), capC = C(palette.boundaryCap);
    const pos = [], col = [], nrm = [], idx = [];
    const quad = (a, b, c, d, n, cc) => {                 // a,b,c,d CCW seen from the outside
      const o = pos.length / 3;
      for (const p of [a, b, c, d]) { pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); col.push(cc.r, cc.g, cc.b); }
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    // every road segment that could open a gate
    const segs = [];
    const addSegs = (roads, min) => { for (const r of roads || []) { if (r.kind === 'steps') continue; const w = Math.max(min, (r.width || 3) + 2.5); for (let i = 1; i < r.line.length; i++) segs.push([r.line[i - 1], r.line[i], w]); } };
    addSegs(data.roads, 4); addSegs(data.context?.roads, 8);
    const cross = (p, q2, a, b) => {                      // param t on p->q2 where a->b crosses, or -1
      const rx = q2[0] - p[0], ry = q2[1] - p[1], sx = b[0] - a[0], sy = b[1] - a[1], den = rx * sy - ry * sx;
      if (Math.abs(den) < 1e-9) return -1;
      const t = ((a[0] - p[0]) * sy - (a[1] - p[1]) * sx) / den, u = ((a[0] - p[0]) * ry - (a[1] - p[1]) * rx) / den;
      return t >= 0 && t <= 1 && u >= -0.02 && u <= 1.02 ? t : -1;
    };
    const piece = (p, q2) => {
      const L = Math.hypot(q2[0] - p[0], q2[1] - p[1]); if (L < 0.4) return;
      const ux = (q2[0] - p[0]) / L, uy = (q2[1] - p[1]) / L, nx = -uy * T / 2, ny = ux * T / 2;
      const P = (pt, sx, h) => [pt[0] + nx * sx, h, -(pt[1] + ny * sx)];
      quad(P(p, -1, 0), P(q2, -1, 0), P(q2, -1, H), P(p, -1, H), [uy, 0, ux], wallC);        // outer face (right of travel)
      quad(P(q2, 1, 0), P(p, 1, 0), P(p, 1, H), P(q2, 1, H), [-uy, 0, -ux], wallC);          // inner face
      quad(P(p, -1.5, H), P(q2, -1.5, H), P(q2, 1.5, H), P(p, 1.5, H), [0, 1, 0], capC);     // coping
      quad(P(p, 1, 0), P(p, -1, 0), P(p, -1, H), P(p, 1, H), [-ux, 0, uy], wallC);           // ends
      quad(P(q2, -1, 0), P(q2, 1, 0), P(q2, 1, H), P(q2, -1, H), [ux, 0, -uy], wallC);
    };
    const wallRing = (ring) => {
      const n = ring.length;
      for (let i = 0; i < n; i++) {
        const p = ring[i], q2 = ring[(i + 1) % n], L = Math.hypot(q2[0] - p[0], q2[1] - p[1]); if (L < 0.5) continue;
        const minx = Math.min(p[0], q2[0]) - 1, maxx = Math.max(p[0], q2[0]) + 1, miny = Math.min(p[1], q2[1]) - 1, maxy = Math.max(p[1], q2[1]) + 1;
        const gaps = [];
        for (const [a, b, w] of segs) {
          if (Math.max(a[0], b[0]) < minx || Math.min(a[0], b[0]) > maxx || Math.max(a[1], b[1]) < miny || Math.min(a[1], b[1]) > maxy) continue;
          const t = cross(p, q2, a, b); if (t < 0) continue;
          // wider opening when the road meets the wall at a slant
          const sin = Math.abs(((q2[0] - p[0]) * (b[1] - a[1]) - (q2[1] - p[1]) * (b[0] - a[0])) / (L * (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1)));
          if (sin < 0.25) continue;                       // road running along the wall, not through it
          const half = Math.min(w / 2 / sin, 14) / L;
          gaps.push([t - half, t + half]);
        }
        gaps.sort((g1, g2) => g1[0] - g2[0]);
        let t0 = 0; const at = (t) => [p[0] + (q2[0] - p[0]) * t, p[1] + (q2[1] - p[1]) * t];
        for (const [g0, g1] of gaps) { if (g0 > t0) piece(at(t0), at(Math.min(1, g0))); t0 = Math.max(t0, g1); if (t0 >= 1) break; }
        if (t0 < 1) piece(at(t0), at(1));
      }
    };
    for (const ring of data.boundary || []) wallRing(ring);
    // construction sites: a thin sheet hoarding round each plot, so they read as sites on purpose
    H = 1.9; T = 0.28; wallC = C(palette.fixer?.hoarding || palette.hoarding || '#9cc4b4'); capC = C(palette.hoardingCap || palette.boundaryCap);
    for (const a of data.areas || []) if (a.kind === 'construction' && a.ring.length >= 3) wallRing(a.ring);
    // gates (OSM barrier=gate nodes): two posts with cream caps either side of the road, unless
    // the props module draws the gates (piers, leaves, cabins: ctx.propsDrawGates, set by main.js)
    H = 4.4; T = 1.3; wallC = C(palette.gate || palette.boundary); capC = C(palette.boundaryCap);
    if (!ctx.propsDrawGates) for (const p of data.pois || []) {
      if (p.kind !== 'gate') continue;
      let best = null, bd = 40;
      for (const [a, b, w] of segs) {
        const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p.at[0] - a[0]) * dx + (p.at[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
        const d = Math.hypot(p.at[0] - a[0] - t * dx, p.at[1] - a[1] - t * dy);
        if (d < bd) { bd = d; best = { ux: dx / (Math.hypot(dx, dy) || 1), uy: dy / (Math.hypot(dx, dy) || 1), w, x: a[0] + t * dx, y: a[1] + t * dy }; }
      }
      if (!best) continue;
      for (const sgn of [-1, 1]) {
        const cx = best.x - best.uy * sgn * (best.w / 2 + 1.2), cy = best.y + best.ux * sgn * (best.w / 2 + 1.2);
        piece([cx - best.ux * 0.65, cy - best.uy * 0.65], [cx + best.ux * 0.65, cy + best.uy * 0.65]);
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, ctx.material(null, { vertexColors: true }));
      m.name = 'ground-wall'; m.matrixAutoUpdate = false;
      group.add(m);
    }
  }
  return group;
}

// +1 for a counter-clockwise ring, -1 for clockwise (so "left of travel" can mean "inside")
function ringSign(ring) {
  let a = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a >= 0 ? 1 : -1;
}
