// Buildings (owner: buildings). Every non-landmark building as an illustrated block, exactly on
// its OSM / Overture footprint, drawn in the style of its generation.
//
// Generations (buildings/style.js decides by rule, shared with the 2D map through styleOf(b))
//   heritage    old and low: plaster, stone or brick; tiled hipped or gabled roofs (one per
//               rectangular wing, so L, T and U plans get crossing roofs); tall shuttered
//               windows with little sunshades, arched verandas on the larger ones
//   midcentury  the plain block: flat terrace roofs behind a parapet or a deep coloured fascia
//               (sage, teal, brick red, white); window bands with sunshade ledges and fins,
//               punched windows in stone, coloured panels where the pack says so
//   modern      tall or recent: pale walls, tall glazing or balconies, lift rooms (solar rows
//               only where OSM tags them)
//   site        building=construction: an earth pad, a pale ground slab, a site cabin
//   shelter     building=roof: a slab on posts
//
// How it is drawn
//   One merged, non-indexed mesh for everything (walls, roofs, rooftop clutter, sites) = 1 draw
//   call, plus one LineSegments of soft ink edges that fades out with distance = 1 draw call.
//   Colours are vertex colours from palette.js (buildingsRefiner + the shared keys). Windows,
//   stone courses, tiles, terrace tiles, solar cells, nets and lattices are painted in the fragment
//   shader (buildings/shader.js) from two small attributes, so they cost no geometry.
//   Buffers are packed (buildings/writer.js): Float32 position and bw, Int8 normals, Uint8
//   colours, Int16 modes, about 42 bytes a vertex. The floors cutaway (floors3d.js) clamps
//   position and bw in place through the pick proxies' draw ranges, so both stay Float32 and the
//   mesh stays non-indexed.
//   ctx.quality 'low' (phones, weak laptops): no rooftop tanks or solar rows (no tier draws AC
//   units, and solar rows only where OSM tags them).
//
// Picking
//   The merged mesh itself is not pickable. Next to it sits an invisible group `buildings-pick`
//   with one Mesh per building that reuses the merged position buffer through a draw range and
//   carries `userData.buildingId`, as the contract asks. No draw calls, no extra vertex memory;
//   the world's click handler and highlight glow get the exact building shape.
//
// group.userData
//   highlight(id | null)   tints one building in the shader (no extra geometry)
//   uniforms.uLit.value    0..1 share of lit, warm windows (0 in daylight; raise at dusk)
//   topOf(id)              highest point of a building (m), for labels and pins
//   styleOf(b)             the generation decision (same function the 2D map can import)
//   stats                  counts for the perf budget
//
// URL debug: &bgen=1 paints walls by generation (heritage red, midcentury yellow, modern green).
// Heights: OSM height / levels as they are; where the data only has the per-kind default, tiny
// footprints are lowered so a 50 m2 hut is not 15 m tall (style.js analyse()).

import { styleOf, roofTypeOf, analyse, wingsOf, colours, FACADE, MATERIAL, roofTags } from './buildings/style.js';
import { hashStr, rng, offsetRing, inside } from './buildings/geom.js';
import { createWriter } from './buildings/writer.js';
import { makeBuildingMaterial } from './buildings/shader.js';
import { pitchedRoof, flatRoof, rooftop, roofRise } from './buildings/roofs.js';
import { buildSite } from './buildings/site.js';

export { styleOf, roofTypeOf };

