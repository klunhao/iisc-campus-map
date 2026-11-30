// Colours of campus life (owner: life). Every colour comes from palette.life in src/palette.js;
// FALLBACK only keeps the module drawing if that block is ever missing.
// buildPalette() flattens the instance colours into one list for the shaders' uPal[] uniform
// and returns index maps with the same shape as palette.life (numbers instead of hex).
const FALLBACK = {
  skin: ['#cc9874'], hair: ['#3a302c'], shirt: ['#fbf3e2', '#8fc9e4'], pants: ['#6b84a6'], accent: ['#cf7a5c'],
  shoe: '#4a4640', guardShirt: '#a9c2d8', guardPants: '#4f5d75', bike: ['#3f3b38'], tyre: '#4a4541', spoke: '#d9d2c4',
  metal: '#bdb6aa', saddle: '#5b473b', rickBody: '#f6eedd', rickBand: '#7fb77a', rickFloor: '#8d8578', rickSeat: '#8a5a3c',
  rickGlass: '#bfe0ea', rickLight: '#ffd166', rickPost: '#6b6259', line: { red: '#e8705c' }, dog: ['#d8a86e'], dogPatch: ['#f3ead8'],
  nose: '#3f3631', shadow: '#77739a',
};
// keys whose colours instances pick per mover (the rest are fixed vertex colours)
const INSTANCE_KEYS = ['skin', 'hair', 'shirt', 'pants', 'accent', 'guardShirt', 'guardPants', 'bike', 'line', 'dog', 'dogPatch'];

export function lifeColours(palette) {
  const L = palette?.life || {};
  const C = { ...FALLBACK };
  for (const k of Object.keys(L)) if (L[k] != null) C[k] = L[k];
  return C;
}

export function buildPalette(palette) {
  const C = lifeColours(palette), colors = [], idx = {};
  const add = (hex) => { let i = colors.indexOf(hex); if (i < 0) { i = colors.length; colors.push(hex); } return i; };
  for (const k of INSTANCE_KEYS) {
    const v = C[k];
    if (Array.isArray(v)) idx[k] = v.map(add);
    else if (v && typeof v === 'object') { idx[k] = {}; for (const [k2, v2] of Object.entries(v)) idx[k][k2] = add(v2); }
    else if (v) idx[k] = add(v);
  }
  return { C, colors, idx };
}
