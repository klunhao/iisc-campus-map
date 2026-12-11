// Signal Processing building, ECE (OSM w346811798). The OSM outline is a C about 6 m west of the
// roofs and opening the wrong way round the yard; the plan here is redrawn from the aerial
// (looked at, not traced, good to about 3 m): two long flat-roofed blocks joined at the east
// end, round a narrow yard that opens west; solar panels cover the north block's roof, and a
// pale sheet roof runs along the south block's north edge. Two storeys from the map (OSM
// levels), and in the video.
//
// Seen in a walk round the department (looked at, not kept: YouTube J-klHGY78ak, "ECE Tour ||
// IISc Bangalore || Indian Institute of Science", 2021, 0:47 to 1:10; the canopy's own board
// reads SIGNAL PROCESSING / DEPARTMENT OF ECE, so it is this building):
// two storeys; walls of buff dressed stone blocks like the ECE main building, with upright
// window strips let into them (a window on each floor, a pale panel between); one end face of
// pale blue-grey plaster with a band of windows on each floor and a thin teal sunshade over the
// lower band; the sunshade runs on into a flat entrance canopy on thin posts whose teal fascia
// carries the name in white letters, a dark door under it, a stone wall rising on its far side,
// a pale blue sheet roof behind; a globe lamp on a post beside the drive.
//
// Still assumed: which faces these are. The walk comes up the drive from the south with the
// building on its right and the morning sun behind it, so the plaster face is taken as the
// south block's west end, the canopy as the mouth of the yard and the stone wall beyond as the
// north block's west end. The low lobby closing the yard mouth, the spacing of the window
// strips and every face not in the video (north, east, yard) are guesses that repeat the stone
// wall.
// Not in the map yet: models.html?m=spl.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { PAT } from '../../../src/world3d/landmarks/kit.js';
import { hostelColours, shell, solar, wood, offsetRing } from './parts.js';

const RING = [[42, 165.5], [76.5, 160.5], [77, 132], [40.5, 134], [40.5, 145], [68, 144], [68, 151], [42, 152.5]];   // campus metres, from the aerial
const FRAME = [24, 120, 90, 176];
const FL = 3.7, FLOORS = 2, PL = 0.3;
const MOUTH = [40.5, 145], MOUTH_W = 7.5;     // the yard mouth: its south corner, and its width going north
const WEST_END = [40.5, 139.5];               // middle of the plaster face
const PITCH = 3.8, STRIP = 1.5;

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, stone: C0.splStone || '#b8aa8c', plaster: C0.splPlaster || '#c9d3d6', panel: C0.splPanel || '#dfe3e0', teal: C0.splTeal || '#1f7f7a',
    sheet: C0.splSheet || '#b7c6d2', door: C0.splDoor || '#5b3a2a', post: C0.splPost || '#d9d9d4' };
  k.pattern(C.stone, PAT.blocks);
  const fp = RING.map(toLocal), top = PL + FL * FLOORS;
  const near = (i, d) => { const p = fp[i], q = fp[(i + 1) % fp.length]; return Math.hypot((p[0] + q[0]) / 2 - d[0], (p[1] + q[1]) / 2 - d[1]) < 1.5; };
  const west = toLocal(WEST_END);

  k.prism(offsetRing(fp, 0.3), 0, PL, C.stone);
  k.lift(PL, () => {
    shell(k, fp, [], { fl: FL, floors: FLOORS, wall: C.stone, trim: C.trim, roof: C.concrete, parapet: C.stone });
    k.edges(fp, (len, i) => {
      if (near(i, west)) {
        // the plaster end: a band of windows on each floor, teal sunshade over the lower one
        k.box(0, len, 0, 0.06, 0, FL * FLOORS, C.plaster);
        for (let f = 0; f < FLOORS; f++) {
          const h = f * FL + 1.1;
          k.box(0.7, len - 0.7, 0.06, 0.1, h, h + 1.3, C.glass);
          if (k.lod > 1) for (let u = 0.7; u <= len - 0.69; u += (len - 1.4) / 7) k.box(u - 0.04, u + 0.04, 0.1, 0.13, h, h + 1.3, C.panel);
        }
        k.box(-0.2, len + 0.2, 0, 0.7, 2.55, 2.7, C.teal);
        return;
      }
      if (len < 5) return;
      // stone walls: upright window strips
      const n = Math.max(1, Math.round(len / PITCH)), p = len / n;
      if (!k.lod) { for (let f = 0; f < FLOORS; f++) k.box(p * 0.3, len - p * 0.3, -0.02, 0.04, f * FL + 1.1, f * FL + 2.4, C.glass); return; }
      for (let j = 0; j < n; j++) {
        const c = (j + 0.5) * p;
        k.box(c - STRIP / 2, c + STRIP / 2, -0.02, 0.04, 0.9, FL + 2.5, C.panel);
        for (let f = 0; f < FLOORS; f++) {
          k.box(c - STRIP / 2 + 0.1, c + STRIP / 2 - 0.1, 0.04, 0.07, f * FL + 1.1, f * FL + 2.4, C.glass);
          if (k.lod > 1) k.box(c - 0.03, c + 0.03, 0.07, 0.09, f * FL + 1.1, f * FL + 2.4, C.panel);
        }
      }
    });
  });

  // roofs: solar panels on the north block, the sheet roof along the south block's north edge
  const N = [[44, 153.5], [75.5, 152], [75.5, 161], [44, 164]].map(toLocal);
  solar(k, N, [], top + 0.22, C.solar);
  const [a0, b0] = toLocal([41, 140.5]), [a1, b1] = toLocal([67.5, 144]);
  k.box(a0, a1, b0, b1, top + 0.23, top + 0.3, C.sheet);

  // the entrance at the yard mouth: u runs north along the mouth, +v is west, towards the drive
  const m = toLocal(MOUTH), W = MOUTH_W;
  k.frame(m[0], m[1], 90, () => {
    k.box(0, W, -4.5, -1.5, 0, 3.2, C.plaster);                                  // low lobby closing the yard
    k.box(W / 2 - 1.0, W / 2 + 1.0, -1.5, -1.44, PL, 2.5, C.door);
    k.box(-0.2, W + 0.2, -1.5, 3.0, 2.9, 3.08, C.trim);                          // canopy slab
    k.box(-0.25, W + 0.25, 3.0, 3.1, 2.75, 3.4, C.teal);                         // fascia with the name
    for (const u of [-0.25, W + 0.15]) k.box(u, u + 0.1, 0, 3.0, 2.75, 3.4, C.teal);
    if (k.lod > 1) k.text('SIGNAL PROCESSING', W / 2, 2.95, 0.3, 3.1, 0.03, C.signText, 0.85);
    else if (k.lod) k.box(W / 2 - 2.8, W / 2 + 2.8, 3.1, 3.12, 2.98, 3.22, C.signText);
    for (const u of [0.25, W - 0.25]) k.cyl(u, 2.7, 0, 2.9, 0.09, 0.09, C.post, 6);
    k.box(0, W, -1.5, 3.3, 0, 0.12, C.paver);
    if (k.lod) { k.cyl(-2.5, 5, 0, 3.2, 0.06, 0.06, C.rail, 5); k.sphere(-2.5, 5, 3.4, 0.28, C.trim, 8, 6); }   // globe lamp
  });

  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[m[0] - 8, m[1] + W / 2, 15]], C, { seed: 501 });
}

export default { basis: 'pictures', id: 'w346811798', name: 'Signal Processing Lab, ECE', origin: [54.7,145.9], deg: 0, build };
