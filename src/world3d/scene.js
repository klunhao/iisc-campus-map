// The illustrated 3D world (owner: look). API as in CONTRACT.md.
//
// ---------------------------------------------------------------------------------------
// SHARED LOOK: what other modules get on `ctx` (world.ctx)
// ---------------------------------------------------------------------------------------
//   ctx.material(colour, opts?) -> THREE.Material      ONE shading style for the whole world.
//       A soft three-band toon material (shared gradient map), cached by (colour, opts), so
//       calling it again with the same arguments returns the same instance (fewer programs,
//       batches well). Do not mutate the returned material; ask for another one instead.
//       colour: any THREE colour ('#rrggbb' from palette). null = white (for vertexColors).
//       opts (all optional):
//         flat: true            flat shading (faceted roofs, rocks, low-poly foliage)
//         side: 'double'|'back' default front
//         vertexColors: true    per-vertex colours (also works with InstancedMesh.setColorAt
//                               without this flag)
//         opacity: 0..1         makes it transparent (transparent things get no ink outline)
//         emissive: colour, emissiveIntensity: n     lanterns, lit windows
//         basic: true           unlit flat colour (glows, painted lines, water glints)
//         sway: metres          foliage wind: vertices sway with height above the mesh /
//                               instance origin (amplitude at 10 m height). GPU only.
//         offset: n             polygonOffset towards the camera, for decals on a surface
//         depthWrite: false     flat ground decals: no depth, so no z-fighting and no outline
//         fog: false, map: texture, alphaTest: n
//   ctx.uniforms.uTime          shared { value: seconds } for custom shaders
//   ctx.onFrame(fn(dt, t))      per-frame hook (same as world.onFrame)
//   ctx.sunDir                  THREE.Vector3, unit vector pointing TO the sun
//   ctx.merge(geometries)       BufferGeometryUtils.mergeGeometries
//   ctx.gradientMap             the toon ramp texture, if you build a custom material
//   ctx.to3, ctx.shape, ctx.palette, ctx.skipIds, ctx.quality, ctx.THREE   as in CONTRACT.md
//
// Shadows: world.add(obj) turns on castShadow + receiveShadow for every mesh in obj, unless
//   mesh.userData.shadow === false (none) or 'receive' (receive only). Transparent and
//   `basic` materials never cast. The shadow map follows the view and is re-rendered only
//   when the view changes, so things that move (birds, lanterns) should set shadow = false.
// Outlines: a cheap screen-space ink pass draws soft brown lines at depth steps and creases
//   of everything that writes depth. Nothing to do per mesh. Sub-metre bumps get no line.
// Picking / highlight: set mesh.userData.buildingId (or .buildingIds[instanceId] on an
//   InstancedMesh, or buildingId on a parent Group). highlight(id | [ids]) glows all of them.
// Ground layers: Y = 0 is the ground. ground.js draws its flat fills between Y 0.02 and
//   0.2 without depth; put anything of yours at Y >= 0.25 or give it real height.
// ---------------------------------------------------------------------------------------
// Detail tiers (tier.js): ctx.quality is 'low' | 'medium' | 'high' and may change while the app
//   runs (the frame-time probe steps down, the Detail control in the help sets it). Read it
//   live, or listen with world.on('tier', fn(tier)). What each tier does here: TIERS in tier.js
//   (pixel ratio cap and floor, shadows none / drawn once / following the view, ink pass on or
//   off, MSAA, still or drifting clouds). createWorld(el, data, { tier, auto }): auto = probe
//   about 2 s of frames after the start and step down while they are slow, and scale the pixel
//   ratio with the frame time (never in the headless screenshot tool unless &probe=1).
// URL extras handled here: cam=overview|main|campus|top, q=low|medium|high, anim=1 (animate flyTo
// even in the headless screenshot tool, where flights are otherwise instant), post=0 (debug),
// probe=1 (run the tier probe and pixel-ratio scaling in the headless tool too).

import * as THREE from 'three';
import { MapControls } from 'three/addons/controls/MapControls.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette } from '../palette.js';
import { pack } from '../pack.js';
import { TIERS, TIER_NAMES, isTier, tierRank, applyDetail, saveSettledTier } from './tier.js';

import { sunAt, lookAt } from '../daylight.js';

