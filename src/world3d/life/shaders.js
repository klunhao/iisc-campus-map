// Materials for campus life (owner: life). The world's own toon shading (MeshToonMaterial with
// the shared gradient map, so movers light, fog and shade exactly like everything else),
// extended in the vertex shader to read one instance per mover:
//   iPos   x, y, z (three.js world), heading (radians about +Y; 0 = facing +Z)
//   iAnim  per kind (below); w = scale (fade in / out, 0 hides)
//   iLook  palette indices for colour slots 1..4      iLook2  slots 5, 6, flag bits, size
// Animation is all here, on the GPU: the CPU only moves the instance along its path.
//   walker   iAnim = (gait phase, walk amount 0..1, idle mode + seed/100, scale)
//            modes: 0 walking / standing, 1 chatting (gestures), 2 looking up at something, 3 guard
//   cyclist  iAnim = (crank angle, wheel angle, lean, scale)
//   rick     iAnim = (wheel angle, speed 0..1, pitch, scale)
//   dog      iAnim = (seed, wakefulness 0..1, unused, scale)
import * as THREE from 'three';
import { BIKE } from './models.js';

const COMMON = /* glsl */`
attribute vec4 aPart;
attribute vec4 iPos;
attribute vec4 iAnim;
attribute vec4 iLook;
attribute vec4 iLook2;
uniform vec3 uPal[LIFE_PAL];
uniform float uTime;
vec3 lifeP;
vec3 lRotX(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return o + vec3(p.x, p.y * c - p.z * s, p.y * s + p.z * c); }
vec3 lRotY(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return o + vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c); }
vec3 lRotZ(vec3 p, vec3 o, float a) { p -= o; float c = cos(a), s = sin(a); return o + vec3(p.x * c - p.y * s, p.x * s + p.y * c, p.z); }
bool lifeOn() {
  int fl = int(aPart.w + 0.5);
  if (fl == 0) return true;
  return ((int(iLook2.z + 0.5) >> (fl - 1)) & 1) == 1;
}
`;

const COLOUR = /* glsl */`
#include <color_vertex>
{
  float sl = aPart.y;
  if (sl > 0.5) {
    float ix = sl < 1.5 ? iLook.x : sl < 2.5 ? iLook.y : sl < 3.5 ? iLook.z : sl < 4.5 ? iLook.w : sl < 5.5 ? iLook2.x : iLook2.y;
    vColor.rgb *= uPal[int(ix + 0.5)];
  }
}
`;

// place the animated local point: size, fade, heading, position
const PLACE = /* glsl */`
  if (!lifeOn()) p = vec3(0.0, 0.6, 0.0);
  p *= iLook2.w * iAnim.w;
  float hc = cos(iPos.w), hs = sin(iPos.w);
  lifeP = vec3(p.x * hc + p.z * hs, p.y, -p.x * hs + p.z * hc) + iPos.xyz;
  vec3 objectNormal = vec3(normal.x * hc + normal.z * hs, normal.y, -normal.x * hs + normal.z * hc);
`;

