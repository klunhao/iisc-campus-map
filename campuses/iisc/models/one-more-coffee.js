// One more coffee (OSM w1319188520), the coffee kiosk at the foot of the footbridge, at the
// north-east corner of the Gymkhana cricket ground. The outline (12.6 x 8 m, turned 30 degrees)
// is kept: it holds the kiosk and its terrace.
//
// Seen (look-only): YouTube 2QFTgBSUKMM "IISc Gymkhana detailed tour" (2022-11, from the
// footbridge stairs, at 0:28) and wQsLINjQF64 "IISc Sports Complex ..." (2024-11, from the road,
// 0:12 to 0:26): a small single-storey kiosk, pale grey plaster, under a white flat roof slab
// that reaches well out over the serving end; white-framed windows and a brown double door on
// the long face; at one short end the serving hatch (a band of white-framed windows over a dark
// stone counter, dark menu boards beside it, a small red sign at the corner); a second, slightly
// set-back part at the other end with one window. It stands on a raised grey terrace with broad
// steps down at the serving end, a low wall on the long side, and cafe tables and chairs.
// Which kiosk: no name board is readable in the videos; it is tied to this outline by position
// (the only building at the foot of the footbridge, with the cricket ground beside it).
// Inferred: the sides. The 2022 view is from the bridge stairs (north-east of the outline) and
// shows the door face with the terrace in front, serving end on the left; the 2024 view faces
// the serving end with the bridge stairs behind on the right. So: door face and terrace to the
// north-east, serving end and steps to the south-east. The aerial (trees, and maybe older than
// the kiosk) does not settle it.
// Assumed: sizes (main part about 5 x 4 m, 3 m walls, read off the door), the faces away from
// the cameras (blank), where the kiosk sits inside the outline.
// Not in the map yet: models.html?m=one-more-coffee.
// Local frame: world-aligned (u east, v north), origin at the building centroid; the kiosk is
// drawn in a frame on the outline's west corner, x towards the south-east, y towards the
// north-east.
const P1 = [-373.8, -544.8], P2 = [-362.9, -551.1];     // the outline's south-west edge

const build = (k, C0, b, toLocal) => {
  const C = {
    wall: C0.omcWall || '#c5ccd1', roof: C0.omcRoof || '#f1f0ec', frame: C0.omcFrame || '#f4f3ef', glass: C0.omcGlass || '#4a545c',
    door: C0.omcDoor || '#6b3f2c', terrace: C0.omcTerrace || '#b4b6b3', step: C0.omcStep || '#a5a7a4', counter: C0.omcCounter || '#3a3b3d',
    red: C0.omcSign || '#d8392f', wood: C0.omcWood || '#7a4a30', seat: C0.omcSeat || '#e8dfc9',
  };
  const a = toLocal(P1), q = toLocal(P2), deg = Math.atan2(q[1] - a[1], q[0] - a[0]) * 180 / Math.PI;
  const T = 0.6, H = T + 3.1;                            // terrace top, wall top
  const win = (x0, x1, y, h0, h1, dir) => {              // a window on a wall facing +y (dir 1) or +x (dir 2: x0, x1 are y's, y is x)
    const bx = (u0, u1, d0, d1, z0, z1, c) => (dir === 1 ? k.box(u0, u1, y + d0, y + d1, z0, z1, c) : k.box(y + d0, y + d1, u0, u1, z0, z1, c));
    bx(x0 - 0.08, x1 + 0.08, -0.02, 0.04, h0 - 0.08, h1 + 0.08, C.frame);
    bx(x0, x1, -0.02, 0.06, h0, h1, C.glass);
    if (k.lod > 1) for (let i = 1, n = Math.max(2, Math.round((x1 - x0) / 0.75)); i < n; i++) { const c = x0 + (x1 - x0) * i / n; bx(c - 0.03, c + 0.03, 0.06, 0.08, h0, h1, C.frame); }
  };
  k.frame(a[0], a[1], deg, () => {
    // terrace and steps (serving end)
    k.box(0.4, 11.2, 0.4, 7.6, 0, T, C.terrace);
    for (let i = 0; i < 3; i++) k.box(11.2 + i * 0.38, 11.58 + i * 0.38, 0.4, 7.6, 0, T - (i + 1) * 0.15, C.step);
    k.box(3.2, 11.2, 7.4, 7.6, T, T + 0.45, C.terrace);                                    // low wall, long side
    k.box(0.4, 0.6, 4.2, 7.6, T, T + 0.45, C.terrace);
    // the kiosk: main part and the set-back part
    k.box(5.2, 10.4, 1.0, 4.8, T, H, C.wall);
    k.box(1.6, 5.2, 1.0, 4.0, T, H, C.wall);
    // roof slab, reaching out over the serving end, with its edge beam
    k.box(1.3, 12.0, 0.6, 5.7, H, H + 0.25, C.roof);
    k.box(11.75, 12.0, 0.6, 5.7, H - 0.3, H, C.roof);
    if (k.lod) k.box(10.4, 11.75, 0.6, 0.85, H - 0.3, H, C.roof);
    // long face: window, door, and the set-back part's window
    win(8.0, 9.6, 4.8, T + 1.0, T + 2.2, 1);
    k.box(5.75, 6.85, 4.78, 4.86, T, T + 2.15, C.door);
    win(2.6, 3.8, 4.0, T + 1.0, T + 2.2, 1);
    if (k.lod > 1) k.box(4.3, 4.8, 4.0, 4.12, T + 1.5, T + 2.2, C.frame);                  // meter box
    // serving end: hatch windows over a dark counter, menu boards, red sign
    win(1.7, 4.2, 10.4, T + 1.0, T + 2.2, 2);
    k.box(10.4, 10.78, 1.5, 4.4, T + 0.9, T + 0.98, C.counter);
    if (k.lod) {
      k.box(10.4, 10.46, 1.1, 1.55, T + 1.0, T + 2.4, C.counter);
      k.box(10.4, 10.46, 4.35, 4.7, T + 1.0, T + 2.4, C.counter);
      k.box(9.95, 10.3, 4.8, 4.9, T + 2.35, T + 2.8, C.red);
    }
    // cafe tables and chairs on the terrace
    if (k.lod) for (const [x, y] of [[7.2, 6.0], [9.6, 6.2], [10.2, 2.0], [4.6, 6.2]]) {
      k.cyl(x, y, T, T + 0.72, 0.05, 0.05, C.wood, 5);
      k.cyl(x, y, T + 0.72, T + 0.77, 0.38, 0.38, C.wood, 8);
      if (k.lod > 1) for (const d of [-0.7, 0.7]) {
        k.box(x + d - 0.2, x + d + 0.2, y - 0.2, y + 0.2, T + 0.42, T + 0.47, C.seat);
        k.box(x + d + Math.sign(d) * 0.17, x + d + Math.sign(d) * 0.21, y - 0.2, y + 0.2, T, T + 0.9, C.wood);
      }
    }
  });
};

export default { basis: 'pictures', id: 'w1319188520', name: 'One more coffee', origin: [-366.37, -544.49], deg: 0, build };
