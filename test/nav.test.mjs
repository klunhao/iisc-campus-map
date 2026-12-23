// Directions and the live location (the engine's src/nav) on this campus's data.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRouter} from '../node_modules/campus-map-engine/src/nav/router.js';
import {createNav} from '../node_modules/campus-map-engine/src/nav/nav.js';
import {toXY,gpsError} from '../node_modules/campus-map-engine/src/nav/gps.js';

const data=JSON.parse(fs.readFileSync(new URL('../campuses/iisc/campus.json',import.meta.url),'utf8'));
const router=createRouter(data), LIBRARY='w37931109';
// a GPS the test moves by hand
function fake(){ const g={on:false,starts:0,start(f,e){g.on=true;g.starts++;g.fix=(x,y,o={})=>f({x,y,accuracy:8,heading:null,speed:1,t:(g.t=(g.t||0)+3000),...o});g.fail=e;},stop(){g.on=false;}}; return g; }
const setup=()=>{ const gps=fake(); return {gps,nav:createNav({data,router,gps})}; };

test('every named building can be walked to from Main Gate',()=>{
  const missing=data.buildings.filter(b=>b.name).filter(b=>{const r=router.route('gate:main-gate',b.id,{});return !r||!(r.metres<4000);}).map(b=>b.name);
  assert.deepEqual(missing,[]);
});
test('latitude and longitude land on the campus plan',()=>{
  const o=data.meta.origin, m=data.meta.metresPerDegree, [x,y]=toXY(data.meta,o.lat+100/m.y,o.lon-50/m.x);
  assert.ok(Math.abs(x+50)<.01&&Math.abs(y-100)<.01);
});
test('live location: on with no route, off again turns the GPS off',()=>{
  const {gps,nav}=setup();
  nav.setLive(true); assert.ok(gps.on); gps.fix(0,-300);
  assert.equal(nav.state.me.inside,true); assert.equal(nav.state.route,null);
  nav.setLive(false); assert.equal(gps.on,false); assert.equal(nav.state.me,null);
});
test('live location outlasts directions, and directions outlast it',async()=>{
  const {gps,nav}=setup();
  nav.setLive(true); gps.fix(0,-300);
  assert.ok(await nav.route('me',LIBRARY)); nav.clear();
  assert.ok(gps.on&&nav.state.me,'closing directions keeps the dot');
  await nav.route('me',LIBRARY); nav.start(); nav.setLive(false);
  assert.ok(gps.on&&nav.following,'the dot switched off does not stop the walk');
  nav.clear(); assert.equal(gps.on,false);
});
test('refused: off for good; an outage: keeps looking',()=>{
  const a=setup(); a.nav.setLive(true); a.gps.fail(gpsError('denied')); assert.equal(a.nav.live,false);
  const b=setup(); b.nav.setLive(true); b.gps.fail(gpsError('unavailable')); assert.equal(b.nav.live,true); b.gps.fix(0,-300); assert.ok(b.nav.state.me);
});
test('walking: progress, a new route after straying, arrival',async()=>{
  const {gps,nav}=setup(); let again=0; nav.on('offroute',()=>again++);
  nav.setLive(true); gps.fix(0,-300);
  const first=await nav.route('me',LIBRARY); nav.start();
  const mid=first.points[1]; gps.fix(mid[0],mid[1]); assert.equal(nav.state.status,'following'); assert.ok(nav.state.eta.metres<first.metres);
  for(let i=0;i<4;i++) gps.fix(-120,-330);
  assert.equal(again,1); assert.notEqual(nav.state.route,first);
  const end=nav.state.route.points.at(-1); for(const p of nav.state.route.points) gps.fix(p[0],p[1]); gps.fix(end[0],end[1]);
  assert.equal(nav.state.status,'arrived');
});