const SKY_R = 9000, CAM_FAR = 14000;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const KEYS_NIGHT_EDGE = '#0a1026';            // the paper's edge fade at night
const NIGHT_INK = '#05070f';                  // the 3D edge lines at night
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export async function createWorld(container, data, opts = {}) {
  const q = new URLSearchParams(location.search);
  const headless = /Headless/i.test(navigator.userAgent);
  const usePost = q.get('post') !== '0';
  const size = () => ({ w: Math.max(1, container.clientWidth), h: Math.max(1, container.clientHeight) });

  // ---------------------------------------------------------------- renderer
  const renderer = new THREE.WebGLRenderer({ antialias: !usePost, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NoToneMapping;           // palette colours stay true
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;                // re-rendered only when the view changes
  renderer.info.autoReset = false;
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;touch-action:none;outline:none';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(palette.paper);
  scene.fog = new THREE.Fog(palette.sky.horizon, 3000, 9000);

  const camera = new THREE.PerspectiveCamera(32, 1, 5, CAM_FAR);
  const controls = new MapControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.09;
  controls.screenSpacePanning = false;
  controls.zoomToCursor = true;
  controls.minDistance = 70; controls.maxDistance = 4200;
  controls.minPolarAngle = 0; controls.maxPolarAngle = 1.43;      // low enough to see the sky, never under the ground
  controls.rotateSpeed = 0.45; controls.zoomSpeed = 1.1; controls.panSpeed = 1.0;
  controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };

  // ---------------------------------------------------------------- light
  // a warm late-morning sun, shade filled by a cool blue sky (so shadows read tinted, not grey)
  const LR = palette.lookRefiner || {}, LRL = LR.light || {};
  const sunDir = new THREE.Vector3(-0.62, 0.60, 0.50).normalize();   // warm low sun from the south-west
  const hemi = new THREE.HemisphereLight(LRL.skyFill || palette.light.skyFill, LRL.groundFill || palette.light.groundFill, 1.46);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(LRL.sun || palette.light.sun, 2.0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.intensity = 0.62;                          // pastel shadows, never black
  sun.shadow.radius = 2.2; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.6;
  scene.add(sun, sun.target);
  const dl = { night: 0 };                              // the time of day now applied (daylight section)

  // toon ramp: shade side -> half tone -> light, with soft steps (texture spans N.L = -1..1).
  // The shade band is light and a little cool (15% of the way to the palette's shadow tint), so
  // a wall turned from the sun reads airy, not brown: a north front (north of the tropic) is always
  // in it, and the low tier (no shadow map) shows the band as it is
  const gradientMap = (() => {
    const n = 128, px = new Uint8Array(n * 4);
    const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const th = String(palette.light?.shadowTint || '#8d93c4'), tint = [1, 3, 5].map((k) => parseInt(th.slice(k, k + 2), 16) / 255);
    for (let i = 0; i < n; i++) {
      const d = (i / (n - 1)) * 2 - 1;
      const v = 0.46 + 0.24 * ss(-0.10, 0.10, d) + 0.30 * ss(0.36, 0.52, d), shade = 0.15 * (1 - ss(-0.10, 0.10, d));
      for (let c = 0; c < 3; c++) px[i * 4 + c] = Math.round(Math.min(1, v + (tint[c] - v) * shade) * 255);
      px[i * 4 + 3] = 255;
    }
    const t = new THREE.DataTexture(px, n, 1, THREE.RGBAFormat);
    t.minFilter = t.magFilter = THREE.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true;
    return t;
  })();

  // ---------------------------------------------------------------- shared material
  const uniforms = { uTime: { value: 0 } };
  const matCache = new Map();
  const SIDES = { double: THREE.DoubleSide, back: THREE.BackSide, front: THREE.FrontSide };
  function material(colour, opts = {}) {
    const cacheable = !opts.map;
    const key = cacheable ? `${colour}|${JSON.stringify(opts)}` : null;
    if (key && matCache.has(key)) return matCache.get(key);
    const col = colour == null ? '#ffffff' : colour;
    const m = opts.basic ? new THREE.MeshBasicMaterial({ color: col })
      : new THREE.MeshToonMaterial({ color: col, gradientMap });
    if (opts.flat && !opts.basic) m.flatShading = true;
    if (opts.side != null) m.side = SIDES[opts.side] ?? opts.side;
    if (opts.vertexColors) m.vertexColors = true;
    if (opts.opacity != null && opts.opacity < 1) { m.transparent = true; m.opacity = opts.opacity; m.depthWrite = false; }
    if (opts.emissive && !opts.basic) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.emissiveIntensity ?? 1; }
    if (opts.map) m.map = opts.map;
    if (opts.alphaTest) m.alphaTest = opts.alphaTest;
    if (opts.fog === false) m.fog = false;
    if (opts.depthWrite === false) m.depthWrite = false;
    if (opts.offset) { m.polygonOffset = true; m.polygonOffsetFactor = -opts.offset; m.polygonOffsetUnits = -opts.offset; }
    if (opts.sway) {
      const amp = Number(opts.sway) || 0.3;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uTime = uniforms.uTime;
        sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            #ifdef USE_INSTANCING
              vec3 swO = instanceMatrix[3].xyz;
            #else
              vec3 swO = modelMatrix[3].xyz;
            #endif
            float swH = max(transformed.y, 0.0) * 0.1;
            float swP = uTime * 1.25 + swO.x * 0.045 + swO.z * 0.061;
            transformed.x += (sin(swP) + 0.35 * sin(swP * 2.7 + transformed.y)) * swH * ${amp.toFixed(3)};
            transformed.z += cos(swP * 0.83) * swH * ${(amp * 0.7).toFixed(3)};
          }`);
      };
      m.customProgramCacheKey = () => 'sway' + amp.toFixed(3);
    }
    if (key) matCache.set(key, m);
    return m;
  }

  // the tier: what the app chose (tier.js), else ?q=, else phones low and the rest high
  const phone = !!(window.matchMedia?.('(pointer: coarse)').matches && Math.min(screen.width || 9999, screen.height || 9999) < 820);
  // the pack's detail block: what the tiers mean on this campus, and how high it lets them go
  // (an address that forces a tier, ?q=, is a test and is not capped)
  const detailCaps = applyDetail(pack.style?.detail);
  const forced = isTier(q.get('q'));
  const capTier = (t, cap) => (forced ? t : TIER_NAMES[Math.min(tierRank(t), tierRank(cap))]);
  const asked = isTier(opts.tier) ? opts.tier : isTier(q.get('q')) ? q.get('q') : phone ? 'low' : 'high';
  const tier0 = capTier(asked, opts.auto ? detailCaps.start : detailCaps.max);
  const listeners = { select: [], tier: [], time: [] }; const frameFns = [];
  const ctx = {
    THREE, palette, skipIds: new Set(), quality: tier0, data,
    to3: (x, y, h = 0) => new THREE.Vector3(x, h, -y),
    shape: (ring, holes = []) => { const s = new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y))); for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y)))); return s; },
    material, uniforms, gradientMap, sunDir, merge: mergeGeometries,
    onFrame: (fn) => frameFns.push(fn),
    camera, controls,
    // a module that adds casters after world.add() (props' small furniture): redraw the shadow map
    invalidateShadows: () => { shadowKey = ''; },
  };

  // ---------------------------------------------------------------- painted sky dome
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false, fog: false,
    uniforms: {
      uTime: uniforms.uTime,
      uTop: { value: new THREE.Color(palette.sky.top) }, uMid: { value: new THREE.Color(palette.sky.mid) },
      uHor: { value: new THREE.Color(palette.sky.horizon) }, uSun: { value: new THREE.Color(palette.sky.sun) },
      uCloud: { value: new THREE.Color(palette.sky.cloud) }, uCloudShade: { value: new THREE.Color(palette.sky.cloudShade) },
      uCloudWarm: { value: new THREE.Color(palette.sky.cloudWarm) }, uSunDir: { value: sunDir },
      uFar: { value: new THREE.Color(LR.sky?.far || palette.sky.mid) }, uDetail: { value: 1 }, uNight: { value: 0 },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec3 vDir; uniform float uTime, uDetail, uNight; uniform vec3 uTop, uMid, uHor, uSun, uCloud, uCloudShade, uCloudWarm, uSunDir, uFar;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*noise(p); p = p*2.03 + 7.1; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        // the dome is drawn first, under everything: below the horizon (most of the screen in a
        // view looking down, all of it hidden by the land) it is one flat colour, no noise
        if (h < -0.02) { gl_FragColor = vec4(uHor, 1.0);
          #include <colorspace_fragment>
          return; }
        // a thin warm haze on the horizon, then powder blue soon above it
        vec3 col = mix(uHor, uMid, smoothstep(0.0, 0.045, h));
        col = mix(col, uTop, smoothstep(0.04, 0.38, h));
        // far country: a pale cool band just over the horizon, so the land ends in a line
        if (h < 0.02) {
          vec2 ring = normalize(d.xz + vec2(1e-5));
          float ridge = 0.007 + 0.009 * (noise(ring * 7.0 + 3.0) * 0.6 + noise(ring * 19.0 + 11.0) * 0.4);
          col = mix(col, uFar, (1.0 - smoothstep(ridge - 0.0025, ridge + 0.0015, h)) * smoothstep(-0.01, 0.0, h) * 0.55);
        }
        // painted clouds: two flat tones with a soft brushed edge (low tier: still, two octaves),
        // only above the haze line where they show
        float fade = smoothstep(0.01, 0.07, h), cBody = 0.0;
        if (fade > 0.0) {
          vec2 uv = d.xz / (h + 0.16) * 1.1 + vec2(uTime * 0.006, uTime * 0.002) * uDetail;
          float n, lit;
          if (uDetail > 0.5) {
            n = fbm(uv) + 0.18 * noise(uv * 5.0);
            lit = smoothstep(0.66, 0.74, fbm(uv + uSunDir.xz * 0.10) + 0.18 * noise(uv * 5.0));
          } else {
            n = noise(uv) * 0.62 + noise(uv * 2.03 + 7.1) * 0.31 + 0.07;
            lit = smoothstep(0.64, 0.74, n + 0.03 * dot(normalize(d.xz + vec2(1e-5)), uSunDir.xz));
          }
          float body = smoothstep(0.60, 0.66, n);
          vec3 cl = mix(uCloudShade, uCloud, lit);
          cl = mix(cl, uCloudWarm, smoothstep(0.25, 0.0, h) * 0.7);
          col = mix(col, cl, body * fade * 0.95);
          cBody = body * fade;
        }
        // stars at night, between the clouds
        if (uNight > 0.01 && h > 0.05) {
          vec2 sp = d.xz / (h + 0.35) * 70.0, cell = floor(sp);
          vec2 f = fract(sp) - 0.5 - (vec2(hash(cell + 3.1), hash(cell + 7.7)) - 0.5) * 0.6;
          float star = step(0.962, hash(cell)) * (1.0 - smoothstep(0.03, 0.11, length(f)));
          col += vec3(0.92, 0.94, 1.0) * star * uNight * smoothstep(0.05, 0.22, h) * (1.0 - cBody) * (0.6 + 0.4 * hash(cell + 1.3));
        }
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSun * (pow(sd, 90.0) * 0.55 + pow(sd, 8.0) * 0.10);
        col = mix(uHor, col, smoothstep(-0.02, 0.02, h));
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.scale.setScalar(SKY_R); sky.renderOrder = -1000; sky.frustumCulled = false; sky.userData.shadow = false; sky.name = 'sky';
  scene.add(sky);

  // ---------------------------------------------------------------- drifting cloud banks
  // A ring of soft painted cumulus far out near the horizon (one InstancedMesh), never over
  // the campus: they live in the sky band of low views and fade away as the camera climbs or
  // tilts down, so they are never lumps between the camera and the map. Soft edges, no ink.
  const clouds = (() => {
    const parts = [];
    const blob = (x, y, z, r, sy = 0.72) => { const g = new THREE.IcosahedronGeometry(r, 1); g.scale(1, sy, 1); g.translate(x, y, z); parts.push(g); };
    blob(0, 4, 0, 60); blob(58, -4, 8, 46); blob(-56, -6, -6, 42); blob(24, 30, -14, 40, 0.8); blob(-22, 22, 14, 36, 0.8);
    blob(104, -14, 0, 30); blob(-100, -14, 4, 28); blob(150, -20, -6, 20); blob(-146, -20, 8, 18);
    const geo = mergeGeometries(parts); parts.forEach(g => g.dispose());
    geo.scale(1.6, 1.1, 1.1);                                          // long, low cumulus banks
    const N = 12;
    const cl = LR.cloud || {};
    const cloudMat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, fog: false,
      uniforms: {
        uLit: { value: new THREE.Color(cl.lit || palette.sky.cloud) }, uShade: { value: new THREE.Color(cl.shade || palette.sky.cloudShade) },
        uWarm: { value: new THREE.Color(cl.warm || palette.sky.cloudWarm) }, uHaze: { value: new THREE.Color(palette.sky.horizon) },
        uSunDir: { value: sunDir }, uCam: { value: camera.position }, uOpacity: { value: 1 },
      },
      vertexShader: `
        varying vec3 vN; varying vec3 vW;
        void main(){
          vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vW = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: `
        uniform vec3 uLit, uShade, uWarm, uHaze, uSunDir, uCam; uniform float uOpacity;
        varying vec3 vN; varying vec3 vW;
        void main(){
          vec3 n = normalize(vN), v = normalize(uCam - vW);
          vec3 col = mix(uShade, uLit, smoothstep(-0.3, 0.5, dot(n, normalize(uSunDir))));
          col = mix(col, uWarm, smoothstep(0.1, -0.7, n.y) * 0.45);                  // warm bounce underneath
          col = mix(col, uHaze, smoothstep(2200.0, 6500.0, length(vW.xz - uCam.xz)) * 0.5);   // aerial perspective
          float a = smoothstep(0.02, 0.5, abs(dot(n, v)));                              // soft brushed edge
          a *= smoothstep(-80.0, 160.0, vW.y - uCam.y);                                 // only ever seen against the sky
          gl_FragColor = vec4(col, a * uOpacity * 0.95);
          #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.InstancedMesh(geo, cloudMat, N);
    const seed = (i) => { const s = Math.sin(i * 91.7 + 3.1) * 43758.5; return s - Math.floor(s); };
    const items = [];
    for (let i = 0; i < N; i++) items.push({ a: (i / N) * Math.PI * 2 + seed(i) * 0.4, r: 3000 + seed(i + 20) * 1700, y: 560 + seed(i + 40) * 300, s: 0.85 + seed(i + 60) * 0.85, rot: seed(i + 80) * 6.28, w: 0.0006 + seed(i + 90) * 0.0006 });
    const bb0 = data.meta?.bbox || [-760, -950, 760, 950], ox = (bb0[0] + bb0[2]) / 2, oy = (bb0[1] + bb0[3]) / 2;
    const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), qt = new THREE.Quaternion(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
    const place = (t) => {
      for (let i = 0; i < N; i++) {
        const c = items[i], a = c.a + t * c.w;                          // a slow drift round the horizon
        p.set(ox + Math.cos(a) * c.r, c.y + Math.sin(t * 0.15 + i) * 8, -(oy + Math.sin(a) * c.r * 1.1));
        qt.setFromAxisAngle(up, c.rot - a); sc.setScalar(c.s);
        mesh.setMatrixAt(i, m4.compose(p, qt, sc));
      }
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(0);
    mesh.frustumCulled = false; mesh.userData.shadow = false; mesh.name = 'clouds'; mesh.renderOrder = -900;
    scene.add(mesh);
    return { mesh, place, mat: cloudMat, base: 560 };
  })();

  // ---------------------------------------------------------------- post: ink + paper
  // One scene render into a target with a depth texture, then ONE full-screen pass:
  // ink lines from the depth Laplacian (silhouettes and creases), drifting cloud shadows,
  // selection glow from a small mask target, paper grain and a cream vignette.
  const post = usePost ? (() => {
    const depthTexture = new THREE.DepthTexture(2, 2); depthTexture.type = THREE.UnsignedIntType;
    const rt = new THREE.WebGLRenderTarget(2, 2, { samples: 4, depthTexture, type: THREE.UnsignedByteType, colorSpace: THREE.SRGBColorSpace });
    rt.texture.minFilter = rt.texture.magFilter = THREE.LinearFilter; rt.texture.generateMipmaps = false;
    const mask = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false });
    // the ink mask: one channel, and at half resolution on dense screens (pixel ratio 1.5 and up)
    const edgeRT = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false, format: THREE.RedFormat });
    edgeRT.texture.minFilter = edgeRT.texture.magFilter = THREE.LinearFilter; edgeRT.texture.generateMipmaps = false;
    const fsVert = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
    // paper grain (red: one speck per CSS pixel) and fibres (green: streaky value noise), made once
    // as a 128 px tile, so the final pass reads one texel instead of hashing noise per pixel
    const grain = (() => {
      const N = 128, px = new Uint8Array(N * N * 4);
      const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
      const noise = (x, y, cx, cy) => {               // value noise, periodic over cx by cy cells
        const ix = Math.floor(x), iy = Math.floor(y); let fx = x - ix, fy = y - iy;
        fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
        const x0 = ((ix % cx) + cx) % cx, y0 = ((iy % cy) + cy) % cy, x1 = (x0 + 1) % cx, y1 = (y0 + 1) % cy;
        const a = hash(x0, y0), b = hash(x1, y0), c = hash(x0, y1), d = hash(x1, y1);
        return (a + (b - a) * fx) + ((c + (d - c) * fx) - (a + (b - a) * fx)) * fy;
      };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const i = (y * N + x) * 4;
        px[i] = Math.round(hash(x + 0.31, y + 0.67) * 255);
        const fib = noise(x * 115 / N, y * 28 / N, 115, 28) * 0.6 + noise(x * 6 / N + 3.7, y * 6 / N + 1.3, 6, 6) * 0.4;
        px[i + 1] = Math.round(Math.min(1, Math.max(0, fib)) * 255); px[i + 2] = 0; px[i + 3] = 255;
      }
      const t = new THREE.DataTexture(px, N, N, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
      return t;
    })();
    // pass A: ink mask. Raw depth is linear across a plane in screen space, so its Laplacian
    // is zero on flat faces and jumps at silhouettes and creases.
    const edgeMat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, fog: false,
      uniforms: { tDepth: { value: depthTexture }, uTexel: { value: new THREE.Vector2() }, uCentre: { value: new THREE.Vector2() }, uNear: { value: 1 }, uFar: { value: CAM_FAR }, uInkFade: { value: 4000 }, uDist: { value: 1000 } },
      vertexShader: fsVert,
      fragmentShader: `
        varying vec2 vUv; uniform sampler2D tDepth; uniform vec2 uTexel, uCentre; uniform float uNear, uFar, uInkFade, uDist;
        float dep(vec2 o){ return texture2D(tDepth, vUv + uCentre + o).x; }
        void main(){
          float d = dep(vec2(0.0));
          float k = (uFar - uNear) / (uNear * uFar);
          float z = uNear * uFar / (uFar - d * (uFar - uNear));
          vec2 o = uTexel;
          float l1 = abs(dep(vec2(o.x, 0.0)) + dep(vec2(-o.x, 0.0)) - 2.0 * d) + abs(dep(vec2(0.0, o.y)) + dep(vec2(0.0, -o.y)) - 2.0 * d);
          float l2 = abs(dep(o) + dep(-o) - 2.0 * d) + abs(dep(vec2(o.x, -o.y)) + dep(vec2(-o.x, o.y)) - 2.0 * d);
          float rel = max(l1, l2 * 0.7) * k * z;
          float edge = smoothstep(0.0011, 0.0042, rel);
          edge *= 1.0 - smoothstep(uInkFade * 0.45, uInkFade, z);
          edge *= 1.0 - 0.72 * smoothstep(uDist * 1.0, uDist * 2.6, z);     // thin the ink on far-away detail
          gl_FragColor = vec4(edge, edge, edge, 1.0);
        }`,
    });
    const mat = new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, fog: false,
      uniforms: {
        tColor: { value: rt.texture }, tDepth: { value: depthTexture }, tMask: { value: mask.texture }, tEdge: { value: edgeRT.texture }, tGrain: { value: grain },
        uTexel: { value: new THREE.Vector2() }, uPx: { value: 1 }, uNear: { value: 1 }, uFar: { value: CAM_FAR },
        uTime: uniforms.uTime, uMaskOn: { value: 0 }, uInkFade: { value: 4000 }, uSoft: { value: 1 },
        uInkOn: { value: 1 }, uCloudOn: { value: 1 },
        uInvViewProj: { value: new THREE.Matrix4() },
        uInk: { value: new THREE.Color(palette.outlineSoft) }, uPaper: { value: new THREE.Color(palette.paper) },
        uGlow: { value: new THREE.Color(palette.highlight) }, uGlowHot: { value: new THREE.Color(palette.highlightHot) },
        uShade: { value: new THREE.Color(palette.light.shadowTint) },
      },
      vertexShader: fsVert,
      fragmentShader: `
        varying vec2 vUv;
        uniform sampler2D tColor, tDepth, tMask, tEdge, tGrain;
        uniform vec2 uTexel; uniform float uPx, uNear, uFar, uTime, uMaskOn, uInkFade, uSoft, uInkOn, uCloudOn;
        uniform mat4 uInvViewProj; uniform vec3 uInk, uPaper, uGlow, uGlowHot, uShade;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
        float dep(vec2 o){ return texture2D(tDepth, vUv + o).x; }
        void main(){
          vec3 col = texture2D(tColor, vUv).rgb;
          // --- world position, for cloud shadows drifting over the land (off on the low tier)
          if (uCloudOn > 0.5) {
            float d = dep(vec2(0.0));
            vec4 wp = uInvViewProj * vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); wp /= wp.w;
            float land = step(d, 0.99999) * (1.0 - smoothstep(120.0, 260.0, wp.y));
            land *= 1.0 - smoothstep(900.0, 2100.0, length(wp.xz));         // keep the paper outside clean
            vec2 cp = wp.xz * 0.0021 + uTime * vec2(0.016, 0.006);
            float cn = noise(cp) * 0.62 + noise(cp * 2.3 + 3.7) * 0.38;
            float cs = smoothstep(0.56, 0.72, cn);
            col = mix(col, col * mix(vec3(1.0), uShade, 0.40), cs * 0.20 * land);
            col *= 1.0 + 0.03 * land * smoothstep(0.50, 0.30, cn);         // sun patches between them
          }
          // --- ink: the mask from pass A, read with a small tent filter so lines are soft; one warm
          // brown at every distance, mixed in (a multiply went near-black on dark leaves); lighter on
          // foliage, whose many small lobes would crowd it with lines (no ink pass on the low tier)
          if (uInkOn > 0.5) {
            vec2 o = uTexel * (0.5 + 0.25 * uPx);
            float edge = (texture2D(tEdge, vUv + o).r + texture2D(tEdge, vUv - o).r + texture2D(tEdge, vUv + vec2(o.x, -o.y)).r + texture2D(tEdge, vUv + vec2(-o.x, o.y)).r) * 0.25;
            edge = smoothstep(0.0, 0.85, edge) * mix(0.78, 0.42, uSoft);
            float leaf = smoothstep(0.012, 0.06, col.g - max(col.r, col.b));
            col = mix(col, mix(uInk, col * 0.55, 0.3), edge * (1.0 - 0.45 * leaf));
          }
          // --- selection glow
          if (uMaskOn > 0.5) {
            float m = texture2D(tMask, vUv).r, near = 0.0, far = 0.0;
            vec2 r1 = uTexel * uPx * 3.2, r2 = uTexel * uPx * 9.0;
            for (int i = 0; i < 8; i++) {
              float a = float(i) * 0.7853982; vec2 dir = vec2(cos(a), sin(a));
              near = max(near, texture2D(tMask, vUv + dir * r1).r);
              far += texture2D(tMask, vUv + dir * r2).r;
            }
            far = clamp(far / 8.0 * 2.2, 0.0, 1.0);
            float pulse = 0.82 + 0.18 * sin(uTime * 3.0);
            col = mix(col, uGlow, (1.0 - m) * far * 0.80 * pulse);
            col = mix(col, uGlowHot, (1.0 - m) * near * 0.90);
            col = mix(col, col * 1.05 + uGlow * 0.10, m);
          }
          // --- paper: grain, soft fibres, cream vignette
          vec2 fc = gl_FragCoord.xy / max(1.0, uPx);
          vec2 gr = texture2D(tGrain, fc / 128.0).rg - 0.5;
          col *= 1.0 + gr.x * 0.030 + gr.y * 0.035;
          vec2 vv = (vUv - 0.5) * vec2(1.0, 1.0);
          float vig = smoothstep(0.44, 0.80, length(vv));
          col = mix(col, uPaper, vig * 0.27);
          gl_FragColor = linearToOutputTexel(vec4(col, 1.0));
        }`,
    });
    const tri = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    tri.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    tri.geometry.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
    tri.frustumCulled = false;
    const pscene = new THREE.Scene(); pscene.add(tri);
    const pcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // selection mask scene
    const mscene = new THREE.Scene();
    const mmat = new THREE.MeshBasicMaterial({ color: '#ffffff', depthTest: false, depthWrite: false, fog: false, side: THREE.DoubleSide });
    // the low tier's selection, drawn straight over the scene (no mask pass): the building's own
    // surfaces washed in the glow colour, pulsing a little
    const tint = new THREE.MeshBasicMaterial({ color: palette.highlight, transparent: true, opacity: 0.3, depthWrite: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    return { rt, mask, edgeRT, edgeMat, mat, tri, pscene, pcam, mscene, mmat, tint, black: new THREE.Color(0, 0, 0) };
  })() : null;

  // ---------------------------------------------------------------- low tier: no post pass
  // A world that opens on the low tier draws straight to the screen while it stays there (no
  // render target, no full-screen pass: the outline and cloud shade are off on low anyway); the
  // paper grain and vignette are a still CSS layer over the canvas instead, and a selection is a
  // glow-coloured wash over the building. (A world that opened higher keeps its post pass when it
  // steps down, so no shader has to be rebuilt mid-session.)
  const directOk = !!post && (isTier(opts.tier) ? opts.tier : q.get('q')) === 'low';
  let direct = false, paperEl = null;
  function paperLayer(on) {
    if (on && !paperEl) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'), img = g.createImageData(128, 128);
      let s = 1234567;
      const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = rnd(), dark = v < 0.5;
        img.data[i] = dark ? 61 : 255; img.data[i + 1] = dark ? 58 : 250; img.data[i + 2] = dark ? 53 : 240;
        img.data[i + 3] = Math.round(Math.abs(v - 0.5) * 2 * Math.abs(v - 0.5) * 2 * 17);
      }
      g.putImageData(img, 0, 0);
      paperEl = document.createElement('div');
      paperEl.className = 'paper-grain';
      paperEl.dataset.grain = c.toDataURL();
      tintGrain();
      renderer.domElement.after(paperEl);
    }
    if (paperEl) paperEl.hidden = !on;
  }

  // the grain's edge fade: paper by day, the night sky's colour after dark (daylight below)
  function tintGrain() {
    if (!paperEl) return;
    const p = new THREE.Color(palette.paper).lerp(new THREE.Color(KEYS_NIGHT_EDGE), dl.night || 0), rgb = `${Math.round(p.r * 255)},${Math.round(p.g * 255)},${Math.round(p.b * 255)}`;
    paperEl.style.cssText = `position:absolute;inset:0;pointer-events:none;opacity:${1 - 0.75 * (dl.night || 0)};` +
      `background:url(${paperEl.dataset.grain}) repeat,radial-gradient(ellipse farthest-corner at 50% 50%,rgba(${rgb},0) 62%,rgba(${rgb},0.042) 75%,rgba(${rgb},0.13) 87%,rgba(${rgb},0.22) 100%)`;
  }

  // ---------------------------------------------------------------- sizing and quality
  // pixel ratio: the tier's cap (and walk mode's ctx.maxPixelRatio); scaled down to the tier's
  // floor while frames are slow and back up when there is room (dynRes, auto tiers only)
  let pixelRatio = 1, lensShift = 0, dprNow = null, tierWhy = opts.why || (opts.tier ? 'chosen' : 'default');
  const dprCap = () => Math.min(window.devicePixelRatio || 1, TIERS[ctx.quality].dpr, ctx.maxPixelRatio || Infinity);
  function applyShift() {
    const { w, h } = size();
    if (lensShift > 0.002) camera.setViewOffset(w, h, 0, -Math.round(h * lensShift), w, h); else if (camera.view) camera.clearViewOffset();
  }
  function applySize() {
    const { w, h } = size();
    const cap = dprCap();
    pixelRatio = dprNow == null ? cap : clamp(dprNow, Math.min(TIERS[ctx.quality].dprMin, cap), cap);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 0.8 ? 38 : 32; camera.updateProjectionMatrix(); applyShift();
    if (post) {
      const W = Math.round(w * pixelRatio), H = Math.round(h * pixelRatio);
      // MSAA: the tier's, but none on phones below high and none on dense screens (pixel ratio
      // 1.75 and up: the ink lines already hide the steps there, and 4x buffers cost tens of MB)
      const samples = (phone && ctx.quality !== 'high') || pixelRatio >= 1.75 ? 0 : TIERS[ctx.quality].msaa;
      if (post.rt.samples !== samples) { post.rt.samples = samples; post.rt.dispose(); }
      post.rt.setSize(W, H);
      post.mask.setSize(Math.max(1, W >> 1), Math.max(1, H >> 1));
      const half = pixelRatio >= 1.5 ? 1 : 0;           // the ink mask at half resolution on dense screens
      post.edgeRT.setSize(Math.max(1, W >> half), Math.max(1, H >> half)); post.edgeMat.uniforms.uTexel.value.set(1 / W, 1 / H);
      post.edgeMat.uniforms.uCentre.value.set(half * 0.5 / W, half * 0.5 / H);   // on a depth texel's centre, not between two
      post.mat.uniforms.uTexel.value.set(1 / W, 1 / H); post.mat.uniforms.uPx.value = pixelRatio;
    }
  }
  // the tier: shadows (none / drawn once / following the view), ink pass, MSAA, sky and clouds,
  // pixel ratio. Modules read ctx.quality live or listen with world.on('tier').
  function setQuality(qual, why = 'chosen') {
    const t = capTier(isTier(qual) ? qual : 'high', detailCaps.max), T = TIERS[t], changed = t !== ctx.quality;
    ctx.quality = t; tierWhy = why;
    const mapSize = Math.min(T.shadowMap, renderer.capabilities.maxTextureSize || 4096);
    if (sun.shadow.mapSize.x !== mapSize) { sun.shadow.mapSize.set(mapSize, mapSize); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    sun.castShadow = T.shadows !== 'none';                // programs without shadow code on the low tier
    if (post) { post.mat.uniforms.uInkOn.value = T.outline ? 1 : 0; post.mat.uniforms.uCloudOn.value = T.cloudShade && !phone ? 1 : 0; }
    direct = directOk && t === 'low'; paperLayer(direct);
    sky.material.uniforms.uDetail.value = t === 'low' ? 0 : 1;
    dprNow = null; shadowKey = ''; pace.touch();
    applySize();
    if (changed) for (const fn of listeners.tier) { try { fn(t, why); } catch (err) { console.error(err); } }
  }

  // ---------------------------------------------------------------- camera: views, flights
  const bbox = data.meta?.bbox || [-760, -950, 760, 950];
  const st = { x: 0, y: 0, dist: 2400, az: 0.3, pol: 0.9 };       // current view (x, y in data coords)
  const v3 = new THREE.Vector3();
  const fitPts = (data.boundary || []).flat();            // fit the real outline, not its bounding box
  if (!fitPts.length) fitPts.push([bbox[0], bbox[1]], [bbox[2], bbox[1]], [bbox[2], bbox[3]], [bbox[0], bbox[3]]);
  function applyView(s) {
    controls.target.set(s.x, 0, -s.y);
    const sp = Math.sin(s.pol), cp = Math.cos(s.pol);
    camera.position.set(s.x + s.dist * sp * Math.sin(s.az), s.dist * cp, -s.y + s.dist * sp * Math.cos(s.az));
    camera.lookAt(controls.target);
  }
  function readView() {
    v3.copy(camera.position).sub(controls.target);
    st.x = controls.target.x; st.y = -controls.target.z; st.dist = v3.length();
    st.pol = Math.acos(clamp(v3.y / st.dist, -1, 1)); st.az = Math.atan2(v3.x, v3.z);
    return st;
  }
  // smallest distance at which the whole campus bbox sits inside the frame
  function fitDist(x, y, az, pol, margin = 0.9) {
    const cam = camera.clone(); if (cam.view) cam.clearViewOffset(); let lo = 300, hi = 9000;
    const corners = fitPts;
    for (let i = 0; i < 18; i++) {
      const d = (lo + hi) / 2, sp = Math.sin(pol), cp = Math.cos(pol);
      cam.position.set(x + d * sp * Math.sin(az), d * cp, -y + d * sp * Math.cos(az));
      cam.up.set(0, 1, 0); if (pol < 0.01) cam.up.set(-Math.sin(az), 0, -Math.cos(az));
      cam.lookAt(x, 0, -y); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      let ok = true;
      for (const [cx, cy] of corners) { v3.set(cx, 0, -cy).project(cam); if (Math.abs(v3.x) > margin || Math.abs(v3.y) > margin) ok = false; }
      if (ok) hi = d; else lo = d;
    }
    return hi;
  }
  // the hero building (config.json `hero`) and how the pack frames it (style.json `camera`, PACKS.md)
  const mainB = pack.config?.hero ? data.buildings?.find(b => b.id === pack.config.hero) : null;
  const camStyle = pack.style?.camera || {};
  const cx0 = (bbox[0] + bbox[2]) / 2, cy0 = (bbox[1] + bbox[3]) / 2;
  function preset(name) {
    const portrait = camera.aspect < 0.8;
    if (name === 'top') { const s = { x: cx0, y: cy0, az: 0, pol: 0.02 }; s.dist = fitDist(s.x, s.y, s.az, s.pol, 0.92); return s; }
    // the hero from its front (the pack says which way that is; else from the south-east)
    if (name === 'main' && mainB) {
      const h = camStyle.hero || {}, d = h.dist ?? 230;
      return { x: mainB.centroid[0], y: mainB.centroid[1] + (h.dy ?? 0), az: h.az ?? 0.5, pol: h.pol ?? 1.1, dist: portrait ? h.distPortrait ?? d * 1.65 : d };
    }
    // whole campus: 3/4 view from the south-south-east (also the opening shot of a pack that frames none)
    const ov = portrait ? camStyle.overviewPortrait || camStyle.overview : camStyle.overview;
    if (name === 'campus' || !mainB || !ov) {
      const s = { x: cx0 + 20, y: cy0 - (portrait ? 60 : 90), az: portrait ? 0.14 : 0.22, pol: portrait ? 0.62 : 0.95 };
      s.dist = fitDist(s.x, s.y, s.az, s.pol, portrait ? 0.99 : 0.95);
      return s;
    }
    // overview (the opening shot): the pack's poster frame, set off from the hero building
    // ({ dx, dy, az, pol, dist }; a second one for tall phone screens)
    const [mx, my] = mainB.centroid;
    return { x: mx + (ov.dx || 0), y: my + (ov.dy || 0), az: ov.az ?? 0, pol: ov.pol ?? 1.1, dist: ov.dist ?? 1000 };
  }
  let tween = null;
  function flyTo(x, y, o = {}) {
    readView();
    const goal = { x, y, dist: o.dist ?? 400, az: o.azimuth ?? st.az, pol: o.polar ?? Math.min(Math.max(st.pol, 0.75), 1.1) };
    if (o.polar == null && st.pol < 0.2 && !started) goal.pol = 0.95;
    goal.dist = clamp(goal.dist, controls.minDistance, controls.maxDistance);
    const instant = o.immediate || !started || ((headless && q.get('anim') !== '1'));
    if (instant) { tween = null; Object.assign(st, goal); applyView(st); controls.update(); pace.touch(); return; }
    let daz = goal.az - st.az; daz = Math.atan2(Math.sin(daz), Math.cos(daz));
    const travel = Math.hypot(goal.x - st.x, goal.y - st.y);
    const dur = o.duration ?? clamp(0.9 + travel / 1400 + Math.abs(Math.log(goal.dist / st.dist)) * 0.25, 0.9, 2.2);
    tween = { from: { ...st }, to: goal, daz, t: 0, dur, lift: Math.max(0, travel * 0.55 - Math.max(st.dist, goal.dist) * 0.5) };
  }
  function stepTween(dt) {
    if (!tween) return;
    tween.t = Math.min(1, tween.t + dt / tween.dur);
    const e = ease(tween.t), a = tween.from, b = tween.to;
    st.x = a.x + (b.x - a.x) * e; st.y = a.y + (b.y - a.y) * e;
    st.az = a.az + tween.daz * e; st.pol = a.pol + (b.pol - a.pol) * e;
    st.dist = Math.exp(Math.log(a.dist) + (Math.log(b.dist) - Math.log(a.dist)) * e) + Math.sin(Math.PI * e) * tween.lift;   // small arc on long hops
    applyView(st);
    if (tween.t >= 1) tween = null;
  }
  controls.addEventListener('start', () => { tween = null; });

  // ---------------------------------------------------------------- picking and highlight
  let pickList = [], idIndex = null, sceneDirty = true;
  function ownerId(obj, instanceId) {
    for (let o = obj; o; o = o.parent) {
      if (o.userData.buildingIds && instanceId != null && o.userData.buildingIds[instanceId] != null) return o.userData.buildingIds[instanceId];
      if (o.userData.buildingId) return o.userData.buildingId;
    }
    return null;
  }
  function reindex() {
    sceneDirty = false; pickList = []; idIndex = new Map();
    const push = (id, mesh, instanceId) => { if (!idIndex.has(id)) idIndex.set(id, []); idIndex.get(id).push({ mesh, instanceId }); };
    scene.traverse((o) => {
      if (!o.isMesh) return;
      if (o.isInstancedMesh && o.userData.buildingIds) {
        pickList.push(o);
        for (let i = 0; i < o.count; i++) { const id = o.userData.buildingIds[i]; if (id != null) push(id, o, i); }
        return;
      }
      const id = ownerId(o, null);
      if (id) { pickList.push(o); push(id, o, null); }
    });
  }
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(clientX, clientY) {
    if (sceneDirty) reindex();
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickList, false)[0];
    return hit ? ownerId(hit.object, hit.instanceId) : null;
  }
  let down = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
  el.addEventListener('pointerup', (e) => {
    if (!down || down.id !== e.pointerId) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved > 7 || dt > 600) return;
    const id = pick(e.clientX, e.clientY);
    listeners.select.forEach(f => f(id, { x: e.clientX, y: e.clientY }));
  });
  let hoverQueued = false;
  el.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.buttons || hoverQueued) return;
    hoverQueued = true; const x = e.clientX, y = e.clientY;
    requestAnimationFrame(() => { hoverQueued = false; el.style.cursor = pick(x, y) ? 'pointer' : 'grab'; });
  });

  let highlightIds = [], highlightDirty = false;    // one building, or a whole category from the map key
  const fallbackGeo = new Map(), byIdB = new Map((data.buildings || []).map((b) => [b.id, b]));
  function rebuildHighlight() {
    highlightDirty = false;
    if (!post) return;
    post.mscene.clear();
    post.mat.uniforms.uMaskOn.value = 0;
    if (!highlightIds.length) return;
    if (sceneDirty) reindex();
    const m4 = new THREE.Matrix4();
    let any = false;
    for (const id of highlightIds) {
      const items = idIndex.get(id) || [];
      for (const { mesh, instanceId } of items) {
        const p = new THREE.Mesh(mesh.geometry, post.mmat);
        mesh.updateWorldMatrix(true, false);
        p.matrixAutoUpdate = false; p.matrix.copy(mesh.matrixWorld);
        if (instanceId != null) { mesh.getMatrixAt(instanceId, m4); p.matrix.multiply(m4); }
        p.matrixWorld.copy(p.matrix); p.frustumCulled = false;
        post.mscene.add(p); any = true;
      }
      if (!items.length) {                               // not in the scene (merged, or a stub): glow the OSM footprint
        const b = byIdB.get(id);
        if (!b) continue;
        if (!fallbackGeo.has(b.id)) {
          const g = new THREE.ExtrudeGeometry(ctx.shape(b.footprint, b.holes || []), { depth: Math.max(3, b.height || 6), bevelEnabled: false });
          g.rotateX(-Math.PI / 2); fallbackGeo.set(b.id, g);
        }
        const p = new THREE.Mesh(fallbackGeo.get(b.id), post.mmat); p.frustumCulled = false; post.mscene.add(p); any = true;
      }
    }
    if (!any) return;
    post.mat.uniforms.uMaskOn.value = 1;
  }

  // ---------------------------------------------------------------- time of day
  // The sun over the campus at the moment shown (now, or a time the viewer picked): its
  // direction, the sky's colours, the light, lit windows and street lamps after dark (daylight.js).
  // By day the light's height is kept between 8 and 50 degrees so the painted facades still read
  // under a noon sun; after dusk a cool moonlight comes from the other side.
  const origin = data.meta?.origin || { lat: 0, lon: 0 };
  const RADS = Math.PI / 180;
  let timeFixed = null, timeAt = 0, lampGlow = null, bldU = null;
  function lampGlowFrom(plan) {
    const pts = [];
    for (const l of plan.lamps || []) pts.push(l.x, l.y, 3.3);
    for (const g of plan.gates || []) for (const pr of g.piers || []) if (pr.kind === 'main') pts.push(pr.x, pr.y, 2.9);
    const n = pts.length / 3;
    if (!n) return null;
    const quad = new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3);
    const at = new THREE.InstancedBufferAttribute(new Float32Array(pts), 3);
    const mk = (vert, frag) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', quad); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iAt', at); g.instanceCount = n;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
        uniforms: { uGlow: { value: 0 }, uCol: { value: new THREE.Color('#ffc977') } },
        vertexShader: `attribute vec3 iAt; varying vec2 vUv; ${vert}`, fragmentShader: `uniform float uGlow; uniform vec3 uCol; varying vec2 vUv; ${frag}`,
        transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
      }));
      m.frustumCulled = false; m.userData.shadow = false; m.matrixAutoUpdate = false; m.visible = false;
      return m;
    };
    // a warm pool of light on the ground under each lamp, and the lamp's own soft halo
    const pool = mk(`void main(){ vUv = position.xy; gl_Position = projectionMatrix * viewMatrix * vec4(iAt.x + position.x * 15.0, 0.9, -iAt.y + position.y * 15.0, 1.0); }`,
      `void main(){ float r = length(vUv); float a = pow(1.0 - smoothstep(0.0, 1.0, r), 2.0); gl_FragColor = vec4(uCol * a * 0.85 * uGlow, 1.0);
        #include <colorspace_fragment>
      }`);
    pool.renderOrder = -60;
    const halo = mk(`void main(){ vUv = position.xy; vec4 c = viewMatrix * vec4(iAt.x, iAt.z, -iAt.y, 1.0); c.xy += position.xy * 3.2; gl_Position = projectionMatrix * c; }`,
      `void main(){ float r = length(vUv); float a = pow(1.0 - smoothstep(0.0, 1.0, r), 3.0); gl_FragColor = vec4(mix(uCol, vec3(1.0, 0.97, 0.88), a) * a * uGlow, 1.0);
        #include <colorspace_fragment>
      }`);
    halo.renderOrder = 50;
    const grp = new THREE.Group(); grp.name = 'lamp-glow'; grp.add(pool, halo);
    grp.userData.set = (v) => { for (const m of [pool, halo]) { m.material.uniforms.uGlow.value = v; m.visible = v > 0.01; } };
    return grp;
  }
  // street light: every road a soft ribbon after dark, campus roads in warm lamp white, the city's
  // in a cool LED blue (sodium orange went pink on the night ground). Max blending lifts a dark
  // road up to the light's colour and never past it, so overlaps at the joints don't show. One draw; built the first time it gets dark.
  let streetGlow = null;
  function streetGlowFrom() {
    const pos = [], att = [];
    const CAMPUS = { service: [4, 0.34], residential: [4, 0.36], unclassified: [4, 0.36], tertiary: [5, 0.38], living_street: [3, 0.3], track: [2, 0.16], footway: [1.5, 0.2], path: [1.5, 0.16], pedestrian: [3, 0.24], cycleway: [1.5, 0.16] };
    const CITY = { trunk: [8, 0.36], primary: [8, 0.36], secondary: [7, 0.32], tertiary: [6, 0.28], residential: [3, 0.15] };
    const add = (line, w, k, warm) => {
      for (let i = 1; i < line.length; i++) {
        const [x0, y0] = line[i - 1], [x1, y1] = line[i];
        const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy); if (L < 0.5) continue;
        const nx = -dy / L * w / 2, ny = dx / L * w / 2, ex = dx / L * w * 0.3, ey = dy / L * w * 0.3;
        const p = [[x0 - ex + nx, y0 - ey + ny, 1], [x0 - ex - nx, y0 - ey - ny, -1], [x1 + ex - nx, y1 + ey - ny, -1], [x1 + ex + nx, y1 + ey + ny, 1]];
        for (const j of [0, 1, 2, 0, 2, 3]) { pos.push(p[j][0], 1.0, -p[j][1]); att.push(p[j][2], k, warm); }
      }
    };
    for (const r of data.roads || []) { const s = CAMPUS[r.kind]; if (s && r.line?.length > 1) add(r.line, (r.width || 4) + s[0], s[1], 0); }
    for (const r of data.context?.roads || []) { const s = CITY[String(r.kind).replace(/_link$/, '')]; if (s && r.line?.length > 1) add(r.line, (r.width || 6) + s[0], s[1], 1); }
    if (!pos.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(att), 3));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { uGlow: { value: 0 }, uLamp: { value: new THREE.Color('#ffd9a0') }, uSodium: { value: new THREE.Color('#8fb0e6') } },
      vertexShader: `attribute vec3 aGlow; varying vec3 vG; void main() { vG = aGlow; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform float uGlow; uniform vec3 uLamp, uSodium; varying vec3 vG;
        void main() { float a = 1.0 - smoothstep(0.35, 1.0, abs(vG.x)); gl_FragColor = vec4(mix(uLamp, uSodium, vG.z) * vG.y * a * uGlow, 1.0);
          #include <colorspace_fragment>
        }`,
      transparent: true, depthWrite: false, fog: false,
      blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    }));
    m.name = 'street-glow'; m.frustumCulled = false; m.matrixAutoUpdate = false; m.userData.shadow = false; m.renderOrder = -55;
    return m;
  }
  function setStreetGlow(v) {
    if (v > 0.01 && !streetGlow) { streetGlow = streetGlowFrom(); if (streetGlow) scene.add(streetGlow); }
    if (streetGlow) { streetGlow.material.uniforms.uGlow.value = v; streetGlow.visible = v > 0.01; }
  }
  function applyTime(date) {
    const { alt, az } = sunAt(date, origin.lat, origin.lon);
    const L = lookAt(alt, palette);
    // the light: the sun by day (height kept readable), the moon (the other side, 35 degrees up) at night
    const moon = alt < -6 * RADS;
    const la = moon ? 35 * RADS : clamp(alt, 8 * RADS, 50 * RADS), aa = moon ? az + Math.PI : az;
    sunDir.set(Math.sin(aa) * Math.cos(la), Math.sin(la), -Math.cos(aa) * Math.cos(la)).normalize();
    sun.color.set(L.light.sun); sun.intensity = L.light.sunI; sun.shadow.intensity = L.light.shadow;
    hemi.color.set(L.light.skyFill); hemi.groundColor.set(L.light.groundFill); hemi.intensity = L.light.hemiI;
    const su = sky.material.uniforms;
    su.uTop.value.set(L.sky.top); su.uMid.value.set(L.sky.mid); su.uHor.value.set(L.sky.horizon); su.uSun.value.set(L.sky.sun);
    su.uCloud.value.set(L.sky.cloud); su.uCloudShade.value.set(L.sky.cloudShade); su.uCloudWarm.value.set(L.sky.cloudWarm); su.uNight.value = L.night;
    su.uFar.value.set(LR.sky?.far || palette.sky.mid).lerp(new THREE.Color(L.sky.mid), 1 - Math.min(1, Math.max(0, (alt / RADS - 4) / 12)));
    const cu = clouds.mat.uniforms, clr = LR.cloud || {};
    const dayish = Math.min(1, Math.max(0, (alt / RADS - 4) / 12));
    cu.uLit.value.set(L.sky.cloud).lerp(new THREE.Color(clr.lit || palette.sky.cloud), dayish);
    cu.uShade.value.set(L.sky.cloudShade).lerp(new THREE.Color(clr.shade || palette.sky.cloudShade), dayish);
    cu.uWarm.value.set(L.sky.cloudWarm).lerp(new THREE.Color(clr.warm || palette.sky.cloudWarm), dayish);
    cu.uHaze.value.set(L.sky.horizon);
    scene.fog.color.set(L.sky.horizon);
    scene.background.set(palette.paper).lerp(new THREE.Color(L.sky.horizon), 1 - dayish);
    if (post) {
      post.mat.uniforms.uPaper.value.set(palette.paper).lerp(new THREE.Color(KEYS_NIGHT_EDGE), L.night);
      post.mat.uniforms.uInk.value.set(palette.outlineSoft).lerp(new THREE.Color(NIGHT_INK), Math.max(L.night, L.glow * 0.6));
    }
    dl.night = L.night; dl.glow = L.glow; dl.lit = L.lit; dl.alt = alt; tintGrain();
    for (const fn of listeners.time || []) { try { fn({ night: L.night, glow: L.glow, alt }); } catch (err) { console.error(err); } }
    // lit windows (the buildings' shader) and the lamps
    if (!bldU) scene.traverse((o) => { if (!bldU && o.userData?.uniforms?.uLit) bldU = o.userData.uniforms; });
    if (bldU) bldU.uLit.value = L.lit;
    lampGlow?.userData.set(L.glow);
    setStreetGlow(L.glow);
    shadowKey = ''; pace.touch();
  }
  // setTime(date | null): show that moment; null follows the clock (checked once a minute)
  function setTime(date) {
    timeFixed = date instanceof Date && !isNaN(date) ? date : null;
    timeAt = performance.now();
    applyTime(timeFixed || new Date());
  }
  function tickTime(now) {
    if (timeFixed || now - timeAt < 60000) return;
    timeAt = now; applyTime(new Date());
  }

  // ---------------------------------------------------------------- shadows
  // medium: one box over the whole campus, drawn once (and again only when something is added);
  // high: the same campus box (a bigger map) while the camera is further than ~400 m, so panning
  // never redraws it, and close in a box following the view, 1.25 times its reach so it can lag
  // a little: redrawn when the target has moved 64 texels or the zoom stepped, at most four
  // times a second; low: no shadow map at all (the ground's contact shade stays)
  let shadowKey = '', shadowAt = 0, shadowNear = false;
  const campusHalf = Math.max(bbox[2] - bbox[0], bbox[3] - bbox[1]) / 2 + 120;
  function fitShadow(now) {
    const mode = TIERS[ctx.quality].shadows;
    if (mode === 'none') return;
    const dist = camera.position.distanceTo(controls.target);
    shadowNear = mode === 'follow' && dist < (shadowNear ? 450 : 380);
    // half-size in steps (so zooming does not re-render the map every frame)
    const half = !shadowNear ? campusHalf : clamp(Math.pow(1.3, Math.ceil(Math.log(dist * 0.78) / Math.log(1.3))), 170, 1500);
    const texel = (half * 2) / sun.shadow.mapSize.x, snap = texel * (ctx.shadowSnap || 64);
    const tx = !shadowNear ? cx0 : Math.round(controls.target.x / snap) * snap, tz = !shadowNear ? -cy0 : Math.round(controls.target.z / snap) * snap;
    const key = `${half}|${tx}|${tz}`;
    if (key === shadowKey) return;
    if (shadowNear && shadowKey && now - shadowAt < 250) return;     // following: at most 4 redraws a second
    shadowKey = key; shadowAt = now;
    const c = sun.shadow.camera;
    c.left = -half; c.right = half; c.top = half; c.bottom = -half; c.near = 100; c.far = 5200; c.updateProjectionMatrix();
    sun.target.position.set(tx, 0, tz); sun.position.set(tx, 0, tz).addScaledVector(sunDir, 2600);
    sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
    sun.shadow.normalBias = clamp(texel * 0.9, 0.15, 1.4);
    renderer.shadowMap.needsUpdate = true;
  }

  // ---------------------------------------------------------------- frame
  const timer = new THREE.Timer(); timer.connect(document);
  const lim = { x0: bbox[0] - 250, x1: bbox[2] + 250, z0: -bbox[3] - 250, z1: -bbox[1] + 250 };
  const vp = new THREE.Matrix4();
  let started = false;
  // frame times (ms between frames, and the CPU time of frame()) for stats(), the probe and dynRes
  const RING = 120, ring = new Float32Array(RING), cpuRing = new Float32Array(RING);
  let ringN = 0, ringI = 0, cpuN = 0, cpuI = 0, lastCalls = 0, lastTris = 0, lastShadowCalls = 0;
  // auto tiers: after the start has settled, ~2 s of frames; slow (median under ~28 fps) steps
  // down a tier and probes again. Then the pixel ratio follows the frame time (dynRes).
  const tuning = !!opts.auto && (!headless || q.get('probe') === '1');
  let autoOn = tuning;                                      // off while a tier is chosen (setAuto)
  const probe = { on: tuning, t0: 0, n: 0, buf: new Float32Array(300), done: !tuning, med: 0, after: 0 };
  const dyn = { ema: 16.7, next: 0 };
  function tune(now, ms) {
    if (!autoOn || document.hidden) return;
    if (!probe.done) {
      if (!probe.t0) { probe.t0 = Math.max(now + 1200, probe.after); probe.n = 0; return; }
      if (now < probe.t0) return;
      // every frame counts, a slow one as 500 ms: one hitch (a shader compile) does not move the
      // median, and a device whose frames all take longer than that still steps down
      if (probe.n < probe.buf.length) probe.buf[probe.n++] = Math.min(ms, 500);
      if (now - probe.t0 < 2000) return;
      const a = probe.buf.subarray(0, probe.n).sort();
      probe.med = a[a.length >> 1];
      if (probe.med > 36 && ctx.quality !== 'low') { setQuality(ctx.quality === 'high' ? 'medium' : 'low', 'probe'); probe.t0 = 0; probe.stepped = true; return; }
      probe.done = true; dyn.next = now + 1500;
      // kept for this device's next visit: where it settled, or (frames quick) back to its own tier
      if (probe.stepped) saveSettledTier(ctx.quality); else if (probe.med < 12) saveSettledTier(null);
      return;
    }
    if (ms > 500) return;
    dyn.ema += (Math.min(ms, 100) - dyn.ema) * 0.05;
    if (now < dyn.next) return;
    const T = TIERS[ctx.quality], cap = dprCap();
    if (dyn.ema > 40 && pixelRatio > Math.min(T.dprMin, cap) + 0.01) { dprNow = Math.max(T.dprMin, pixelRatio - 0.125); applySize(); dyn.next = now + 1500; }
    else if (dyn.ema < 21 && pixelRatio < cap - 0.01) { dprNow = Math.min(cap, pixelRatio + 0.125); applySize(); dyn.next = now + 4000; }
  }
  // Frame pacing: at most 60 frames a second (a 120 Hz screen would draw twice as many for
  // nothing), and fewer while nothing moves: 30 a second once the view has been still for a
  // second (medium, high), 10 a second soon after it stops on low (the trees' sway, the water and
  // the flags go on, just in steps). Input, flights and a selection wake it at once (ctx.wake for
  // modules that change what is drawn). Frames that waited for this are left out of the frame
  // times (stats, the tier probe, dynRes), and nothing waits while the probe is timing frames.
  const GAP = 1000 / 60 - 3;
  const pace = { last: -1e9, moved: 0, waited: false, n: 0, x: NaN, y: 0, z: 0, tx: 0, tz: 0, touch() { pace.moved = performance.now(); } };
  ctx.wake = pace.touch;
  const wakeOpts = { capture: true, passive: true };
  for (const ev of ['pointerdown', 'wheel', 'keydown']) addEventListener(ev, pace.touch, wakeOpts);
  addEventListener('pointermove', (e) => { if (e.buttons) pace.touch(); }, wakeOpts);
  function due(time) {
    const low = ctx.quality === 'low';
    const idle = probe.done && time - pace.moved > (low ? 300 : 1000);
    const gap = idle ? (low ? 100 : 1000 / 30) - 3 : GAP;
    if (time - pace.last >= gap) { pace.last = time; pace.n++; return true; }
    if (time - pace.last >= GAP) pace.waited = true;           // held back for being idle, not by the cap
    return false;
  }
  function frame(time) {
    const c0 = performance.now();
    renderer.info.reset();
    timer.update(time);
    const raw = timer.getDelta(), dt = Math.max(0, Math.min(raw, 0.1)), t = timer.getElapsed();   // never backwards (headless Chrome once gave -2.5 s)
    uniforms.uTime.value = t;
    for (let i = 0; i < frameFns.length; i++) frameFns[i](dt, t);
    stepTween(dt);
    controls.update();
    // keep the campus in reach
    const tg = controls.target, ox = clamp(tg.x, lim.x0, lim.x1) - tg.x, oz = clamp(tg.z, lim.z0, lim.z1) - tg.z;
    if (ox || oz || tg.y) { camera.position.x += ox; camera.position.z += oz; tg.x += ox; tg.z += oz; tg.y = 0; }
    const dist = camera.position.distanceTo(tg);
    // depth precision: push the near plane out when high above the ground
    const near = clamp((camera.position.y - 60) * 0.35, 2, 400);
    if (Math.abs(near - camera.near) > camera.near * 0.08) { camera.near = near; camera.updateProjectionMatrix(); }
    scene.fog.near = dist * 1.15 + 900; scene.fog.far = dist * 2.2 + 5200;
    sky.position.copy(camera.position);
    // clouds belong to the sky: they fade out when the camera looks down at the map
    const polNow = Math.acos(clamp((camera.position.y - tg.y) / Math.max(1, dist), -1, 1));
    const ls = clamp((polNow - 1.05) / 0.27, 0, 1), lsK = 0.18 * ls * ls * (3 - 2 * ls);
    if (Math.abs(lsK - lensShift) > 0.001) { lensShift = lsK; applyShift(); }
    // (the low tier keeps only the sky's still painted clouds: no banks, no extra transparent pass)
    const T = TIERS[ctx.quality];
    const cOp = clamp((polNow - 1.04) / 0.2, 0, 1) * clamp((900 - camera.position.y) / 400, 0, 1);
    clouds.mat.uniforms.uOpacity.value = cOp * cOp * (3 - 2 * cOp); clouds.mesh.visible = cOp > 0.01 && T.clouds === 'drift';
    if (clouds.mesh.visible) clouds.place(t);
    tickTime(c0);
    fitShadow(c0);
    const hl = highlightDirty || (highlightIds.length && sceneDirty);
    if (hl) rebuildHighlight();
    // anything moving keeps the full frame rate (see the pacing above)
    const cp = camera.position;
    const still = cp.x === pace.x && cp.y === pace.y && cp.z === pace.z && tg.x === pace.tx && tg.z === pace.tz && !tween && !hl && !renderer.shadowMap.needsUpdate;
    pace.x = cp.x; pace.y = cp.y; pace.z = cp.z; pace.tx = tg.x; pace.tz = tg.z;
    if (!still) pace.moved = c0;
    render(dist);
    // (the CPU time counts for every frame drawn, a frame held back by the idle pacing too: it
    // costs the same; only the time between frames leaves those out)
    if (raw > 0 && raw < 1) { cpuRing[cpuI] = performance.now() - c0; cpuI = (cpuI + 1) % RING; cpuN = Math.min(RING, cpuN + 1); }
    const ms = raw * 1000, counted = !pace.waited;
    pace.waited = false;
    if (!counted) return;
    if (raw > 0 && raw < 1) { ring[ringI] = ms; ringI = (ringI + 1) % RING; ringN = Math.min(RING, ringN + 1); }
    tune(c0, ms);
  }
  function render(dist) {
    const shadowPass = renderer.shadowMap.needsUpdate && sun.castShadow;
    if (post && !direct) {
      const u = post.mat.uniforms;
      camera.updateMatrixWorld();
      vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); u.uInvViewProj.value.copy(vp).invert();
      const eu = post.edgeMat.uniforms;
      eu.uNear.value = u.uNear.value = camera.near; eu.uFar.value = u.uFar.value = camera.far; eu.uInkFade.value = dist * 2.4 + 2600; eu.uDist.value = dist;
      u.uSoft.value = clamp((dist - 500) / 1800, 0, 1);              // lighter ink when the whole campus is in view
      if (u.uMaskOn.value > 0.5) {
        renderer.setRenderTarget(post.mask); renderer.setClearColor(post.black, 1); renderer.clear();
        renderer.render(post.mscene, camera);
      }
      renderer.setRenderTarget(post.rt); renderer.render(scene, camera);
      if (u.uInkOn.value > 0.5) { post.tri.material = post.edgeMat; renderer.setRenderTarget(post.edgeRT); renderer.render(post.pscene, post.pcam); }
      post.tri.material = post.mat; renderer.setRenderTarget(null); renderer.render(post.pscene, post.pcam);
    } else {
      renderer.render(scene, camera);
      // drawn straight (low): a selected building gets a wash of the glow colour over its faces
      if (direct && post.mat.uniforms.uMaskOn.value > 0.5) {
        renderer.autoClear = false; post.mscene.overrideMaterial = post.tint;
        renderer.render(post.mscene, camera);
        post.mscene.overrideMaterial = null; renderer.autoClear = true;
      }
    }
    // what a frame costs: the last one drawn without a shadow-map pass (and the last with one)
    const r = renderer.info.render;
    if (shadowPass) lastShadowCalls = r.calls; else { lastCalls = r.calls; lastTris = r.triangles; }
  }

  // Build the shaders a part needs without drawing it, where the browser compiles in the
  // background (KHR_parallel_shader_compile): the page keeps answering while they compile and the
  // first frame that shows the part does not stall. Only what is shown (hidden parts, like the
  // walk-mode furniture, compile when they first show); never waits more than a few seconds.
  // Without the extension a compile blocks just as the first draw would, so the draw does it.
  const parallel = renderer.extensions.has('KHR_parallel_shader_compile');
  function precompile(obj) {
    if (!parallel) return Promise.resolve();
    const jobs = [], cut = [];
    try {
      obj.traverseVisible((o) => { for (let i = o.children.length - 1; i >= 0; i--) if (!o.children[i].visible) cut.push(o, i, o.children.splice(i, 1)[0]); });
      renderer.setRenderTarget(post && !direct ? post.rt : null);       // programs depend on where they draw
      jobs.push(renderer.compileAsync(obj, camera, scene));
      if (obj === scene && post && !direct) {                           // and the post pass's two
        const one = (m) => new THREE.Scene().add(new THREE.Mesh(post.tri.geometry, m));
        renderer.setRenderTarget(post.edgeRT); jobs.push(renderer.compileAsync(one(post.edgeMat), post.pcam));
        renderer.setRenderTarget(null); jobs.push(renderer.compileAsync(one(post.mat), post.pcam));
      }
    } catch (err) { console.warn('precompile:', err); }
    finally {
      for (let k = cut.length - 3; k >= 0; k -= 3) cut[k].children.splice(cut[k + 1], 0, cut[k + 2]);   // the hidden parts back, in order
      renderer.setRenderTarget(null);
    }
    return Promise.race([Promise.all(jobs), new Promise((r) => setTimeout(r, 5000))]).catch(() => {});
  }
  function castFlags(o) {
    o.traverse((m) => {
      if (!m.isMesh || m.userData.shadow === false) return;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      const solid = mats.every(x => x && !x.transparent && !x.isMeshBasicMaterial && !x.isShaderMaterial);
      m.receiveShadow = !mats.some(x => x && x.isMeshBasicMaterial);
      m.castShadow = m.userData.shadow !== 'receive' && solid;
    });
  }

  setTime(opts.time ?? null);
  let loop = null, active = true;
  const world = {
    scene, camera, renderer, controls, ctx,
    add: (o) => {
      castFlags(o);
      if (o.userData?.plan && !lampGlow) { lampGlow = lampGlowFrom(o.userData.plan); if (lampGlow) { scene.add(lampGlow); lampGlow.userData.set(dl.glow || 0); } }
      if (o.userData?.uniforms?.uLit) { bldU = o.userData.uniforms; bldU.uLit.value = dl.lit || 0; }
      scene.add(o); sceneDirty = true; shadowKey = ''; pace.touch();
      return o;
    },
    // addAsync(o): add() once o's shaders are built (for parts added after the first frame)
    addAsync: (o) => { castFlags(o); return precompile(o).then(() => world.add(o)); },
    on: (ev, fn) => { (listeners[ev] ||= []).push(fn); if (ev === 'time') fn({ night: dl.night || 0, glow: dl.glow || 0, alt: dl.alt || 0 }); },
    onFrame: (fn) => frameFns.push(fn),
    flyTo,
    preset: (name, o = {}) => { const s = preset(name); flyTo(s.x, s.y, { dist: s.dist, azimuth: s.az, polar: s.pol, ...o }); },
    highlight: (id) => { highlightIds = Array.isArray(id) ? id.filter(Boolean) : id ? [id] : []; highlightDirty = true; pace.touch(); },
    // setQuality(tier, why?): set the tier now. setAuto(on, tier?): let the probe and the pixel
    // ratio scaling run (from `tier`), or stop them (the Detail control's Low / Medium / High)
    setQuality,
    setAuto: (on, t) => {
      if (isTier(t)) setQuality(t, on ? 'auto' : 'chosen');
      autoOn = !!on && tuning;
      probe.done = !autoOn; probe.t0 = 0; probe.after = performance.now() + 500; dprNow = null; applySize();
    },
    // the time of day shown: setTime(Date) a fixed moment, setTime(null) now (follows the clock)
    setTime,
    getTime: () => ({ live: !timeFixed, date: timeFixed || new Date() }),
    getView: () => { const v = readView(); return { x: v.x, y: v.y, dist: v.dist, azimuth: v.az, polar: v.pol }; },
    // pause the render loop while the 3D view is hidden
    setActive: (on) => { active = on !== false; if (!started) return; renderer.setAnimationLoop(active ? loop : null); if (active) { shadowKey = ''; applySize(); } },
    resize: applySize,
    // what the last frames cost: draw calls and triangles of the last frame drawn without a
    // shadow-map pass (shadowCalls: the last one with it), the mean time between frames and the
    // median time in frame() (CPU, incl. GL calls) over the last 120 frames, the tier and why,
    // pixel ratio, shadows, ink, MSAA, frames drawn so far, drawn straight to the screen (low)
    stats: () => {
      let s = 0; for (let i = 0; i < ringN; i++) s += ring[i];
      const cs = cpuRing.slice(0, cpuN).sort(), cpuMed = cpuN ? cs[cpuN >> 1] : 0;   // median: a shader compile is one long frame
      const T = TIERS[ctx.quality], avg = ringN ? s / ringN : 0;
      return {
        tier: ctx.quality, why: tierWhy, auto: !autoOn ? 'off' : probe.done ? 'on' : 'probing',
        calls: lastCalls, triangles: lastTris, shadowCalls: lastShadowCalls, programs: renderer.info.programs?.length || 0,
        frameMs: Math.round(avg * 10) / 10, fps: avg ? Math.round(1000 / avg) : 0, cpuMs: Math.round(cpuMed * 100) / 100,
        dpr: Math.round(pixelRatio * 100) / 100, shadows: T.shadows, outline: T.outline, msaa: post ? post.rt.samples : 0, probeMs: probe.med ? Math.round(probe.med * 10) / 10 : null,
        frames: pace.n, direct,
      };
    },
    // ready({ until }): start the loop. window.__ready (for tools/shot.mjs) is set after the first
    // frame, or, with `until` (a promise: parts added after the first frame), once that has settled
    // and a frame with them has been drawn.
    ready: (opts = {}) => {
      if (started) return;
      applySize();
      controls.maxDistance = Math.max(3200, fitDist(cx0, cy0, 0.3, 0.9, 0.9) * 1.35);
      if (!world._flown) { const s = preset(q.get('cam') || 'overview'); Object.assign(st, s); applyView(st); controls.update(); }
      started = true;
      let first = true;
      const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
      probe.after = Infinity;                                  // the probe waits for the parts added late
      loop = (time) => {
        if (!due(time)) return;
        frame(time);
        if (first) {
          first = false;
          Promise.resolve(opts.until).catch(() => {}).then(() => (opts.until ? raf().then(raf) : raf())).then(() => { window.__ready = true; probe.after = performance.now() + 600; probe.t0 = 0; });
        }
      };
      // the first frame waits for the shaders, built in the background where the browser can
      const go = () => { if (active) renderer.setAnimationLoop(loop); };
      precompile(scene).then(go, go);
    },
  };
  setQuality(ctx.quality, tierWhy);
  applyView(st);
  addEventListener('resize', applySize);
  if (window.ResizeObserver) new ResizeObserver(applySize).observe(container);
  return world;
}
