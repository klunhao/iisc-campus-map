// Walk mode in a real (headless) browser on a phone screen: the engine's tools/walkcheck.mjs, which
// taps Explore from the 2D and the 3D map, walks with real touches, changes ride, view and tier, and
// leaves by Exit and by Back. About a minute; WALKCHECK=0 skips it, as does a machine without
// Chrome for Testing (npx playwright install chromium).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {CHROME} from 'campus-map-engine/tools/lib/chrome.mjs';

test('walk mode works from the 2D and the 3D map, and leaves nothing behind',{skip:process.env.WALKCHECK==='0'?'WALKCHECK=0':!existsSync(CHROME)?'no Chrome for Testing':false,timeout:600000},()=>{
  const r=spawnSync('node',['node_modules/campus-map-engine/tools/walkcheck.mjs',...(process.platform==='darwin'?['--gl=gpu']:[])],{cwd:new URL('..',import.meta.url),encoding:'utf8',timeout:580000});
  assert.equal(r.status,0,(r.stdout+r.stderr).split('\n').filter(l=>/FAIL|walkcheck/.test(l)).join('\n'));
});
