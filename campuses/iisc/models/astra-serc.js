import base from './serc.js';

// CDS 63, 68 and 75 show the rounded stair enclosing the south-east
// corner. Align both ends of the building with the surveyed south edge.
function corners(k,b,L,wall){
  const [a,q]=b.footprint.slice(1,3);
  const angle=Math.atan2(q[1]-a[1],q[0]-a[0])*180/Math.PI;
  k.frame(...L(q),angle,()=>{
    const clay='#ad604b';
    k.cyl(-0.84,0.64,0,19.88,2.67,2.67,wall,32);
    k.cyl(-0.84,0.64,19.88,20.58,2.72,2.72,clay,32);
    for(const deg of [202.5,253.125]){
      k.frame(-0.84,0.64,deg,()=>{
        for(let i=0;i<6;i++){
          const h=1.03+i*3.24;
          k.box(-0.26,0.26,2.62,2.69,h,h+1.54,'#393333');
          k.box(-0.26,0.26,2.69,2.71,h+0.66,h+0.73,'#82604b');
        }
      });
    }
    k.box(-5.76,-5.28,-1.04,0.24,0,19.88,wall);
    k.box(-5.76,-0.8,-1.04,0.24,19.88,20.58,clay);
    k.box(-0.8,1.81,0.64,4.75,0,19.88,wall);
    k.box(-0.8,1.81,0.64,4.75,19.88,20.58,clay);
    if(k.lod) for(const x of [-2.6,-1.6,-0.6]) k.cyl(x,1.1,19.8,22.13,0.042,0.042,'#686666',6);
  });
  k.frame(...L(a),angle+90,()=>{
    // Projecting west gallery and shallow red coping behind the lawn.
    k.box(5.2,18.8,0,1.66,5.08,5.53,wall);
    k.roof(5.12,18.88,0,1.73,5.53,6.02,'u','#a55a47',{over:0.08,hipA:0.72,hipB:0.72});
    for(let j=0;j<=8;j++){
      const x=5.36+j*1.65;
      k.box(x-0.16,x+0.16,0,1.64,0,5.08,wall);
      if(j===8) break;
      k.box(x+0.16,x+1.49,0.89,0.95,0.35,4.91,'#553e37');
      k.box(x+0.16,x+1.49,0.95,0.98,0.35,3.27,'#893d34');
    }
    k.box(0.32,10.7,0,6.9,0,0.2,'#b68262');
    k.box(0.49,10.52,0,6.73,0.2,0.27,'#77934a');
    k.box(1.14,6.75,4.78,5.04,0.27,2.17,'#343534');
    for(const [i,line] of ['COMPUTATIONAL','AND','DATA SCIENCES'].entries())
      k.text(line,3.95,1.66-i*0.57,0.35,5.04,0.045,'#e0caa3');
  });
}

export default {...base,name:'Custom · Computational and Data Sciences (CDS) / SERC',inMap:true,
  focus:[580,-491,8.9,-0.82,1.45,51],
  viewpoints:{
    tower:['Rounded stair',[589,-489,9.5,0.54,1.46,44]],
    lawn:['CDS lawn',[541,-486,7.95,-1.09,1.47,43]],
    south:['South wing',[566,-492,9,-0.09,1.39,73]],
  },
  neighbourhood:()=>import('./engineering.js'),
  build(k,C,b,L) {
    k.sharedGround=true;
    k.cdsDetails=true;
    const wall='#d09e7f';
    base.build(k,{...C,sercWall:wall,sercPanel:'#903f35',hostDarkGlass:'#392e2b'},b,L);
    corners(k,b,L,wall);
    // Cooling banks in the two east plant yards and the long west bank.
    for(const [x,y,n] of [[573,-464,3],[572,-478,3],[556,-465,3],[557,-479,3]]) {
      for(let i=0;i<n;i++) {
        const [u,v]=L([x+2+i*3.8,y]);
        k.box(u-1.56,u+1.56,v-1.38,v+1.38,18.05,18.41,'#cfcbc1');
        k.cyl(u,v,18.41,18.51,1.09,1.09,'#495151',12);
        if(k.lod) for(let j=-3;j<=3;j++) k.box(u-0.84,u+0.84,v+j*0.21,v+j*0.21+0.048,18.51,18.57,'#959c99');
      }
    }
  }};
