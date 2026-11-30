// building=construction footprints (owner: buildings): drawn as quiet building sites, not
// finished blocks (CONTRACT.md: "low bare slabs"). A bare-earth pad on the footprint; on the
// bigger ones a pale ground slab a little inside it and a site cabin by the edge. No frames,
// column grids, starter bars, formwork or cranes: none of that is in the data, and from above it
// was the loudest thing on the campus. Plots outside a mapped landuse=construction area also get
// a pale sheet hoarding (ground.js fences the mapped areas).

import { offsetRing, inside, distToRings, toWorld } from './geom.js';

export function buildSite(W, o) {
  // o = { ring, holes, obb, area, rand, cols: THREE.Colors { earth, earthSide, concrete, concreteDark,
  //       cabin, cabinRoof, hoarding, hoardingCap }, fenced }
  const { ring, holes, obb, rand, cols: c } = o;
  let top = 1;
  // earth pad
  W.mode(0); W.col(c.earthSide); W.walls(ring, 0, 0.3, 0, 0);
  for (const h of holes) W.walls(h, 0, 0.3, 0, 0);
  W.mode(-4); W.col(c.earth); W.cap(ring, holes, 0.3, true, 'world'); W.mode(0);
  W.ringLines(ring, 0.3);

  if (o.fenced) {
    const f = offsetRing(ring, -1.6) || ring;
    W.mode(0); W.col(c.hoarding); W.walls(f, 0, 2.0, 0, 0); W.walls(f, 0, 2.0, 0, 0, true);
    W.col(c.hoardingCap); W.ringLines(f, 2.0); W.ringLines(f, 0.05);
    top = 2;
  }
  if (o.area < 380) return top;

  // the ground slab, a little inside the plot
  const base = offsetRing(ring, 1.8) || ring, SL = 0.8;
  W.mode(0); W.col(c.concreteDark); W.walls(base, 0.3, SL, 0, 0);
  W.col(c.concrete); W.cap(base, [], SL, true);
  W.ringLines(base, SL);

  // site cabin by the edge of the plot
  if (o.area > 900) {
    const L = obb.s1 - obb.s0;
    for (let k = 0; k < 30; k++) {
      const s = obb.s0 + (0.08 + 0.84 * rand()) * L, t = obb.t0 + (0.08 + 0.84 * rand()) * (obb.t1 - obb.t0);
      const p = toWorld(s, t, obb);
      if (!inside(p, ring, holes) || inside(p, base, []) || distToRings(p, ring, holes) < 1.6) continue;
      W.box(p[0], p[1], obb.ax, obb.ay, 2.9, 1.2, 0.3, 2.8, c.cabin, c.cabinRoof);
      top = Math.max(top, 2.8);
      break;
    }
  }
  return top;
}
