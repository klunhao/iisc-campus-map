// The installable app (PWA) for the campus this copy is published for (src/main.js DEFAULT_PACK):
// writes manifest.webmanifest from the pack's config.json, and the icons in icons/ from
// dev/icon.html (headless Chrome, via shot.mjs). Run when the default campus or the icon changes:
//
//   node tools/pwa.mjs            manifest + icons
//   node tools/pwa.mjs --manifest manifest only (no Chrome needed)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const id = /DEFAULT_PACK = '([a-z0-9-]+)'/.exec(fs.readFileSync('src/main.js', 'utf8'))?.[1];
if (!id) { console.error('pwa: no DEFAULT_PACK in src/main.js'); process.exit(1); }
const cfg = JSON.parse(fs.readFileSync(`campuses/${id}/config.json`, 'utf8'));
const short = cfg.short || cfg.name || 'Campus';
const manifest = {
  name: `${cfg.name || short} map`,
  short_name: `${short} Map`.slice(0, 12).trim(),
  description: `An illustrated 3D and 2D map of ${cfg.name || 'the campus'}, drawn in code from OpenStreetMap data.`,
  id: './', start_url: './', scope: './',
  display: 'standalone', orientation: 'any',
  background_color: '#f3ead8', theme_color: '#f3ead8',
  icons: [
    { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
};
fs.writeFileSync('manifest.webmanifest', JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.webmanifest: ${manifest.name} (${manifest.short_name})`);
if (process.argv.includes('--manifest')) process.exit(0);

fs.mkdirSync('icons', { recursive: true });
for (const [file, s, m] of [['icon-192.png', 192, 0], ['icon-512.png', 512, 0], ['maskable-512.png', 512, 1], ['apple-touch-icon.png', 180, 1]]) {
  execFileSync('node', ['tools/shot.mjs', `dev/icon.html?s=${s}&m=${m}&time=12:00`, `icons/${file}`, `--w=${s}`, `--h=${s}`, '--wait=3000', ...(m ? [] : ['--transparent'])], { stdio: 'inherit' });
}
