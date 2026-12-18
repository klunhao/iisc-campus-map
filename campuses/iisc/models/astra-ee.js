// Electrical Engineering. Portal location follows the earlier catalogue's north-side hypothesis.
import {white,stone,teal,glazing,mass,windows,panels,path,courses} from './astra-parts.js';
function build(k,C,b,local){
  const ring=b.footprint.map(local),holes=b.holes.map(r=>r.map(local));
  k.pattern(stone,1);
  mass(k,ring,holes,8.02,stone);
  const sash=l=>windows(k,l,[1.15,5.18],3.55,teal);
  k.edges(ring,(l,i)=>{
    if(i===6) k.frame(0,0,0,()=>sash(l-14.6));
    else if(i===5) k.frame(11,0,0,()=>sash(l-11));
    else sash(l);
  });
  k.edges(holes[0],sash,{hole:true});
  k.box(-6.8,6.8,-7.3,1.08,.04,5.04,stone);
  k.box(-6.85,6.85,-7.31,1.16,4.96,5.11,teal);
  k.box(-6.8,6.8,-7.3,.14,5.11,8.94,stone);
  k.box(-6.94,6.94,-7.4,.34,8.94,9.12,teal);
  k.box(-6.82,6.82,.14,1.18,7.73,8.06,white);
  k.box(-6.82,6.82,1.18,1.22,7.72,7.82,teal);
  for(let i=-2;i<=2;i++){
    const u=i*2.49;
    glazing(k,u-.73,u+.73,.145,5.18,2.51,3,'#7ba0a8');
    for (const side of [-1,1])k.box(u+side*.76-.055,u+side*.76+.055,.14,.44,5.11,7.72,stone);
  }
  for(const s of [-1,1]) courses(k,Math.min(s*2.82,s*6.8),Math.max(s*2.82,s*6.8),1.08,.41,4.93);
  glazing(k,-2.82,2.82,1.09,.43,3.64,6,'#98a4a1');
  k.box(-4.45,4.45,1,5.28,4.04,4.34,white);
  k.box(-4.51,4.51,5.24,5.36,4.01,4.48,teal);
  for(const x of [-4.46,4.46]) k.box(x-.05,x+.05,1,5.34,4.01,4.48,teal);
  if(k.lod) k.text('ELECTRICAL ENGINEERING',0,4.48,.39,5.27,.046,'#993f37',.95);
  path(k,5.3,1.2,10.4,'#658449');
  for(const s of [-1,1]){
    const u=s*5.23;
    k.box(u-1.4,u+1.4,2.4,4.47,.02,.58,'#948570');
    k.box(u-1.47,u+1.47,2.35,4.52,.58,.69,'#c9bea4');
    if(k.lod)for(let i=-2;i<=2;i++)k.sphere(u+i*.5,3.36,.97,.65,i%2?'#859458':'#658548',7,5);
  }
  k.box(-53,-10,-7.1,-.52,8.15,8.22,white);
  for(const spec of [[-75,-5,12,18],[-46,-41,30,6],[-137,-54,39,2]]) panels(k,...spec,8.17);
  if(k.lod)for(const [x,v] of [[-47,-20],[-27,-32],[-16,-17],[-39,-25]]){
    k.cyl(x,v,.04,3.8,.29,.18,'#76604b');
    for(let i=0;i<5;i++) k.sphere(x+Math.cos(i*1.25)*1.7,v+Math.sin(i*1.25)*1.7,4.6+i*.45,2.4,i%2?'#55795c':'#7d9658',7,5);
  }
}
export default {anchor:[606,-638],focus:[648,-602,4,3.04,1.31,33],inMap:true,neighbourhood:()=>import('./engineering.js'),id:'r8727295',origin:[648.75,-602.1],deg:4.1,name:'Custom · Electrical Engineering',basis:'pictures',build};
