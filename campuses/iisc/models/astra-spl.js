// Signal Processing. Western entry, two parallel wings and a low link at the mouth of the court.
import {white,stone,trim,iron,glazing,mass,windows,panels,path,courses} from './astra-parts.js';
function build(k){
  const ring=[[-4,-29],[4,-29],[4,0],[16.5,0],[16.5,-36],[-15,-36],[-15,0],[-4,0]];
  mass(k,ring,[],7.88,stone);
  k.edges(ring,(l,i)=>{if(i!==2 && i!==6)windows(k,l,[.95,4.98],3.7,trim)});
  for(const [a,b] of [[-15,-4],[4,16.5]]){
    k.box(a,b,0,.14,.27,8.38,white);
    for(const y of [.87,5.73]){
      glazing(k,a+.4,b-.4,.15,y,1.41,9,iron);
      for(let j=1;j<6;j++){
        const x=a+(b-a)*j/6;
        k.box(x-.095,x+.095,.14,.46,y-.07,y+1.52,white);
      }
      k.box(a,b,.14,.62,y+1.49,y+1.65,white);
    }
    for(const x of [a,b-.35])k.box(x,x+.35,.14,.43,.26,8.44,white);
  }
  k.box(-4.1,4.1,-5.7,-.44,.05,4.31,stone);
  k.box(-3.93,-2.49,-.51,.56,.05,7.99,stone);
  k.box(2.49,3.93,-.51,.56,.05,7.99,stone);
  for(const a of [-3.93,2.49])courses(k,a,a+1.44,.56,.44,7.98);
  glazing(k,-2.49,2.49,-.44,.42,2.75,6,iron);
  k.box(-3.95,3.95,-.44,4.28,3.15,3.39,trim);
  k.box(-3.97,3.97,4.25,4.39,3.12,3.95,'#13665e');
  if(k.lod){
    k.text('SIGNAL PROCESSING',0,3.49,.415,4.4,.03,white,1.21);
    if(k.lod===2){
      // The kit has no F glyph. Leave its cell open and draw the three strokes.
      k.text('DEPARTMENT O  ECE',0,3.2,.18,4.4,.03,white,1.08);
      const x=-15.5*.18/5*1.08;
      k.box(x-.039,x,4.4,4.43,3.2,3.38,white);
      for(const y of [3.272,3.344]) k.box(x-.116,x,4.4,4.43,y,y+.036,white);
    }
  }
  for(const x of [-3.36,3.36])k.box(x-.18,x+.18,3.5,3.86,0,3.15,stone);
  path(k,5.1,-.45,11,'#647d45');
  for(const x of [-5,5])for(let i=0;i<4;i++){
    k.cyl(x+i*.52,1.45,.01,.45,.16,.235,'#aa5838',8);
    k.sphere(x+i*.52,1.45,.74,.38,i%2?'#87a240':'#557658',7,4);
  }
  panels(k,5,-3,8,11,8.02);
  k.box(-7.1,-4.1,-28,-1.2,8.04,8.29,'#d6d5c9');
  if(k.lod===2)for(let i=0;i<57;i++)k.box(-7.1,-4.1,-28+i*.47,-27.96+i*.47,8.29,8.34,white);
}
export default {id:'w346811798',origin:[41.2,148.6],deg:87,name:'Custom · Signal Processing',basis:'pictures',build};
