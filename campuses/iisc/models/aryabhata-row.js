import { plainHostel } from './parts.js';

export function apartments(base,east) {
  return {...base,name:'Custom · '+base.name, inMap:true,
    focus:[...base.origin,7,0.19,1.15,east?51:74],
    neighbourhood:()=>import('./west.js'),
    build(k,C0,b,L) {
      const {top,C}=plainHostel(k,{...C0,hostModern:'#e6e5db',hostConcrete:'#a5aaa8',hostWhiteRoof:'#deddd4'},b,L,
        {floors:4,wall:'modern',base:'concrete',small:false,roof:'whiteRoof',parapet:'trim',pitch:3.55,door:east?[-515,-228]:undefined});
      k.frame(0,0,-8.7,()=>{
        const heads=east?[-8,4,12]:[-21,-7,7,21];
        for(const u of heads) {
          k.box(u-2.15,u+2.15,-1.8,1.8,top,top+2.6,C.modern);
          k.box(u-2.32,u+2.32,-1.95,1.95,top+2.6,top+2.82,C.trim);
          k.box(u-1.4,u+1.4,-1.85,-1.8,top+1.4,top+2.15,C.vent);
        }
        for(const y of [-5,-2.8,2.8,5]) for(let x=east?-15:-26;x<(east?-7:27);x+=1.85)
          k.taper(x,y,top+0.34,top+0.7,1.74,1.54,1.74,1.12,C.solar);
        for(const x of (east?[-14,0,15]:[-26,-13,0,13,26]))
          k.cyl(x,-7.56,0,top,0.095,0.095,'#757f7f',6);
      });
    }};
}
