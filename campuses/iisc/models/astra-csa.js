// The original catalogue model remains in csa.js. In this study the entrance
// is part of the building section: the driveway, sheltered walk and lobby
// occupy different depths. See notes.json for references and uncertainties.
import base from './csa.js';
import { hostelColours, windows, offsetRing } from './parts.js';
import { glazing } from './astra-parts.js';

// Surveyed corner of the west projection, in campus metres. In the local
// frame u runs north, v west toward the service road (centreline v ≈ 10).
const corner = [484.05,-623.24], bearing = 94.2;
const face = -7.86, door = -4.18;
// North edge of the OSM projection. The local portal spans -9.04 to -2.
const north = 11, portalOrigin = north + 2, jamb = portalOrigin - 9.04;
const white = '#f6f5ef', plaster = '#e2e3df', reveal = '#b7bcb9';
const metal = '#586465', granite = '#898985';

// Google Maps CSA 08–09, 21 and 24. The masonry screen and the tall
// glass panes occupy adjacent bays. The narrow stair rises above both.
function civilSide(k) {
  const wall='#b4aaa0', shade='#924937', dark='#393738';
  k.box(0,11,-0.5,-0.43,0,11.57,wall);
  k.box(0,3.12,-0.43,0,0,13.28,'#c3bab0');
  k.box(3.12,11,-0.43,0,0,11.57,wall);
  k.box(0,3.12,-7.5,-0.43,11.57,13.28,'#c3bab0');
  k.box(0,11,0,0.05,0,0.42,granite);
  for(const z of [1.02,4.49,7.93,11.54]){
    glazing(k,0.52,1.66,0.02,z,z>11?1.05:1.61,2,dark);
    if(z>11) k.box(0.32,1.86,0,0.68,z+1.05,z+1.16,wall);
  }
  for(const z of [3.97,7.45]){
    glazing(k,3.28,5.13,0.02,z,2.78,2,dark);
    k.box(6,9.6,0,0.03,z,z+2.66,'#594d46');
    if(k.lod){
      for(let i=0;i<=16;i++) k.box(6+i*0.22,6.08+i*0.22,0.03,0.17,z,z+2.66,'#d3c5b2');
      for(let i=0;i<=12;i++) k.box(6,9.6,0.03,0.18,z+i*0.215,z+i*0.215+0.08,'#d3c5b2');
    }
    k.box(5.85,9.75,0,0.82,z+2.66,z+2.79,shade);
  }
  // The side doors sit below the screens. Keep the entire approach
  // outside the planted bed, including the low edge of the hedge.
  k.box(5.79,9.76,0.04,4.86,0,0.076,'#b7aea0');
  k.box(5.82,9.73,0.04,1.42,0.076,0.19,granite);
  k.box(5.86,9.69,0.04,1.08,0.19,0.31,'#b59e8b');
  glazing(k,6.01,9.53,0.07,0.31,2.54,4,dark);
  for(const x of [7.65,7.89]) k.box(x-0.022,x+0.022,0.22,0.29,1.16,1.84,'#c5b7a5');
  k.box(5.86,9.71,0,0.8,2.85,3.03,shade);
  k.box(5.86,9.71,0,0.11,3.02,3.47,shade);
  for(const z of [2.96,6.55,10.19]) k.box(0,3.12,0,0.035,z,z+0.04,granite);
  // Freestanding half-round stone sign with a polished dark inset.
  k.frame(3.02,1.14,0,()=>{
    k.box(-2.46,2.46,-0.1,0.72,0,0.34,'#ad9380');
    k.panel(0,3.78,0.34,0.4,'#242322',0.41);
    k.ring(0,3.78,0.4,0.46,'#b55e49',0.58,0.34);
    k.ring(0,3.71,0.4,0.035,'#ae925e',0.43);
    const name='COMPUTER SCIENCE AND AUTOMATION';
    if(k.lod) [...name].forEach((letter,i)=>{
      const angle=(i/(name.length-1)-0.5)*2.68;
      k.frame(0,0.42,0,()=>{
        k.m.multiply(new k.T.Matrix4().makeTranslation(0,0.4,0));
        k.m.multiply(new k.T.Matrix4().makeRotationZ(angle));
        k.text(letter,0,1.49,0.185,0,0.024,'#c0985e',0.91);
      });
    });
    k.frame(0,0.42,0,()=>{
      k.ring(0,0.54,1,0.046,'#c0b9a7',0.03,0.83);
      k.box(-0.36,0.36,0,0.04,0.78,0.84,'#c0b9a7');
      k.box(-0.04,0.04,0,0.04,0.83,1.24,'#c0b9a7');
    });
  });
  k.flat([[0,0.1],[5.55,0.1],[5.55,2.82],[4.1,3.62],[0,3.72]],0.09,'#829452');
  for(let j=0;j<8;j++) k.sphere(0.39+j*0.67,3.27-Math.max(0,j-5)*0.26,0.27,0.38,'#9ba744',6,4);
}

