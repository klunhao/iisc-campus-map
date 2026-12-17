// Trims an assembled site (npx campus-site <dir>) for publishing: the Astra building studies are
// for local dev only, so the published model viewer does not list them or their collection.
// The map itself skips them at run time (campuses/iisc/landmarks/index.js).
//   node tools/live-site.mjs _site
import fs from 'node:fs';
import path from 'node:path';

const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/live-site.mjs <site dir>'); process.exit(1); }
const DEV_ONLY = /^astra-/;

for (const pack of fs.readdirSync(path.join(dir, 'campuses'))) {
  const base = path.join(dir, 'campuses', pack);
  const index = path.join(base, 'models', 'index.json');
  if (fs.existsSync(index)) {
    const ids = JSON.parse(fs.readFileSync(index, 'utf8'));
    const kept = ids.filter((id) => !DEV_ONLY.test(id));
    fs.writeFileSync(index, JSON.stringify(kept));
    if (kept.length !== ids.length) console.log(`live-site ${pack}: ${ids.length - kept.length} dev-only models unlisted`);
  }
  const config = path.join(base, 'config.json');
  if (fs.existsSync(config)) {
    const c = JSON.parse(fs.readFileSync(config, 'utf8'));
    if (c.modelCollections) {
      for (const [name, prefix] of Object.entries(c.modelCollections)) if (DEV_ONLY.test(prefix)) delete c.modelCollections[name];
      if (!Object.keys(c.modelCollections).length) delete c.modelCollections;
      fs.writeFileSync(config, JSON.stringify(c, null, 2) + '\n');
    }
  }
}
