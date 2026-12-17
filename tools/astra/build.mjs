// From the map root: node tools/astra/build.mjs [path to the earlier models checkout]
// Makes an offline viewer. Read triangles from the same kit as the campus renderer.
import fs from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { registerHooks } from 'node:module';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
import { Kit, landmarkColors } from 'campus-map-engine/src/world3d/landmarks/kit.js';
const requireEngine=createRequire(import.meta.resolve('campus-map-engine/src/world3d/landmarks/kit.js'));
const THREE=await import(new URL('./three.module.js',pathToFileURL(requireEngine.resolve('three'))));
const prev=resolve(process.argv[2]||'.claude/worktrees/hostel-models');
const dir='campuses/iisc/', json=file=>JSON.parse(fs.readFileSync(dir+file+'.json'));
const catalog=json('campus'), notes=json('models/notes'), photos=json('photos');
registerHooks({resolve(spec,ctx,next){
  if(spec==='../../../src/world3d/landmarks/kit.js')return next('campus-map-engine/src/world3d/landmarks/kit.js');
  return next(spec);
}});
const entries=[];
for(const key of ['dese','spl','ee']){
  const id='astra-'+key;
  const model=(await import(pathToFileURL(resolve(dir+'models/'+id+'.js')))).default;
  const earlier=(await import(pathToFileURL(resolve(prev,dir+'models/'+key+'.js')))).default;
  const b=catalog.buildings.find(o=>o.id===model.id);
  const photo=photos[b.id][0];
  function mesh(m,lod){
    const a=m.deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),k=new Kit(THREE,{lod});
    const local=([x,y])=>[(x-m.origin[0])*c+(y-m.origin[1])*s,(y-m.origin[1])*c-(x-m.origin[0])*s];
    m.build(k,landmarkColors({}),b,local);
    if(!k.pos.length||!k.pos.every(Number.isFinite)||!k.col.every(Number.isFinite)) throw Error(m.name);
    const diff=(m.deg-model.deg)*Math.PI/180;
    const data=new Float32Array(k.pos.length/9*12);
    // Common view axes. Recenter the earlier entrance to compare details at the same scale.
    const [du,dv]=m===model?[0,0]:({dese:[579.395,-247.745],ee:[644.2,-606],spl:[40.5,148.75]})[key];
    const [ou,ov]=m===model?[0,0]:local([du,dv]);
    for(let i=0,t=0;i<k.pos.length;i+=9){
      for(let j=i;j<i+9;j+=3){
        const u=k.pos[j]-ou,v=-k.pos[j+2]-ov;
        data[t++]=Math.round((-u*Math.cos(diff)+v*Math.sin(diff))*1000)/1000;
        data[t++]=k.pos[j+1];
        data[t++]=Math.round((u*Math.sin(diff)+v*Math.cos(diff))*1000)/1000;
      }
      for(let j=0;j<3;j++)data[t++]=Math.round(255*Math.pow(k.col[i+j],1/2.2));
    }
    console.log(m.name,lod,data.length/12);
    return gzipSync(Buffer.from(data.buffer)).toString('base64');
  }
  mesh(model,0);mesh(model,1);
  entries.push({key,title:model.name.split(' · ')[1],note:notes[id],photo:{...photo,src:'data:image/webp;base64,'+fs.readFileSync(dir+photo.src).toString('base64')},
    variants:[mesh(model,2),mesh(earlier,2)]});
}
const read=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
fs.writeFileSync('docs/astra.html',read('viewer.html').replace('/*MESHES*/',()=>JSON.stringify(entries)).replace('/*RENDER*/',()=>read('render.js').replaceAll('export function','function')));
