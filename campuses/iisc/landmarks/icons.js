// IISc's landmark pictograms for the 2D map's labels: little elevation drawings that
// stand on the map like the landmarks of a travel poster, drawn from ref/landmarks.md and the
// photos in ref/photos/. Screen pixels, base centre at (0, 0), y down (so up is negative).
// Each has a paper halo so it reads over trees and roofs. Colours from palette.js only.
//
//   main        Main Building, from the north: granite wings on an arcade of round arches under
//               one red Mangalore-tile roof, pedimented end pavilions and centre bay, two cupola
//               turrets, the tower (shaft, bracketed cornice, belfry, lantern, ribbed stone cap;
//               no clock) and the flag on the roof (§1)
//   library     JRD Tata Library: pale yellow jali wings with fins, rubble-stone centre panel,
//               glass bay over the entrance canopy, deep sage fascia (§3)
//   auditorium  J.N. Tata Auditorium: pinkish rough-stone walls, white slab roof on white
//               columns, dark glazed foyer, red lettering and steps, the raised hall behind (§4)
//   statue      J.N. Tata statue: bronze figure on a granite pedestal with seated bronzes, in its
//               curved stone wall with bronze relief panels on the end piers (§2)
//   gymkhana    the Gymkhana and its grounds (the club building is being rebuilt, §5): stumps,
//               bat and ball
import { palette as P } from '../../../src/palette.js';
import { mix } from '../../../src/map2d/geom.js';

const f = (v) => Math.round(v * 100) / 100;

function kit() {
  const LM = P.landmarksRefiner || {}, PR = P.props || {};
  const ink = P.outline, paper = P.paper;
  return {
    ink, paper,
    granite: LM.granite || P.stone, light: LM.graniteLight || P.trim, shade: LM.graniteShade || P.stoneDark, deep: LM.graniteDeep || P.stoneDark,
    tile: LM.mainTile || P.roofTile?.[0] || P.roof.admin, ridge: LM.mainRidge || mix(P.roof.admin, ink, 0.3),
    frame: LM.mainFrame || P.door, door: LM.door || P.door, veranda: mix(LM.graniteDeep || P.stoneDark, ink, 0.25),
    libWall: LM.libWall || P.building.academic, libFascia: LM.libFascia || P.hedge, libStone: LM.libStone || P.stoneDark, libJali: LM.libJali || P.stone,
    libGlass: LM.libGlass || P.window, libGlassDark: LM.libGlassDark || P.window, libFin: LM.libFin || P.trim,
    audStone: LM.audStone || P.landmark?.auditoriumWall || P.stone, audSlab: LM.audSlab || P.trim, audRoof: LM.audRoof || P.roofFlat,
    audRed: LM.audRed || P.gate, audGlass: LM.audGlass || P.window,
    memorial: LM.memorial || P.stone, memorialShade: LM.memorialShade || P.stoneDark, bronze: LM.bronze || ink,
    saffron: PR.saffron || P.highlight, flagWhite: PR.flagWhite || paper, flagGreen: PR.flagGreen || P.hedge,
    wood: PR.wood || P.path, woodDark: PR.woodDark || P.door, ball: PR.red || P.gate, stump: P.trim,
  };
}

const path = (d, fill, o = {}) => `<path d="${d}" fill="${fill || 'none'}"${o.stroke ? ` stroke="${o.stroke}" stroke-width="${o.w ?? 0.9}"` : ''}${o.op != null ? ` opacity="${o.op}"` : ''}${o.cap ? ` stroke-linecap="${o.cap}"` : ''}${o.dash ? ` stroke-dasharray="${o.dash}"` : ''}/>`;
const rect = (x0, y0, x1, y1) => `M${f(x0)} ${f(y0)}H${f(x1)}V${f(y1)}H${f(x0)}Z`;
const arch = (x, w, y0, y1) => `M${f(x)} ${f(y0)}V${f(y1 + w / 2)}A${f(w / 2)} ${f(w / 2)} 0 0 1 ${f(x + w)} ${f(y1 + w / 2)}V${f(y0)}Z`;
const halo = (d, paper) => `<path d="${d}" fill="${paper}" stroke="${paper}" stroke-width="3.4" stroke-linejoin="round" opacity=".92"/>`;
const shadow = (rx, ink, dx = 1.5) => `<ellipse cx="${dx}" cy="0.7" rx="${rx}" ry="${f(Math.max(1.6, rx * 0.085))}" fill="${ink}" opacity=".16"/>`;

