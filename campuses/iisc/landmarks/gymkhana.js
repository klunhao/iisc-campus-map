// IISc Gymkhana grounds, south-west of C V Raman Road past the covered footbridge (OSM w37930147):
// the surfaces OSM tags but the engine draws as plain lawn (ref/landmarks.md §5).
//
//   Cricket ground   w27286098    a red running track round the oval, terraced galleries on the north-east
//   Football ground  w1319188526  artificial turf (OSM surface=artificial_turf), dark green
//   Hockey ground    w26983364    artificial turf, a brighter green
//   Tennis courts    w346876301, w1319188525   blue hard courts on a green surround
//   Floodlights      four masts round the oval, six lamp poles round the turf pitches
//   Nets             a tall ball-stop net all round each turf pitch
//
// Shapes are read off the aerial (Google satellite, looked at only, nothing traced into OSM) with a
// 10 m grid in campus metres; ±3 m. Nothing is claimed: these are areas, not buildings.
//
// Local frame: world-aligned (u = east, v = north), origin at the oval's centre.

export const GYM = {
  origin: [-442.5, -615],
  cricket: 'w27286098', football: 'w1319188526', hockey: 'w26983364', tennis: ['w346876301', 'w1319188525'],
};

// Check the source ring before enrichment replaces it with the model's ellipse.
export function gymkhanaInPlace(areas) {
  const ring = areas?.find(a => a.id === GYM.cricket)?.ring;
  if (!ring || ring.length < 3) return false;
  const [x, y] = ring.reduce(([sx, sy], [x, y]) => [sx + x, sy + y], [0, 0]);
  return Math.hypot(x / ring.length - GYM.origin[0], y / ring.length - GYM.origin[1]) <= 12;
}

// the running track: an ellipse round the cricket field; outer edge from the aerial
// (x -511.5..-373.5, y -537.5..-692.5), 8 m wide (six lanes and a kerb)
export const OVAL = { c: GYM.origin, a: 69, b: 77.5, w: 8 };
// the turf pitches as the aerial shows them (OSM's football ring stops 13 m short on the east)
export const TURF = {
  football: [[-607, -524], [-507, -524], [-507, -470], [-607, -470]],
  hockey: [[-605, -585], [-513, -585], [-513, -530], [-605, -530]],
};
// the red paving round and between the two turf pitches, and its run east to the track
export const APRON = [[-612, -590], [-500, -590], [-500, -466], [-612, -466]];
// the tennis enclosure (green) and its two blue courts
export const TENNIS = {
  pad: [[-497, -526], [-460, -526], [-460, -481], [-497, -481]],
  courts: [[[-494, -520], [-483, -520], [-483, -487], [-494, -487]], [[-475, -520], [-464, -520], [-464, -487], [-475, -487]]],
};
// the terraced galleries outside the track, from just north of east round to north (degrees from east)
export const GALLERY = { from: 8, to: 92, steps: 4, depth: 1.25, rise: 0.45 };
// floodlights: counts, heights and lamps from IISc's tender IISc/Tender-ELE-4/2022-23 (Feb 2023), its
// bill of quantities [cited]: cricket 4 masts of 30 m with 36 lamps each, football 4 of 20 m with
// 16, hockey 8 of 16 m with 8; tubular steel masts with a head frame.
// Oval: masts at these bearings from the centre (degrees from east), `out` metres outside the
// track. The aerial shows lamp-frame marks at 120, 217 and 298 [looked]; one mast stands by the
// Gymkhana building (Commons photo IISc_Gymkhana, 2024) [photo], its bearing 35 is a [guess].
// Pitches: masts along both long sides, lamps facing the pitch. North of the football pitch at
// x -585 and -528, south of the hockey pitch at about -577, -548 and -519: their shadows [looked];
// the strip between the pitches carries a row of shadows, read as the other side's masts [looked];
// the exact x of each is ±4 m.
export const LIGHTS = {
  oval: { at: [35, 120, 217, 298], out: 7, h: 30, lamps: [6, 6] },
  pitches: [
    { h: 20, lamps: [4, 4], face: -90, at: [[-585, -467.5], [-528, -467.5]] },                       // football, north side
    { h: 20, lamps: [4, 4], face: 90, at: [[-585, -525.6], [-528, -525.6]] },                        // football, the strip
    { h: 16, lamps: [4, 2], face: -90, at: [[-598, -528.4], [-573, -528.4], [-546, -528.4], [-519, -528.4]] },   // hockey, the strip
    { h: 16, lamps: [4, 2], face: 90, at: [[-598, -587.5], [-573, -587.5], [-546, -587.5], [-519, -587.5]] },    // hockey, south side
  ],
};
// ball-stop nets. Turf pitches: on their edges, the dark fence line on the aerial [looked]. Oval: a
// cage on the track's outer edge, the dotted line of posts round it on the aerial [looked], and a
// visitor who knows the ground [looked]. Heights and gates are a [guess].
export const NETS = { pitch: 7, oval: 6, pole: 6, mesh: 1.2, ovalAt: 0.4 };