const ANIM = {
  walker: /* glsl */`
  vec3 p = position;
  float limb = aPart.x, ph = iAnim.x, walk = iAnim.y;
  float mode = floor(iAnim.z + 0.001), seed = fract(iAnim.z) * 97.0, t = uTime + seed;
  float sw = sin(ph) * walk, leg = 0.42 * sw;
  float still = 1.0 - walk;
  if (limb > 0.5 && limb < 2.5) {
    p = lRotX(p, vec3(0.0, 0.86, 0.0), limb < 1.5 ? leg : -leg);
  } else if (limb > 2.5 && limb < 4.5) {
    float side = limb < 3.5 ? 1.0 : -1.0;
    float a = -side * 0.36 * sw;
    float spread = 0.06 + 0.03 * walk;
    if (mode > 0.5 && mode < 1.5 && side < 0.0) {           // chatting: the right hand talks
      float g = smoothstep(0.35, 0.85, sin(t * 0.83)) * (0.75 + 0.25 * sin(t * 2.9));
      a -= g * 1.05; spread += g * 0.25;
    }
    if (mode > 2.5) { a += 0.25; spread = 0.02; }                // guard: hands behind the back
    p = lRotZ(p, vec3(side * 0.2, 1.4, 0.0), side * spread);
    p = lRotX(p, vec3(0.0, 1.4, 0.0), a);
  } else if (limb > 4.5) {
    float turn = still * 0.5 * sin(t * 0.31) * smoothstep(-0.3, 0.7, sin(t * 0.17 + 1.3));
    float nod = mode > 1.5 && mode < 2.5 ? -0.22 : 0.04 * still * sin(t * 0.9);
    p = lRotX(lRotY(p, vec3(0.0, 1.47, 0.0), turn), vec3(0.0, 1.47, 0.0), nod);
  }
  // both feet stay on the ground: the body sinks as the legs open (that is the walking bob)
  p.y -= 0.86 * (1.0 - cos(leg));
  p = lRotX(p, vec3(0.0), 0.045 * walk);                      // lean into the walk
  p.x += still * 0.012 * sin(t * 0.6) * (p.y / 1.7);           // idle weight shift
`,
  cyclist: /* glsl */`
  vec3 p = position;
  float limb = aPart.x, crank = iAnim.x;
  if (limb > 0.5 && limb < 4.5) {
    float side = limb < 2.5 ? 1.0 : -1.0;
    bool thigh = limb < 1.5 || (limb > 2.5 && limb < 3.5);
    float a = crank + (side > 0.0 ? 0.0 : 3.14159265);
    vec2 F = vec2(${BIKE.crank[0].toFixed(3)}, ${BIKE.crank[1].toFixed(3)}) + ${BIKE.crankR.toFixed(3)} * vec2(-cos(a), sin(a));
    vec2 H = vec2(${BIKE.hip[0].toFixed(3)}, ${BIKE.hip[1].toFixed(3)});
    float L1 = ${BIKE.thigh.toFixed(3)}, L2 = ${BIKE.shin.toFixed(3)};
    vec2 d = F - H; float dl = clamp(length(d), 0.2, L1 + L2 - 0.002); vec2 dh = normalize(d);
    float aa = (L1 * L1 - L2 * L2 + dl * dl) / (2.0 * dl);
    vec2 K = H + dh * aa + vec2(dh.y, -dh.x) * sqrt(max(L1 * L1 - aa * aa, 0.0));
    vec2 A = thigh ? H : K, B = thigh ? K : F;
    vec2 b = normalize(B - A), n = vec2(b.y, -b.x);
    vec2 q = A + (B - A) * aPart.z + n * position.y;
    p = vec3(side * ${BIKE.hipX.toFixed(3)} + position.x, q.x, q.y);
  } else if (limb > 5.5 && limb < 7.5) {
    float hz = limb < 6.5 ? ${BIKE.hubF[1].toFixed(3)} : ${BIKE.hubR[1].toFixed(3)};
    p = lRotX(p, vec3(0.0, ${BIKE.hubR[0].toFixed(3)}, hz), iAnim.y);
  }
  if (limb < 0.5 || limb > 4.5) p.x += 0.012 * sin(crank) * smoothstep(0.9, 1.5, p.y);   // the rider rocks a little
  p = lRotZ(p, vec3(0.0), iAnim.z);                                                     // lean into turns
`,
  rick: /* glsl */`
  vec3 p = position;
  float limb = aPart.x;
  if (limb > 5.5 && limb < 6.5) p = lRotX(p, vec3(0.0, 0.22, 1.0), iAnim.x * 1.09);
  else if (limb > 6.5 && limb < 7.5) p = lRotX(p, vec3(0.0, 0.24, -0.78), iAnim.x);
  else {
    float ride = iAnim.y;
    p.y += ride * 0.012 * sin(uTime * 11.0 + iPos.x) * smoothstep(0.35, 0.6, p.y);    // a little road buzz
    p = lRotX(p, vec3(0.0, 0.3, 0.0), iAnim.z);                                         // dips when braking
  }
`,
  dog: /* glsl */`
  vec3 p = position;
  float limb = aPart.x, seed = iAnim.x, wake = iAnim.y, t = uTime + seed * 13.0;
  if (limb > 0.5 && limb < 1.5) {
    float br = sin(t * 1.25) * 0.5 + 0.5;
    p = vec3(0.0, 0.03, 0.0) + (p - vec3(0.0, 0.03, 0.0)) * vec3(1.0 + 0.035 * br, 1.0 + 0.05 * br, 1.0);
  } else if (limb > 1.5 && limb < 2.5) {
    float lift = max(wake, smoothstep(0.82, 0.97, sin(t * 0.11)));
    float look = lift * 0.6 * sin(t * 0.37);
    p = lRotX(p, vec3(0.06, 0.12, 0.3), -0.5 * lift);
    p = lRotY(p, vec3(0.06, 0.12, 0.3), look);
    p.y += 0.05 * lift;
  } else if (limb > 2.5) {
    float wag = smoothstep(0.6, 0.95, sin(t * 0.23 + 2.0)) + wake;
    p = lRotY(p, vec3(-0.1, 0.09, -0.33), 0.35 * sin(t * 7.0) * min(wag, 1.0));
  }
`,
};