function mainBuilding(K) {
  const { ink } = K, st = { stroke: ink, w: 0.9 };
  let s = '';
  s += halo('M-37.2 1.6V-12.4H37.2V1.6ZM-35.8 -11L-31.8 -17H31.8L35.8 -11ZM-9.4 -12V-19.6H9.4V-12ZM-5.9 -18V-37.4H5.9V-18ZM-5.3 -36V-44H5.3V-36Z' +
    'M-3.6 -43V-50C-3.6 -51 -1.6 -52.4 0 -52.8C1.6 -52.4 3.6 -51 3.6 -50V-43ZM-0.8 -51V-56.2H0.8V-51ZM9.6 -15V-28H15.8V-22.6H11.4V-15Z', K.paper);
  s += shadow(37, ink);
  // the tower, behind the roof
  s += path('M-4.4 -14V-35.2H4.4V-14Z', K.granite, st);
  s += path('M-2.3 -17V-33.4H2.3V-17', 'none', { stroke: K.shade, w: 0.6 });
  for (const y of [-31.6, -27.2, -22.8]) s += path(rect(-0.45, y, 0.45, y + 2.2), K.deep);
  s += path('M-5.7 -35.2H5.7V-36.9H-5.7Z', K.light, st);
  s += path('M-4.6 -35.2V-34.2M-3.4 -35.2V-34.2M3.4 -35.2V-34.2M4.6 -35.2V-34.2', 'none', { stroke: ink, w: 0.6 });     // brackets
  s += path('M-4 -36.9V-42.4H4V-36.9Z', K.granite, st);
  s += path(arch(-1.45, 2.9, -37.5, -41.4), K.frame);
  s += path('M-3.2 -37.2V-42.1M3.2 -37.2V-42.1', 'none', { stroke: K.light, w: 0.8 });
  s += path('M-5 -42.4H5V-43.7H-5Z', K.light, st);
  s += path('M-2.7 -43.7V-46.5H2.7V-43.7Z', K.granite, st);
  s += path('M-1 -44.1V-46M1 -44.1V-46', 'none', { stroke: K.deep, w: 0.6 });
  s += path('M-3.2 -46.5C-3.2 -49.6 -1.4 -51.3 0 -51.7C1.4 -51.3 3.2 -49.6 3.2 -46.5Z', K.light, st);
  s += path('M-1.2 -46.7C-1.1 -49 -0.6 -50.6 0 -51.5M1.2 -46.7C1.1 -49 0.6 -50.6 0 -51.5', 'none', { stroke: K.shade, w: 0.55 });
  s += path('M0 -51.7V-54.8', 'none', { stroke: ink, w: 0.8, cap: 'round' });
  s += `<circle cy="-55.1" r=".75" fill="${ink}"/>`;
  // the tricolour on its pole on the roof, in front of the shaft
  s += path('M10.4 -16V-27.2', 'none', { stroke: ink, w: 0.7, cap: 'round' });
  s += path(rect(10.4, -27.2, 15, -25.9), K.saffron) + path(rect(10.4, -25.9, 15, -24.6), K.flagWhite) + path(rect(10.4, -24.6, 15, -23.3), K.flagGreen);
  s += path(rect(10.4, -27.2, 15, -23.3), 'none', { stroke: ink, w: 0.55 });
  // one long tiled roof over both wings
  s += path('M-35.6 -11.4L-31.6 -16.3H31.6L35.6 -11.4Z', K.tile, st);
  s += path('M-34.2 -13H34.2M-32.9 -14.6H32.9', 'none', { stroke: K.ridge, w: 0.55, op: 0.55 });
  s += path('M-31.6 -16.3H31.6', 'none', { stroke: K.ridge, w: 1 });
  // the wings: arcade of round arches below, tall maroon windows above
  s += path(rect(-34.6, -11.4, 34.6, 0), K.granite, st);
  s += path('M-34.6 -5.7H34.6', 'none', { stroke: K.light, w: 0.8 });
  s += path('M-34.6 -11H34.6', 'none', { stroke: K.light, w: 0.7 });
  let arches = '', wins = '';
  for (let i = 0; i < 8; i++) {
    for (const side of [-1, 1]) {
      const x = side < 0 ? -(10.2 + i * 2.15) - 1.5 : 10.2 + i * 2.15;     // eight bays a side (photo)
      arches += arch(x, 1.5, -0.7, -4.6);
      wins += rect(x + 0.25, -9.9, x + 1.25, -6.9);
    }
  }
  s += path(arches, K.veranda) + path(wins, K.frame);
  // end pavilions with their pediments and blind arches
  for (const side of [-1, 1]) {
    const x0 = side < 0 ? -36.2 : 27.6, x1 = side < 0 ? -27.6 : 36.2, xm = (x0 + x1) / 2;
    s += path(rect(x0, -12.4, x1, 0), K.light, st);
    s += path(`M${f(x0 - 0.6)} -12.4L${f(xm)} -16.2L${f(x1 + 0.6)} -12.4Z`, K.light, st);
    s += path(arch(xm - 1.5, 3, -0.9, -8.4), K.shade);
    s += path(rect(xm - 0.7, -14.4, xm + 0.7, -13.2), K.shade);
  }
  // the centre block: porch of two columns, the giant round-headed window, the pediment
  s += path(rect(-8.8, -14.6, 8.8, 0), K.light, st);
  s += path('M-5.4 -14.6L0 -18.9L5.4 -14.6Z', K.light, st);
  s += path(arch(-1.7, 3.4, -6.6, -11.9), K.frame, { stroke: ink, w: 0.6 });
  s += path('M-1.7 -9.4H1.7', 'none', { stroke: K.light, w: 0.5 });
  s += path(rect(-3.2, -5.6, 3.2, -4.6), K.light, st);
  s += path('M-2.3 0V-4.6M2.3 0V-4.6', 'none', { stroke: ink, w: 0.75 });
  s += path(rect(-1, -3.5, 1, 0), K.door);
  for (const x of [-6.5, 6.5]) s += path(rect(x - 0.6, -12.2, x + 0.6, -9.6), K.frame);
  // cupola turrets over the flank bays
  for (const x of [-6.9, 6.9]) {
    s += path(rect(x - 1.3, -17.7, x + 1.3, -14.6), K.light, st);
    s += path(`M${f(x - 1.6)} -17.7Q${f(x)} -21 ${f(x + 1.6)} -17.7Z`, K.granite, st);
  }
  s += path('M-36.4 0.2H36.4', 'none', { stroke: ink, w: 0.9, cap: 'round' });
  return s;
}

