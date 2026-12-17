// Shared by the detailed map and the neighbourhood viewer. Only replace buildings
// whose footprints still match the campus coordinates used in these studies.
import { SHOPS } from './sarvam.js';
import { cycle } from './study.js';
import shops from './astra-sarvam.js';
import nbh from './astra-nbh.js';
import ash from './astra-ashwini.js';
import bhar from './astra-bharani.js';
import rohini from './astra-rohini.js';
import mess from './astra-mess-cd.js';
import krithika from './astra-krithika.js';
import mriga from './mrigasira.js';
import nblock from './astra-nblock.js';
import ublock from './ublock.js';
import jindal from './jindal.js';
import bpcl from './astra-bpcl.js';
import girls from './ngh.js';
import kaveri from './astra-kaveri.js';

import A from './astra-nhc1.js';
import B from './astra-nhc2.js';
import tower from './astra-aryabhatta.js';
import married from './astra-aryabhata-married.js';
import east from './astra-aryabhatta-east.js';
import school from './astra-kv.js';
import studio from './studio-apts.js';
import EE from './astra-ee.js';
import CSA from './astra-csa.js';
import civil from './astra-civil.js';
import CDS from './astra-serc.js';

export const sarvam = [shops, nbh, ash, bhar, rohini, mess, krithika, mriga, nblock, ublock, jindal, bpcl, girls, kaveri];
export const north = [B,A];
export const west = [tower,married,east,school,studio];
export const engineering = [EE,CSA,civil,CDS];
export const district = [...sarvam,...north,...west,...engineering];
export const shopIds = SHOPS.map(s => s.id);
export const within = ([x0,y0,x1,y1]) => ([x,y]) => x >= x0 && y >= y0 && x <= x1 && y <= y1;
export const sarvamBounds = [-448,-549,-132,-230];
export const northBounds = [-428,-244,-220,-130];
const rackAreas = [sarvamBounds,northBounds].map(within);

export function parking(k, data, inside = at => rackAreas.some(check=>check(at))) {
  for (const {at,kind} of data.pois) if (inside(at) && kind === 'bicycle_parking')
    for (let i=-2;i<=2;i++) cycle(k,at[0],at[1]+i*0.82,i%2 ? '#405058' : '#a55534');
}
