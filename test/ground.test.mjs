// The painted ground (the engine's world3d/ground.js) on this campus's data: its layers are drawn
// top first with depth, so the layer on top by height must be the one that was painted last.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {buildGround} from 'campus-map-engine/src/world3d/ground.js';
import {palette} from 'campus-map-engine/src/palette.js';

const deps=createRequire(fs.realpathSync(new URL('../node_modules/campus-map-engine/package.json',import.meta.url)));
const THREE=await import(new URL('three.module.js',pathToFileURL(deps.resolve('three'))));
const {mergeGeometries}=await import(new URL('../examples/jsm/utils/BufferGeometryUtils.js',pathToFileURL(deps.resolve('three'))));
const data=JSON.parse(fs.readFileSync(new URL('../campuses/iisc/campus.json',import.meta.url),'utf8'));

const material=(c,o={})=>{const m=new THREE.MeshToonMaterial(o);m.userData.cacheKey='t';return m;};
const build=(quality)=>buildGround(data,{THREE,palette,quality,material,merge:mergeGeometries,gradientMap:null,onFrame:()=>()=>{},
  to3:(x,y,h=0)=>new THREE.Vector3(x,h,-y),shape:(ring)=>new THREE.Shape(ring.map(p=>new THREE.Vector2(p[0],p[1]))),skipIds:new Set(),uniforms:{},sunDir:new THREE.Vector3(0,1,0)});

for(const q of ['low','medium']) test(`${q}: at every point the highest painted layer is the last one painted`,()=>{
  const group=build(q); let layered=0;
  group.traverse(m=>{
    if(!m.userData?.layered) return; layered++;
    const g=m.geometry, P=g.attributes.position, C=g.attributes.color, I=g.index.array, nt=I.length/3;
    // a grid of points in plan; triangles are in the index top first, so the painted order is the reverse
    g.computeBoundingBox(); const b=g.boundingBox, N=220, sx=(b.max.x-b.min.x)/N, sz=(b.max.z-b.min.z)/N;
    const col=(t,u,v)=>{const a=I[t*3],c=I[t*3+1],d=I[t*3+2],w=1-u-v;return [C.getX(a)*u+C.getX(c)*v+C.getX(d)*w,C.getY(a)*u+C.getY(c)*v+C.getY(d)*w,C.getZ(a)*u+C.getZ(c)*v+C.getZ(d)*w];};   // the colour at the point
    const topC=new Array(N*N), lastC=new Array(N*N);
    const far=(a,c)=>Math.abs(a[0]-c[0])+Math.abs(a[1]-c[1])+Math.abs(a[2]-c[2])>.04, tie=new Uint8Array(N*N);
    const top=new Float32Array(N*N).fill(-1e9), topT=new Int32Array(N*N).fill(-1), last=new Int32Array(N*N).fill(-1);
    for(let t=0;t<nt;t++){
      const a=I[t*3],c=I[t*3+1],d=I[t*3+2], ax=P.getX(a),az=P.getZ(a),bx=P.getX(c),bz=P.getZ(c),cx=P.getX(d),cz=P.getZ(d), y=P.getY(a);
      const den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz); if(Math.abs(den)<1e-9) continue;
      const i0=Math.max(0,Math.ceil((Math.min(ax,bx,cx)-b.min.x)/sx-.5)), i1=Math.min(N-1,Math.floor((Math.max(ax,bx,cx)-b.min.x)/sx-.5));
      const j0=Math.max(0,Math.ceil((Math.min(az,bz,cz)-b.min.z)/sz-.5)), j1=Math.min(N-1,Math.floor((Math.max(az,bz,cz)-b.min.z)/sz-.5));
      for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++){
        const x=b.min.x+(i+.5)*sx, z=b.min.z+(j+.5)*sz, u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den, v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den;
        if(u<1e-4||v<1e-4||1-u-v<1e-4) continue;            // (strictly inside: edges are shared)
        const k=j*N+i, c=col(t,u,v); if(last[k]<0){last[k]=t;lastC[k]=c;}       // first in the index = painted last
        if(y>top[k]+1e-5){top[k]=y;topT[k]=t;topC[k]=c;tie[k]=0;} else if(y>top[k]-1e-5&&far(c,topC[k])) tie[k]=1;   // two colours at one height: the depth test cannot tell
      }
    }
    let covered=0, wrong=0;
    for(let k=0;k<N*N;k++){ if(topT[k]<0) continue; covered++; if(tie[k]||far(topC[k],lastC[k])) wrong++; }
    assert.ok(covered>N*N*.05,`${m.name}: the grid covers the mesh`);
    assert.equal(wrong,0,`${m.name}: ${wrong} of ${covered} points show another colour than the paint order gives`);
  });
  assert.ok(layered>=1);
});
