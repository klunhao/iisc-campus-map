// DESE, former CEDT. The Javanica Marg approach meets the east wall near y = -240.
import {white,trim,iron,glazing,mass,windows,panels,path} from './astra-parts.js';
const brick='#994d3d', red='#8f383b', cream='#eee7d4';
function build(k,C,b,local){
  const ring=b.footprint.map(local);
  // Cut a real recess into the entrance face. Keep the long internal court open.
  ring.splice(4,0,[5.8,0],[5.8,-3.6],[-5.8,-3.6],[-5.8,0]);
  const holes=b.holes.map(r=>r.map(local));
  mass(k,ring,holes,9.85,cream);
  const bays=l=>windows(k,l,[1.15,5.72],2.38,white,true);
  k.edges(ring,(l,i)=>{if(i<4||i>6)bays(l)});
  k.edges(holes[0],l=>windows(k,l,[1.1,4.3,7.4],3.9,trim),{hole:true});
  for(const s of [-1,1]){
    const u=s*5.58;
    k.box(u-.22,u+.22,-3.65,.42,0,10.75,brick);
    k.box(u-.25,u+.25,.42,.51,0,10.75,cream);
    if(k.lod===2) for(let j=1;j<70;j++) k.box(u-.235,u+.235,-3.59,.42,j*.15,j*.15+.022,'#753f34');
    k.box(s*2.28-.17,s*2.28+.17,-2.34,1.52,.44,4.15,red);
  }
  glazing(k,-5.32,5.32,-3.6,.44,3.05,16,'#b6b5ab');
  if(k.lod){
    for(const x of [-.95,0,.95]) k.box(x-.045,x+.045,-3.44,-3.36,.44,2.67,trim);
    for(const x of [-.12,.12]) k.box(x-.02,x+.02,-3.38,-3.29,1.28,1.72,white);
    for(const y of [1.31,2.67]) k.box(-1.99,1.99,-3.43,-3.35,y,y+.065,trim);
    for(const x of [-4.3,4.3]){
      k.cyl(x,-.3,.44,2.63,.06,.06,'#614c37');
      for(let j=0;j<6;j++) k.sphere(x+.42*Math.cos(j),-.32+.42*Math.sin(j),2.2+.13*j,.56,j%2?'#55723b':'#729043',7,5);
    }
  }
  k.box(-5.36,5.36,-3.6,-3.27,3.53,3.97,white);
  glazing(k,-5.32,5.32,-3.6,4,1.02,12,iron);
  k.box(-5.36,5.36,-3.6,-3.1,4.84,5.42,white);
  k.box(-5.36,5.36,-3.6,-3.35,5.42,6.83,brick);
  glazing(k,-5.32,5.32,-3.6,6.84,2.43,15,'#573f39');
  if(k.lod) for(let j=0;j<4;j++) k.box(-5.35,5.35,-3.39,-3.35,6.97+j*.47,7+j*.47,iron);
  if(k.lod===2)for(let j=1;j<10;j++) k.box(-5.36,5.36,-3.34,-3.32,5.42+j*.14,5.44+j*.14,'#703b32');
  k.box(-2.78,2.78,-3.48,2.08,4.02,4.25,cream);
  k.box(-2.83,2.83,1.99,2.16,3.99,4.83,red);
  k.box(-5.86,5.86,-3.6,.48,10.43,10.75,white);
  for(let j=0;j<=6;j++)k.box(-5.81,5.81,-3.55+j*.64,-3.46+j*.64,10.17,10.44,'#583a36');
  for(const x of [-1.87,1.87])k.box(x-.09,x+.09,-3.59,.51,10.12,10.44,'#583a36');
  k.box(-5.87,5.87,.4,.57,10.02,10.9,red);
  k.box(-5.35,5.35,-3.6,1.7,.02,.44,trim);
  path(k,5.4,1.67,14,'#9dad39');
  for(const spec of [[-26,-2,15,4],[7,-2,29,4],[-17,-27,18,4],[-11,-22,10,2]])
    panels(k,...spec,10.01);
}
export default {id:'r9722962',origin:[579.22,-239.9],deg:-88.78,name:'Custom · DESE',basis:'pictures',build};