function library(K) {
  const { ink } = K, st = { stroke: ink, w: 0.9 };
  let s = halo('M-21 1.4V-17.6H21V1.4Z', K.paper) + shadow(21, ink);
  s += path(rect(-18.2, -14.2, 18.2, 0), K.libWall, st);
  // jali screens between fins, three floors on each wing
  let jali = '', fins = '';
  for (const side of [-1, 1]) {
    const a = side < 0 ? -17.6 : 7.6, b = side < 0 ? -7.6 : 17.6;
    for (const [y0, y1] of [[-13.4, -10.2], [-8.9, -5.7], [-4.4, -1.2]]) jali += rect(a, y0, b, y1);
    for (let x = a; x <= b + 0.01; x += 2.5) fins += `M${f(x)} -13.8V-0.4`;
  }
  s += path(jali, K.libJali, { op: 0.62 }) + path(fins, 'none', { stroke: K.libFin, w: 0.95 });
  // rubble-stone centre panel with small square windows, the glass bay and the canopy
  s += path(rect(-7.2, -14.2, 7.2, 0), K.libStone, st);
  let sq = '';
  for (const x of [-5.6, 4.4]) for (const y of [-12.6, -9.6, -6.6]) sq += rect(x, y, x + 1.2, y + 1.2);
  s += path(sq, K.libFin);
  s += path(rect(-3.3, -12.8, 3.3, -3), K.libGlass, st);
  s += path('M-1.1 -12.8V-3M1.1 -12.8V-3M-3.3 -7.9H3.3', 'none', { stroke: K.libGlassDark, w: 0.6 });
  s += path(rect(-4.8, -3.1, 4.8, -2.2), K.libFin, { stroke: ink, w: 0.7 });
  s += path('M-3.9 -2.2V0M3.9 -2.2V0', 'none', { stroke: ink, w: 0.6 });
  s += path(rect(-1.3, -2.2, 1.3, 0), K.libGlassDark);
  // the deep sage-green fascia
  s += path(rect(-19.6, -16.6, 19.6, -14.2), K.libFascia, st);
  s += path('M-19.4 0.2H19.4', 'none', { stroke: ink, w: 0.9, cap: 'round' });
  return s;
}

function auditorium(K) {
  const { ink } = K, st = { stroke: ink, w: 0.9 };
  let s = halo('M-24 1.6V-9.6H-11L-7.2 -17.6H12.4L16.2 -9.6H24V1.6Z', K.paper) + shadow(24, ink);
  // the raised hall behind, stone under its own white slab
  s += path('M-10.4 -8.6L-6.6 -15.8H11L14.8 -8.6Z', K.audStone, st);
  s += path('M-8.4 -12.2H12.8', 'none', { stroke: mix(K.audStone, K.paper, 0.35), w: 0.6 });
  s += path(rect(-7.4, -17.1, 11.8, -15.8), K.audSlab, st);
  // low halls and foyer in long courses of rough stone
  s += path(rect(-21.4, -7.3, 21.4, 0), K.audStone, st);
  s += path('M-21.4 -2.4H21.4M-21.4 -4.9H21.4', 'none', { stroke: mix(K.audStone, K.paper, 0.38), w: 0.6 });
  s += path(rect(-9.8, -7.3, 9.8, 0), K.audGlass, st);
  s += path('M-8.2 0V-7.3M-3 0V-7.3M3 0V-7.3M8.2 0V-7.3', 'none', { stroke: K.audSlab, w: 1.15 });
  // the white slab with its deep overhang, red letters on its edge, red steps
  s += path(rect(-23, -9.2, 23, -7.3), K.audSlab, st);
  s += path('M-8.6 -8.25H8.6', 'none', { stroke: K.audRed, w: 0.75, dash: '1.2 .55' });
  s += path(rect(-10.6, 0, 10.6, 1.2), K.audRed, { op: 0.85 });
  s += path('M-23 0.2H23', 'none', { stroke: ink, w: 0.9, cap: 'round' });
  return s;
}