export const COLOURS = {
  track: '#c4735c', trackEdge: '#a95d49', lane: '#efe2d6',
  turfFootball: '#4f8b64', turfHockey: '#5e9f62', turfLine: '#eef3ea',
  apron: '#c99a82', tennisPad: '#6aa889', tennisCourt: '#5b6eab', gallery: '#bdb5a8', galleryEdge: '#9c9488',
  mast: '#a7adab', lampFrame: '#7d8582', lamp: '#f3edcf', netPole: '#5c6662', net: '#43504b',
};

// where each oval mast stands, and the bearing of the field from it
export function masts() {
  const { at, out } = LIGHTS.oval;
  return at.map((d) => {
    const t = (d * Math.PI) / 180, x = OVAL.c[0] + (OVAL.a + out) * Math.cos(t), y = OVAL.c[1] + (OVAL.b + out) * Math.sin(t);
    return { x, y, face: (Math.atan2(OVAL.c[1] - y, OVAL.c[0] - x) * 180) / Math.PI };
  });
}

export function ellipse(a, b, { c = OVAL.c, t0 = 0, t1 = 360, n = 96 } = {}) {
  const pts = [], full = t1 - t0 >= 360;
  const m = full ? n : Math.max(2, Math.round((n * (t1 - t0)) / 360));
  for (let i = 0; i < (full ? m : m + 1); i++) {
    const t = ((t0 + ((t1 - t0) * i) / m) * Math.PI) / 180;
    pts.push([c[0] + a * Math.cos(t), c[1] + b * Math.sin(t)]);
  }
  return pts;
}

// a band between two concentric ellipse arcs, as one closed ring
function arcBand(r0, r1, t0, t1) {
  const outer = ellipse(OVAL.a + r1, OVAL.b + r1, { t0, t1, n: 120 });
  const inner = ellipse(OVAL.a + r0, OVAL.b + r0, { t0, t1, n: 120 }).reverse();
  return [...outer, ...inner];
}

const Y = 0.26;

// a net along a closed run of points (model frame), from h0 up to h1: poles every NETS.pole
// metres, a top cable and a low rail; at detail the mesh: strands every NETS.mesh metres
function netRun(k, pts, h0, h1, C) {
  const e = 0.025, M = NETS.mesh;
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length], len = Math.hypot(c - a, d - b);
    if (len < 0.05) continue;
    const deg = (Math.atan2(d - b, c - a) * 180) / Math.PI;
    k.frame(a, b, deg, () => {
      k.box(0, len, -e, e, h1 - 0.08, h1, C.net);
      k.box(0, len, -e, e, h0 + 0.9, h0 + 0.96, C.net);
      if (!k.lod) return;
      for (let h = h0 + 0.96 + M; h < h1 - 0.2; h += M) k.box(0, len, -e, e, h - 0.025, h + 0.025, C.net);
      const n = Math.max(1, Math.round(len / M));
      for (let j = 1; j < n; j++) k.box((len * j) / n - e, (len * j) / n + e, -e, e, h0 + 0.96, h1, C.net);
    });
  }
  // poles, evenly along the whole run
  let carry = 0;
  for (let i = 0; i < pts.length; i++) {
    const [a, b] = pts[i], [c, d] = pts[(i + 1) % pts.length], len = Math.hypot(c - a, d - b);
    for (let t = carry; t < len; t += NETS.pole) k.cyl(a + ((c - a) * t) / len, b + ((d - b) * t) / len, 0, h1 + 0.2, 0.08, 0.07, C.netPole, 6);
    carry = (carry - len) % NETS.pole; if (carry < 0) carry += NETS.pole;
  }
}          // above ground.js's flat fills (PACKS.md: other modules at Y >= 0.25)

