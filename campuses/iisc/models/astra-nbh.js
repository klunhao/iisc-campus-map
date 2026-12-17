import base from './nbh.js';
import { study, lattice } from './study.js';

export default study(base, [-296.75,-457,3.7,2.91,1.43,14,11.5], (k,L) => {
  k.frame(...L([-296.75,-458.9]),0,() => {
    k.box(-5,5,-0.65,0,1.2,6.1,'#817c75');
    for (const x of [-4.5,4.5]) for (let j=0;j<6;j++)
      k.box(x-0.49,x+0.49,0,0.44,1.2+j*0.8,1.98+j*0.8,j%2 ? '#93908a' : '#a19b91');
    lattice(k,7.9,1.24,3.3);
    k.box(-4,4,0,0.3,4.7,5.8,'#423a35');
    k.text('MENS HOSTEL',0,5,0.49,0.3,0.035,'#f5d89d');
    k.box(-5.2,5.2,-0.72,1.2,6.1,6.34,'#eee4ce');
  });
});
