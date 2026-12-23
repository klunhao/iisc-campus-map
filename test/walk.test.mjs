// Street level (the engine's src/walk) on this campus's data.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createSpace} from '../node_modules/campus-map-engine/src/walk/space.js';
import {RIDES} from '../node_modules/campus-map-engine/src/walk/rides.js';

const data=JSON.parse(fs.readFileSync(new URL('../campuses/iisc/campus.json',import.meta.url),'utf8'));
const space=createSpace(data,{});
test('starts inside the Main Gate and in front of every named building, never in a wall',()=>{
  const g=space.gate(); assert.ok(space.inCampus(g.x,g.y)&&space.ok(g.x,g.y));
  const bad=data.buildings.filter((b,i)=>{if(!b.name) return false;const e=space.entrance(i);return !e||!space.ok(e.x,e.y);}).map(b=>b.name);
  assert.deepEqual(bad,[]);
});
test('no ride goes through a building, however slow the phone',()=>{
  const through=[], out=[0,0];
  data.buildings.forEach((b,i)=>{
    const e=space.entrance(i); if(!e||!space.ok(e.x,e.y)) return;
    for(const [name,r] of Object.entries(RIDES)) for(const off of [-.6,0,.6]){
      let x=e.x,y=e.y; const step=(r.fast+1)*.1, h=e.heading+off;      // the longest frame the walk allows
      for(let k=0;k<60;k++){space.move(x,y,Math.sin(h)*step,Math.cos(h)*step,out);[x,y]=out;if(space.solidAt(x,y)>=0){through.push(`${name} ${b.name||b.id}`);break;}}
    }
  });
  assert.deepEqual(through,[]);
});