function bands(k) {
  // Framed glazing along the west wing south of the projecting lobby.
  // The glass sits behind the projecting sides, sills and sunshades.
  const bay=(a,b,z,height,panes)=>{
    const edge=0.19;
    glazing(k,a,b,face+0.02,z,height,panes,'#718080');
    k.box(a-edge,b+edge,face,face+0.82,z-edge,z,white);
    k.box(a-edge,b+edge,face,face+1.06,z+height,z+height+edge,white);
    for(const x of [a-edge,b]) k.box(x,x+edge,face,face+0.82,z,z+height,white);
    if(k.lod) for(let j=1;j<panes;j+=2){
      const x=a+(b-a)*j/panes;
      k.box(x-0.048,x+0.048,face+0.18,face+0.24,z,z+height,metal);
    }
  };
  for(const z of [4.91,8.36]){
    bay(-11.05,-0.58,z,1.79,10);
    for(let i=0;i<5;i++) bay(-18.8-i*7.66,-12.32-i*7.66,z,1.73,6);
  }
  for(let i=0;i<10;i++){
    const x=-13.37-i*3.83;
    bay(x-1.18,x+1.18,1.13,1.66,3);
  }
}

// Photos 05, 18–20. The office window is on the visitor's left. The
// glazed lobby runs up to the soffit, with a handrail to the right.
function entrance(k) {
  const tile='#c5ada0', steel='#989b98', brass='#dfcbb0';
  k.box(-9.04,-2,door,0.35,0,0.3,tile);
  // The white portal frames an open central passage into the darker lobby.
  k.box(-9.04,-8.16,face,door+0.07,0.3,3.72,white);
  k.box(-4.97,-2,face,door+0.07,0.3,3.72,white);
  k.box(-8.16,-8.14,face,door,0.31,3.61,'#635950');
  k.box(-8.16,-4.97,face,door,0.3,0.31,'#8d7770');
  k.box(-8.16,-4.97,face,door,3.61,3.72,white);
  k.box(-8.16,-4.97,face,face+0.07,0.31,3.61,'#483a36');
  glazing(k,-7.52,-5.43,face+0.08,0.31,2.34,2,'#514b46');
  k.box(-4.97,-2.64,door+0.07,door+0.17,0.32,3.71,'#a24038');
  glazing(k,-4.08,-2.72,door+0.18,1.06,1.34,2,brass);
  k.text('CSA',-3.8,2.53,0.35,door+0.17,0.05,brass);
  k.frame(-3.8,door+0.18,0,()=>{
    k.ring(0,0.39,3.19,0.033,brass,0.04,3.08);
    k.box(-0.035,0.035,0,0.04,3.06,3.34,brass);
    k.box(-0.14,0.14,0,0.04,3.06,3.1,brass);
    k.box(-0.21,0.21,0,0.04,2.99,3.04,brass);
  });
  glazing(k,-8.16,-4.97,door+0.08,2.59,1.11,3,'#626561');
  glazing(k,-5.93,-4.97,door+0.08,0.31,2.28,1,'#626561');
  k.box(-8.16,-5.93,door+0.11,door+0.15,2.56,2.62,steel);
  for(const x of [-5.94,-6.04]) k.box(x,x+0.032,door+0.25,door+0.33,1.14,1.85,steel);

  for(const x of [-8.57,-2.48]){
    k.box(x-0.23,x+0.23,-0.47,0.09,0.3,3.62,white);
    k.box(x-0.25,x+0.25,door+0.2,-0.47,0.3,0.53,'#bbad97');
  }
  // The entry ceiling is the underside of the occupied floor above.
  k.box(-9.04,-2,-0.36,0.12,3.41,3.75,white);
  if(k.lod) for(const x of [-7.4,-3.7])
    k.box(x-0.09,x+0.09,-2.22,-2.04,3.705,3.73,'#fff7d8');
  for(const x of [-7.86,-3.08]) k.box(x,x+0.06,door+0.23,0.3,0.3,0.308,metal);
  for(const v of [door+0.24,-0.87]) k.box(-7.86,-3.02,v,v+0.06,0.3,0.308,metal);
  k.box(-9,-2,0.35,6.9,0,0.06,granite);
  for(let j=0;j<3;j++) k.box(-6.99,-2.4,0.35,1.34-j*0.33,0.06,0.12+j*0.06,tile);
  // Ramp, with a separate rail on either side.
  const ramp=[[-8.41,0.35,0.3],[-7,0.35,0.3],[-7,4.87,0.065],[-8.41,4.87,0.065]];
  k.poly(ramp,tile,[-7.5,1,0]);
  for(const x of [-8.41,-7]){
    k.poly([[x,0.35,0.06],[x,0.35,0.3],[x,4.87,0.065]],tile,[-7.6,1,0]);
    for(const [v,z] of [[-3.05,0.3],[0.35,0.3],[2.61,0.18],[4.87,0.065]])
      k.cyl(x,v,z,z+0.94,0.032,0.032,steel,6);
    for(const h of [0.48,0.94]){
      k.box(x-0.03,x+0.03,-3.05,0.35,h+0.25,h+0.3,steel);
      const rail=[[x,0.35,h+0.3],[x,4.87,h+0.065],[x,4.87,h+0.015],[x,0.35,h+0.25]];
      for(const side of [-1,1]) k.poly(rail,steel,[x+side,0,0]);
    }
  }
}

