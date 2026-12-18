import base from './kv.js';
import { plainHostel } from './parts.js';

export default {...base,name:'Custom · Kendriya Vidyalaya IISc',basis:'pictures',inMap:true,
  focus:[-611,-280,3,0.52,0.66,64],neighbourhood:()=>import('./west.js'),
  build(k,C0,b,L) {
    const {C,holes,top}=plainHostel(k,{...C0,hostCream:'#ece8de',hostTrim:'#963f39',hostTile:'#b6785a'},b,L,
      {floors:2,wall:'cream',roof:'tile',parapet:'trim',pitch:3.6});
    for(const court of holes) {
      k.flat(court,0.075,C.earth);
      k.edges(court,len=>{
        k.box(0,len,0,0.28,0.26,0.78,C.trim);
        k.box(0,len,0,0.48,3.32,3.55,C.trim);
        for(let i=0.4;i<len;i+=3.6) k.box(i-0.14,i+0.14,0,0.36,0.3,top,C.trim);
      },{hole:true});
    }
    // Assembly platform facing the open court. Colours follow the school
    // gallery. Its exact position and the scale of the name board are inferred.
    k.frame(...L([-614,-266]),-153,()=>{
      for(let i=0;i<4;i++) k.box(-6,6,0,3.8-i*0.35,0,0.17*(i+1),C.granite);
      k.box(-5.9,5.9,-0.1,0.3,0.68,4.35,'#42816f');
      for(const x of [-5.65,5.65]) k.box(x-0.24,x+0.24,2.3,2.8,0.68,4.45,C.trim);
      k.box(-6.2,6.2,-0.1,3.1,4.38,4.66,C.trim);
      k.box(-5.9,5.9,2.85,3.15,3.51,4.46,'#84403a');
      k.text('KENDRIYA VIDYALAYA IISC',0,3.78,0.42,3.15,0.04,'#fff4df');
    });
  }};
