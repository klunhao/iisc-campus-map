// IISc's landmarks: bespoke procedural models of the iconic buildings, each placed on its OSM
// footprint, modelled from the photos and notes in ref/ (ref/landmarks.md). The engine loads
// this module because style.json says `landmarks.module` (PACKS.md) and calls:
//
//   claims(data)        ids of the buildings these models stand in for (3D)
//   build(data, tools)  the 3D models: one merged mesh per landmark, plus one for the dressing
//                       around the Main Building (J.N. Tata memorial, sand forecourt, araucarias)
//   plan                the same landmarks seen from above, for the 2D map (plan.js)
//   icons(name)         their pictograms for the 2D map's labels (icons.js)
//
//   Main Building           w93585381   main-building.js   silver-grey granite, bell turrets, tower, faces north
//   JRD Tata Library        w37931109   library.js         rubble-stone centre panel, jali wings, sage fascia, court
//   J.N. Tata Auditorium    w103539128  auditorium.js      NSSC: pink stone, white slab and canopy, raised hall
//   Swimming Pool (area)    w93585376   pool.js            rim, coping, tiled deck and ladders round the OSM water
//   Gymkhana grounds (areas) w27286098… gymkhana.js       running track, galleries, turf pitches, tennis courts
//
// Other photographed buildings (Electrical Engineering, Electronic Systems Engineering, Signal
// Processing, Aerospace) are styled one by one in style.json (buildings.byId), so they are not
// claimed here.
// The Astra studies (models/district.js) are for local dev only: they load on localhost and in
// Node (tests, tools), never on the published site, which keeps the three landmarks above.
const local = typeof location === 'undefined' || /^(localhost|127\.0\.0\.1|\[::1\])$|\.localhost$/.test(location.hostname);
const { district, shopIds, parking } = local ? await import('../models/district.js') : { district: [], shopIds: [], parking: null };
import { MAIN, buildMainBuilding, buildDressing } from './main-building.js';
import { LIBRARY, buildLibrary } from './library.js';
import { AUDITORIUM, buildAuditorium } from './auditorium.js';
import { POOL, buildPool } from './pool.js';
import { GYM, gymkhanaInPlace, buildGymkhana } from './gymkhana.js';
import { plan } from './plan.js';
import { icon } from './icons.js';

// A landmark is only claimed if the building is still where the model expects it.
function find(data, def) {
  const b = data.buildings.find((x) => x.id === def.id);
  if (!b) return null;
  const anchor = def.anchor || def.origin; // some studies use the entrance as the local origin
  return Math.hypot(b.centroid[0] - anchor[0], b.centroid[1] - anchor[1]) < 12 ? b : null;
}

const DEFS = [MAIN, LIBRARY, AUDITORIUM];

function claims(data) {
  const ids = [...DEFS, ...district].map((d) => find(data, d)).filter(Boolean).map((b) => b.id);
  if (district.length && ids.includes(district[0].id)) ids.push(...shopIds.filter(id => data.buildings.some(b => b.id === id)));
  return ids;
}

// tools (src/world3d/landmarks.js): kit() a new toolkit, place(kit, origin, deg, building, name)
// puts a finished one in the world, localizer(origin, deg) maps campus points into its frame,
// safely(name, fn) keeps one failing model from taking the others down, colours.
function build(data, { kit, place, localizer, safely, colours: C }) {
  for (const def of district) {
    const b = find(data, def);
    if (b) safely(def.name, () => {
      const k = kit();
      k.sharedGround = true;
      if (def === district[0]) k.placeShop = (shop, build) => {
        const footprint = data.buildings.find(x => x.id === shop.id);
        if (!footprint) return;
        const storefront = kit();
        storefront.study = true;
        build(storefront, shop, footprint.footprint);
        place(storefront, def.origin, def.deg, footprint);
      };
      def.build(k, C, b, localizer(def.origin, def.deg));
      place(k, def.origin, def.deg, b);
    });
  }
  if (parking) safely('hostel cycle parking', () => {
    const racks = kit();
    parking(racks, data);
    if (racks.pos.length) place(racks, [0,0], 0, null, 'landmark:cycle-parking');
  });
  const main = find(data, MAIN);
  if (main) safely('main building', () => {
    const k = kit(); buildMainBuilding(k, C);
    place(k, MAIN.origin, MAIN.deg, main);
    const d = kit(); buildDressing(d, C, data, localizer(MAIN.origin, MAIN.deg));
    const m = place(d, MAIN.origin, MAIN.deg, null, 'landmark:main-building-dressing');
    m.userData.buildingId = undefined;
  });

  const lib = find(data, LIBRARY);
  if (lib) safely('library', () => {
    const k = kit(); buildLibrary(k, C, data, localizer(LIBRARY.origin, LIBRARY.deg));
    place(k, LIBRARY.origin, LIBRARY.deg, lib);
  });

  const aud = find(data, AUDITORIUM);
  if (aud) safely('auditorium', () => {
    const k = kit(); buildAuditorium(k, C, aud, data, localizer(aud.centroid, 0));
    place(k, aud.centroid, 0, aud);
  });

  // the swimming pool is an OSM area (water), not a building: nothing is claimed
  const pool = (data.areas || []).find((a) => a.id === POOL.id);
  if (pool && pool.ring.length >= 3) safely('pool', () => {
    const n = pool.ring.length, c = pool.ring.reduce((s, p) => [s[0] + p[0] / n, s[1] + p[1] / n], [0, 0]);
    if (Math.hypot(c[0] - POOL.origin[0], c[1] - POOL.origin[1]) > 12) return;
    const k = kit(); buildPool(k, C, pool.ring.map(localizer(c, 0)));
    place(k, c, 0, null, 'landmark:swimming-pool');
  });

  // the Gymkhana grounds are OSM areas too: drawn only while the cricket ground is where expected
  if (gymkhanaInPlace(data.areas)) safely('gymkhana', () => {
    const k = kit(); buildGymkhana(k, C, localizer(GYM.origin, 0));
    place(k, GYM.origin, 0, null, 'landmark:gymkhana-grounds');
  });
}

export default { claims, build, plan, icons: icon };
