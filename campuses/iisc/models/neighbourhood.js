import { within, parking, shopIds } from './district.js';

// Clip each centreline to the same window, including segments that cross both edges.
function segment(bounds,k, [x,y], [u,v], road) {
  const dx = u-x, dy = v-y;
  let lo = 0, hi = 1;
  for (const [p,d,a,b] of [[x,dx,bounds[0],bounds[2]], [y,dy,bounds[1],bounds[3]]]) {
    if (!d) { if (p<a || p>b) return; continue; }
    lo = Math.max(lo, ((d>0 ? a : b)-p)/d);
    hi = Math.min(hi, ((d>0 ? b : a)-p)/d);
  }
  if (lo >= hi) return;
  const w = road.width / 2, len = Math.hypot(dx,dy)*(hi-lo);
  const walk = ['footway','steps','path'].includes(road.kind);
  k.frame(x+lo*dx,y+lo*dy,Math.atan2(dy,dx)*180/Math.PI,() => {
    k.box(-0.2,len+0.2,-w,w,0,walk ? 0.055 : 0.035,walk ? '#cfba98' : '#898580');
  });
}

export function neighbourhood(district, bounds) {
  const inside = within(bounds);
  const stops = district.filter(d => d.focus).map(d => [d.name.split(' · ').pop(), d.focus, d]);
  return { stops, build, trees };

  function build(k, data, addModel) {
    for (const d of district) addModel(d);
    const used = new Set([...district.map(d => d.id), ...shopIds]);
    for (const b of data.buildings) if (inside(b.centroid) && !used.has(b.id))
      k.prism(b.footprint,0,b.height || 7,'#c5bca8');
    for (const a of data.areas) {
      if (!a.ring?.length || !a.ring.every(inside)) continue;
      const shade = {park:'#a4b578',grass:'#afbe7b',pitch:'#b9ac87',parking:'#b6ada2',garden:'#93ac6e'}[a.kind];
      if (shade) k.flat(a.ring,0.015,shade);
    }
    for (const road of data.roads) for (let i=1;i<road.line.length;i++)
      segment(bounds,k,road.line[i-1],road.line[i],road);
    parking(k, data, inside);
  }

  async function trees(ctx, data) {
    const { pack } = await import('../../../src/pack.js');
    const { placeNature, SPECIES } = await import('../../../src/world3d/nature/place.js');
    const { paintedTrees } = await import('../../../src/world3d/nature.js');
    let canopy, credit = 'Procedural tree placement';
    if (pack.style.trees?.canopy) {
      const { loadCanopy, canopyCredit } = await import('../../../src/world3d/nature/canopy-grid.js');
      canopy = await loadCanopy(pack.url(pack.style.trees.canopy));
      credit = canopyCredit(canopy);
    }
    const byModel = new Map();
    for (const t of placeNature({...data,canopy}).trees) {
      if (!inside([t.x,t.y])) continue;
      const model = SPECIES[t.sp].model;
      if (!byModel.has(model)) byModel.set(model,[]);
      const colour = t.tint < 0.35 ? '#628045' : t.tint < 0.7 ? '#819549' : '#506f41';
      byModel.get(model).push({...t,colour});
    }
    const grove = new ctx.THREE.Group();
    for (const [model,trees] of byModel) grove.add(paintedTrees(ctx,trees,{model}));
    return { grove, credit };
  }
}