// L: localizer(GYM.origin, 0), campus metres -> the model's frame
export function buildGymkhana(k, C0, L) {
  const C = { ...COLOURS, ...(C0.gymkhana || {}) };
  const loc = (r) => r.map(L);
  // red paving, then the two turf pitches on it, then their lines
  k.flat(loc(APRON), Y, C.apron);
  k.flat(loc(TURF.football), Y + 0.02, C.turfFootball);
  k.flat(loc(TURF.hockey), Y + 0.02, C.turfHockey);
  // the running track and its kerb
  const out = ellipse(OVAL.a, OVAL.b), inn = ellipse(OVAL.a - OVAL.w, OVAL.b - OVAL.w);
  k.prism(loc(ellipse(OVAL.a + 0.3, OVAL.b + 0.3)), 0, Y + 0.05, C.trackEdge, [loc(out)]);
  k.flat(loc(out), Y + 0.02, C.track, [loc(inn)]);
  k.prism(loc(inn), 0, Y + 0.08, C.trackEdge, [loc(ellipse(OVAL.a - OVAL.w - 0.3, OVAL.b - OVAL.w - 0.3))]);
  // tennis: the green enclosure and the blue courts
  k.flat(loc(TENNIS.pad), Y + 0.01, C.tennisPad);
  for (const c of TENNIS.courts) k.flat(loc(c), Y + 0.03, C.tennisCourt);
  // terraced galleries, stepping up away from the track
  const G = GALLERY;
  for (let i = 0; i < G.steps; i++) {
    const r0 = 0.6 + i * G.depth;
    k.prism(loc(arcBand(r0, r0 + G.depth, G.from, G.to)), 0, Y + (i + 1) * G.rise, i % 2 ? C.galleryEdge : C.gallery);
  }
  // floodlight masts: a tapering steel shaft and a head frame of lamps facing the field
  const mast = (u, v, deg, H, [cols, rows], big) => k.frame(u, v, deg, () => {
    const lw = big ? 0.95 : 0.7, lh = big ? 0.6 : 0.5, gap = big ? 0.12 : 0.1;
    const W = cols * (lw + gap) + gap, Hh = rows * (lh + gap) + gap;
    k.cyl(0, 0, 0, H - Hh * 0.5, big ? 0.5 : 0.3, big ? 0.22 : 0.15, C.mast, 10);
    k.box(-0.15, 0.25, -W / 2, W / 2, H - Hh, H, C.lampFrame);
    if (k.lod) for (let r = 0; r < rows; r++) for (let q = 0; q < cols; q++) {
      const v0 = -W / 2 + gap + q * (lw + gap), h0 = H - Hh + gap + r * (lh + gap);
      k.box(0.25, 0.42, v0, v0 + lw, h0, h0 + lh, C.lamp);
    }
  });
  for (const m of masts()) { const [u, v] = L([m.x, m.y]); mast(u, v, m.face, LIGHTS.oval.h, LIGHTS.oval.lamps, true); }
  for (const g of LIGHTS.pitches) for (const p of g.at) { const [u, v] = L(p); mast(u, v, g.face, g.h, g.lamps, false); }
  // ball-stop nets: poles, a top cable and a rail; at detail, the mesh as thin strands
  for (const rect of Object.values(TURF)) netRun(k, rect.map(L), Y, Y + NETS.pitch, C);
  netRun(k, ellipse(OVAL.a + NETS.ovalAt, OVAL.b + NETS.ovalAt, { n: 120 }).map(L), Y, Y + NETS.oval, C);
  if (!k.lod) return;
  // lane lines
  for (let i = 1; i < 6; i++) {
    const r = -OVAL.w + 0.6 + (i * (OVAL.w - 1.2)) / 6;
    k.flat(loc(arcBand(r - 0.06, r + 0.06, 0, 360)), Y + 0.04, C.lane);
  }
  // pitch lines on the turf (halfway lines, boxes and circles)
  for (const [name, rect] of Object.entries(TURF)) lines(k, rect, name, C.turfLine, loc);
  for (const c of TENNIS.courts) {
    const [[x0, y0], [x1, , ], [, y1]] = [c[0], c[1], c[2]];
    const band = (pts) => k.flat(loc(pts), Y + 0.05, C.turfLine);
    band([[x0, y0], [x1, y0], [x1, y0 + 0.1], [x0, y0 + 0.1]]); band([[x0, y1 - 0.1], [x1, y1 - 0.1], [x1, y1], [x0, y1]]);
    band([[x0, y0], [x0 + 0.1, y0], [x0 + 0.1, y1], [x0, y1]]); band([[x1 - 0.1, y0], [x1, y0], [x1, y1], [x1 - 0.1, y1]]);
    const ym = (y0 + y1) / 2; band([[x0 - 0.5, ym - 0.05], [x1 + 0.5, ym - 0.05], [x1 + 0.5, ym + 0.05], [x0 - 0.5, ym + 0.05]]);
  }
}

