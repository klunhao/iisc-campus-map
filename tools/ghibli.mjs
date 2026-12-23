#!/usr/bin/env node
// Puts the map's earlier look, the painted "Ghibli" one, at ghibli/ in the published site. It is
// the whole site as it was last published with that look (its own engine, pack and data, frozen at
// REF), built again from git, so nothing of it has to be kept in this branch. Run after campus-site:
//
//   node tools/ghibli.mjs [out]        (default _site)
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const REF = 'a0e4636088804718f036a084b1c0a3ff91f56419';
const OUT = path.resolve(process.argv[2] || '_site'), TO = path.join(OUT, 'ghibli');
if (!fs.existsSync(path.join(OUT, 'index.html'))) throw new Error(`ghibli: no site in ${OUT}, run campus-site first`);
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'inherit', 'inherit'], ...opts });

// a checkout on GitHub Actions has the last commit only
try { run('git', ['cat-file', '-e', `${REF}^{commit}`], { stdio: 'ignore' }); } catch { run('git', ['fetch', '--depth', '1', 'origin', REF]); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ghibli-'));
try {
  const tar = path.join(tmp, 'src.tar'), src = path.join(tmp, 'src');
  fs.mkdirSync(src);
  run('git', ['archive', '-o', tar, REF]);
  run('tar', ['-xf', tar, '-C', src]);
  run('npm', ['ci', '--no-audit', '--no-fund'], { cwd: src });
  fs.rmSync(TO, { recursive: true, force: true });
  run('npx', ['campus-site', TO], { cwd: src });
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// One service worker and one installed app for the whole site, the root's: the old worker would
// delete the new one's copies (both clear every cache named campus-map-*).
const edit = (file, from, to) => {
  const p = path.join(TO, file), text = fs.readFileSync(p, 'utf8');
  if (text.split(from).length !== 2) throw new Error(`ghibli: ${file} does not have "${from}" once`);
  fs.writeFileSync(p, text.replace(from, () => to));
};
edit('src/main.js', "if ('serviceWorker' in navigator && ", 'if (false && ');
edit('index.html', '<link rel="manifest" href="manifest.webmanifest">\n', '');
for (const f of ['sw.js', 'manifest.webmanifest']) fs.rmSync(path.join(TO, f));
// today's site.js: the visit counter, and the switch back
fs.copyFileSync(path.join(OUT, 'site.js'), path.join(TO, 'site.js'));
fs.writeFileSync(path.join(TO, 'version.json'), JSON.stringify({ v: REF.slice(0, 7) }) + '\n');
console.log(`ghibli look in ${path.relative(process.cwd(), TO)} (${REF.slice(0, 7)})`);
