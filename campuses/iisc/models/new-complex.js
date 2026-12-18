// The messes occupy low wings. Keep the OSM perimeter elsewhere and cut the
// corners back to the residential spine. All dimensions within it are estimates.
import { hostelColours, balconyBlock, solar, tree } from './parts.js';

function mess(k, C, x, y, letter, roof) {
  const ring = Array.from({length:8}, (_,i) => {
    const a = (i+0.5)*Math.PI/4;
    return [x+10.1*Math.cos(a),y+10.1*Math.sin(a)];
  });
  k.prism(ring,0,0.45,C.granite);
  k.prism(ring,0.45,4.65,C.white);
  k.edges(ring,len => {
    k.box(0.34,len-0.34,0,0.06,1.25,3.68,C.darkGlass);
    for (let j=1;j<6;j++) k.box(len*j/6-0.055,len*j/6+0.055,0,0.12,1.25,3.68,C.trim);
    k.box(0,len,0,0.58,3.7,3.88,C.trim);
  });
  const eave = ring.map(([u,v]) => [x+(u-x)*1.075,y+(v-y)*1.075]);
  k.prism(eave,4.65,4.88,C.trim);
  for (let i=0;i<8;i++) {
    const edge = [eave[i],eave[(i+1)%8]];
    k.poly([...edge.map(p=>[...p,4.88]),[x,y,7.5]],roof,[x,y,3]);
    if (k.lod) for (let j=1;j<6;j++) {
      const strip = [j/6,j/6+0.012].map(t=>edge[0].map((p,d)=>p*(1-t)+edge[1][d]*t));
      k.poly([...strip.map(p=>[...p,4.91]),[x,y,7.53]],'#994e3b',[x,y,3]);
    }
  }
  k.frame(x,y-9.37,180,()=>{
    k.box(-2,2,0,0.2,0.45,3.7,C.frame);
    k.box(-1.8,1.8,0.2,0.24,0.45,3.35,C.darkGlass);
    k.box(-0.055,0.055,0.24,0.31,0.45,3.35,C.trim);
    for (let i=0;i<3;i++) k.box(-2.5,2.5,0,1.65+i*0.38,0,0.45-i*0.15,C.granite);
    k.box(-2.65,2.65,0,1.8,3.58,3.8,C.trim);
    k.box(-1.7,1.7,1.68,1.82,3.75,4.45,'#335554');
    k.text(letter+' MESS',0,3.91,0.37,1.82,0.03,C.trim);
  });
}

export function complex(base, east) {
  const letter = east ? 'B' : 'A';
  const hall = east ? [-296,-225.8] : [-333.8,-218.8];
  return {...base, name:'Custom · '+letter+' Block & '+letter+' Mess',inMap:true,
    focus:[...hall,4, east ? -0.45 : 0.4,1.07,40],
    neighbourhood:()=>import('./north.js'),
    build(k,C0,b,L) {
      const C=hostelColours(C0);
      const ring=b.footprint.map(([x,y]) => {
        if (east && x < -300 && y < -230) return [-306,-206];
        if (!east && x > -330 && y < -225) return [-323,-206];
        return [x,y];
      });
      const corner=ring.findIndex(([x,y])=>y===-206 && x===(east?-306:-323));
      if (corner>=0) ring.splice(corner,1,...(east ?
        [[-306,-206],[-285,-206],[-285,-237]] :
        [[-345,-230],[-345,-206],[-323,-206]]));
      const fp=ring.map(L);
      const courts=east ? [[-282,-196,-267,-182],[-259,-200,-244,-187]] : [[-379,-191,-363,-177],[-355,-193,-341,-178]];
      const holes=courts.map(([x,y,u,v])=>[[x,y],[u,y],[u,v],[x,v]].map(L));
      const top=balconyBlock(k,fp,holes,{floors:east?4:5,fl:east?3.55:3.05,
        wall:'#e4e1d8',back:east?'#b7bab4':'#b1c5b8',base:'#acaea9',tower:'#deddd3',
        trim:'#f4f1e8',roof:'#b17a61',rail:'#464d4e',door:'#78533e',glass:C.glass,vent:C.vent,short:6.1,bay:3.45});
      solar(k,fp,holes,top,C.solar);
      for (const [i,h] of holes.entries()) {
        k.flat(h,0.04,i ? C.paver : C.lawn);
        const [u,v]=h[0];
        tree(k,u+5,v+6,0.78,C,i);
        tree(k,u+10,v+9,0.6,C,i+1);
      }
      const [u,v]=L(hall);
      mess(k,C,u,v,letter,east?'#bd5844':'#b47856');
      // Open concrete grid between the dining hall and residential galleries.
      k.frame(u,v+9.3,0,()=>{
        const depth=east?10.6:3.6;
        k.box(-5,5,0,depth,0,0.25,C.paver);
        for (const x of [-4.7,4.7]) for (const y of [0.45,depth-0.45])
          k.box(x-0.17,x+0.17,y-0.17,y+0.17,0,4.1,C.trim);
        for (let x=-5;x<=5;x+=1.25) k.box(x-0.1,x+0.1,0,depth,4,4.35,C.trim);
        for (let y=0;y<=depth;y+=1.6) k.box(-5.15,5.15,y,y+0.16,4.1,4.46,C.trim);
      });
      if (k.lod) k.edges(fp,len=>{
        if (len>=6.1 || len<2.6) return;
        k.cyl(len/2,-1.8,top+2.5,top+3.6,0.62,0.62,C.trim,10);
      });
    }};
}
