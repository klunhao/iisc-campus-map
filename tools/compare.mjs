// Compare two screenshots (8-bit RGB/RGBA PNGs, as tools/shot.mjs writes them) pixel by pixel.
//
//   node tools/compare.mjs a.png b.png [--diff out.png] [--tol 24]
//
// Prints the share of pixels whose largest channel difference is above --tol (0-255), and the
// box they fall in. --diff writes a.png greyed with the differing pixels in red. Exit code 1 when
// the images differ in size or more than 0.5% of pixels differ.
import fs from 'node:fs';
import zlib from 'node:zlib';

function readPng(file) {
  const buf = fs.readFileSync(file);
  let p = 8, w = 0, h = 0, depth = 0, type = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), t = buf.toString('ascii', p + 4, p + 8), d = buf.subarray(p + 8, p + 8 + len);
    if (t === 'IHDR') { w = d.readUInt32BE(0); h = d.readUInt32BE(4); depth = d[8]; type = d[9]; }
    else if (t === 'IDAT') idat.push(d);
    else if (t === 'IEND') break;
    p += 12 + len;
  }
  if (depth !== 8 || (type !== 2 && type !== 6)) throw new Error(`${file}: only 8-bit RGB/RGBA PNGs`);
  const bpp = type === 6 ? 4 : 3, stride = w * bpp, raw = zlib.inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(w * h * 4); let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= bpp ? line[i - bpp] : 0, b = prev[i], c = i >= bpp ? prev[i - bpp] : 0;
      let v = line[i];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      line[i] = v & 255;
    }
    for (let x = 0; x < w; x++) { for (let k = 0; k < 3; k++) out[(y * w + x) * 4 + k] = line[x * bpp + k]; out[(y * w + x) * 4 + 3] = bpp === 4 ? line[x * bpp + 3] : 255; }
    prev = line;
  }
  return { w, h, px: out };
}

function writePng(file, w, h, px) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
const diffOut = opt('--diff', null), tol = Number(opt('--tol', 24));
const [fa, fb] = args;
if (!fa || !fb) { console.error('usage: node tools/compare.mjs a.png b.png [--diff out.png] [--tol 24]'); process.exit(2); }
const A = readPng(fa), B = readPng(fb);
if (A.w !== B.w || A.h !== B.h) { console.log(`size differs: ${A.w}x${A.h} vs ${B.w}x${B.h}`); process.exit(1); }
let n = 0, x0 = A.w, y0 = A.h, x1 = -1, y1 = -1;
const D = diffOut ? Buffer.alloc(A.px.length) : null;
for (let i = 0, y = 0; y < A.h; y++) for (let x = 0; x < A.w; x++, i += 4) {
  const d = Math.max(Math.abs(A.px[i] - B.px[i]), Math.abs(A.px[i + 1] - B.px[i + 1]), Math.abs(A.px[i + 2] - B.px[i + 2]));
  if (d > tol) { n++; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  if (D) { const g = (A.px[i] + A.px[i + 1] + A.px[i + 2]) / 3 * 0.5 + 110; if (d > tol) { D[i] = 230; D[i + 1] = 30; D[i + 2] = 30; } else { D[i] = D[i + 1] = D[i + 2] = g; } D[i + 3] = 255; }
}
if (D) writePng(diffOut, A.w, A.h, D);
const share = n / (A.w * A.h);
console.log(`${(share * 100).toFixed(3)}% of pixels differ (tol ${tol})${n ? `, in x ${x0}-${x1}, y ${y0}-${y1}` : ''}`);
process.exit(share > 0.005 ? 1 : 0);
