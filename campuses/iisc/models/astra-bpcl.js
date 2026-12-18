import base from './bpcl.js';

export default {...base,name:'Custom · BPCL Hostel',basis:'pictures',inMap:true,
  neighbourhood:()=>import('./sarvam-area.js'),
  focus:[-197,-373,3.5,3.03,1.25,26],
  build(k,C,b,L) {
    k.sharedGround=true;
    base.build(k,{...C,hostCream:'#f1f0eb',hostTrim:'#fdfbf4',hostFlatRoof:'#c8b396'},b,L);
    k.frame(...L([-197,-373]),0,()=>{
      // The approach rises gently to the small portico.
      k.poly([[-1.8,2.6,0.32],[1.8,2.6,0.32],[1.8,8,0.03],[-1.8,8,0.03]],'#bbb7b2',[0,5,-1]);
      for(const x of [-1.78,1.78]) {
        for(let i=0;i<=4;i++) k.cyl(x,2.6+i*1.35,0.3-i*0.07,1.18-i*0.07,0.035,0.035,'#626866',6);
        k.poly([[x,2.6,1.14],[x,2.6,1.22],[x,8,0.94],[x,8,0.86]],'#626866',[0,4,0]);
      }
    });
  }};
