// placeNature()'s result as typed arrays (owner: nature), so the placement worker can hand it to
// the page without a copy (the buffers are transferred) and the page rebuilds the same plain
// objects: trees { x, y, r, h, rot, sp, pri, alt, tint, tint2, src, fade? }, shrubs
// { x, y, r, h, kind, tint, pri }. Float64, so every value comes back exactly.
const SRC = ['osm', 'avenue', 'palm', 'open', 'wood', 'garden', 'context'];
const KIND = ['hedge', 'flower', 'bush'];
const TF = 8, SF = 5;                 // floats per tree / per shrub

export function packPlaced({ trees, shrubs, stats }) {
  const n = trees.length, m = shrubs.length, sp = [], spIx = new Map();
  const tf = new Float64Array(n * TF), tb = new Uint8Array(n * 3);
  for (let i = 0; i < n; i++) {
    const t = trees[i], o = i * TF;
    tf[o] = t.x; tf[o + 1] = t.y; tf[o + 2] = t.r; tf[o + 3] = t.h; tf[o + 4] = t.rot;
    tf[o + 5] = t.tint; tf[o + 6] = t.tint2; tf[o + 7] = t.fade == null ? NaN : t.fade;
    let k = spIx.get(t.sp); if (k == null) { k = sp.length; sp.push(t.sp); spIx.set(t.sp, k); }
    tb[i * 3] = k; tb[i * 3 + 1] = Math.max(0, SRC.indexOf(t.src)); tb[i * 3 + 2] = (t.pri ? 1 : 0) | (t.alt ? 2 : 0);
  }
  const sf = new Float64Array(m * SF), sb = new Uint8Array(m * 2);
  for (let i = 0; i < m; i++) {
    const s = shrubs[i], o = i * SF;
    sf[o] = s.x; sf[o + 1] = s.y; sf[o + 2] = s.r; sf[o + 3] = s.h; sf[o + 4] = s.tint;
    sb[i * 2] = Math.max(0, KIND.indexOf(s.kind)); sb[i * 2 + 1] = s.pri ? 1 : 0;
  }
  return { msg: { n, m, sp, tf, tb, sf, sb, stats }, transfer: [tf.buffer, tb.buffer, sf.buffer, sb.buffer] };
}

export function unpackPlaced({ n, m, sp, tf, tb, sf, sb, stats }) {
  const trees = new Array(n), shrubs = new Array(m);
  for (let i = 0; i < n; i++) {
    const o = i * TF, f = tb[i * 3 + 2];
    const t = { x: tf[o], y: tf[o + 1], r: tf[o + 2], h: tf[o + 3], rot: tf[o + 4], sp: sp[tb[i * 3]], pri: f & 1, alt: !!(f & 2),
      tint: tf[o + 5], tint2: tf[o + 6], src: SRC[tb[i * 3 + 1]] };
    if (!Number.isNaN(tf[o + 7])) t.fade = tf[o + 7];
    trees[i] = t;
  }
  for (let i = 0; i < m; i++) {
    const o = i * SF;
    shrubs[i] = { x: sf[o], y: sf[o + 1], r: sf[o + 2], h: sf[o + 3], kind: KIND[sb[i * 2]], tint: sf[o + 4], pri: sb[i * 2 + 1] };
  }
  return { trees, shrubs, stats: stats || {} };
}
