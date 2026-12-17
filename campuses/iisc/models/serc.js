// Supercomputer Education and Research Centre (OSM w37945495).
// The aerial (looked at, not traced) matches the OSM outline: one block under a flat tan roof
// with rows of cooling plant and two walled plant yards on it. On the south side a smaller
// paler roof, about 10 m by 5 m, spans the road that runs along the face.
//
// Seen in the centre's own picture of its entrance (looked at, not kept: serc.iisc.ac.in media
// item "SERC-Building", file SERC-ConnectArticle.png, 2023; the letters SERC are on the building,
// and the road passing under a bridge matches that paler roof, so it is the south face seen from
// the west): rough terracotta-coloured plaster, no stone. The wall is a row of deep upright
// slots between plaster piers, each slot glass over a ribbed maroon panel, above a solid base
// with planter boxes standing out of it. The entrance is a bridge: an upper floor carried over
// the road onto piers on the far side, SERC in dark letters on its beam, four slot windows over
// them; a tiled ramp with steel rails climbs along the wall to the door under it, and stepped
// terracotta planters with clipped hedges face it across the road.
//
// Still assumed: three storeys (the picture is cut off above the first floor, the map height is
// an estimate); the bridge as one floor over the road (its roof looks lower than the main one on
// the aerial); the slots' even spacing (they vary in the picture); the other three faces, taken
// to be like the south one; the plant on the roof is a few plain boxes where the aerial shows
// it. The ramp's rails are left out.
// Not in the map yet: models.html?m=serc.
// Local frame: world-aligned (u east, v north), origin at the building centroid.
import { ringArea } from '../../../src/world3d/landmarks/kit.js';
import { hostelColours, wood, offsetRing } from './parts.js';

const P = { id: 'w37945495', origin: [565.9, -475.3] };
const FRAME = [524, -506, 608, -444];
const PLANT = [[556, -467, 568, -463], [557, -481, 569, -477], [573, -466, 585, -462], [572, -480, 586, -476]];   // x0 y0 x1 y1
const ENTRY = [577.7, -490.3];                 // middle of the bridge on the south face (aerial)
const FL = 3.6, PAR = 0.8, REC = 0.45, PITCH = 2.4, PIER = 1.0;
const BW = 5.2, BD = 5.6, LAND = 0.8;          // bridge half width, its reach over the road; the door's landing above the road

