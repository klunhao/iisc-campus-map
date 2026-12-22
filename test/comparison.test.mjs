import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareComparison,copyView,warmAhead} from 'campus-map-engine/src/map-comparison.js';

function app(id) {
  const view = {view:'3d',x:603,y:-638,dist:132,azimuth:1.3,polar:1.1};
  const world = {
    renderer:{getContext:()=>({isContextLost:()=>false})},
    setActive(on){ this.active=on; },
    flyTo(x,y,opts){ this.camera={x,y,...opts}; },
    drawNow(){ this.drawn=this.active; }
  };
  return {
    pack:{id,config:{mapVariants:{OSM:'iisc-osm',Detailed:'iisc'}}},
    state:{view:'3d',time:730,world,sel:{id:'r8727295'}},
    viewNow:()=>view,select(key){this.selected=key;},setTimeOfDay(min){this.state.time=min;},
    elUi:{querySelector:()=>null,querySelectorAll:()=>[]},el2d:{},el3d:{},q:new URLSearchParams(),
    follow(id,url){this.followed=id;location.href=url;},
    syncUrl(){this.state.onPackUrl?.(location.href);}
  };
}

test('one warm comparison frame switches in both directions with the exact camera',async()=>{
  const a=app('iisc'), b=app('iisc-osm');
  b.state.time=0;
  let frame,created=0;
  globalThis.location=new URL('https://example.org/campus/?view=3d&cam=603,-638,140');
  globalThis.history={replaceState(_,title,url){location.href=url;}};
  globalThis.window={focus(){}};
  globalThis.document={
    createElement:()=>({dataset:{},style:{}}),
    body:{append(el){
      created++;
      frame=el;
      el.contentWindow={location:new URL(el.src),focus(){}};
      el.startComparison(Promise.resolve(b));
    }}
  };
  a.coarse=()=>true;                     // a phone: nothing is loaded until the first tap
  prepareComparison(a);
  await new Promise(resolve=>setTimeout(resolve,5));
  assert.equal(created,0);
  for(const [from,to] of [[a,b],[b,a],[a,b],[b,a]]) {
    assert.equal(from.state.swapPack(location),true);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(created,1);
    assert.equal(location.searchParams.get('pack'),to.pack.id);
    assert.equal(frame.inert,to===a);
    assert.equal(to.state.world.drawn,true);
    assert.equal(from.state.world.active,false);
    assert.equal(to.selected,'r8727295');
    assert.equal(to.state.time,730);
    assert.deepEqual(to.state.world.camera,{...from.viewNow(),immediate:true});
  }
});

test('2D comparison preserves metres and zoom with no flight',()=>{
  const a=app('iisc'), b=app('iisc-osm');
  a.viewNow=()=>({view:'2d',x:10,y:20,zoom:2.4});
  b.state.view='2d';
  b.state.map={resize(){},flyTo(...args){this.args=args;}};
  copyView(a,b);
  assert.deepEqual(b.state.map.args,[10,20,2.4,{duration:0}]);
});

test('the second map is loaded ahead only on a computer that can spare it',()=>{
  const on=(tier,coarse)=>({tier:()=>tier,coarse:()=>coarse});
  assert.equal(warmAhead(on('high',false),{}),true);
  assert.equal(warmAhead(on('medium',false),{}),true);
  assert.equal(warmAhead(on('low',false),{}),false);
  assert.equal(warmAhead(on('high',true),{}),false);
  assert.equal(warmAhead(on('high',false),{connection:{saveData:true}}),false);
});
