import base from './krithika.js';
import { study } from './study.js';

// Keep the surveyed faceted crescent. The split in the roof colour and the
// inner shade gallery follow the two branches of the C, with estimated depths.
export default study(base, [-259,-337,4,1.5,0.83,37], (k,L) => {
  k.flat([[-275,-344],[-264,-355],[-249,-355],[-249,-347],[-258,-346],[-265,-339]].map(L),6.94,'#c59c6e');
  const court = [[-247.57,-345.59],[-257.61,-345.16],[-264.88,-336.63],[-256.59,-327.1],[-245.98,-327.24]].map(L);
  for (let i=1;i<court.length;i++) {
    const [u,v] = court[i-1], dx = court[i][0]-u, dy = court[i][1]-v, len = Math.hypot(dx,dy);
    k.frame(u,v,Math.atan2(dy,dx)*180/Math.PI,() => {
      k.box(0,len,-1.65,0.1,0,0.26,'#bc9174');
      k.box(0,len,-1.65,0.1,3.13,3.33,'#ece4cf');
      for (let j=0;j<3;j++) k.cyl((j+0.5)*len/3,-1.45,0.26,3.13,0.14,0.14,'#ede9d8',8);
    });
  }
});
