// Build from the same saved OSM snapshot in isolation so local edits, Overture,
// measured canopy and the IISc landmark module cannot leak into the comparison.
import { mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const cwd = mkdtempSync(resolve(tmpdir(), 'iisc-osm-'));
const pack = 'campuses/iisc-osm';
try {
  mkdirSync(`${cwd}/${pack}/raw`, { recursive: true });
  for (const file of ['config.json', 'style.json'])
    copyFileSync(`${pack}/${file}`, `${cwd}/${pack}/${file}`);
  for (const file of ['osm_campus.json', 'osm_context.json'])
    copyFileSync('campuses/iisc/raw/' + file, `${cwd}/${pack}/raw/${file}`);
  execFileSync(process.execPath, [resolve('node_modules/campus-map-engine/tools/campus.mjs'), 'build', 'iisc-osm'],
    { cwd, env: { ...process.env, CAMPUS_DIR: cwd }, stdio: 'inherit' });
  copyFileSync(`${cwd}/${pack}/campus.json`, `${pack}/campus.json`);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
