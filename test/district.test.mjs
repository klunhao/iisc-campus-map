import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks, createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { Kit, landmarkColors } from 'campus-map-engine/src/world3d/landmarks/kit.js';
import { palette } from 'campus-map-engine/src/palette.js';

// The dev server and published site mount the engine's src at the site root.
registerHooks({ resolve(specifier, context, next) {
  return next(specifier.startsWith('../../../src/') ? 'campus-map-engine/' + specifier.slice(9) : specifier);
} });
const deps = createRequire(import.meta.resolve('campus-map-engine/package.json'));
const THREE = await import(new URL('three.module.js', pathToFileURL(deps.resolve('three'))));
const { default: landmarks } = await import('../campuses/iisc/landmarks/index.js');
const { district, shopIds } = await import('../campuses/iisc/models/district.js');
const read = path => JSON.parse(readFileSync(new URL('../campuses/' + path + '.json',import.meta.url)));
const data = read('iisc/campus');

test('OSM comparison shares the campus origin and excludes enrichments', () => {
  const baseline = read('iisc-osm/campus');
  assert.deepEqual(baseline.meta.origin,data.meta.origin);
  assert.ok(baseline.buildings.length > 0 && baseline.buildings.every(b => b.source === 'osm'));
  assert.deepEqual(read('iisc-osm/style'),{});
  assert.deepEqual(read('iisc/config').mapVariants,read('iisc-osm/config').mapVariants);
});

test('all district footprints have exactly one detailed mesh, including both shops', () => {
  const claims = landmarks.claims(data), ids = district.map(d => d.id).concat(shopIds);
  for (const id of ids) assert.ok(claims.includes(id),id);
  for (const lod of [0,1,2]) {
    const placed = [];
    landmarks.build(data,{
      kit: () => new Kit(THREE,{lod}), colours: landmarkColors(palette),
      localizer: ([x,y],deg) => {
        const a = deg*Math.PI/180, c = Math.cos(a), s = Math.sin(a);
        return ([u,v]) => [(u-x)*c+(v-y)*s,(v-y)*c-(u-x)*s];
      },
      safely: (_,fn) => fn(),
      place(k, origin, deg, b) {
        if (ids.includes(b?.id)) {
          assert.ok(k.pos.length > 0 && k.pos.every(Number.isFinite) && k.col.every(Number.isFinite),b.id);
          placed.push(b.id);
        }
        return {userData:{}};
      },
    });
    assert.deepEqual(placed.sort(),[...ids].sort());
  }
});

test('each neighbourhood includes its anchor once, with finite streets and valid stops',async()=>{
  const models=read('iisc/models/index');
  const notes=read('iisc/models/notes');
  for(const id of ['nhc2','aryabhatta','sarvam','ee','csa','civil','serc']){
    const name='astra-'+id;
    assert.ok(models.includes(name));
    assert.ok(Object.values(notes[name].refs).every(url=>url.startsWith('https://')));
    const model=(await import('../campuses/iisc/models/'+name+'.js')).default;
    const area=await model.neighbourhood();
    const k=new Kit(THREE), ids=[];
    area.build(k,data,m=>ids.push(m.id));
    assert.equal(ids.filter(x=>x===model.id).length,1);
    assert.ok(k.pos.length>0 && k.pos.every(Number.isFinite));
    assert.ok(area.stops.every(([,v])=>v.every(Number.isFinite)));
    if(id==='ee') assert.deepEqual(ids.sort(),['r8727294','r8727295','w37945495','w37976012']);
  }
});

test('CSA porch faces Materials and the screen and stone arch face Civil', async () => {
  const {default: model} = await import('../campuses/iisc/models/astra-csa.js');
  const b = data.buildings.find(b=>b.id===model.id);
  const k = new Kit(THREE,{lod:1});
  model.build(k,landmarkColors(palette),b,([x,y])=>[x-model.origin[0],y-model.origin[1]]);
  const mesh = k.build(new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  const frame = new THREE.Matrix4().makeRotationY(94.2*Math.PI/180)
    .setPosition(484.05-model.origin[0],0,623.24+model.origin[1]);
  function depth(u,h) {
    const start = new THREE.Vector3(u,h,-10).applyMatrix4(frame);
    const direction = new THREE.Vector3(0,0,1).transformDirection(frame);
    return new THREE.Raycaster(start,direction).intersectObject(mesh)[0].distance;
  }
  // The west entrance is at the north end (u=11). Its upper lobby
  // projects over the open walkway, with a clear side view to Civil.
  assert.ok(depth(6.85,1.55)>17,'eye line should reach the inner lobby');
  assert.ok(depth(7.45,3.53)<10,'beam above the walk');
  assert.ok(depth(9.6,1.55)<depth(6.85,1.55),'office window projects beyond lobby');
  assert.ok(depth(7.45,5.5)<12.5,'upper lobby extends over the entrance');
  assert.ok(depth(10.52,1.5)<10,'outer column sits at the corner');
  const south = new THREE.Vector3(-1,0,0).transformDirection(frame);
  function northDepth(east,h) {
    const start = new THREE.Vector3(19,h,east).applyMatrix4(frame);
    return new THREE.Raycaster(start,south).intersectObject(mesh)[0].distance;
  }
  assert.ok(northDepth(2,1.55)>14,'open left side of the front entrance');
  assert.ok(northDepth(10.88,1.36)<6.6,'arch projects from the north facade');
  assert.ok(northDepth(15.6,5)>7.6 && northDepth(15.6,5)<8,'screen above side doors');
  for(const x of [14,14.8,15.6,16.4,17.2]){
    for(const h of [0.48,1.36,2.1]){
      const distance=northDepth(x,h);
      assert.ok(distance>7.5 && distance<8,'no sign or hedge across the side doors');
    }
  }
  for(const [view,id] of [[model.focus,'w37945490'],[model.viewpoints.corner[1],'w37976012']]){
    const [x,y,,az]=view;
    const fp=data.buildings.find(b=>b.id===id).footprint;
    // A ray perpendicular to the face must actually cross the neighbouring
    // footprint. Civil extends well west of the point opposite the sign.
    const dx=Math.sin(az), dy=-Math.cos(az);
    assert.ok(fp.some(([ax,ay],i)=>{
      const [bx,by]=fp[(i+1)%fp.length];
      const a=(ax-x)*dy-(ay-y)*dx, b=(bx-x)*dy-(by-y)*dx;
      if((a>0)===(b>0)) return false;
      const t=a/(a-b);
      return (ax-x+t*(bx-ax))*dx+(ay-y+t*(by-ay))*dy>0;
    }),id);
  }
});

test('CDS has a taller southeast stair, a clear bridge and rooftop equipment', async () => {
  const {default: model} = await import('../campuses/iisc/models/astra-serc.js');
  const b = data.buildings.find(b=>b.id===model.id);
  const k = new Kit(THREE,{lod:2});
  model.build(k,landmarkColors(palette),b,([x,y])=>[x-model.origin[0],y-model.origin[1]]);
  const mesh = k.build(new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
  function height(x,y,up=false) {
    const start = new THREE.Vector3(x-model.origin[0],up?0:30,model.origin[1]-y);
    const dir = new THREE.Vector3(0,up?1:-1,0);
    return new THREE.Raycaster(start,dir).intersectObject(mesh)[0].point.y;
  }
  assert.ok(height(593,-489)>20);
  assert.ok(height(575,-464)>18);
  assert.ok(height(578,-494,true)>4);
  assert.ok(height(578,-494)<10);
});
