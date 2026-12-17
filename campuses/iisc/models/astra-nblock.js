import base from './nblock.js';
import { study } from './study.js';
import { plainHostel, doorway } from './parts.js';

// The footway stops just north of the junction. Anchor the porch near that
// end of the long wing instead of centring it along a whole facade.
export default study({...base,build(k,C,b,L) {
  const host = plainHostel(k,C,b,L,{floors:2,wall:'cream',roof:'tile'});
  const [x,y] = L([-386.7,-421.96]);
  k.study = 'N BLOCK';
  doorway(k,[[x+3,y],[x-3,y],[x-3,y-7],[x+3,y-7]],[x,y],host.C);
}},[-386.7,-422,2.6,3.04,1.27,20]);
