// The service worker's promises, run against a pretend network and cache.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const code=fs.readFileSync(new URL('../node_modules/campus-map-engine/sw.js',import.meta.url),'utf8');
const ORIGIN='https://example.org', SCOPE=ORIGIN+'/campus/';
const abs=u=>new URL(typeof u==='string'?u:u.url,SCOPE).href;
function world() {
  const stores=new Map(), on={}, open=new Set(), w={version:'A',down:false,fail:new Set(),stall:false,asked:[],stores,open};
  const cache=name=>{
    if(!stores.has(name)) stores.set(name,new Map());
    const m=stores.get(name);
    const c={
      async match(k,o={}){ const u=abs(k); for(const [q,r] of m) if(q===u||(o.ignoreSearch&&q.split('?')[0]===u.split('?')[0])) return r.clone(); },
      async put(k,r){m.set(abs(k),r.clone());}, async delete(k){return m.delete(abs(k));}, async keys(){return [...m.keys()].map(url=>({url}));},
      async addAll(l){for(const u of l){const r=await fetch(u);if(!r.ok) throw new TypeError('addAll');await c.put(u,r);}}
    };
    return c;
  };
  const caches={open:async n=>cache(n),has:async n=>stores.has(n),keys:async()=>[...stores.keys()],delete:async n=>stores.delete(n),
    async match(k,o){for(const n of stores.keys()){const r=await cache(n).match(k,o);if(r) return r;}}};
  const fetch=async(r,o={})=>{
    const u=abs(r), file=u.slice(SCOPE.length).split('?')[0]||'index.html'; w.asked.push(file);
    if(w.down||w.fail.has(file)) throw new TypeError('network');
    if(file==='version.json') {
      if(w.stall) return {ok:true,json:()=>new Promise((_,no)=>o.signal.addEventListener('abort',()=>no(new Error('aborted'))))};
      return Response.json({v:w.version});
    }
    const res=new Response(`${file} ${w.version}`); Object.defineProperty(res,'type',{value:'basic'});
    return res;
  };
  w.boot=()=>{
    const self={addEventListener:(n,f)=>{on[n]=f;},skipWaiting:async()=>{},registration:{scope:SCOPE},clients:{claim:async()=>{},matchAll:async()=>[...open].map(id=>({id}))}};
    vm.runInNewContext(code,{self,caches,fetch,location:new URL(SCOPE+'sw.js'),URL,Response,AbortController,Map,Set,Promise,console,clearTimeout,setTimeout:(f,ms)=>setTimeout(f,ms/100)});
  };
  const fire=async(n,ev)=>{const jobs=[];let answer;on[n]({waitUntil:p=>jobs.push(p),respondWith:p=>{answer=p;},...ev});const r=await answer;await Promise.all(jobs);return r;};
  w.get=async(path,client,o={})=>(await fire('fetch',{request:{method:'GET',headers:new Headers(),url:SCOPE+path,mode:o.page?'navigate':'cors',destination:o.frame?'iframe':''},clientId:o.page?'':client,resultingClientId:o.page?client:''})).text();
  w.keep=(client,files,v)=>fire('message',{data:{keep:files.map(f=>SCOPE+f),v},source:{id:client},ports:[]});
  w.install=async()=>{w.boot();await fire('install',{});await fire('activate',{});};
  w.visit=async(client,files,keep=true)=>{open.add(client);const page=await w.get('',client,{page:true});const got=[];for(const f of files) got.push(await w.get(f,client).catch(()=>null));if(keep) await w.keep(client,files);return [page,...got];};
  return w;
}
const FILES=['src/main.js','campuses/iisc/campus.json'];

test('second visit asks only for the version; offline opens',async()=>{
  const w=world(); await w.install(); await w.visit('p1',FILES); w.open.clear();
  w.asked.length=0; assert.deepEqual(await w.visit('p2',FILES,false),['index.html A','src/main.js A','campuses/iisc/campus.json A']);
  assert.deepEqual(w.asked,['version.json']);
  w.down=true; w.boot(); assert.equal((await w.visit('p3',FILES,false))[2],'campuses/iisc/campus.json A');
});
test('a new version is read whole, and one cut short leaves the old copy working',async()=>{
  const w=world(); await w.install(); await w.visit('p1',FILES); w.open.clear();
  w.version='B'; w.fail.add('campuses/iisc/campus.json');
  const half=await w.visit('p2',FILES); assert.equal(half[1],'src/main.js B');
  w.open.clear(); w.down=true;
  assert.deepEqual(await w.visit('p3',FILES,false),['index.html A','src/main.js A','campuses/iisc/campus.json A']);
  w.open.clear(); w.down=false; w.fail.clear();
  assert.deepEqual(await w.visit('p4',FILES),['index.html B','src/main.js B','campuses/iisc/campus.json B']);
  assert.equal([...w.stores.keys()].some(k=>k.endsWith('-A')),false);
});
test('the older worker\'s copy goes only once this one has its own',async()=>{
  const w=world(); w.stores.set('campus-map-v2',new Map([[SCOPE+'src/main.js',new Response('old')]]));
  await w.install(); assert.ok(w.stores.has('campus-map-v2'));
  await w.visit('p1',FILES); assert.equal(w.stores.has('campus-map-v2'),false);
});
test('an open page and its comparison frame stay on their version when a new one is out',async()=>{
  const w=world(); await w.install(); await w.visit('p1',[...FILES,'src/late.js']);
  w.version='B'; await w.visit('tab2',FILES);
  assert.equal(await w.get('src/late.js','p1'),'src/late.js A');
  assert.equal(await w.get('?pack=iisc-osm&rel=A','frame',{page:true,frame:true}),'index.html A');
  assert.equal(await w.get('src/main.js','frame'),'src/main.js A');
  w.boot(); assert.equal(await w.get('src/main.js','p1'),'src/main.js A');    // the worker was restarted
});
test('other pages are not the map',async()=>{
  const w=world(); await w.install(); await w.visit('p1',FILES);
  assert.equal(await w.get('models.html?m=csa','p2',{page:true}),'models.html A');
  assert.equal(await w.get('?view=3d','p3',{page:true}),'index.html A');
});
test('a version answer that never finishes does not hold the map up',async()=>{
  const w=world(); await w.install(); await w.visit('p1',FILES); w.stall=true;
  assert.equal((await w.visit('p2',FILES,false))[1],'src/main.js A');
});
