// The engine's workers (landmark models, the walk space) hand their work to the page as plain
// buffers. What the page makes of them must be what it would have built itself: checked here on
// this campus's models, from the site as it is published (the models import the engine by the
// site's own paths).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
let site, THREE, L, W, S, SP, data, PAL;
const at = (rel) => pathToFileURL(path.join(site, rel)).href;

before(async () => {
  site = fs.mkdtempSync(path.join(os.tmpdir(), 'wire-'));
  execFileSync('node', ['node_modules/campus-map-engine/tools/site.mjs', site], { cwd: ROOT, stdio: 'ignore' });
  THREE = await import(at('node_modules/three/build/three.core.js'));
  const { pack, mergeInto } = await import(at('src/pack.js')), { palette } = await import(at('src/palette.js'));
  const base = at('campuses/iisc/'), read = (f) => JSON.parse(fs.readFileSync(path.join(site, 'campuses/iisc', f), 'utf8'));
  Object.assign(pack, { id: 'iisc', base, config: read('config.json'), style: read('style.json'), url: (p) => new URL(p, base).href });
  if (pack.style.palette) mergeInto(palette, pack.style.palette);
  data = read('campus.json');
  L = await import(at('src/world3d/landmarks.js')); W = await import(at('src/world3d/landmarks/wire.js'));
  S = await import(at('src/walk/solids.js')); SP = await import(at('src/walk/space.js'));
  await L.loadLandmarks();
  PAL = palette;
});
after(() => { if (site) fs.rmSync(site, { recursive: true, force: true }); });

// the worker's stand-in for the world's ctx (src/world3d/landmarks/build-worker.js)
const ctxFor = (tier) => ({ THREE, palette: PAL, quality: tier, data, to3: (x, y, h = 0) => new THREE.Vector3(x, h, -y), material: () => new THREE.MeshLambertMaterial({ vertexColors: true }) });
const arr = (a) => a.array || a.data.array;
const sameArray = (a, b, what) => { assert.equal(a.length, b.length, what + ': length'); for (let i = 0; i < a.length; i++) if (a[i] !== b[i] && !(a[i] !== a[i] && b[i] !== b[i])) assert.fail(`${what}: differs at ${i}`); };

for (const tier of ['low', 'medium']) {
  test(`landmark models through the wire are the page's own (${tier})`, () => {
    const page = L.buildLandmarks(data, ctxFor(tier)), sent = W.describe(L.buildLandmarks(data, ctxFor(tier)));
    const got = W.revive(structuredClone(sent.msg, { transfer: sent.transfer }), ctxFor(tier), () => new THREE.MeshLambertMaterial({ vertexColors: true }));
    assert.ok(page.children.length > 10);
    assert.equal(got.children.length, page.children.length);
    let numbers = 0;
    page.children.forEach((a, i) => {
      const b = got.children[i], ga = a.geometry, gb = b.geometry;
      assert.equal(b.name, a.name);
      assert.deepEqual(Object.keys(gb.attributes).sort(), Object.keys(ga.attributes).sort(), a.name);
      for (const k of Object.keys(ga.attributes)) {
        const x = ga.attributes[k], y = gb.attributes[k];
        assert.deepEqual([y.itemSize, y.normalized, y.count, y.offset ?? 0, y.data?.stride ?? 0], [x.itemSize, x.normalized, x.count, x.offset ?? 0, x.data?.stride ?? 0], `${a.name} ${k}`);
        assert.equal(arr(y).constructor, arr(x).constructor, `${a.name} ${k}: array type`);
        sameArray(arr(x), arr(y), `${a.name} ${k}`); numbers += arr(x).length;
      }
      assert.equal(!!gb.index, !!ga.index, a.name);
      if (ga.index) sameArray(ga.index.array, gb.index.array, a.name + ' index');
      for (const k of ['position', 'quaternion', 'scale']) assert.deepEqual(b[k].toArray(), a[k].toArray(), `${a.name} ${k}`);
      assert.deepEqual(JSON.parse(JSON.stringify(b.userData)), JSON.parse(JSON.stringify(a.userData)), a.name + ' userData');
      if (ga.boundingSphere) assert.deepEqual([...gb.boundingSphere.center.toArray(), gb.boundingSphere.radius], [...ga.boundingSphere.center.toArray(), ga.boundingSphere.radius], a.name + ' bounds');
    });
    assert.ok(numbers > 100000);
  });
}

test('the walk space through the wire answers as the one made on the page', () => {
  const scene = new THREE.Scene(); scene.add(L.buildLandmarks(data, ctxFor('low'))); scene.updateMatrixWorld(true);
  const so = S.scanSolids(scene, THREE);
  assert.ok(so && so.marked.length > 1000, 'the models have solid parts');
  const page = SP.createSpace(data, { solids: so });                                    // walk.js, with no worker
  const sent = SP.createSpace(data, { solids: SP.solidWalls(so, SP.createSpace(data, { solids: {} }).solidAt) }).pack();   // build-worker.js
  const got = SP.createSpace(data, { packed: structuredClone(sent.msg, { transfer: sent.transfer }) });
  assert.deepEqual(got.stats, page.stats);
  sameArray(page.walls(true).flat(Infinity), got.walls(true).flat(Infinity), 'solid walls');
  sameArray(page.walls().flat(Infinity), got.walls().flat(Infinity), 'walls');
  assert.deepEqual(got.gate(), page.gate());
  assert.deepEqual(got.crossings, page.crossings);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const bb = data.meta.bbox;
  for (let i = 0; i < 4000; i++) {
    const x = bb[0] + r() * (bb[2] - bb[0]), y = bb[1] + r() * (bb[3] - bb[1]), dx = r() * 6 - 3, dy = r() * 6 - 3;
    assert.equal(got.ok(x, y), page.ok(x, y)); assert.equal(got.solidAt(x, y), page.solidAt(x, y)); assert.equal(got.inCampus(x, y), page.inCampus(x, y));
    assert.deepEqual(got.move(x, y, dx, dy, [0, 0]), page.move(x, y, dx, dy, [0, 0]));
    assert.deepEqual(got.wallHit(x, y, 2, x + dx * 9, y + dy * 9, 4, i & 1), page.wallHit(x, y, 2, x + dx * 9, y + dy * 9, 4, i & 1));
  }
  // and close to the models, where the solid parts are
  for (let i = 0; i < 4000; i++) {
    const k = so.marked[Math.floor(r() * so.marked.length)], x = so.x0 + ((k % so.nx) + r() * 6 - 3) * so.cell, y = so.y0 + (Math.floor(k / so.nx) + r() * 6 - 3) * so.cell;
    assert.equal(got.ok(x, y), page.ok(x, y)); assert.equal(got.solidAt(x, y), page.solidAt(x, y));
    assert.deepEqual(got.move(x, y, 1, 1, [0, 0]), page.move(x, y, 1, 1, [0, 0]));
  }
  data.buildings.forEach((b, i) => assert.deepEqual(got.entrance(i), page.entrance(i)));
});