export function buildBuildings(data, ctx) {
  const { THREE, palette } = ctx;
  const low = ctx.quality === 'low';
  const group = new THREE.Group(); group.name = 'buildings';
  const skip = ctx.skipIds || new Set();
  const K = colours();
  const C = (hex) => new THREE.Color(hex);
  const paper = C(palette.paper), ink = C(palette.outline), trim = C(palette.trim || palette.paper);
  const params = new URLSearchParams(globalThis.location?.search || '');
  const debugGen = params.get('bgen') === '1';
  const W = createWriter(THREE);

  // accent slots for the shader (frames, awnings, panels); a building's accent maps to the nearest
  const accents = [K.heritage.frame, K.heritage.shutter, K.midcentury.fascia.sage, K.midcentury.fascia.teal,
    K.midcentury.fascia.brick, K.midcentury.fascia.white, K.modern.frame, '#d9a85b'].map(C);
  const accentSlot = (hex) => {
    const c = C(hex); let best = 0, bd = Infinity;
    accents.forEach((a, i) => { const d = (a.r - c.r) ** 2 + (a.g - c.g) ** 2 + (a.b - c.b) ** 2; if (d < bd) { bd = d; best = i; } });
    return best;
  };
  // pitched roofs lean towards one of the tile colours: the climate's or the pack's, else the palette's
  const roofTiles = (K.pitched.tiles && K.pitched.tiles.length ? K.pitched.tiles : palette.roofTile && palette.roofTile.length ? palette.roofTile : [palette.roof.academic]).map(C);

  // construction: plots inside a mapped landuse=construction area are already fenced by ground.js
  const conAreas = (data.areas || []).filter(a => a.kind === 'construction' && a.ring && a.ring.length > 2);
  const lr = palette.lookRefiner || {}, fx = palette.fixer || {};
  const siteCols = {
    earth: C(lr.siteEarth || palette.siteEarth || '#cdb98f'), earthSide: C(lr.siteEarth || palette.siteEarth || '#cdb98f').lerp(ink, 0.2),
    concrete: C(K.site.concrete), concreteDark: C(K.site.concrete).lerp(ink, 0.14), cabin: C(K.site.cabin), cabinRoof: C(K.site.cabinRoof),
    hoarding: C(fx.hoarding || palette.hoarding || '#9cc4b4'), hoardingCap: C(palette.hoardingCap || palette.paper),
  };
  const rt = K.rooftop;
  const tankCols = { tankDark: C(fx.tankDark || rt.tankDark), tankLight: C(rt.tankLight), tankBlue: C(rt.tankBlue), ac: C(rt.ac), solar: C(rt.solar), solarFrame: C(rt.solarFrame), ohTank: C(rt.ohTank) };
  const genTint = { heritage: C('#e07a5f'), midcentury: C('#f2cc8f'), modern: C('#81b29a'), site: C('#9a9a9a'), shelter: C('#bbbbbb') };

  const ids = [], tops = [], starts = [], multiWing = [];
  let nPitched = 0;
  for (const b of data.buildings) {
    if (skip.has(b.id)) continue;
    const a = analyse(b); if (!a || !a.obb || a.area < 2) continue;
    const s = styleOf(b);
    const idx = ids.length; ids.push(b.id); starts.push(W.count());
    const rand = rng(hashStr(b.id));
    W.cur.idx = idx; W.cur.acc = accentSlot(s.accent || K.midcentury.fascia.white) + (s.panels ? 8 : 0);
    const style = (FACADE[s.facade] || 0) * 4 + (MATERIAL[s.material] || 0);
    // colours, nudged per building so neighbours differ a little
    const wall = (debugGen ? genTint[s.gen].clone() : C(s.wall)).offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.045);
    const wallLight = wall.clone().lerp(trim, 0.35), wallShade = wall.clone().lerp(ink, 0.08);
    let top = a.H;

    if (s.gen === 'site') {
      const fenced = !conAreas.some(ar => inside(b.centroid || a.ring[0], ar.ring, ar.holes || []));
      top = buildSite(W, { ring: a.ring, holes: a.holes, obb: a.obb, area: a.area, rand, cols: siteCols, fenced });
    } else if (s.gen === 'shelter') {
      // open shelter: a slab on posts
      const slab = Math.min(a.H, 4.2), th = 0.35;
      W.mode(0); W.col(wallLight); W.walls(a.ring, slab - th, slab, 0, 0); W.cap(a.ring, a.holes, slab);
      W.col(wall.clone().lerp(ink, 0.2)); W.cap(a.ring, a.holes, slab - th, false);
      const post = offsetRing(a.ring, 0.5) || a.ring;
      for (let i = 0; i < post.length; i++) {
        const p0 = post[(i + post.length - 1) % post.length], p = post[i];
        if (Math.hypot(p[0] - p0[0], p[1] - p0[1]) > 1.5) W.box(p[0], p[1], a.obb.ax, a.obb.ay, 0.16, 0.16, 0, slab - th, wall, wall);
      }
      W.ringLines(a.ring, slab); W.ringLines(a.ring, slab - th); top = slab;
    } else if (s.roof === 'tile') {
      // pitched: walls to the eave, a tiled roof per wing
      const wings = wingsOf(b);
      nPitched++; if (wings.length > 1) multiWing.push(b.id);
      const rMax = Math.max(...wings.map(w => roofRise(Math.min(w[2] - w[0], w[3] - w[1]))));
      const eave = b.heightSource === 'osm-height' ? Math.max(2.7, a.H - rMax) : Math.max(2.7, a.H - 0.6);
      const lv = Math.max(1, Math.min(a.levels, Math.round(eave / 3.0)));
      const roofCol = debugGen ? C(s.roofColour) : C(s.roofColour).lerp(roofTiles[Math.floor(rand() * roofTiles.length)], s.roofOwn ? 0 : 0.25)
        .offsetHSL((rand() - 0.5) * 0.02, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.06);
      const fascia = roofCol.clone().lerp(ink, 0.3);
      W.mode(lv, style); W.col(wall); W.walls(a.ring, 0, eave, eave, lv);
      W.mode(0); W.col(fascia); W.cap(a.ring, [], eave);
      W.cornerLines(a.ring, 0, eave); W.ringLines(a.ring, 0.06);
      const { GABLE_TAGS, HIP_TAGS } = roofTags;
      const gable = GABLE_TAGS.has(a.tag) || (!HIP_TAGS.has(a.tag) && s.facade === 'house' && rand() < 0.3);
      for (const w of wings) top = Math.max(top, pitchedRoof(W, a.obb.ax, a.obb.ay, w[0], w[1], w[2], w[3], eave, gable, roofCol, fascia, wall));
    } else {
      // flat terrace roofs: midcentury with a parapet or a deep coloured fascia, modern with a flush parapet
      const modern = s.gen === 'modern', H = a.H, levels = a.levels;
      const par = modern ? 1.1 : levels >= 2 ? 0.95 : 0.65;
      const overhang = s.gen === 'midcentury' && s.fascia && levels >= 2 && a.area > 250 ? (s.fasciaKey === 'white' ? 0.35 : 0.6) : 0;
      const fasciaCol = s.fascia ? C(s.fascia).offsetHSL(0, (rand() - 0.5) * 0.05, (rand() - 0.5) * 0.04) : wallLight;
      const terrace = C(s.roofColour).offsetHSL((rand() - 0.5) * 0.015, (rand() - 0.5) * 0.06, (rand() - 0.5) * 0.04);
      const wallTop = overhang ? H : H + par;
      W.mode(levels, style); W.col(wall); W.walls(a.ring, 0, wallTop, H, levels);
      for (const h of a.holes) { W.col(wallShade); W.walls(h, 0, wallTop, H, levels); W.cornerLines(h, 0, wallTop); }
      W.mode(0);
      W.cornerLines(a.ring, 0, overhang ? H - 0.34 : wallTop); W.ringLines(a.ring, 0.06);
      const coping = C(K.terrace.coping).lerp(wall, 0.25);
      const res = flatRoof(W, {
        ring: a.ring, holes: a.holes, H, par, overhang, frame: a.obb, ao: 1.6,
        cols: { fascia: fasciaCol, soffit: fasciaCol.clone().lerp(ink, 0.35), coping: overhang ? fasciaCol.clone().lerp(trim, 0.35) : coping,
                inner: terrace.clone().lerp(wall, 0.5).lerp(ink, 0.06), terrace, ao: terrace.clone().lerp(C(K.terrace.aoShade), 0.55) },
      });
      top = res.top;
      if (res.ring) {
        // solar arrays only where the data says so (none invented: they were the darkest patches
        // in the pastel scene)
        const solar = b.tags?.['generator:source'] === 'solar' || /solar/i.test(b.tags?.['roof:material'] || '');
        top = Math.max(top, rooftop(W, {
          ring: res.ring, holes: res.holes, floorH: res.floorH, obb: a.obb, area: a.area, gen: s.gen, facade: s.facade, levels, rand, low, solar,
          cols: { wall, wallLight, coping: C(K.terrace.coping), terrace, ...tankCols },
        }));
      }
    }
    tops.push(top);
  }

  const glassMid = C(K.midcentury.glass);
  const uniforms = {
    uAcc: { value: accents },
    uGlassA: { value: glassMid.clone().lerp(ink, 0.12) },
    uGlassB: { value: glassMid.clone().lerp(C(palette.sky.mid || palette.sky.top), 0.45) },
    uGlassModA: { value: C(K.modern.glassTop) },
    uGlassModB: { value: C(K.modern.glassBot) },
    uGlassOld: { value: C(palette.window || '#6f8fa3').lerp(ink, 0.38) },
    uTrim: { value: trim.clone() },
    uSky: { value: C(palette.sky.mid || palette.sky.top).lerp(paper, 0.3) },
    uLitCol: { value: C(palette.windowLit || palette.highlight) },
    uInk: { value: ink.clone() },
    uHiCol: { value: C(palette.highlight) },
    uLit: { value: 0 },                                // daylight: no lit windows (raise at dusk)
    uHi: { value: -1 },
  };

  // packed buffers (writer.js): Float32 position and bw, Int8 normals, Uint8 colours, Int16 modes
  const O = W.out();
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(O.P, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(O.N, 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(O.C, 3, true));
  geo.setAttribute('bw', new THREE.BufferAttribute(O.BW, 4));
  geo.setAttribute('bx', new THREE.BufferAttribute(O.BX, 4));
  geo.computeBoundingSphere(); geo.computeBoundingBox();
  const mesh = new THREE.Mesh(geo, makeBuildingMaterial(THREE, ctx, uniforms));
  mesh.name = 'buildings-merged'; mesh.castShadow = true; mesh.receiveShadow = true;
  mesh.raycast = () => {};                             // picking goes through the proxies below
  group.add(mesh);

  // Pick / highlight proxies: one invisible mesh per building that shares the merged vertex
  // buffer through a draw range. They cost no draw calls and no extra vertex memory, carry the
  // contract's `userData.buildingId`, and give the world's highlight the exact building shape.
  const picks = new THREE.Group(); picks.name = 'buildings-pick'; picks.visible = false;
  const pickMat = new THREE.MeshBasicMaterial({ visible: false });
  const posAttr = geo.getAttribute('position'), v = new THREE.Vector3();
  starts.push(W.count());
  for (let i = 0; i < ids.length; i++) {
    const a = starts[i], n = starts[i + 1] - a; if (n <= 0) continue;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', posAttr); g.setDrawRange(a, n);
    const bb = new THREE.Box3(); for (let k = a; k < a + n; k++) bb.expandByPoint(v.fromBufferAttribute(posAttr, k));
    g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new THREE.Sphere());
    const m = new THREE.Mesh(g, pickMat); m.userData.buildingId = ids[i]; m.userData.shadow = false; m.matrixAutoUpdate = false;
    picks.add(m);
  }
  group.add(picks);

  const inkParam = params.get('bink');
  const inkOn = inkParam != null ? inkParam !== '0' : ctx.buildingOutlines !== false;
  if (inkOn && O.L.length) {
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(O.L, 3));
    // thin ink for close views; it fades out with distance so the far campus stays clean
    const lmat = new THREE.LineBasicMaterial({ color: palette.outlineSoft || palette.outline, transparent: true, opacity: 0.5, depthWrite: false });
    lmat.onBeforeCompile = (sh) => {
      sh.vertexShader = 'varying float vInkD;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvInkD = -mvPosition.z;');
      sh.fragmentShader = 'varying float vInkD;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= 1.0 - smoothstep(260.0, 700.0, vInkD);');
    };
    lmat.customProgramCacheKey = () => 'bld-ink-v1';
    const lines = new THREE.LineSegments(lg, lmat);
    lines.name = 'buildings-ink'; lines.raycast = () => {};
    group.add(lines);
  }

  const index = new Map(ids.map((id, i) => [id, i]));
  group.userData.buildingIds = ids;
  group.userData.uniforms = uniforms;
  group.userData.highlight = (id) => { uniforms.uHi.value = id != null && index.has(id) ? index.get(id) : -1; };
  group.userData.topOf = (id) => (index.has(id) ? tops[index.get(id)] : null);
  group.userData.styleOf = styleOf;
  const gens = {}; for (const b of data.buildings) if (!skip.has(b.id)) { const g = styleOf(b).gen; gens[g] = (gens[g] || 0) + 1; }
  group.userData.stats = { buildings: ids.length, pitched: nPitched, multiWing, generations: gens, triangles: W.count() / 3, lineSegments: W.lineCount(), vertexMB: +(W.count() * 42 / 1e6).toFixed(1) };
  return group;
}