/**
 * Toon material for one kind of mover. pal = array of hex colours (uPal), shared = { uTime }.
 */
export function lifeMaterial(ctx, kind, pal, shared) {
  const m = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true });
  if (ctx.gradientMap) m.gradientMap = ctx.gradientMap;
  m.flatShading = true;
  const palArr = pal.map(h => new THREE.Color(h));
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPal = { value: palArr };
    sh.uniforms.uTime = shared.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n#define LIFE_PAL ${palArr.length}\n${COMMON}`)
      .replace('#include <color_vertex>', COLOUR)
      .replace('#include <beginnormal_vertex>', ANIM[kind] + PLACE)
      .replace('#include <begin_vertex>', 'vec3 transformed = lifeP;');
  };
  m.customProgramCacheKey = () => `life-${kind}-${palArr.length}`;
  return m;
}

/** Instanced geometry for `max` movers sharing one model; instance buffers are dynamic. */
export function instancedGeometry(geo, max) {
  const g = new THREE.InstancedBufferGeometry();
  for (const k of ['position', 'normal', 'color', 'aPart']) g.setAttribute(k, geo.getAttribute(k));
  for (const k of ['iPos', 'iAnim', 'iLook', 'iLook2']) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, max) * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a);
  }
  g.instanceCount = 0;
  return g;
}

/**
 * Soft blob shadows, one quad per mover, MULTIPLIED onto whatever is below (road, grass,
 * a building's shadow), so they read on every surface. iBlob = (x, z, angle, alpha),
 * iBlob2 = (half length across, half length along, offset x, offset z).
 */
export function blobMesh(ctx, max, tint) {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, -1, 1, 0, 1, -1, 0, 1], 3));
  for (const k of ['iBlob', 'iBlob2']) {
    const a = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, max) * 4), 4);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(k, a);
  }
  g.instanceCount = 0;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTint: { value: new THREE.Color(tint) } },
    vertexShader: /* glsl */`
      attribute vec4 iBlob; attribute vec4 iBlob2;
      varying vec2 vUv; varying float vA;
      void main() {
        float c = cos(iBlob.z), s = sin(iBlob.z);
        vec2 q = position.xz * iBlob2.xy;
        vec3 w = vec3(iBlob.x + q.x * c + q.y * s + iBlob2.z, 0.27, iBlob.y - q.x * s + q.y * c + iBlob2.w);
        vUv = position.xz; vA = iBlob.w;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uTint; varying vec2 vUv; varying float vA;
      void main() {
        float a = (1.0 - smoothstep(0.25, 1.0, length(vUv))) * vA;
        gl_FragColor = vec4(mix(vec3(1.0), uTint, a), 1.0);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,   // one pass, not back + front
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'life-shadows'; mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.shadow = false;
  return mesh;
}
