// Landmarks (owner: landmarks): bespoke procedural models of the iconic IISc
// buildings, each placed on its OSM footprint, modelled from the photos and notes
// in ref/ (ref/landmarks.md). One merged, vertex-coloured mesh per landmark (one draw
// call each) plus one for the dressing around the Main Building (J.N. Tata memorial,
// sand forecourt, araucarias).
//
//   Main Building           w93585381   main-building.js   silver-grey granite, bell turrets, tower, faces north
//   JRD Tata Library        w37931109   library.js         rubble-stone centre panel, jali wings, sage fascia, court
//   J.N. Tata Auditorium    w103539128  auditorium.js      NSSC: pink stone, white slab and canopy, raised hall
//   Swimming Pool (area)    w93585376   pool.js            rim, coping, tiled deck and ladders round the OSM water
//
// Other photographed buildings (Electrical Engineering, Electronic Systems Engineering, Signal
// Processing, Aerospace) are styled one by one by the buildings module (buildings/style.js), so
// they are not claimed here.
//
// Stonework (granite ashlar, rubble, long courses) is painted in the fragment shader from
// a per-vertex pattern id (see kit.js), and fades out when the blocks get small on screen.
// Add `&lmdebug=1` to the URL to draw the OSM footprints over the models.
import { Kit, landmarkColors } from './landmarks/kit.js';
import { MAIN, buildMainBuilding, buildDressing } from './landmarks/main-building.js';
import { LIBRARY, buildLibrary } from './landmarks/library.js';
import { AUDITORIUM, buildAuditorium } from './landmarks/auditorium.js';
import { POOL, buildPool } from './landmarks/pool.js';

// A landmark is only claimed if the building is still where the model expects it.
function find(data, def) {
  const b = data.buildings.find((x) => x.id === def.id);
  if (!b) return null;
  return Math.hypot(b.centroid[0] - def.origin[0], b.centroid[1] - def.origin[1]) < 12 ? b : null;
}

const DEFS = [MAIN, LIBRARY, AUDITORIUM];

export function claimedIds(data) {
  return DEFS.map((d) => find(data, d)).filter(Boolean).map((b) => b.id);
}

// Stone patterns in object space (the kit builds each landmark in its own local frame).
const PATTERN_GLSL = /* glsl */`
  varying float vLmPat; varying vec3 vLmPos; varying vec3 vLmNrm;
  float lmHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float lmJoint(float d, float w, float fw) { return 1.0 - smoothstep(w, w + fw * 1.25, d); }
  // running-bond courses: course height ch, block length bl0..bl0+blr, joint width jw, tone, joint darkness
  float lmCourses(float s, float h, float ch, float bl0, float blr, float jw, float tone, float dark, float seed) {
    float row = floor(h / ch);
    float bl = bl0 + blr * lmHash(vec2(row, seed));
    float ss = s + lmHash(vec2(row, seed + 4.6)) * 4.0 * bl;
    float fx = fract(ss / bl) * bl, fy = fract(h / ch) * ch;
    vec2 fw = vec2(fwidth(ss), fwidth(h)) + 1e-4;
    float j = max(lmJoint(min(fx, bl - fx), jw, fw.x), lmJoint(min(fy, ch - fy), jw, fw.y));
    float fade = 1.0 - smoothstep(ch * 0.07, ch * 0.17, max(fw.x, fw.y));
    float t = lmHash(vec2(floor(ss / bl), row)) - 0.5;
    return (1.0 + t * tone * fade) * (1.0 - j * dark * fade);
  }
  float lmPattern() {
    if (vLmPat < 0.5) return 1.0;
    vec3 n = normalize(vLmNrm);
    if (abs(n.y) > 0.75) return 1.0;                               // tops stay plain
    vec2 tg = normalize(vec2(-n.z, n.x) + 1e-6);                   // horizontal tangent of the wall
    float s = dot(vLmPos.xz, tg), h = vLmPos.y;
    if (vLmPat < 1.5) return lmCourses(s, h, 0.58, 0.85, 0.65, 0.03, 0.10, 0.17, 3.1);    // 1 granite ashlar
    if (vLmPat < 2.5) {                                            // 2 random rubble (cell noise)
      vec2 g = vec2(s, h) / 0.46, i = floor(g), f = fract(g), id = i;
      float d1 = 9.0, d2 = 9.0;
      for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
        vec2 o = vec2(float(x), float(y));
        vec2 r = o + vec2(lmHash(i + o), lmHash(i + o + 17.3)) * 0.8 + 0.1 - f;
        float d = dot(r, r);
        if (d < d1) { d2 = d1; d1 = d; id = i + o; } else if (d < d2) d2 = d;
      }
      float fw = fwidth(g.x) + fwidth(g.y) + 1e-4;
      float j = lmJoint(sqrt(d2) - sqrt(d1), 0.07, fw);
      float fade = 1.0 - smoothstep(0.12, 0.3, fw);
      float t = lmHash(id + 3.7) - 0.5;
      return (1.0 + t * 0.26 * fade) * (1.0 - j * 0.30 * fade);
    }
    if (vLmPat < 3.5) return lmCourses(s, h, 0.44, 1.0, 1.1, 0.025, 0.16, 0.22, 1.3);     // 3 long rough courses
    if (vLmPat < 4.5) return lmCourses(s, h, 0.30, 0.45, 0.0, 0.025, 0.08, 0.20, 2.2);    // 4 small blocks
    if (vLmPat < 5.5) return lmCourses(s, h, 0.16, 0.9, 0.5, 0.018, 0.05, 0.16, 5.9);     // 5 brick tile courses
    // 6 concrete lattice (jali): square holes on a 0.24 m grid
    vec2 g = vec2(s, h) / 0.24, f = abs(fract(g) - 0.5);
    float fw = fwidth(g.x) + fwidth(g.y) + 1e-4;
    float hole = (1.0 - smoothstep(0.27, 0.27 + fw, f.x)) * (1.0 - smoothstep(0.27, 0.27 + fw, f.y));
    float fade = 1.0 - smoothstep(0.18, 0.4, fw);
    return 1.0 - hole * 0.42 * fade;
  }
`;

