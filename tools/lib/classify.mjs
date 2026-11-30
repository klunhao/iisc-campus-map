// What a thing is, from its OSM tags and English name: building kind and use, short labels,
// storey estimates, area kinds. Rules only; a pack adds its own words through its data.mjs.
import { round } from './geom.mjs';

// ---------- classify ----------
// Check the result against every named building with `build <id> --list`.
// `words` (a pack's data.mjs, words.kind) holds extra name patterns per kind for names only that
// campus uses; each is tried next to the general pattern of its kind, so the order below holds.
export function buildingKind(t, name, words = {}) {
  const b = t.building || '', n = (name || '').toLowerCase(), am = t.amenity || '';
  const also = (kind) => !!words[kind] && words[kind].test(n);
  if (/auditorium|seminar hall|library|convention|seminar complex/.test(n) || /^(library|theatre|auditorium|conference_centre)$/.test(am)) return 'hall';
  if (/canteen|\bmess\b|cafe|coffee|restaurant|\bclub\b|gymkhana|bazaar|\bbank\b|post office|health centre|hospital|temple|xerox|pharma|amenit|children care|high school/.test(n) || also('amenity')) return 'amenity';
  if (/^(restaurant|fast_food|food_court|cafe|hospital|clinic|kindergarten|school|place_of_worship|bank|post_office|pharmacy|toilets|shelter|community_centre)$/.test(am)) return 'amenity';
  if (/main building|administ|\boffice\b|archives|estate|campus management|consultancy|purchase|security/.test(n) || also('admin')) return 'admin';
  if (/guest house|visitors house|hostel|quarters|apartments|bungl|president's house/.test(n) || also('residential') || /guest_house|hostel/.test(t.tourism || '') || t.guest_house) return 'residential';
  if (/power station|gas and steam|pump|substation|hangar|workshop|sewage|water tank|garage|transformer/.test(n) || also('utility') || t.power || t.man_made) return 'utility';
  if (/department|centre|center|\blab|laborator|\bunit\b|school|institute|engineering|science|physics|chemistry|biolog|research|facility|studies|mathematics|complex|cell\b|programme/.test(n) || also('academic')) return 'academic';
  if (/^(residential|dormitory|apartments|house|detached|hostel|bungalow|terrace)$/.test(b)) return 'residential';
  if (/^(industrial|warehouse|service|garage|garages|shed|hangar|roof|carport|transformer_tower|hut|toilets)$/.test(b)) return 'utility';
  if (/^(university|college|school)$/.test(b)) return 'academic';
  if (/^(retail|commercial|kiosk|supermarket)$/.test(b)) return 'amenity';
  if (/^(office|government|public)$/.test(b)) return 'admin';
  return 'other';
}
// short labels: OSM short_name first, then the pack's own list (data.mjs `shorts`: [[pattern,
// short], ...] for abbreviations in everyday use on that campus), then a bracketed acronym in the name.
export function shortOf(t, name, shorts = []) {
  if (t.short_name) return t.short_name; if (!name) return null;
  for (const [re, s] of shorts) if (re.test(name)) return s;
  const m = name.match(/\(([A-Za-z-]{2,8})(?:-Block)?\)\s*$/); if (m && /[A-Z]{2}/.test(m[1])) return m[1];
  const blk = name.match(/\(([A-Z]{1,3}-Block)\)/); if (blk) return blk[1];
  return null;
}
// A compact display label for maps: drops "Department of", bracketed asides and the campus's own
// name at the end ("…, <short name>": config.dropFromNames). Never invents words.
export function makeLabelText(dropFromNames = []) {
  const esc = (w) => String(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const tails = dropFromNames.flatMap(w => [new RegExp(`,\\s*${esc(w)}$`, 'i'), new RegExp(`\\s+${esc(w)}$`, 'i')]);
  return (name) => {
    let s = name.replace(/\s*\((formerly[^)]*|[A-Za-z]{2,8})\)\s*$/i, '').replace(/^Department of /i, '');
    for (const re of tails) s = s.replace(re, '');
    return s.replace(/\s*-\s*Department of .*$/i, '').trim();
  };
}

// ---------- heights ----------
export const FLOOR = { academic: 3.8, admin: 3.8, hall: 4.2, residential: 3.1, amenity: 3.5, utility: 4.5, other: 3.3 };
export const heightFromLevels = (levels, kind) => round(levels * FLOOR[kind] + 0.8);
export function tagHeight(t) {
  const h = parseFloat(t.height); const l = parseFloat(t['building:levels']);
  // tagged height wins; if the tagged levels cannot fit in it (< 2.7 m a storey) the level count is re-derived
  if (h > 0) return { height: h, levels: l > 0 && h / l >= 2.7 ? l : Math.max(1, Math.round(h / 3.3)), heightSource: 'osm-height' };
  if (l > 0) return { height: round(l * 3.6 + 1), levels: l, heightSource: 'osm-levels' };
  return null;
}
export function baseLevels(b) { // from footprint area + kind: teaching blocks are mostly 2-4 storeys, hostels 3-6
  const A = b.area, bt = b.tags.building || '';
  switch (b.kind) {
    case 'academic': { const lv = A < 120 ? 1 : A < 900 ? 2 : A < 6000 ? 3 : 4; return /\blab\b|laborator|facility|hangar|workshop/i.test(b.name || '') ? Math.min(lv, 2) : lv; } // old department blocks and lab sheds are 2 storeys
    case 'admin': return A < 250 ? 1 : A < 900 ? 2 : 3;
    case 'hall': return A < 600 ? 1 : 2;                       // tall storeys (FLOOR.hall)
    case 'amenity': return A < 300 ? 1 : 2;
    case 'utility': return 1;
    case 'residential':
      if (bt === 'house' || bt === 'detached' || bt === 'bungalow') return A < 220 ? 1 : 2;
      if (bt === 'dormitory' || bt === 'hostel') return A < 500 ? 2 : A < 2600 ? 3 : 4;
      if (bt === 'apartments') return A < 400 ? 3 : 4;
      return A < 110 ? 1 : A < 700 ? 2 : 3;                    // staff quarters rows, guest houses
    default: return bt === 'construction' ? 2 : A < 150 ? 1 : 2;
  }
}
export const AREA_KIND = (t) => {
  if (t.natural === 'water' || t.water || t.leisure === 'swimming_pool' || t.amenity === 'fountain') return t.amenity === 'fountain' ? 'fountain' : 'water';
  if (t.natural === 'wood' || t.landuse === 'forest') return 'wood';
  if (t.natural === 'scrub' || t.natural === 'grassland' || t.natural === 'heath') return 'scrub';
  if (t.leisure === 'pitch' || t.leisure === 'track') return 'pitch';
  if (t.leisure === 'playground') return 'playground';
  if (t.leisure === 'garden' || t.landuse === 'plant_nursery') return 'garden';
  if (t.leisure === 'park' || t.leisure === 'sports_centre' || t.leisure === 'stadium' || t.landuse === 'recreation_ground' || t.landuse === 'village_green' || t.leisure === 'recreation_ground') return 'park';
  if (t.landuse === 'grass' || t.landuse === 'meadow') return 'grass';
  if (t.amenity === 'parking' || t.landuse === 'garages') return 'parking';
  if (t.landuse === 'construction') return 'construction';
  if (t.landuse === 'residential') return 'residential';
  if (t.landuse === 'commercial' || t.landuse === 'retail') return 'commercial';
  return null;
};
export const pick = (t, ks) => { const o = {}; for (const k of ks) if (t[k]) o[k] = t[k]; return o; };
// OSM tags copied onto a building (config.osm.keepTags adds more, e.g. the name in the local script)
export const TAG_KEEP = ['building', 'amenity', 'tourism', 'operator', 'addr:housenumber', 'addr:street', 'alt_name', 'short_name', 'website', 'opening_hours', 'wheelchair', 'construction', 'description'];
// ---------- use ----------
// What a building is for (the map key's categories), from its name, the places inside it, tags and
// kind. `words` (data.mjs, words.use) adds a campus's own names per use, as in buildingKind.
export function useOf(b, words = {}) {
  const also = (use) => !!words[use] && words[use].test(n);
  const n = `${b.name || ''} ${(b.places || []).join(' ')}`.toLowerCase(), t = b.tags || {}, am = t.amenity || '';
  if (/canteen|\bmess\b|cafe|coffee|restaurant|food|snack|juice|bakery/.test(n) || also('food') || /^(restaurant|fast_food|food_court|cafe)$/.test(am)) return { use: 'food' };
  if (/\bbank\b|\batm\b/.test(n) || also('bank') || /^(bank|atm)$/.test(am)) return { use: 'bank' };
  if (/guest house|visitors house|visitors' house/.test(n) || also('guest') || /guest_house|hotel/.test(t.tourism || '')) return { use: 'guest' };
  if (/\bclub\b|gymkhana|students' council|student council|alumni|amenities cent/.test(n) || also('club')) return { use: 'club' };
  if (/hostel/.test(n) || also('hostel') || t.building === 'dormitory') return { use: 'hostel' };
  if (/stadium|swimming|pavilion|sports|court\b/.test(n) || also('sports') || t.leisure === 'sports_centre') return { use: 'sports' };
  switch (b.kind) {
    case 'academic': return { use: 'academic' };
    case 'hall': return { use: 'hall' };
    case 'admin': return { use: 'office' };
    case 'amenity': return { use: 'amenity' };
    case 'residential': return { use: 'housing' };
    default: return { use: 'other' };
  }
}
