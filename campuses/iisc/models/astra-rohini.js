import base from './rohini.js';
import { study, cycle } from './study.js';

export default study(base, [-235,-267,2.1,-1.48,1.31,19,11], (k,L) => {
  k.frame(...L([-235.5,-267.05]),88.42,() => {
    k.box(-1.7,1.7,0.5,0.64,2.76,3.4,'#21568b');
    k.text('ROHINI',0,2.9,0.35,0.64,0.025,'#fff5df');
    if (k.lod) for (let i=-4;i<=4;i++) if (Math.abs(i)>1) cycle(k,i*1.95,-3.6,i%2 ? '#58453c' : '#35414b');
  });
});
