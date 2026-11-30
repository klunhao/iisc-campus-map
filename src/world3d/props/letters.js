// Block lettering for signs (owner: props): a small 5-row pixel font turned into raised
// boxes, so a name is real geometry in the one merged mesh (no texture, no font file, no
// extra draw call). Used for the name on the Main Gate wall and the department acronyms on
// the sign boards. Lower case is drawn as upper case.

const G = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'], K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'], N: ['#..#', '##.#', '#.##', '#..#', '#..#'], O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'], Q: ['.#.', '#.#', '#.#', '##.', '.##'], R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'], U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'], X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'], Z: ['###', '..#', '.#.', '#..', '###'],
  0: ['###', '#.#', '#.#', '#.#', '###'], 1: ['.#.', '##.', '.#.', '.#.', '###'], 2: ['##.', '..#', '.#.', '#..', '###'],
  3: ['##.', '..#', '.#.', '..#', '##.'], 4: ['#.#', '#.#', '###', '..#', '..#'], 5: ['###', '#..', '##.', '..#', '##.'],
  6: ['.##', '#..', '###', '#.#', '###'], 7: ['###', '..#', '.#.', '.#.', '.#.'], 8: ['###', '#.#', '###', '#.#', '###'],
  9: ['###', '#.#', '###', '..#', '##.'], '-': ['...', '...', '###', '...', '...'], '.': ['.', '.', '.', '.', '#'],
  '&': ['.#.', '#.#', '.#.', '#.#', '.##'], "'": ['#', '#', '.', '.', '.'], ' ': ['..', '..', '..', '..', '..'],
};

/** width of `text` in pixels (1 px gap between letters) */
export function textWidth(text) {
  let w = 0, n = 0;
  for (const ch of String(text).toUpperCase()) { const g = G[ch]; if (!g) continue; w += g[0].length; n++; }
  return w + Math.max(0, n - 1);
}

/**
 * Rectangles [x0, x1, y0, y1] (in pixels, y up, baseline 0, cap height 5) for `text`,
 * horizontally centred on x = 0. Runs of pixels in a row are merged into one rectangle.
 */
export function textRects(text) {
  const out = [], total = textWidth(text);
  let x = -total / 2;
  for (const ch of String(text).toUpperCase()) {
    const g = G[ch]; if (!g) continue;
    for (let r = 0; r < 5; r++) {
      const row = g[r], y0 = 4 - r;
      for (let c = 0; c < row.length; c++) {
        if (row[c] !== '#') continue;
        let e = c; while (e + 1 < row.length && row[e + 1] === '#') e++;
        out.push([x + c, x + e + 1, y0, y0 + 1]);
        c = e;
      }
    }
    x += g[0].length + 1;
  }
  return out;
}

/**
 * Raised letters on a face. Frame: the face lies in the local XY plane at z = z0, letters
 * stand out towards +Z by `depth`. Centre of the line at (cx, cy) = middle of the cap height.
 * `px` = metres per pixel. Returns the width in metres.
 */
export function addText(geo, text, { cx = 0, cy = 0, z0 = 0, px = 0.06, depth = 0.025, col }) {
  const rects = textRects(text), h = 5 * px;
  for (const [x0, x1, y0, y1] of rects) {
    geo.box(cx + x0 * px, cx + x1 * px, cy - h / 2 + y0 * px, cy - h / 2 + y1 * px, z0, z0 + depth, col, 'k');
  }
  return textWidth(text) * px;
}