function makeMaterial(ctx) {
  const T = ctx.THREE;
  let base = null;
  try { if (typeof ctx.material === 'function') base = ctx.material(null, { vertexColors: true }); } catch { base = null; }
  // a copy of the shared toon material (never mutate the shared one), plus the stone patterns
  const m = base && base.isMaterial ? base.clone() : new T.MeshLambertMaterial({ vertexColors: true });
  m.vertexColors = true;
  const prev = base && typeof base.onBeforeCompile === 'function' && base.onBeforeCompile !== T.Material.prototype.onBeforeCompile ? base.onBeforeCompile : null;
  m.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(m, sh, r);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float pat;\nvarying float vLmPat; varying vec3 vLmPos; varying vec3 vLmNrm;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLmPat = pat; vLmPos = position; vLmNrm = normal;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + PATTERN_GLSL)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= lmPattern();');
  };
  const baseKey = base && typeof base.customProgramCacheKey === 'function' ? base.customProgramCacheKey.bind(base) : () => '';
  m.customProgramCacheKey = () => 'landmark-stone-v2|' + baseKey();
  return m;
}

export function buildLandmarks(data, ctx) {
  const T = ctx.THREE, group = new T.Group();
  group.name = 'landmarks';
  const C = landmarkColors(ctx.palette), mat = makeMaterial(ctx);
  const lod = ctx.quality === 'low' ? 0 : 1;
  const debug = typeof location !== 'undefined' && /[?&]lmdebug=1/.test(location.search);
  const kit = () => new Kit(T, { lod });

  // Place a finished kit at plan position `origin`, rotated `deg` (ccw seen from above).
  const place = (k, origin, deg, b, name) => {
    const mesh = k.build(mat);
    mesh.position.copy(ctx.to3(origin[0], origin[1], 0));
    mesh.rotation.y = (deg || 0) * Math.PI / 180;
    mesh.name = name || `landmark:${b?.name || b?.id}`;
    if (b) { mesh.userData.buildingId = b.id; mesh.userData.landmark = true; }
    group.add(mesh);
    if (debug && b) {
      const pts = b.footprint.map(([x, y]) => ctx.to3(x, y, 0.5));
      const line = new T.LineLoop(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: '#e0218a', depthTest: false }));
      line.renderOrder = 999; line.userData.shadow = false; group.add(line);
    }
    return mesh;
  };
  // footprint rings in a landmark's local plan frame (origin, rotation deg)
  const localizer = (origin, deg) => {
    const a = (deg || 0) * Math.PI / 180, cs = Math.cos(a), sn = Math.sin(a);
    return ([x, y]) => { const dx = x - origin[0], dy = y - origin[1]; return [dx * cs + dy * sn, -dx * sn + dy * cs]; };
  };
  const safely = (name, fn) => { try { fn(); } catch (err) { console.error(`landmark ${name} failed:`, err); } };

  const main = find(data, MAIN);
  if (main) safely('main building', () => {
    const k = kit(); buildMainBuilding(k, C);
    place(k, MAIN.origin, MAIN.deg, main);
    const d = kit(); buildDressing(d, C, data, localizer(MAIN.origin, MAIN.deg));
    const m = place(d, MAIN.origin, MAIN.deg, null, 'landmark:main-building-dressing');
    m.userData.buildingId = undefined;
  });

  const lib = find(data, LIBRARY);
  if (lib) safely('library', () => {
    const k = kit(); buildLibrary(k, C, data, localizer(LIBRARY.origin, LIBRARY.deg));
    place(k, LIBRARY.origin, LIBRARY.deg, lib);
  });

  const aud = find(data, AUDITORIUM);
  if (aud) safely('auditorium', () => {
    const k = kit(); buildAuditorium(k, C, aud, data, localizer(aud.centroid, 0));
    place(k, aud.centroid, 0, aud);
  });

  // the swimming pool is an OSM area (water), not a building: nothing is claimed
  const pool = (data.areas || []).find((a) => a.id === POOL.id);
  if (pool && pool.ring.length >= 3) safely('pool', () => {
    const n = pool.ring.length, c = pool.ring.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
    if (Math.hypot(c[0] - POOL.origin[0], c[1] - POOL.origin[1]) > 12) return;
    const k = kit(); buildPool(k, C, pool.ring.map(localizer(c, 0)));
    place(k, c, 0, null, 'landmark:swimming-pool');
  });

  return group;
}
