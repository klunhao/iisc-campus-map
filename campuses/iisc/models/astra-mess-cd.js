import base from './mess-cd.js';
import { study, lattice, cycle } from './study.js';

export default study(base, [-239.75,-481,4.7,3.02,1.31,24], (k,L) => {
  k.frame(...L([-239.75,-481.5]),0,() => {
    for (const h of [0.3,4.2]) lattice(k,5.5,h,2.35);
    if (k.lod) for (const x of [-3.4,3.4]) for (let i=0;i<9;i++)
      cycle(k,x,6+i*1.36,i%3 ? '#33424c' : '#c45b36');
  });
});
