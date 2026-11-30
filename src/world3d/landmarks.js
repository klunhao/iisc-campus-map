// Landmarks (owner: landmarks): a campus pack's bespoke procedural models of its iconic
// buildings, each placed on its OSM footprint. The models live in the pack
// (campuses/<id>/landmarks/, PACKS.md) and are built with the toolkit in landmarks/kit.js; this
// module loads them (landmarks/load.js), gives them the shared material and places them. One
// merged, vertex-coloured mesh per landmark (one draw call each). A pack without landmarks
// gets an empty group: every building is then drawn by the buildings module.
//
//   await loadLandmarks()        before the two below (the shell does, once the pack is in)
//   claimedIds(data)             ids of the buildings the pack's models stand in for
//   buildLandmarks(data, ctx)    the group
//
// Stonework (granite ashlar, rubble, long courses) is painted in the fragment shader from
// a per-vertex pattern id (see kit.js), and fades out when the blocks get small on screen.
// Add `&lmdebug=1` to the URL to draw the OSM footprints over the models.
import { Kit, landmarkColors } from './landmarks/kit.js';
import { loadLandmarks, landmarksNow } from './landmarks/load.js';
export { loadLandmarks };

export function claimedIds(data) {
  const lm = landmarksNow();
  return typeof lm.claims === 'function' ? lm.claims(data) || [] : [];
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

  // the pack's models: build(data, tools) makes its kits and places them
  const lm = landmarksNow();
  if (typeof lm.build === 'function') safely('models', () => lm.build(data, { kit, place, localizer, safely, colours: C, ctx }));
  return group;
}
