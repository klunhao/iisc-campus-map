// Water, fountains, birds, drifting petals (owner: nature). All motion lives in the
// vertex / fragment shaders and reads one shared uTime, so nothing allocates per frame.
import * as THREE from 'three';
import { mulberry32 } from './geom.js';

const FOG_V = '#include <fog_pars_vertex>';
const FOG_F = '#include <fog_pars_fragment>';
const OUT_F = '#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>';
const fogUniforms = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);

function ringArea(r) { let a = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a / 2; }
function centroid(r) { let x = 0, y = 0; for (const p of r) { x += p[0]; y += p[1]; } return [x / r.length, y / r.length]; }

// --- water: flat pastel with painted highlight streaks and slow ripple rings ---------
export function buildWater(areas, ctx, shared, { y: y0 = 0.16 } = {}) {
  const { palette } = ctx;
  const group = new THREE.Group(); group.name = 'water';
  const pos = [], idx = [], pool = [];
  const rimPos = [], rimIdx = [];
  for (const a of areas) {
    const geo = new THREE.ShapeGeometry(ctx.shape(a.ring, a.holes || []));
    const p = geo.attributes.position.array, base = pos.length / 3;
    const isPool = /pool/i.test(a.name || '') ? 1 : 0;
    // ShapeGeometry is in XY facing +Z; (x, y) → (x, ·, -y) keeps the winding facing up
    const y = a.kind === "fountain" ? 0.4 : y0;
    for (let i = 0; i < p.length; i += 3) { pos.push(p[i], y, -p[i + 1]); pool.push(isPool); }
    const ix = geo.index.array;
    for (let i = 0; i < ix.length; i++) idx.push(base + ix[i]);
    geo.dispose();
    // a pale shoreline band just inside the outer edge
    const ring = a.ring, n = ring.length, s = ringArea(ring) > 0 ? 1 : -1;
    const w = Math.min(1.8, Math.max(0.35, Math.sqrt(Math.abs(ringArea(ring))) * 0.03));
    const b0 = rimPos.length / 3;
    for (let i = 0; i < n; i++) {
      const pr = ring[(i + n - 1) % n], pc = ring[i], pn = ring[(i + 1) % n];
      let ax = pc[0] - pr[0], ay = pc[1] - pr[1], bx = pn[0] - pc[0], by = pn[1] - pc[1];
      const al = Math.hypot(ax, ay) || 1, bl = Math.hypot(bx, by) || 1; ax /= al; ay /= al; bx /= bl; by /= bl;
      let nx = -(ay + by) * s, ny = (ax + bx) * s; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl;   // left of a CCW edge = inward
      rimPos.push(pc[0], y + 0.02, -pc[1], pc[0] + nx * w, y + 0.02, -(pc[1] + ny * w));
    }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, p0 = b0 + i * 2, p1 = b0 + j * 2; rimIdx.push(p0, p1, p0 + 1, p1, p1 + 1, p0 + 1); }
  }
  if (!pos.length) return group;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aPool', new THREE.Float32BufferAttribute(pool, 1));
  g.setIndex(idx);
  const water = new THREE.Color(palette.area.water), light = new THREE.Color(palette.sky?.cloud || '#fffaf0');
  const deep = water.clone().lerp(new THREE.Color(palette.sky?.top || '#8fc9e4'), 0.35).multiplyScalar(0.93);
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uTime: shared.uTime, uWater: { value: water }, uDeep: { value: deep }, uLight: { value: light } },
    fog: true,
    vertexShader: `
      attribute float aPool; varying vec2 vP; varying float vPool;
      ${FOG_V}
      void main() { vP = position.xz; vPool = aPool; vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uWater, uDeep, uLight; varying vec2 vP; varying float vPool;
      ${FOG_F}
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rings(vec2 p, float cell, float t) {
        vec2 c = floor(p / cell); float acc = 0.0;
        for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
          vec2 cc = c + vec2(float(i), float(j));
          float h = hash(cc), h2 = hash(cc + 7.3);
          vec2 o = (cc + vec2(0.2 + 0.6 * h, 0.2 + 0.6 * h2)) * cell;
          float life = fract(t * (0.06 + 0.05 * h2) + h * 9.0);
          float rad = life * cell * 0.55;
          float dd = length(p - o);
          float wdt = 0.1 + cell * 0.012;
          float ring = smoothstep(wdt * 2.0, wdt * 0.6, abs(dd - rad)) + 0.6 * smoothstep(wdt * 1.6, wdt * 0.5, abs(dd - rad * 0.55));
          acc += ring * (1.0 - life) * step(0.62, h);
        }
        return acc;
      }
      void main() {
        vec2 p = vP;
        // long, lazy brush strokes of lighter water
        float s1 = sin(p.x * 0.11 + sin(p.y * 0.07 + uTime * 0.11) * 2.2 + uTime * 0.17);
        float s2 = sin(p.y * 0.55 + sin(p.x * 0.09 - uTime * 0.13) * 2.6);
        float streak = smoothstep(0.72, 0.92, s1 * s2 * 0.5 + 0.5 * s2);
        float tone = 0.5 + 0.5 * sin(p.x * 0.021 + p.y * 0.017 + sin(p.y * 0.031) * 1.5);
        vec3 col = mix(uWater, uDeep, tone * 0.55);
        col = mix(col, uLight, streak * 0.34);
        float rr = rings(p, 11.0, uTime) + 0.6 * rings(p + 31.7, 27.0, uTime * 0.8);
        col = mix(col, uLight, clamp(rr, 0.0, 1.0) * 0.4);
        // pools: cleaner, with a tiled shimmer
        float sh = smoothstep(0.6, 0.9, sin(p.x * 1.3 + p.y * 0.9 + uTime * 0.8) * sin(p.y * 1.7 - uTime * 0.5));
        col = mix(col, mix(uWater, uLight, 0.25 + 0.2 * sh), vPool * 0.8);
        gl_FragColor = vec4(col, 1.0);
        ${OUT_F}
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'water-surface';
  group.add(mesh);
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.Float32BufferAttribute(rimPos, 3));
  rg.setIndex(rimIdx);
  const rim = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: water.clone().lerp(light, 0.55), side: THREE.DoubleSide }));
  rim.name = 'water-shore'; group.add(rim);
  return group;
}

// --- fountains: stone rim on the mapped basin, a soft plume ---------------------------
export function buildFountains(areas, ctx, shared) {
  const { palette } = ctx;
  const group = new THREE.Group(); group.name = 'fountains';
  if (!areas.length) return group;
  const rimMat = new THREE.MeshToonMaterial({ color: new THREE.Color(palette.trim || palette.plaster || palette.paper) });
  const light = new THREE.Color(palette.sky?.cloud || '#fffaf0');
  const jetPos = [], jetIdx = [], jetT = [];
  for (const a of areas) {
    const c = centroid(a.ring);
    const inner = a.ring.map(([x, y]) => [c[0] + (x - c[0]) * 0.86, c[1] + (y - c[1]) * 0.86]);
    const sh = ctx.shape(a.ring, [inner]);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.55, bevelEnabled: false, curveSegments: 1 });
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, rimMat); m.name = 'fountain-rim'; group.add(m);
    // plume: a narrow cone that flares at the foot
    const R = Math.sqrt(Math.abs(ringArea(a.ring)) / Math.PI);
    const H = Math.min(4.5, 1.2 + R * 0.45), seg = 8, rows = 5;
    const base = jetPos.length / 3;
    for (let r = 0; r <= rows; r++) {
      const t = r / rows, rad = R * 0.07 + R * 0.3 * Math.pow(t, 2.2), yy = 0.3 + H * (1 - Math.pow(t, 1.6));
      for (let s = 0; s < seg; s++) {
        const an = (s / seg) * Math.PI * 2;
        jetPos.push(c[0] + Math.cos(an) * rad, yy, -(c[1] + Math.sin(an) * rad)); jetT.push(t);
      }
    }
    for (let r = 0; r < rows; r++) for (let s = 0; s < seg; s++) {
      const p = base + r * seg + s, q = base + r * seg + ((s + 1) % seg);
      jetIdx.push(p, q, p + seg, q, q + seg, p + seg);
    }
  }
  const jg = new THREE.BufferGeometry();
  jg.setAttribute('position', new THREE.Float32BufferAttribute(jetPos, 3));
  jg.setAttribute('aT', new THREE.Float32BufferAttribute(jetT, 1));
  jg.setIndex(jetIdx);
  const jm = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uTime: shared.uTime, uLight: { value: light }, uWater: { value: new THREE.Color(palette.area.fountain || palette.area.water) } },
    fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute float aT; uniform float uTime; varying float vT; varying float vA;
      ${FOG_V}
      void main() { vT = aT; vec3 p = position;
        float w = sin(uTime * 3.1 + p.x * 3.0 + aT * 5.0) * 0.06 + sin(uTime * 5.3 + p.z * 4.0) * 0.04;
        p.y += w * (1.0 - aT) * 2.0; p.x += w * aT; p.z += w * aT * 0.7;
        vA = 0.5 + 0.5 * sin(atan(position.z, position.x) * 4.0 + uTime * 6.0 - aT * 9.0);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform vec3 uLight, uWater; varying float vT; varying float vA;
      ${FOG_F}
      void main() { vec3 col = mix(uLight, uWater, 0.25 + 0.3 * vA);
        gl_FragColor = vec4(col, (0.85 - 0.5 * vT) * (0.75 + 0.25 * vA));
        ${OUT_F}
      }`,
  });
  const jet = new THREE.Mesh(jg, jm); jet.name = 'fountain-jet'; jet.renderOrder = 3; group.add(jet);
  return group;
}

