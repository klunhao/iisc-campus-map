// The buildings material (owner: buildings): the world's toon shading (shared gradient ramp)
// with facades, roof tiles, terraces, solar panels and building-site surfaces painted in the
// fragment shader from two small vertex attributes, so 350 buildings stay one draw call.
//
//   bw = (u, v, len, H)   walls: u along the wall and v up (metres), wall length, roof line
//                         roofs and flat surfaces: u, v in the building's own frame (metres),
//                         H = slope length on tiled roofs
//   bx = (lv, style, idx, accent)
//     lv     >= 1 storeys (a wall with windows), 0 plain, -1 tiles, -2 terrace, -3 solar panel,
//            -4 bare earth, -5 green shade net, -6 crane lattice, -7 corrugated sheet
//     style  facade * 4 + material   (facade and material ids: style.js FACADE / MATERIAL)
//     idx    building index (seeds the per-building rhythm; selection tint)
//     accent slot in uAcc (0-7) + 8 * flags (flag 1: coloured panels round the windows)
//
// Uniforms on group.userData.uniforms: uLit (0..1, share of lit windows, which glow; 0 in daylight),
// uHi (index of the highlighted building, -1 none).

const VERT_DECL = /* glsl */`
attribute vec4 bw;
attribute vec4 bx;
uniform vec3 uAcc[8];
varying vec4 vBw;
varying vec4 vBx;
varying vec3 vAcc;
varying float vFlag;
`;
const VERT_BODY = /* glsl */`
vBw = bw; vBx = bx;
{ float fl = floor(bx.w / 8.0 + 0.001); vFlag = fl; vAcc = uAcc[int(bx.w - fl * 8.0 + 0.5)]; }
`;

const FRAG_DECL = /* glsl */`
varying vec4 vBw;
varying vec4 vBx;
varying vec3 vAcc;
varying float vFlag;
uniform vec3 uGlassA; uniform vec3 uGlassB; uniform vec3 uGlassModA; uniform vec3 uGlassModB; uniform vec3 uGlassOld;
uniform vec3 uTrim; uniform vec3 uInk; uniform vec3 uHiCol; uniform vec3 uLitCol; uniform vec3 uSky;
uniform float uLit; uniform float uHi;
float bBox(float x, float a, float b, float e) { return smoothstep(a - e, a + e, x) * (1.0 - smoothstep(b - e, b + e, x)); }
float bHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float bNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(bHash(i), bHash(i + vec2(1.0, 0.0)), f.x), mix(bHash(i + vec2(0.0, 1.0)), bHash(i + vec2(1.0, 1.0)), f.x), f.y); }
// 1 while features of size s metres are a few pixels wide, 0 once they are sub-pixel
float bVis(float s, float px) { return 1.0 - smoothstep(s * 0.22, s * 0.65, px); }
float bLw = 0.0, bGlow = 0.0;                           // the last window's lit flag; this pixel's glow
float bLit(vec2 k) { bLw = uLit > 0.001 ? step(bHash(k), uLit) : 0.0; return bLw; }

// glass with a soft sky reflection: darker at the head, a pale diagonal sheen
vec3 bGlass(vec3 top, vec3 bot, float y, float u, float v) {
  vec3 g = mix(top, bot, clamp(y, 0.0, 1.0));
  float sheen = bBox(fract((u * 0.55 + v) / 6.5), 0.08, 0.2, 0.03);
  return mix(g, uSky, sheen * 0.35);
}

// coursed ashlar (granite / buff stone): block tint and fine joints
vec3 bStone(vec3 base, float u, float v, float idx, float px, float e) {
  float row = floor(v / 0.38);
  float off = bHash(vec2(row, idx)) * 0.9;
  float bl = 0.7 + 0.45 * bHash(vec2(row + 3.0, idx));
  float cu = (u + off) / bl; float ci = floor(cu);
  float tint = bHash(vec2(ci + idx * 7.0, row)) - 0.5;
  base *= 1.0 + tint * 0.075 * bVis(0.6, px);
  float jv = 1.0 - smoothstep(0.0, 0.025 + e, min(fract(v / 0.38), 1.0 - fract(v / 0.38)) * 0.38);
  float ju = 1.0 - smoothstep(0.0, 0.025 + e, min(fract(cu), 1.0 - fract(cu)) * bl);
  return mix(base, base * 0.84, max(jv, ju) * bVis(0.09, px));
}
`;