// The lobby occupies the projecting corner over the open entrance.
// Depth of the upper galleries and glazing is estimated from the plan.
function cornerLobby(k){
  k.frame(portalOrigin,0,0,()=>entrance(k));
  k.box(0,jamb,face,-0.34,0,3.72,plaster);
  k.box(0,jamb,-0.34,-0.31,0,0.33,granite);
  glazing(k,0.59,jamb-0.52,-0.34,1,1.87,3,metal);
  for(const floor of [3.72,7.26]){
    k.box(0,north,face,0.14,floor,floor+0.25,white);
    k.box(0,north,face,-2.34,floor+0.25,floor+3.54,plaster);
    k.box(0,0.42,-2.34,0.14,floor+0.25,floor+3.54,white);
    k.box(north-0.42,north,-2.34,0.14,floor+0.25,floor+3.54,white);
    k.box(jamb,jamb+0.38,-0.34,0.14,floor+0.25,floor+3.54,white);
    glazing(k,0.58,jamb-0.14,-2.34,floor+0.47,2.71,3,metal);
    glazing(k,jamb+0.53,north-0.58,-2.34,floor+0.27,2.91,6,metal);
    k.box(0.42,north-0.42,-0.16,0.08,floor+0.25,floor+0.68,plaster);
    for(const h of [0.94,1.26]) k.box(0.42,north-0.42,-0.08,0,floor+h,floor+h+0.055,metal);
    for(let i=1;i<12;i++){
      const x=0.42+i*(north-0.84)/12;
      k.box(x-0.025,x+0.025,-0.08,0,floor+0.68,floor+1.26,metal);
    }
  }
  k.box(0,north,face,0.14,10.8,10.98,white);
  k.box(0,north,face,0,10.98,11.05,reveal);
  k.box(0,north,-0.23,0,11.05,11.57,white);
  for(const x of [0,north-0.23]) k.box(x,x+0.23,face,-0.23,11.05,11.57,white);
}

function build(k,C0,b,L) {
  const C=hostelColours(C0);
  // Keep the surveyed perimeter and the two EE joins. The lobby extends
  // from the west wing. The stair screen turns north along the other wing.
  const a=bearing*Math.PI/180, c=Math.cos(a),s=Math.sin(a);
  const ring=b.footprint.map(([x,y])=>[(x-corner[0])*c+(y-corner[1])*s,(y-corner[1])*c-(x-corner[0])*s]);
  const wings=[...ring.slice(0,3),[11,face],[0,face],[-50.22,face],ring[7]];
  k.frame(...L(corner),bearing,()=>{
    k.prism(wings,0,0.3,granite);
    k.prism(wings,0.3,10.8,plaster);
    k.prism(offsetRing(wings,0.11),10.8,10.98,white);
    const inner=offsetRing(wings,-0.24);
    k.prism(wings,10.98,11.57,white,[inner]);
    k.flat(inner,11.05,C.tile);
    // Stop the generic north windows where the custom stair facade begins.
    const windowEdges=wings.map((pt,i)=>i===3 ? [north,face-11] : pt);
    windows(k,windowEdges,{floors:3,fl:3.5,h0:0.3,pitch:3.3,glass:C.glass,trim:white,frame:C.frame,skip:i=>i===3||i===4});
    k.frame(north+0.08,face,-90,()=>civilSide(k));
    bands(k);
    cornerLobby(k);
  });
  k.frame(...L([519,-614.8]),4,()=>k.roof(-19,19,-5.75,5.75,11.6,13.4,'u',C.shutter,{gable:white,over:0.4}));
}

export default {...base,name:'Custom · Computer Science and Automation (CSA)',inMap:true,
  focus:[487.6,-615.5,2.08,-1.50,1.56,13.6],
  viewpoints:{
    frontage:['Materials side',[488,-622,5.7,-1.85,1.4,33]],
    porch:['Lobby',[487.62,-615.5,1.96,-1.5,1.55,9.8,9.5]],
    junction:['Both entrances',[488,-614,5.3,-2.29,1.41,33]],
    corner:['Civil side',[494.9,-611.42,5.84,-3.0683,1.52,31]],
  },
  neighbourhood:()=>import('./engineering.js'),build};
