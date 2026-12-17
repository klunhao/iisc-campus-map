import base from './sarvam.js';
import { study } from './study.js';

const shops = study(base, [-317.74,-364.6,2.12,1.05,1.43,5.9,5.4], (k) => {
  const trim = '#eee5cd', blue = '#205882';
  // The stationery and Xerox pins fall at opposite ends of the arcade.
  for (const i of [0, 1, 4, 6]) k.frame((i - 3) * 24.3 / 7, -12.75, 180, () => {
    k.box(-1.35,1.35,-0.07,0,0.46,2.85,'#435353');
    for (const x of [-1.33,-0.5,0.5,1.33]) k.box(x-0.04,x+0.04,0,0.08,0.45,2.85,trim);
    k.box(-1.35,1.35,0,0.08,2.43,2.5,trim);
    if (i === 0 || i === 6) {
      k.box(-1.35,1.35,0,0.08,2.83,3.5,i ? '#a73830' : blue);
      k.text(i ? 'XEROX' : 'STATIONERY',0,3,0.32,0.08,0.025,trim,0.89);
      k.box(-1.35,0.46,0,0.4,0.45,1.28,'#b9aa83');
      k.box(-1.4,0.5,0,0.43,1.28,1.35,trim);
      if (k.lod) for (let j=0;j<4;j++) k.box(-1.2,-0.58,0.05,0.35,1.35+j*0.09,1.43+j*0.09,j%2 ? trim : blue);
    }
  });
  k.frame(14.3,-14.96,180,() => k.text('AMUL',0,2.87,0.52,0,0.04,'#fff6e2'));
  k.frame(-12.22,-2.6,90,() => {
    for (let i=-2;i<=2;i++) k.box(i-0.04,i+0.04,0,0.06,0.45,3,trim);
    k.box(-2,2,0,0.1,3,3.58,'#70382b');
    k.text('SARVAM',0,3.09,0.38,0.1,0.03,trim);
  });
});
export default { ...shops, frame: [-367,-400,-300,-334],
  neighbourhood: () => import('./sarvam-area.js') };