const FRAG_BODY = /* glsl */`
{
  vec3 base = diffuseColor.rgb;
  float lv = vBx.x;
  float u = vBw.x, v = vBw.y, len = vBw.z, H = vBw.w;
  float idx = floor(vBx.z + 0.5);
  float px = max(max(fwidth(u), fwidth(v)), 0.0005);     // metres per pixel
  float e = px * 0.75;
  float seed = bHash(vec2(idx, 7.31));
  if (lv > 0.5) {
    float st = floor(vBx.y + 0.5);
    float fac = floor(st / 4.0 + 0.01), mat = st - fac * 4.0;
    vec3 acc = vAcc;
    // wall material
    if (mat > 0.5 && mat < 1.5) base = bStone(base, u, v, idx, px, e);
    else if (mat > 1.5 && mat < 2.5) {                      // old brick: courses and a mottled burn
      base *= 1.0 + (bHash(vec2(floor(u / 0.23 + floor(v / 0.09) * 0.5), floor(v / 0.09))) - 0.5) * 0.12 * bVis(0.23, px);
      base *= 0.96 + 0.08 * bNoise(vec2(u, v) * 0.7 + idx);
    } else if (mat > 2.5) base *= 0.97 + 0.06 * bNoise(vec2(u, v) * 2.3 + idx);   // rough plaster
    else base *= 0.985 + 0.03 * bNoise(vec2(u * 0.35, v * 0.9) + idx);           // lime wash, faint
    // plinth
    float plinthH = fac < 2.5 ? 0.62 : 0.42;
    base = mix(base, base * 0.8, (1.0 - smoothstep(plinthH - e, plinthH + e, v)));
    // parapet band above the roof line (flush parapets), cornice line where it starts
    float par = smoothstep(H - e, H + e, v);
    base = mix(base, mix(base, uTrim, 0.3), par);
    base = mix(base, base * 0.72, bBox(v, H - 0.2, H + 0.02, e) * bVis(0.2, px));
    if (v < H) {
      float fh = H / lv;
      float fi = min(floor(v / fh), lv - 1.0); float fv = v - fi * fh;
      // ---- per style: margin, bay width, window box (in-bay x, in-floor y)
      float margin = 0.9, bay = 3.4;
      if (fac < 1.5) { margin = 0.8; bay = 2.7 + 0.7 * seed; }                // house
      else if (fac < 2.5) { margin = 1.1; bay = 3.4 + 0.5 * seed; }           // heritage arcade
      else if (fac < 3.5) { margin = 0.7; bay = 3.1 + 0.9 * seed; }           // midcentury bands
      else if (fac < 4.5) { margin = 1.0; bay = 2.9 + 0.7 * seed; }           // punched
      else if (fac < 5.5) { margin = 0.8; bay = 2.8 + 0.6 * seed; }           // hostel
      else if (fac < 6.5) { margin = 1.0; bay = 1.45 + 0.25 * seed; }         // glazing modules
      else { margin = 1.0; bay = 3.3 + 0.6 * seed; }                          // flats
      float nb = floor((len - 2.0 * margin) / bay + 0.35);
      if (nb > 0.5) {
        float bwd = (len - 2.0 * margin) / nb;
        float bu = (u - margin) / bwd; float bi = floor(bu); float fu = (bu - bi) * bwd;
        float inRow = step(0.0, bu) * step(bu, nb);
        float c = bwd * 0.5;
        float wall = len * 3.17 + idx;                                         // seeds this wall
        vec3 near = base; float cov = 0.0; vec3 far = base;
        if (fac < 1.5) {
          // HOUSE: tall shuttered windows, a little sloping sunshade over each, a door on the ground floor
          float ww = min(0.95, bwd * 0.45), w0 = 0.85, w1 = min(fh - 0.55, 2.25);
          float door = fi < 0.5 && abs(bi - floor(nb * 0.5)) < 0.5 && len > 6.0 ? 1.0 : 0.0;
          if (door > 0.5) { w0 = 0.0; w1 = min(fh - 0.5, 2.2); ww = 1.0; }
          float m = bBox(fu, c - ww * 0.5, c + ww * 0.5, e) * bBox(fv, w0, w1, e) * inRow;
          float fr = bBox(fu, c - ww * 0.5 - 0.09, c + ww * 0.5 + 0.09, e) * bBox(fv, w0 - 0.07, w1 + 0.05, e) * inRow;
          vec3 g = door > 0.5 ? acc * 0.85 : bGlass(uGlassOld, mix(uGlassOld, uSky, 0.35), (fv - w0) / (w1 - w0), u, v);
          g = mix(g, uLitCol, bLit(vec2(bi + fi * 13.0, wall)) * (1.0 - door));
          float mul = max(bBox(fu, c - 0.035, c + 0.035, e), bBox(fv, mix(w0, w1, 0.55) - 0.03, mix(w0, w1, 0.55) + 0.03, e)) * (1.0 - door);
          g = mix(g, acc, mul * bVis(0.07, px));
          // sloping sunshade: a stripe of the accent colour, its shadow on the glass below
          float aw = bBox(fu, c - ww * 0.5 - 0.18, c + ww * 0.5 + 0.18, e) * bBox(fv, w1 + 0.06, w1 + 0.36, e) * inRow;
          vec3 awc = mix(acc, uTrim, 0.25) * (0.92 + 0.08 * step(0.5, fract((fv - w1) / 0.075)));
          g *= 1.0 - 0.3 * (1.0 - smoothstep(w1 - 0.4, w1, fv)) * (1.0 - door);
          near = mix(mix(base, acc * 0.9, fr), g, m);
          near = mix(near, awc, aw);
          // dressed stone quoins at the corners
          float q = (1.0 - step(0.42, u)) + step(len - 0.42, u);
          near = mix(near, mix(near, uTrim, 0.45), q * step(0.5, fract(v / 0.64)) * bVis(0.3, px));
          cov = 0.32; far = mix(base, mix(uGlassOld, acc, 0.3), cov * bBox(fv, w0, w1 + 0.3, e) * inRow);
        } else if (fac < 2.5) {
          // HERITAGE: arched veranda on the ground floor, tall framed windows above, string courses
          if (fi < 0.5) {
            float aw = min(2.3, bwd * 0.62), spring = min(fh * 0.6, fh - aw * 0.5 - 0.45);
            float dx = fu - c;
            float arch = step(abs(dx), aw * 0.5) * step(0.25, fv) * (step(fv, spring) + step(spring, fv) * step(dx * dx + (fv - spring) * (fv - spring), aw * aw * 0.25));
            float ring = step(abs(dx), aw * 0.5 + 0.2) * (step(fv, spring) * step(aw * 0.5 - 0.0, abs(dx)) + step(spring, fv) * step(dx * dx + (fv - spring) * (fv - spring), (aw * 0.5 + 0.2) * (aw * 0.5 + 0.2)));
            vec3 hollow = mix(base * 0.42, mix(base, uInk, 0.62), smoothstep(0.0, spring + aw * 0.5, fv));
            near = mix(base, mix(base, uTrim, 0.5), ring * inRow * bVis(0.25, px));
            near = mix(near, hollow, arch * inRow);
            cov = 0.45; far = mix(base, base * 0.55, cov * inRow * step(fv, spring + aw * 0.5));
          } else {
            float ww = min(1.15, bwd * 0.36), w0 = fh * 0.2, w1 = fh * 0.8;
            float m = bBox(fu, c - ww * 0.5, c + ww * 0.5, e) * bBox(fv, w0, w1, e) * inRow;
            float fr = bBox(fu, c - ww * 0.5 - 0.16, c + ww * 0.5 + 0.16, e) * bBox(fv, w0 - 0.16, w1 + 0.12, e) * inRow;
            vec3 g = bGlass(uGlassOld, mix(uGlassOld, uSky, 0.3), (fv - w0) / (w1 - w0), u, v);
            g = mix(g, uLitCol, bLit(vec2(bi + fi * 13.0, wall)));
            float mul = max(max(bBox(fu, c - 0.04, c + 0.04, e), bBox(fv, mix(w0, w1, 0.62) - 0.04, mix(w0, w1, 0.62) + 0.04, e)),
                            1.0 - bBox(fu, c - ww * 0.5 + 0.08, c + ww * 0.5 - 0.08, e) * bBox(fv, w0 + 0.08, w1 - 0.08, e));
            g = mix(g, acc, mul * bVis(0.08, px));
            near = mix(mix(base, uTrim, fr * 0.55), g, m);
            cov = 0.3; far = mix(base, mix(uGlassOld, acc, 0.4), cov * bBox(fv, w0, w1, e) * inRow);
          }
          // string course at each floor line
          near = mix(near, mix(near, uTrim, 0.55), bBox(fv, fh - 0.22, fh, e) * bVis(0.2, px));
        } else if (fac < 3.5) {
          // MIDCENTURY BANDS: wide windows between slim fins, a sunshade ledge over each band
          float fin = 0.26, ww = bwd - fin, w0 = 0.92, w1 = fh - 0.72;
          float m = bBox(fu, c - ww * 0.5, c + ww * 0.5, e) * bBox(fv, w0, w1, e) * inRow;
          vec3 g = bGlass(uGlassA, uGlassB, (fv - w0) / (w1 - w0), u, v);
          g *= 1.0 - 0.28 * (1.0 - smoothstep(w1 - 0.42, w1 - 0.02, fv));     // shade under the ledge
          g = mix(g, uLitCol, bLit(vec2(bi + fi * 13.0, wall)));
          float k = (fu - (c - ww * 0.5)) / ww;
          float mul = max(max(bBox(k, 0.33, 0.34, 0.004 + e / ww), bBox(k, 0.66, 0.67, 0.004 + e / ww)), bBox(fv, mix(w0, w1, 0.66) - 0.03, mix(w0, w1, 0.66) + 0.03, e));
          g = mix(g, uTrim, mul * 0.85 * bVis(0.06, px));
          // fins: a lit face and a thin shadow
          float fz = 1.0 - bBox(fu, c - ww * 0.5, c + ww * 0.5, e);
          near = mix(base, mix(base, uTrim, 0.32), fz * inRow * bVis(0.25, px));
          near = mix(near, g, m);
          // ledge (lit top edge) and its shadow on the wall above the window
          float ledge = bBox(fv, w1 + 0.02, w1 + 0.17, e) * inRow;
          near = mix(near, uTrim, ledge * 0.9);
          near = mix(near, near * 0.82, bBox(fv, w1 + 0.17, w1 + 0.34, e) * inRow * bVis(0.15, px));
          // coloured spandrel panels (flagged buildings)
          if (vFlag > 0.5) near = mix(near, acc, bBox(fv, 0.12, w0 - 0.08, e) * (1.0 - fz) * inRow);
          cov = 0.55; far = mix(base, mix(uGlassA, uGlassB, 0.4), cov * bBox(fv, w0, w1, e) * inRow);
          far = mix(far, uTrim, 0.4 * bBox(fv, w1, w1 + 0.2, e) * inRow);
        } else if (fac < 4.5) {
          // PUNCHED: framed windows set in stone or plaster, coloured frames (EE teal, ESE brick red)
          float ww = min(1.6, bwd * 0.55), w0 = 0.9, w1 = min(fh - 0.6, 2.4);
          float m = bBox(fu, c - ww * 0.5, c + ww * 0.5, e) * bBox(fv, w0, w1, e) * inRow;
          float fr = bBox(fu, c - ww * 0.5 - 0.14, c + ww * 0.5 + 0.14, e) * bBox(fv, w0 - 0.14, w1 + 0.14, e) * inRow;
          vec3 g = bGlass(uGlassA, uGlassB, (fv - w0) / (w1 - w0), u, v);
          g = mix(g, uLitCol, bLit(vec2(bi + fi * 13.0, wall)));
          float k = (fu - (c - ww * 0.5)) / ww;
          float mul = max(bBox(k, 0.49, 0.51, 0.006 + e / ww), bBox(fv, mix(w0, w1, 0.7) - 0.03, mix(w0, w1, 0.7) + 0.03, e));
          g = mix(g, acc, mul * bVis(0.06, px));
          // recess shadow along the head and one jamb
          g *= 1.0 - 0.25 * (1.0 - smoothstep(w1 - 0.25, w1, fv)) - 0.15 * (1.0 - smoothstep(0.0, 0.2, k));
          if (vFlag > 0.5) {
            // brick-red panel: the window column from sill to head of the next floor
            float pan = bBox(fu, c - ww * 0.5 - 0.42, c + ww * 0.5 + 0.42, e) * inRow;
            near = mix(base, acc, pan * 0.92);
            near = mix(near, near * 0.9, pan * step(0.5, fract(v / 0.18)) * bVis(0.18, px));
          }
          near = mix(near, acc, fr);
          near = mix(near, g, m);
          cov = 0.4; far = mix(base, mix(acc, uGlassA, 0.55), cov * bBox(fv, w0, w1, e) * inRow);
        } else if (fac < 5.5) {
          // HOSTEL: room windows with sunshades, now and then a recessed balcony
          float balc = step(bHash(vec2(bi, wall + fi * 0.0)), 0.18) * step(0.5, fi);
          float ww = balc > 0.5 ? bwd * 0.78 : min(1.25, bwd * 0.42), w0 = balc > 0.5 ? 0.05 : 0.9, w1 = fh - 0.65;
          float m = bBox(fu, c - ww * 0.5, c + ww * 0.5, e) * bBox(fv, w0, w1, e) * inRow;
          vec3 g = balc > 0.5 ? mix(base * 0.55, mix(base, uInk, 0.55), smoothstep(w0, w1, fv))
                              : bGlass(uGlassA, uGlassB, (fv - w0) / (w1 - w0), u, v);
          if (balc > 0.5) g = mix(g, mix(base, uTrim, 0.4), bBox(fv, w0, 1.05, e));          // balcony parapet
          else {
            g = mix(g, uLitCol, bLit(vec2(bi + fi * 13.0, wall)));
            g = mix(g, uTrim, bBox(fu, c - 0.035, c + 0.035, e) * bVis(0.07, px));
            g *= 1.0 - 0.25 * (1.0 - smoothstep(w1 - 0.35, w1, fv));
          }
          near = mix(base, g, m);
          float ledge = bBox(fu, c - ww * 0.5 - 0.25, c + ww * 0.5 + 0.25, e) * bBox(fv, w1 + 0.02, w1 + 0.16, e) * inRow;
          near = mix(near, uTrim, ledge * 0.9);
          near = mix(near, near * 0.85, bBox(fu, c - ww * 0.5 - 0.25, c + ww * 0.5 + 0.25, e) * bBox(fv, w1 + 0.16, w1 + 0.3, e) * inRow * bVis(0.14, px));
          cov = 0.36; far = mix(base, mix(uGlassA, uGlassB, 0.5), cov * bBox(fv, w0, w1, e) * inRow);
        } else if (fac < 6.5) {
          // MODERN GLASS: spandrel band, tall glazing on slim mullions, a pier every few modules
          float gnd = step(fi, 0.5);
          float w0 = gnd > 0.5 ? 0.25 : 0.85, w1 = fh - 0.32;
          float pier = step(mod(bi, 4.0 + floor(seed * 3.0)), 0.5);
          float m = bBox(fv, w0, w1, e) * inRow * (1.0 - pier * bBox(fu, 0.0, 0.42, e));
          vec3 g = bGlass(uGlassModA, uGlassModB, (fv - w0) / (w1 - w0), u + fi * 2.0, v);
          g = mix(g, uLitCol, bLit(vec2(bi + fi * 13.0, wall)));
          float mul = max(bBox(fu, 0.0, 0.07, e), bBox(fv, mix(w0, w1, 0.78) - 0.03, mix(w0, w1, 0.78) + 0.03, e));
          g = mix(g, vec3(0.93), mul * 0.8 * bVis(0.07, px));
          near = mix(base, g, m);
          near = mix(near, near * 0.86, bBox(fv, w1, w1 + 0.08, e) * bVis(0.08, px));       // slab shadow line
          cov = 0.62; far = mix(base, mix(uGlassModA, uGlassModB, 0.45), cov * bBox(fv, w0, w1, e) * inRow);
        } else {
          // MODERN FLATS: balconies with light parapets alternating with windows
          float balc = step(0.5, mod(bi + floor(seed * 2.0), 2.0)) * step(0.5, fi);
          float ww = balc > 0.5 ? bwd * 0.8 : min(1.7, bwd * 0.5), w0 = balc > 0.5 ? 0.04 : 0.85, w1 = fh - 0.45;
          float m = bBox(fu, c - ww * 0.5, c + ww * 0.5, e) * bBox(fv, w0, w1, e) * inRow;
          vec3 g = balc > 0.5 ? mix(base * 0.62, mix(base, uInk, 0.45), smoothstep(w0, w1, fv))
                              : bGlass(uGlassModA, uGlassModB, (fv - w0) / (w1 - w0), u, v);
          if (balc > 0.5) {
            g = mix(g, mix(base, uTrim, 0.55), bBox(fv, w0, 1.05, e));
            g = mix(g, uTrim, bBox(fv, 1.02, 1.1, e));
          } else {
            g = mix(g, uLitCol, bLit(vec2(bi + fi * 13.0, wall)));
            g = mix(g, uTrim, bBox(fu, c - 0.035, c + 0.035, e) * bVis(0.07, px));
          }
          near = mix(base, g, m);
          near = mix(near, mix(near, uTrim, 0.5), bBox(fv, fh - 0.18, fh, e) * bVis(0.18, px));
          cov = 0.45; far = mix(base, mix(uGlassModA, base * 0.6, 0.5), cov * bBox(fv, w0, w1, e) * inRow);
        }
        // lit windows glow after dark: near, where the pixel shows the lit colour; far, the window bands
        if (uLit > 0.001) {
          float nearGlow = bLw * (1.0 - smoothstep(0.03, 0.09, distance(near, uLitCol)));
          // far off: a plain grid of windows (one per bay and floor), lit by the same draw as up close,
          // box-filtered so it fades to the wall's average light where a window is under a pixel
          float lw = step(bHash(vec2(bi + fi * 13.0, wall)), uLit);
          float farGlow = lw * inRow * bBox(fv, fh * 0.3, fh * 0.78, px) * bBox(fu, bwd * 0.22, bwd * 0.78, px);
          bGlow = mix(farGlow, nearGlow, bVis(0.9, px));
        }
        base = mix(far, near, bVis(0.9, px));
      }
    }
  } else if (lv < -0.5 && lv > -1.5) {
    // Mangalore tiles: rows along the eave, a ridge cap, the first row in the eave's shadow
    float row = v / 0.42; float t = fract(row);
    float shade = smoothstep(0.7, 1.0, t) * 0.15 + (bHash(vec2(floor(row), floor(u / 0.3) + idx * 5.0)) - 0.5) * 0.08;
    base *= 1.0 - shade * bVis(0.42, px);
    base *= 0.95 + 0.1 * bNoise(vec2(u, v) * 0.35 + idx);                 // weathering
    base = mix(base, base * 0.82, bBox(v, H - 0.28, H + 0.5, e) * bVis(0.25, px));
    base *= 1.0 - 0.18 * (1.0 - smoothstep(0.0, 0.35, v));
  } else if (lv < -1.5 && lv > -2.5) {
    // flat terrace: pressed clay tiles laid on the weathering course, patched and sun-bleached
    vec2 w = vec2(u, v);
    base *= 0.94 + 0.1 * (bNoise(w / 7.0 + idx * 1.7) * 0.6 + bNoise(w / 2.3 + idx) * 0.4);
    float ph = bHash(floor(w / 2.4) + idx * 3.0);
    base *= mix(1.0, 0.975 + 0.05 * ph, bVis(1.6, px));
    vec2 g = abs(fract(w / 0.6) - 0.5);
    float jl = smoothstep(0.5 - (0.04 + e / 0.6), 0.5, max(g.x, g.y));
    base = mix(base, base * 0.9, jl * bVis(0.3, px));
  } else if (lv < -2.5 && lv > -3.5) {
    // solar panel: cells in a light frame, a sky sheen
    vec2 w = vec2(u, v);
    vec2 cell = abs(fract(w / vec2(1.02, 1.0)) - 0.5);
    float fr = smoothstep(0.5 - (0.05 + e), 0.5, max(cell.x, cell.y));
    base = mix(base, mix(base, uSky, 0.45), bBox(fract((u + v * 0.6) / 9.0), 0.1, 0.3, 0.05) * 0.5);
    base = mix(base, uTrim * 0.92, fr * bVis(0.12, px));
  } else if (lv < -3.5 && lv > -4.5) {
    // bare earth: clods, damp patches, wheel ruts
    vec2 w = vec2(u, v);
    base *= 0.9 + 0.16 * bNoise(w / 3.0 + idx) + 0.06 * (bHash(floor(w / 0.35)) - 0.5) * bVis(0.35, px);
    base = mix(base, base * 0.86, smoothstep(0.62, 0.75, bNoise(w / 9.0 + 4.0)));
  } else if (lv < -4.5 && lv > -5.5) {
    // green shade net on the scaffold: soft vertical folds, mesh, a dusty hem
    base *= 0.9 + 0.1 * sin(u * 4.8 + 1.3 * sin(v * 0.7));
    vec2 d = abs(fract(vec2(u + v, u - v) / 0.12) - 0.5);
    base = mix(base, base * 0.8, smoothstep(0.38, 0.5, max(d.x, d.y)) * bVis(0.05, px));
    base = mix(base, base * 0.78, 1.0 - smoothstep(0.0, 0.5, v));
  } else if (lv < -5.5 && lv > -6.5) {
    // crane lattice: chords along the edges and diagonals across each face
    float wdt = max(len, 0.5);
    float d1 = abs(fract((u + v) / (wdt * 1.6)) - 0.5) * wdt * 1.6, d2 = abs(fract((u - v) / (wdt * 1.6)) - 0.5) * wdt * 1.6;
    float mem = max(max(1.0 - step(0.1, u), step(wdt - 0.1, u)), max(1.0 - smoothstep(0.05, 0.09 + e, d1), 1.0 - smoothstep(0.05, 0.09 + e, d2)));
    base = mix(base * 0.42, base, max(mem, 1.0 - bVis(0.3, px) * 0.85));
  } else if (lv < -6.5 && lv > -7.5) {
    // corrugated sheet
    base *= 0.93 + 0.07 * sin(u * 31.4) * bVis(0.1, px);
  }
  if (abs(vBx.z - uHi) < 0.5) base = mix(base, uHiCol, 0.5);
  diffuseColor.rgb = base;
}
`;

export function makeBuildingMaterial(THREE, ctx, uniforms) {
  // ctx.material() hands out cached, shared materials that must not be mutated, so the
  // buildings shader is its own toon material on the world's shared gradient ramp.
  const mat = new THREE.MeshToonMaterial({ color: '#ffffff', vertexColors: true });
  if (ctx.gradientMap) mat.gradientMap = ctx.gradientMap;
  mat.polygonOffset = true; mat.polygonOffsetFactor = 1; mat.polygonOffsetUnits = 1; // lets the ink lines sit on top
  mat.onBeforeCompile = (shader) => {
    if (!shader.fragmentShader.includes('#include <color_fragment>') || !shader.vertexShader.includes('#include <begin_vertex>')) return;
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_DECL)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_BODY);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_DECL)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + FRAG_BODY)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += uLitCol * bGlow * 1.25;');
  };
  mat.customProgramCacheKey = () => 'bld-v3';
  return mat;
}