// --- birds: a few kites wheeling over the campus, egrets low over the ponds -------------
// Drawn the way an illustrator draws birds in the sky: a small soft "m" stroke that always
// faces the viewer, its wings along the bird's wings as seen on screen (level when they point
// at the camera), the tips rising and falling with the wing beat. Between ~4 and ~13 px of
// half span on screen at any distance, at least a pixel thick, soft grey-brown that pales into
// the haze, gone when the camera comes close. No depth writes, so the ink pass ignores them.
export function buildBirds(flocks, ctx, shared) {
  const { palette } = ctx;
  const NR = palette.natureRefiner || {};
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const orbit = [], par = [], col = [];
  const rand = mulberry32(4242);
  const dark = new THREE.Color(NR.bird || palette.bird || palette.outlineSoft || palette.outline);
  const white = new THREE.Color(NR.egret || palette.sky?.cloud || '#fffaf0');
  for (const f of flocks) {
    for (let i = 0; i < f.n; i++) {
      const rad = f.radius * (0.55 + rand() * 0.7);
      orbit.push(f.x + (rand() - 0.5) * f.radius * 0.6, f.height * (0.8 + rand() * 0.45), -(f.y + (rand() - 0.5) * f.radius * 0.6), rad);
      const dir = rand() < 0.75 ? 1 : -1;
      par.push(rand() * 6.283, dir * ((f.speed || 9) / rad) * (0.8 + rand() * 0.4), f.size * (0.8 + rand() * 0.4), f.flap ?? 0.3);
      const c = f.white ? white : dark; col.push(c.r, c.g, c.b);
    }
  }
  g.setAttribute('iOrbit', new THREE.InstancedBufferAttribute(new Float32Array(orbit), 4));
  g.setAttribute('iPar', new THREE.InstancedBufferAttribute(new Float32Array(par), 4));
  g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
  g.instanceCount = orbit.length / 4;
  const haze = new THREE.Color(palette.sky?.mid || palette.sky?.horizon || '#bfe2ec');
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uTime: shared.uTime, uHaze: { value: haze } },
    fog: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
    vertexShader: `
      attribute vec4 iOrbit; attribute vec4 iPar; attribute vec3 iCol;
      uniform float uTime; uniform vec3 uHaze;
      varying vec2 vUv; varying vec3 vCol; varying float vFlap; varying float vAlpha;
      ${FOG_V}
      void main() {
        float a = iPar.x + uTime * iPar.y;
        float rad = iOrbit.w * (1.0 + 0.18 * sin(a * 2.0 + iPar.x));     // a lazy oval
        vec3 c = vec3(iOrbit.x + cos(a) * rad, iOrbit.y + sin(a * 1.7 + iPar.x) * 4.0, iOrbit.z + sin(a) * rad);
        vec3 fwd = sign(iPar.y) * vec3(-sin(a), 0.0, cos(a));             // heading: along the orbit
        vec3 right = vec3(fwd.z, 0.0, -fwd.x);                            // the wings lie across it
        vec4 mvPosition = modelViewMatrix * vec4(c, 1.0);
        float dist = -mvPosition.z;
        float hs = clamp(iPar.z, dist * 0.0028, dist * 0.0085);           // half span
        vec2 ax = (modelViewMatrix * vec4(right, 0.0)).xy;
        float l = length(ax);
        ax = l > 0.001 ? ax / l : vec2(1.0, 0.0);
        if (ax.x < 0.0) ax = -ax;
        ax = normalize(mix(vec2(1.0, 0.0), ax, smoothstep(0.35, 0.85, l)));
        vec2 up = vec2(-ax.y, ax.x);
        mvPosition.xy += (position.x * ax + position.y * 0.5 * up) * hs;
        gl_Position = projectionMatrix * mvPosition;
        vUv = position.xy;
        // slow shallow beats between glides (egrets beat on, kites mostly soar)
        float beat = sin(uTime * (2.0 + 9.0 * iPar.w) + iPar.x * 7.0);
        float glide = smoothstep(-0.2, 0.6, sin(uTime * 0.35 + iPar.x * 3.0));
        vFlap = beat * mix(0.35, 1.0, iPar.w) * mix(1.0, 0.25, glide * (1.0 - iPar.w));
        vCol = mix(iCol, uHaze, 0.08 + 0.3 * smoothstep(250.0, 1600.0, dist));
        vAlpha = smoothstep(40.0, 110.0, dist);
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vCol; varying float vFlap; varying float vAlpha;
      ${FOG_F}
      void main() {
        // the stroke: from the body up to the wrists, down to the tips (x: half spans, y: half heights)
        float u = min(abs(vUv.x), 1.0);
        float k = 0.85 * (0.95 + 0.35 * vFlap), tip = 0.15 * vFlap, w = 2.89;   // w = 0.92 pi
        float yc = -0.3 + k * sin(w * u) + tip * u * u;
        float slope = 0.5 * (k * w * cos(w * u) + 2.0 * tip * u);               // in half spans
        float d = abs(0.5 * (vUv.y - yc)) / sqrt(1.0 + slope * slope);         // distance, half spans
        float px = fwidth(vUv.x);                                              // half spans per pixel
        float t = max(0.1 - 0.06 * u, 0.55 * px);                              // half width, >= ~1 px
        float alpha = (1.0 - smoothstep(t - 0.6 * px, t + 0.6 * px, d)) * (1.0 - smoothstep(0.95, 1.0, abs(vUv.x)));
        if (alpha * vAlpha < 0.01) discard;
        gl_FragColor = vec4(vCol, 0.9 * alpha * vAlpha);
        ${OUT_F}
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'birds'; mesh.frustumCulled = false;
  mesh.renderOrder = 20;
  return mesh;
}

// --- petals drifting down from trees in bloom -----------------------------------------
export function buildPetals(sources, ctx, shared) {
  // sources: [{x, y, top, r, color: THREE.Color, n}]
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.3, 0.5, 0, -0.3, 0.5, 0, 0.3, -0.5, 0, -0.3, 0.5, 0, 0.3, -0.5, 0, 0.3], 3));
  const rand = mulberry32(999);
  const base = [], par = [], col = [];
  const whiteC = new THREE.Color(ctx.palette.sky?.cloud || '#fffaf0');
  for (const s of sources) {
    const n = s.n || 5;
    for (let i = 0; i < n; i++) {
      const an = rand() * 6.283, d = Math.sqrt(rand()) * s.r * 0.9;
      base.push(s.x + Math.cos(an) * d, s.top * (0.55 + rand() * 0.3), -(s.y + Math.sin(an) * d), 0.22 + rand() * 0.2);
      par.push(rand(), 0.05 + rand() * 0.06, rand() * 6.283, 1.5 + rand() * 3.5);
      const c = s.color.clone().lerp(whiteC, rand() * 0.25); col.push(c.r, c.g, c.b);
    }
  }
  g.setAttribute('iBase', new THREE.InstancedBufferAttribute(new Float32Array(base), 4));
  g.setAttribute('iPar', new THREE.InstancedBufferAttribute(new Float32Array(par), 4));
  g.setAttribute('iCol', new THREE.InstancedBufferAttribute(new Float32Array(col), 3));
  g.instanceCount = base.length / 4;
  const mat = new THREE.ShaderMaterial({
    uniforms: { ...fogUniforms(), uTime: shared.uTime },
    fog: true, side: THREE.DoubleSide, depthWrite: false,          // no ink specks round each petal
    vertexShader: `
      attribute vec4 iBase; attribute vec4 iPar; attribute vec3 iCol; uniform float uTime; varying vec3 vCol;
      ${FOG_V}
      void main() {
        float life = fract(uTime * iPar.y + iPar.x);
        float fall = life * life * 0.4 + life * 0.6;
        vec3 c = vec3(iBase.x, iBase.y * (1.0 - fall) + 0.15, iBase.z);
        c.x += life * iPar.w * 1.6 + sin(uTime * 1.3 + iPar.z + life * 9.0) * 0.6;
        c.z += life * iPar.w * 0.7 + cos(uTime * 1.1 + iPar.z * 1.7 + life * 7.0) * 0.6;
        float sp = uTime * 2.2 + iPar.z * 5.0;
        vec3 p = position * iBase.w;
        float cs = cos(sp), sn = sin(sp);
        p = vec3(p.x * cs - p.y * sn, p.x * sn + p.y * cs, p.z);
        float c2 = cos(sp * 0.7 + 1.0), s2 = sin(sp * 0.7 + 1.0);
        p = vec3(p.x, p.y * c2 - p.z * s2, p.y * s2 + p.z * c2);
        float vis = smoothstep(0.0, 0.06, life) * (1.0 - smoothstep(0.92, 1.0, life));
        vis *= smoothstep(2.0, 6.0, -(modelViewMatrix * vec4(c, 1.0)).z);   // shrink away near the lens
        vCol = iCol;
        vec4 mvPosition = modelViewMatrix * vec4(c + p * vis, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying vec3 vCol;
      ${FOG_F}
      void main() { gl_FragColor = vec4(vCol, 1.0);
        ${OUT_F}
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'petals'; mesh.frustumCulled = false;
  mesh.renderOrder = 19;
  return mesh;
}