// markings on a rectangle running east-west: touchlines, halfway line, centre circle, and at
// each end a box (football) or a shooting circle (hockey)
function lines(k, rect, name, colour, loc) {
  const x0 = rect[0][0] + 1.5, x1 = rect[1][0] - 1.5, y0 = rect[0][1] + 1.5, y1 = rect[2][1] - 1.5;
  const t = 0.12, h = Y + 0.05, xm = (x0 + x1) / 2, ym = (y0 + y1) / 2;
  const box = (a, b, c, d) => k.flat(loc([[a, c], [b, c], [b, d], [a, d]]), h, colour);
  box(x0, x1, y0, y0 + t); box(x0, x1, y1 - t, y1); box(x0, x0 + t, y0, y1); box(x1 - t, x1, y0, y1);
  box(xm - t / 2, xm + t / 2, y0, y1);
  const ringAt = (cx, cy, r, t0, t1) => {
    const o = [], n = 40;
    for (let i = 0; i <= n; i++) { const a = ((t0 + ((t1 - t0) * i) / n) * Math.PI) / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    const inner = o.map(([x, y]) => [cx + (x - cx) * (r - t) / r, cy + (y - cy) * (r - t) / r]).reverse();
    k.flat(loc([...o, ...inner]), h, colour);
  };
  if (name === 'football') {
    ringAt(xm, ym, 9.15, 0, 359);
    const bw = Math.min(40.3, y1 - y0 - 4) / 2;
    for (const [e, s] of [[x0, 1], [x1, -1]]) {
      const a = e, b = e + s * 16.5;
      box(Math.min(a, b), Math.max(a, b), ym - bw, ym - bw + t); box(Math.min(a, b), Math.max(a, b), ym + bw - t, ym + bw);
      box(Math.min(b, b + s * t), Math.max(b, b + s * t), ym - bw, ym + bw);
    }
  } else {
    for (const [e, s] of [[x0, 1], [x1, -1]]) {
      ringAt(e, ym, 14.63, s > 0 ? -90 : 90, s > 0 ? 90 : 270);
      const q = e + s * 22.9; box(Math.min(q, q + t), Math.max(q, q + t), y0, y1);   // the 23 m line
    }
  }
}

// the same, from above, for the 2D map (plan.landuse in plan.js)
export function paintGymkhana(data, { list, layer, addRing, addCircle, ink, mix, dim = (c) => c }) {
  // the grounds' real colours, quieter to sit in the plan, and dimmed with it in dark mode
  const C = Object.fromEntries(Object.entries(COLOURS).map(([k, c]) => [k, /^#[0-9a-f]{6}$/i.test(c) ? dim(mix(c, '#dfe4d2', 0.28)) : c]));
  addRing(layer(list, { fill: C.apron }), APRON);
  addRing(layer(list, { fill: C.turfFootball }), TURF.football);
  addRing(layer(list, { fill: C.turfHockey }), TURF.hockey);
  addRing(layer(list, { fill: C.tennisPad }), TENNIS.pad);
  const court = layer(list, { fill: C.tennisCourt });
  for (const c of TENNIS.courts) addRing(court, c);
  addRing(layer(list, { fill: C.gallery, stroke: mix(C.gallery, ink, 0.35), width: (k) => Math.max(0.5, Math.min(1, 1.4 / k)) }),
    arcBand(0.6, 0.6 + GALLERY.steps * GALLERY.depth, GALLERY.from, GALLERY.to));
  const net = layer(list, { stroke: C.net, strokeAlpha: 0.7, width: (k) => Math.max(0.15, Math.min(0.5, 0.9 / k)) });
  for (const r of Object.values(TURF)) addRing(net, r);
  const lamp = layer(list, { fill: C.mast, stroke: ink, width: (k) => Math.max(0.15, Math.min(0.5, 0.9 / k)) });
  for (const m of masts()) addCircle(lamp, m.x, m.y, 1.4);
  for (const g of LIGHTS.pitches) for (const [x, y] of g.at) addCircle(lamp, x, y, 0.8);
  addRing(net, ellipse(OVAL.a + NETS.ovalAt, OVAL.b + NETS.ovalAt));
  addRing(layer(list, { fill: C.track, stroke: C.trackEdge, width: (k) => Math.max(0.5, Math.min(1.1, 1.6 / k)), rule: 'evenodd' }),
    ellipse(OVAL.a, OVAL.b), [ellipse(OVAL.a - OVAL.w, OVAL.b - OVAL.w)]);
}
