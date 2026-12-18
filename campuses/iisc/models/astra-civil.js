import base from './civil.js';
import { glazing, courses } from './astra-parts.js';
import { plainHostel } from './parts.js';

export default {...base,name:'Custom · Civil Engineering',basis:'pictures',inMap:true,
  focus:[480,-600,5,0.24,1.34,35],neighbourhood:()=>import('./engineering.js'),
  build(k,C,b,L) {
    // Split the long range at the taller central bay to avoid intersecting roofs.
    const stone='#c6b49a', cap='#ddd5c4', red='#ab3028';
    const wing=(x0,x1,y0,y1,floors,roof)=>plainHostel(k,{...C,hostGranite:stone,hostTrim:cap,hostShutter:'#656965'},b,L,
      {ring:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]],floors,fl:4,wall:'granite',parapet:'trim',roof,pitch:3.55});
    wing(461,473.5,-598,-588,2,'shutter');
    wing(487,509,-598,-588,2,'shutter');
    wing(473.5,487,-599,-588,3,'flatRoof');
    wing(487,495,-604,-599,1,'shutter');
    k.frame(...L([480.25,-599]),180,()=>{
      k.box(-6.74,6.74,0,0.65,0,12.6,stone);
      for(const x of [-4.93,4.93]) {
        glazing(k,x-0.87,x+0.87,0.66,0.92,10.56,3,'#786e65');
        for (const u of [x-1.04,x+1.04]) k.box(u-0.14,u+0.14,0.6,1.12,0.4,12.14,cap);
        for(const h of [4.15,8.15]) k.box(x-0.95,x+0.95,0.79,0.99,h,h+0.35,stone);
      }
      courses(k,-3.68,3.68,0.65,0.4,12.3);
      glazing(k,-2.62,2.62,0.69,0.48,3.26,6,'#6f6257');
      glazing(k,-2.85,2.85,0.69,4.7,3.64,5,'#736859');
      k.box(-3.66,3.66,0.45,4.72,3.81,4.21,cap);
      k.box(-3.66,3.66,0.68,1.01,8.84,10.26,'#d7c8ae');
      k.text('CIVIL ENGINEERING',0,9.25,0.49,1.01,0.08,red);
      for(let j=0;j<4;j++) k.box(-3.45,3.45,0.63,4.4-j*0.38,0,0.13*(j+1),cap);
      for(const x of [-3.1,3.1]) {
        k.cyl(x,4.8,0,0.68,0.29,0.43,'#a05f44',10);
        k.sphere(x,4.8,1.04,0.62,'#587348');
      }
    });
  }};