function build(k, C0, b, toLocal) {
  const H = hostelColours(C0);
  const C = { ...H, wall: C0.sercWall || '#cf9068', panel: C0.sercPanel || '#8e3d2f', letters: C0.sercLetters || '#4a3328', roof: H.flatRoof, tile: C0.sercTile || '#b5614d', hedge: C0.sercHedge || '#7fa84f' };
  // Preserve the original three-storey catalogue study. The Astra variant
  // follows the four window rows over the vented plinth in CDS 01, 43, 61.
  const floors = k.cdsDetails ? 4 : 3, plinth = k.cdsDetails ? 1.35 : 0;
  const fp = b.footprint.map(toLocal), top = FL * floors + plinth, rec = k.lod ? REC : 0, n = fp.length;
  const entry = toLocal(ENTRY);

  // body: the glass line set back, piers and a top band out on the outline, parapet and roof
  k.prism(rec ? offsetRing(fp, -rec) : fp, 0, top, C.wall);
  k.prism(offsetRing(fp, 0.1), top, top + 0.18, C.wall);
  k.prism(fp, top + 0.18, top + PAR, C.wall, [offsetRing(fp, -0.25)]);
  k.flat(offsetRing(fp, -0.25), top + 0.22, C.roof);

  // one upright slot: glass over a ribbed maroon panel, on each floor from f0
  const slot = (u0, u1, v, f0, f1, h0 = 0) => {
    for (let f = f0; f < f1; f++) {
      const h = h0 + f * FL;
      k.box(u0, u1, v - 0.02, v + 0.05, h + 0.25, h + 1.3, C.panel);
      k.box(u0, u1, v - 0.02, v + 0.04, h + 1.3, h + FL - 0.55, C.darkGlass);
      if (k.lod > 1) for (let r = 0; r < 3; r++) k.box(u0, u1, v + 0.05, v + 0.08, h + 0.45 + r * 0.3, h + 0.55 + r * 0.3, k.cdsDetails ? '#a75643' : C.wall);
    }
  };

  let pick = 0, best = Infinity;
  for (let i = 0; i < n; i++) { const p = fp[i], q = fp[(i + 1) % n], dd = Math.hypot((p[0] + q[0]) / 2 - entry[0], (p[1] + q[1]) / 2 - entry[1]); if (dd < best) { best = dd; pick = i; } }
  const swap = ringArea(fp) > 0;

  k.edges(fp, (len, i) => {
    const nb = Math.max(1, Math.round(len / PITCH)), p = len / nb;
    if (!k.lod) { for (let f = 0; f < floors; f++) k.box(p * 0.4, len - p * 0.4, -0.02, 0.04, plinth + f * FL + 1.3, plinth + f * FL + FL - 0.55, C.darkGlass); }
    else {
      k.box(0, len, -REC, 0, top - 0.5, top, C.wall);                                    // top band
      k.box(0, len, -REC, 0.02, 0, 1.0, C.wall);                                          // solid base
      for (let j = 0; j <= nb; j++) { const u0 = j === 0 ? 0 : j === nb ? len - PIER : j * p - PIER / 2; k.box(u0, u0 + PIER, -REC, 0, 0, top, C.wall); }
      for (let j = 0; j < nb; j++) {
        const l=j*p+PIER/2, r=(j+1)*p-PIER/2;
        if(k.cdsDetails && ((i===pick && j>=nb-3) || (i===0 && j<2))) {
          k.box(j*p,(j+1)*p,-REC,0,0,top,C.wall);
          continue;
        }
        slot(l,r,-REC,0,floors,plinth);
        if(k.cdsDetails){
          k.box(l,r,-REC,0,0,plinth+0.25,C.wall);
          k.box(l+0.23,r-0.23,0,0.03,0.58,0.93,C.darkGlass);
          for(let f=1;f<floors;f++){
            const z=plinth+f*FL;
            k.box(l,r,-REC,0,z-0.55,z+0.26,C.wall);
            if(j%3===1) k.box(l,r,-REC,0,z+0.24,z+2.2,C.wall);
          }
          if(j%3===1) k.box(l,r,-REC,0.03,0.4,plinth+2.29,C.panel);
        }
      }
      for (let j = 1; j < nb - 1; j += 3) {                                               // planter boxes standing out of the base
        k.box(j * p - 0.2, (j + 1) * p + 0.2, 0, 0.9, 0.35, 1.25, C.wall);
        k.box(j * p, (j + 1) * p, 0.15, 0.75, 1.25, 1.45, C.hedge);
      }
    }
    if (i !== pick) return;

    // ---- the entrance: an upper floor bridging the road, the ramp, the planters ----
    let a = fp[i], q = fp[(i + 1) % n]; if (swap) [a, q] = [q, a];
    const c = ((entry[0] - a[0]) * (q[0] - a[0]) + (entry[1] - a[1]) * (q[1] - a[1])) / len;
    const w = q[0] < a[0] ? 1 : -1;                                                      // +u side that is west
    const under = plinth + FL - 0.35, bt = plinth + 2 * FL;
    k.box(c - BW, c + BW, -0.1, BD, under, bt, C.wall);
    k.box(c - BW - 0.1, c + BW + 0.1, 0, BD + 0.1, bt, bt + 0.18, C.wall);
    k.box(c - BW, c + BW, 0, BD, bt + 0.18, bt + PAR, C.wall);
    k.box(c - BW + 0.25, c + BW - 0.25, 0.25, BD - 0.25, bt + PAR - 0.5, bt + PAR - 0.45, C.roof);
    for (const s of [-1, 1]) k.box(c + s * BW - (s > 0 ? 1.2 : 0), c + s * BW + (s > 0 ? 0 : 1.2), BD - 1.1, BD, 0, under, C.wall);   // piers across the road
    if (k.lod) {
      const face = (wide, name) => {                                                     // one face of the bridge, in its own frame
        if(k.cdsDetails && name){
          for(let j=0;j<6;j++){
            const u=(j+0.5)*wide/6;
            if(j===1 || j===4) k.box(u-0.34,u+0.34,0,0.06,bt-1.16,bt-0.55,C.darkGlass);
            else slot(u-0.33,u+0.33,0,0,1,FL+plinth);
          }
          k.text('CDS',wide*0.75,bt-2.33,0.32,0.02,0.045,C.letters);
          k.text('SERC',wide/2,under+0.12,0.34,0.02,0.045,C.letters);
          return;
        }
        const m = Math.max(2, Math.round(wide / 1.35)), pp = wide / m;
        for (let j = 0; j < m; j++) slot(j * pp + 0.3, (j + 1) * pp - 0.3, 0, 0, 1, FL+plinth);
        if (name && (k.cdsDetails || k.lod > 1)) k.text('SERC', wide / 2, under + 0.25, 0.45, 0.02, 0.04, C.letters);
        else if (name) k.box(wide / 2 - 1.1, wide / 2 + 1.1, 0, 0.04, under + 0.25, under + 0.7, C.letters);
      };
      k.frame(c - BW, 0, 90, () => face(BD, true));
      k.frame(c + BW, BD, -90, () => face(BD, true));
      k.frame(c - BW, BD, 0, () => face(2 * BW, false));
    }
    // the door on its landing under the bridge, steps to the road, the ramp rising from the west
    k.box(c - 2.2, c + 2.2, -REC, 0.02, 0, under, C.wall);
    k.box(c - 1.0, c + 1.0, 0.02, 0.08, LAND, LAND + 2.3, C.darkGlass);
    k.box(c - 3.2, c + 3.2, 0, 2.4, 0, LAND, C.tile);
    for (let s = 0; s < 3; s++) k.box(c - 2.4, c + 2.4, 2.4 + s * 0.35, 2.75 + s * 0.35, 0, LAND * (1 - (s + 1) / 4), C.tile);
    const r0 = c + w * 3.2, r1 = c + w * 17;
    k.poly([[r0, 0.9, LAND], [r1, 0.9, 0.02], [r1, 2.4, 0.02], [r0, 2.4, LAND]], C.tile, [(r0 + r1) / 2, 1.6, -5]);
    k.poly([[r0, 2.4, 0], [r1, 2.4, 0], [r1, 2.4, 0.02], [r0, 2.4, LAND]], C.concrete, [(r0 + r1) / 2, 0, 0.3]);
    if (k.cdsDetails) {
      // Side lettering sits on the bridge. The full names are at the
      // street corner, on the wall and on a separate dark lawn sign.
      const metal='#414747';
      k.box(len-6.6,len-0.4,0,0.13,2.16,3.84,'#895e51');
      for(const [j,line] of ['SUPERCOMPUTER','EDUCATION AND','RESEARCH CENTRE'].entries())
        k.text(line,len-3.5,3.32-j*0.49,0.34,0.13,0.04,'#392f29');
      for (const v of [0.94,2.35]) {
        for (let j=0;j<=10;j++) {
          const u=r0+(r1-r0)*j/10, h=LAND-(LAND-0.02)*j/10;
          k.cyl(u,v,h,h+1.01,0.034,0.034,metal,6);
        }
        for (const h of [0.54,1]) {
          const pts=[[r0,v,LAND+h],[r1,v,0.02+h],[r1,v,0.08+h],[r0,v,LAND+h+0.06]];
          for(const side of [-1,1]) k.poly(pts,metal,[c,v+side,0]);
        }
      }
    }
    if (k.lod) for (let s = 0; s < 3; s++) {                                              // stepped planters across the road, west of the piers
      const u0 = c + w * (BW + 0.6 + s * 3.4), u1 = u0 + w * 3.2, hh = 1.5 - s * 0.4;
      k.box(Math.min(u0, u1), Math.max(u0, u1), BD - 0.6, BD + 2.6, 0, hh, C.wall);
      k.box(Math.min(u0, u1) + 0.25, Math.max(u0, u1) - 0.25, BD - 0.35, BD + 2.35, hh, hh + 0.45, C.hedge);
    }
  });

  if (k.lod) for (const [x0, y0, x1, y1] of PLANT) { const [a0, b0] = toLocal([x0, y0]), [a1, b1] = toLocal([x1, y1]); k.box(a0, a1, b0, b1, top + 0.2, top + 2.0, C.concrete); k.box(a0 + 0.5, a1 - 0.5, b0 + 0.5, b1 - 0.5, top + 2.0, top + 2.3, C.vent); }
  const [x0, y0] = toLocal([FRAME[0], FRAME[1]]), [x1, y1] = toLocal([FRAME[2], FRAME[3]]);
  wood(k, [x0, y0, x1, y1], [fp], [[entry[0], entry[1] - 6, 15], [entry[0] - 14, entry[1] - 5, 13]], C, { seed: 223 });
}

export default { basis: 'pictures', id: P.id, name: 'Supercomputer Education and Research Centre', origin: P.origin, deg: 0, build };
