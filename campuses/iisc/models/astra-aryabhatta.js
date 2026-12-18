import base from './aryabhatta.js';
import { hostelColours, shell } from './parts.js';

// Keep the surveyed outline and 42 m roofline. Twelve upper tiers and the
// entrance level are a working interpretation, not a count from a facade photo.
export default { ...base,name:'Custom · Aryabhatta Hostel', inMap:true,
  focus:[-651,-208,22,-0.42,1.19,144],
  neighbourhood:()=>import('./west.js'),
  build(k,C0,b,L) {
    const C=hostelColours(C0), ring=b.footprint.map(L), fl=3.18, floors=13;
    const plaster='#e4e3dc', baseStone='#899294', frame='#ecece7', shade='#9eaaa9';
    const top=shell(k,ring,[],{floors,fl,wall:plaster,base:baseStone,trim:frame,roof:'#d9d7cb',par:0.75});
    k.edges(ring,len=>{
      if (len<2.8) return;
      const bays=Math.max(1,Math.round(len/3.45)), pitch=len/bays;
      // Narrow returns in the spine carry the screened landings.
      if (len<6.5) {
        k.box(len*0.25,len*0.75,0,0.1,fl,top,shade);
        for (let i=1;i<floors;i++) {
          k.box(len*0.32,len*0.68,0.1,0.14,i*fl+0.58,i*fl+2.55,C.darkGlass);
          if(k.lod) for(let j=1;j<4;j++) {
            const h=i*fl+0.58+j*0.45;
            k.box(len*0.29,len*0.71,0.14,0.28,h,h+0.085,frame);
          }
        }
        return;
      }
      k.box(0.32,len-0.32,0,0.08,0.35,2.7,'#414d50');
      for(let i=0;i<=bays;i++) {
        const u=i*pitch;
        k.box(u-0.2,u+0.2,0,0.32,0,fl,baseStone);
        if (i>0 && i<bays) k.box(u-0.22,u+0.22,0.06,0.32,fl,top,plaster);
      }
      for(let f=1;f<floors;f++) {
        const h=f*fl;
        k.box(0.36,len-0.36,0,0.07,h+0.72,h+2.48,'#50626a');
        k.box(0,len,0,0.44,h+2.49,h+2.63,frame);
        if(k.lod) for(let j=0;j<bays;j++) {
          const u=(j+0.5)*pitch;
          k.box(u-0.054,u+0.054,0.07,0.14,h+0.72,h+2.48,shade);
          k.box(u-pitch*0.42,u+pitch*0.42,0,0.26,h+0.59,h+0.72,shade);
        }
      }
    });
    // The spine runs NE. Panels follow the four projecting wings, leaving
    // the spine itself free for stair and lift heads.
    k.frame(0,0,29.5,()=>{
      for(const [x,y] of [[-40,-8],[-13,-8],[13.5,-6],[42,-6]])
        for(let i=-2;i<=2;i++) for(let j=-2;j<=2;j++)
          k.taper(x+i*1.66,y+j*2.12,top+0.28,top+0.67,1.55,1.88,1.55,1.42,'#394654');
      for(const u of [-16,8,38]) {
        k.box(u-3.5,u+3.5,3.7,8.3,top,top+3.25,plaster);
        k.box(u-3.7,u+3.7,3.5,8.5,top+3.25,top+3.48,frame);
        k.box(u-2.4,u+2.4,3.61,3.7,top+1.45,top+2.55,C.vent);
      }
    });
  }};