function statue(K) {
  const { ink } = K, st = { stroke: ink, w: 0.85 };
  let s = halo('M-11.6 1.4V-7.6L-3.2 -8.4V-13.6L-2 -14V-21.8H2V-14L3.2 -13.6V-8.4L11.6 -7.6V1.4Z', K.paper) + shadow(11, ink, 0.8);
  // the curved stone wall and its end piers with bronze relief panels
  s += path('M-9.4 0V-4.8Q0 -7.8 9.4 -4.8V0Z', K.memorial, st);
  s += path(rect(-10.8, -6.8, -8.2, 0) + rect(8.2, -6.8, 10.8, 0), K.memorial, st);
  s += path(rect(-10.1, -5.4, -8.9, -1.4) + rect(8.9, -5.4, 10.1, -1.4), K.bronze);
  s += path(rect(-5.2, -1.3, 5.2, 0), K.memorialShade, st);
  // seated bronzes against the pedestal
  s += path('M-2.3 -1.3H-5Q-5.2 -3.6 -3.8 -4.5Q-3 -5.8 -2.3 -5.2Z', K.bronze);
  s += path('M2.3 -1.3H5Q5.2 -3.6 3.8 -4.5Q3 -5.8 2.3 -5.2Z', K.bronze);
  // the pedestal and the standing figure in his long coat and cap
  s += path(rect(-2.3, -12.2, 2.3, -1.3), K.memorial, st);
  s += path(rect(-3, -13.2, 3, -12.2), K.memorial, st);
  s += path('M-1.55 -13.2L-1.25 -18.5Q0 -19.1 1.25 -18.5L1.55 -13.2Z', K.bronze);
  s += path('M-1.25 -18.3L-1.9 -15.4M1.25 -18.3L1.8 -15.6', 'none', { stroke: K.bronze, w: 0.75, cap: 'round' });
  s += `<circle cy="-19.7" r="1.12" fill="${K.bronze}"/>`;
  s += path(rect(-1.15, -21.3, 1.15, -20.5), K.bronze);
  s += path('M-11 0.2H11', 'none', { stroke: ink, w: 0.85, cap: 'round' });
  return s;
}

function gymkhana(K) {
  const { ink } = K, st = { stroke: ink, w: 0.85 };
  let s = halo('M-12 1.4L-11.8 -1.6L-8.6 -12L-6.2 -16H-4.9V-14.2H4.4V-4.4H10.2V1.4Z', K.paper) + shadow(11.5, ink, 0.6);
  // a bat leaning on the stumps, bails on top, the red ball in front
  s += path('M-10.5 -0.9L-8 -0.2L-5.5 -9.9L-8 -10.6Z', K.wood, st);
  s += path('M-6.75 -10.25L-5.9 -14.6', 'none', { stroke: K.woodDark, w: 1.5, cap: 'round' });
  for (const x of [-3.9, -0.6, 2.7]) s += path(rect(x, -12.4, x + 1.2, 0), K.stump, st);
  s += path(rect(-4.1, -13.4, -0.1, -12.5) + rect(-0.4, -13.4, 3.6, -12.5), K.wood, { stroke: ink, w: 0.6 });
  s += `<circle cx="7.6" cy="-1.95" r="1.95" fill="${K.ball}" stroke="${ink}" stroke-width=".8"/>`;
  s += path('M6.4 -3.3Q7.7 -2 8.9 -0.6', 'none', { stroke: K.paper, w: 0.55, dash: '.6 .5' });
  s += path('M-11.6 0.2H10.6', 'none', { stroke: ink, w: 0.85, cap: 'round' });
  return s;
}

const DRAW = { main: [mainBuilding, 74, 56], library: [library, 42, 18], auditorium: [auditorium, 48, 18], statue: [statue, 24, 22], gymkhana: [gymkhana, 24, 16] };
const cache = new Map();

// { w, h, svg }: the pictogram's size in px (around its base centre) and its SVG markup
export function icon(name) {
  if (cache.has(name)) return cache.get(name);
  const d = DRAW[name]; if (!d) return null;
  const ic = { w: d[1], h: d[2], svg: d[0](kit()) };
  cache.set(name, ic);
  return ic;
}
