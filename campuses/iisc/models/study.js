// A second version of a study. Each build uses its own Kit, including on the map.
export function study(base, focus, finish) {
  return { ...base, name: 'Custom · ' + base.name, focus, inMap: true,
    build(k, C, b, local) {
      k.study = base.name.split(' ')[0].toUpperCase();
      k.sharedGround = true;
      base.build(k, C, b, local);
      finish?.(k, local);
    } };
}

export function lattice(k, width, bottom, height) {
  const w = width / 2;
  k.box(-w, w, 0.08, 0.11, bottom, bottom + height, '#38474a');
  for (let i = -6; i <= 6; i++) {
    const u = i * w / 6, bar = i % 3 ? 0.024 : 0.065;
    k.box(u - bar, u + bar, 0.11, 0.18, bottom, bottom + height, '#935c36');
  }
  for (let i = 0; i <= 5; i++) {
    const h = bottom + height * i / 5;
    k.box(-w, w, 0.11, 0.17, h - 0.04, h + 0.04, '#b17c49');
  }
  for (const u of [-0.13, 0.13]) k.box(u - 0.02, u + 0.02, 0.18, 0.23, bottom + 0.85, bottom + 1.3, '#e0c790');
}

// Slender vertical wheel rims made from annular strips in the local u/h plane.
export function cycle(k, u, v, paint) {
  k.frame(u, v, 0, () => {
    const steel = '#414344';
    for (const x of [-0.54, 0.54]) {
      const p = (i, r) => [x + Math.cos(i * Math.PI / 6) * r, 0, 0.38 + Math.sin(i * Math.PI / 6) * r];
      for (let i = 0; i < 12; i++) {
        const face = [p(i, 0.34), p(i + 1, 0.34), p(i + 1, 0.295), p(i, 0.295)];
        for (const side of [-1, 1]) k.poly(face, steel, [0, side, 0]);
      }
    }
    for (const [x, y, a, b] of [[-0.54,0.38,-0.22,0.79],[-0.54,0.38,0,0.34],[0,0.34,0.36,0.79],[-0.22,0.79,0,0.34],[-0.22,0.79,0.36,0.79],[0.54,0.38,0.31,1.03]]) {
      const d = Math.hypot(a-x,b-y), dx = (y-b)*0.025/d, dy = (a-x)*0.025/d;
      for (const side of [-1, 1]) k.poly([[x-dx,0,y-dy],[x+dx,0,y+dy],[a+dx,0,b+dy],[a-dx,0,b-dy]],paint,[0,side,0]);
    }
    k.box(-0.38,-0.11,-0.08,0.08,0.79,0.86,steel);
    k.box(0.28,0.34,-0.24,0.24,1,1.05,steel);
  });
}
