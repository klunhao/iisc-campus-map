// Search index over buildings, departments / POIs, named areas and roads (owner: ui).
// Everything about a place comes from data/campus.json; nothing is invented. What this file adds
// is vocabulary: acronyms derived from mapped names ("CSA", "SERC"), the short and alternative
// names the data carries (OSM short_name / alt_name / official_name, data overrides), and everyday
// words for kinds of place ("loo" = toilets, "xerox" = copy shop, "food" = canteens and cafes).
//
//   buildIndex(data)            -> { items, byId }  items: one row per place; byId: every building
//                                                    and every indexed POI, area and road, by id
//   search(index, query, limit) -> entries, best first; [] when nothing matches well enough
//   nearby(index, entry, n)     -> [{ e, d, min }]   named places close to an entry (info card)
//   along(index, entry, n)      -> entries            named buildings beside a road
//   makeLocator(data)           -> (entry) => 'On Gulmohar Marg · about 6 min walk from Main Gate'
//   shortName(entry)            -> what fits a search field or a label ("Electrical Communication Engineering")
//
// Entry: { type: 'building'|'poi'|'area'|'road', id, buildingId, name, kind, kindText, at, size,
//          where, short?, b? (building), inside: [{ name, kind }], parts: [ids], line? (road) }
//
// Matching comes in tiers; a looser tier only shows when the better ones have little to offer:
//   1  the whole query is the name, a short name, an alias or an acronym     "SERC", "D Gate", "library"
//   2  every word of the query is a word of the name (or starts one well)     "tata library", "physics"
//   3  the query is an everyday word for the kind of place                    "loo", "food", "atm"
//   4  looser: word stems, short prefixes, generic words the name lacks       "biology" -> Biological
//   5  last resort: inside a word, a typo or two                              "libary", "biophysics"

import { pack } from '../pack.js';

const TYPE_RANK = { building: 3, poi: 2, area: 1, road: 0 };
const STOP = new Set(['of', 'and', 'for', 'the', 'in', 'at', 'on', 'to', 'a', 'an', 'with', 'near']);
// words that say little on their own ("Department of", "Centre for"): a query may leave them out
const SOFT = new Set(['department', 'dept', 'centre', 'division', 'building', 'bldg', 'unit']);
// of those, the ones naming a thing rather than an organisation: "main building" is not the Main Gate
const PHYSICAL = new Set(['building', 'bldg']);
const LEAD = new Set(['department', 'centre', 'division', 'office', 'dept', 'laboratory', 'school']);
const ROADISH = /\b(road|roads|marg|street|avenue|cross|lane|path)\b/;
// word-level equivalents a query may use
const EQUIV = { maths: ['mathematics'], math: ['mathematics'], lab: ['laboratory'], labs: ['laboratory'], laboratory: ['lab'],
  hostels: ['hostel'], dept: ['department'], admin: ['administration', 'administrative'], hq: ['headquarters'],
  aero: ['aerospace'], bio: ['biological', 'biology'], hospital: ['health'], centre: ['center'] };

export const KIND_LABEL = {
  academic: 'Academic building', residential: 'Residence', hall: 'Hall', amenity: 'Campus facility', admin: 'Administration',
  utility: 'Services', other: 'Building', gate: 'Gate', toilets: 'Toilets', bank: 'Bank', cafe: 'Cafe', restaurant: 'Restaurant',
  college: 'Department', educational_institution: 'Institute', research: 'Research centre', atm: 'ATM',
  food_court: 'Food court', fast_food: 'Food stall', post_office: 'Post office', post_box: 'Post box',
  bus_stop: 'Bus stop', bicycle_rental: 'Cycle hire', bicycle: 'Cycle shop', copyshop: 'Copy shop',
  kindergarten: 'Preschool', school: 'School', water_tower: 'Water tower', snooker_room: 'Snooker room', ngo: 'NGO',
  wood: 'Woods', garden: 'Garden', park: 'Park', pitch: 'Sports ground', playground: 'Playground', water: 'Water',
  fountain: 'Fountain', construction: 'Being built', residential_area: 'Housing', commercial: 'Shops', scrub: 'Scrub',
  books: 'Book shop', convenience: 'Shop', stationery: 'Stationery', kiosk: 'Kiosk', pharmacy: 'Pharmacy',
  hairdresser: 'Hair salon', theatre: 'Auditorium', library: 'Library', memorial: 'Memorial', artwork: 'Artwork',
  association: 'Association', government: 'Government office', company: 'Office', parking: 'Parking',
  place_of_worship: 'Place of worship', hostel: 'Hostel', tenant: 'Inside',
};
export const kindLabel = (k) => KIND_LABEL[k] || (k ? k.charAt(0).toUpperCase() + k.slice(1).replace(/_/g, ' ') : 'Place');

// POI kinds that say little (OSM tags many departments amenity=college): the name decides.
const VAGUE_KINDS = new Set(['college', 'research', 'educational_institution', 'association', 'company', 'government', 'ngo', 'office']);
// Unnamed POIs worth finding by what they are.
const USEFUL = new Set(['gate', 'atm', 'bank', 'toilets', 'pharmacy', 'bus_stop', 'post_box', 'post_office', 'bicycle_rental', 'cafe', 'fountain', 'food_court', 'fast_food', 'restaurant', 'copyshop', 'parking']);

// Everyday words for kinds of place. `re` is tested against the whole query; an entry belongs to
// the group through its POI / area / amenity kind (`kinds`), its building kind (`bkinds`), what
// the card calls it (`plain`) or a word of its name (`words`).
const CATS = [
  { key: 'toilets', re: /^(toilets?|washrooms?|restrooms?|rest rooms?|loos?|wc|bathrooms?|lavator(y|ies))$/, kinds: ['toilets'] },
  { key: 'food', re: /^(food|foods|canteens?|mess|messes|eat|eating|lunch|dinner|breakfast|snacks?|restaurants?|tiffin|meals?|food courts?|hungry|dining)$/,
    kinds: ['restaurant', 'food_court', 'fast_food', 'cafe'], plain: ['Canteen', 'Cafe', 'Restaurant'] },
  { key: 'cafe', re: /^(coffee|tea|chai|cafes?|coffee shops?|juice)$/, kinds: ['cafe'], plain: ['Cafe'], words: ['coffee', 'cafe'] },
  { key: 'money', re: /^(atms?|cash|money|banks?|banking)$/, kinds: ['atm', 'bank'], plain: ['Bank'] },
  { key: 'health', re: /^(hospitals?|clinics?|doctors?|medical|dispensary|first aid|health|emergency|ambulance)$/, kinds: ['hospital', 'clinic', 'doctors', 'pharmacy'], plain: ['Health centre'] },
  { key: 'pharmacy', re: /^(pharmacy|pharmacies|chemists?|medicines?|medical shops?|drug ?stores?)$/, kinds: ['pharmacy'] },
  { key: 'print', re: /^(xerox|print|printing|printouts?|photocopy|photocopies|copy|copies|copy shops?|stationery)$/, kinds: ['copyshop', 'stationery'] },
  { key: 'sport', re: /^(gym|sports?|games|play|playgrounds?|stadium|grounds?|fields?|sports? grounds?)$/,
    kinds: ['pitch', 'sports_centre', 'playground', 'stadium'], words: ['gymkhana'] },
  { key: 'gate', re: /^(gates?|entrances?|entry|exits?|way in|way out)$/, kinds: ['gate'] },
  { key: 'stay', re: /^(stay|guests?|guest ?houses?|lodging|accommodation|visitors? houses?|hotels?)$/, plain: ['Guest house'] },
  { key: 'hostel', re: /^(hostels?|dorms?|dormitory|dormitories|halls? of residence)$/, plain: ['Hostel'] },
  { key: 'housing', re: /^(housing|quarters|apartments?|flats?|residences?|residential)$/, plain: ['Housing'], kinds: ['residential_area'] },
  { key: 'school', re: /^(schools?|kindergarten|preschool|creche|play ?school)$/, kinds: ['school', 'kindergarten'], plain: ['School', 'Preschool'], words: ['school', 'vidyalaya'] },
  { key: 'parking', re: /^(parking|car ?parks?|parking lots?|cars?)$/, kinds: ['parking', 'parking_space'] },
  { key: 'bus', re: /^(bus|buses|bus stops?|shuttles?|transvahan|buggy)$/, kinds: ['bus_stop'] },
  { key: 'post', re: /^(post|mail|courier|post office|post box|stamps?)$/, kinds: ['post_office', 'post_box'] },
  { key: 'shop', re: /^(shops?|shopping|stores?|groceries|grocery|market|bazaar|supermarket|kirana)$/,
    kinds: ['convenience', 'books', 'stationery', 'supermarket', 'kiosk', 'department_store'], plain: ['Shop'], words: ['bazaar'] },
  { key: 'books', re: /^(books?|bookshops?|bookstores?|book shops?)$/, kinds: ['books', 'library'] },
  { key: 'cycle', re: /^(cycles?|bicycles?|bikes?|cycle hire|cycle rental|bike rental)$/, kinds: ['bicycle', 'bicycle_rental'] },
  { key: 'admin', re: /^(admin|administration|administrative|registrar)$/, bkinds: ['admin'] },
  { key: 'venue', re: /^(auditoriums?|auditoria|seminar halls?|halls?|theatres?|theaters?|venues?|convention)$/, kinds: ['theatre'], plain: ['Auditorium', 'Hall'] },
  { key: 'library', re: /^(library|libraries|reading rooms?)$/, kinds: ['library'], plain: ['Library'] },
  { key: 'water', re: /^(lakes?|ponds?|water|tanks?)$/, kinds: ['water'] },
  { key: 'green', re: /^(gardens?|parks?|forests?|woods?|trees?|green|nature)$/, kinds: ['wood', 'garden', 'park'] },
  { key: 'worship', re: /^(temples?|church|mosque|worship|prayer)$/, kinds: ['place_of_worship'], words: ['temple'] },
  { key: 'hair', re: /^(hair|salon|barber|haircut)$/, kinds: ['hairdresser'] },
  { key: 'works', re: /^(construction|under construction|building sites?|works|new buildings?)$/, kinds: ['construction'], plain: ['Being built'] },
];

export const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
  .replace(/['’`]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, ' ').trim().replace(/\bcenter\b/g, 'centre');
const words = (n) => (n ? n.split(' ').filter(Boolean) : []);

// What a campus adds to its own place names ("Acme Main Gate", "Sports Club, Acme"): the pack's
// config.json dropFromNames. Such a word says little too, and a short name or a gate goes without it.
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let dropOf = null, drop = null;
function drops() {
  const list = pack.config.dropFromNames;
  if (drop && list === dropOf) return drop;
  dropOf = list;
  const raw = (Array.isArray(list) ? list : []).map((s) => String(s).trim()).filter(Boolean);
  const ns = raw.map(norm).filter(Boolean);
  const any = (a) => `(?:${a.map(esc).join('|')})`;
  const re = (a, src, flags) => (a.length ? new RegExp(src(any(a)), flags) : null);
  return (drop = {
    soft: new Set(ns.filter((n) => !n.includes(' '))),
    lead: re(ns, (x) => `^${x} `), trail: re(ns, (x) => ` ${x}$`),               // in a normalised name
    shownLead: re(raw, (x) => `^${x} `, 'i'), shownTrail: re(raw, (x) => `\\s*,\\s*${x}$`, 'i'),   // in a name as written
  });
}
const cut = (s, re) => (re ? s.replace(re, '') : s);
const isSoft = (w) => SOFT.has(w) || drops().soft.has(w);
const noLead = (n) => cut(n, drops().lead);
const sig = (n) => words(n).filter(w => !STOP.has(w) && !isSoft(w));

// What a visitor would call a building, from its name, tags and kind.
function plainKind(b) {
  const n = b.name || '', t = b.tags || {}, am = t.amenity || '';
  if (t.building === 'construction') return 'Being built';
  if (/\bhostel\b/i.test(n) && !/\boffice\b/i.test(n)) return 'Hostel';
  if (/\b(mess|canteen|food court)\b/i.test(n) || am === 'food_court') return 'Canteen';
  if (/\b(coffee|cafe)\b/i.test(n) || am === 'cafe' || am === 'fast_food') return 'Cafe';
  if (am === 'restaurant') return 'Restaurant';
  if (/guest ?house|visitors? house/i.test(n)) return 'Guest house';
  if (/auditorium/i.test(n)) return 'Auditorium';
  if (/(seminar|lecture) hall|\bhall\b/i.test(n) && b.kind !== 'residential') return 'Hall';
  if (/library/i.test(n) || am === 'library') return 'Library';
  if (am === 'kindergarten') return 'Preschool';
  if (/\bschool\b|vidyalaya/i.test(n) || am === 'school') return 'School';
  if (am === 'hospital' || /health cent/i.test(n)) return 'Health centre';
  if (/\bbank\b/i.test(n)) return 'Bank';
  if (/\b(bazaar|store|stores|shop|shops)\b/i.test(n) && !/purchase/i.test(n)) return 'Shop';
  if (am === 'place_of_worship' || /\btemple\b/i.test(n)) return 'Place of worship';
  if (b.kind === 'admin') return /\boffice\b/i.test(n) ? 'Office' : 'Administration';
  if (b.kind === 'residential') return /hostel|block/i.test(n) ? 'Residence' : /quarters|apartments|bungalow|house/i.test(n) ? 'Housing' : 'Residence';
  if (/^(department|dept)\b/i.test(n)) return 'Department';
  if (/^division\b/i.test(n)) return 'Division';
  if (/\blab\b|laborator|\bfacility\b/i.test(n)) return 'Lab';
  if (/^(centre|center)\b|\b(centre|center)$|\bresearch\b/i.test(n)) return 'Research centre';
  if (b.kind === 'academic' && /engineering|chemistry|physics|mathematics|sciences?\b|automation|biophysics|studies|management/i.test(n)) return 'Department';
  if (b.kind === 'utility' && /power|substation|pump|tank|steam/i.test(n)) return 'Services';
  return kindLabel(b.kind);
}
// The same for something listed inside a building (data depts / places, named POIs).
function tenantKind(name, fallback) {
  const n = name || '';
  if (/auditorium/i.test(n)) return 'Auditorium';
  if (/\b(mess|canteen)\b/i.test(n)) return 'Canteen';
  if (/\bhall\b|halls\b/i.test(n)) return 'Hall';
  if (/library/i.test(n)) return 'Library';
  if (/\boffice\b/i.test(n)) return 'Office';
  if (/\blab\b|laborator/i.test(n)) return 'Lab';
  if (/association|society|club|council|cluster/i.test(n)) return 'Society';
  if (/programme|program\b/i.test(n)) return 'Programme';
  if (/^(department|dept)\b|biochemistry|biology|ecology|genetics|microbiology/i.test(n)) return 'Department';
  if (/\bcell\b/i.test(n)) return 'Office';
  if (/^(centre|center)\b|\b(centre|center)\b/i.test(n)) return 'Centre';
  return fallback;
}

function inRing(x, y, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
function ringCentre(ring) {
  let x = 0, y = 0;
  for (const p of ring) { x += p[0]; y += p[1]; }
  return [x / ring.length, y / ring.length];
}
export function ringSize(ring) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (const [x, y] of ring || []) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
  return Number.isFinite(a) ? Math.max(c - a, d - b) : 0;
}
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Edit distance with a small cap (enough for one or two typos).
function lev(a, b, cap) {
  if (Math.abs(a.length - b.length) > cap) return cap + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      rowMin = Math.min(rowMin, cur[j]);
    }
    if (rowMin > cap) return cap + 1;
    prev = cur;
  }
  return prev[b.length];
}
const typo = (t, w) => {
  const cap = t.length >= 8 ? 2 : 1;
  return Math.min(lev(t, w, cap), lev(t, w.slice(0, t.length), cap), lev(t, w.slice(0, t.length + 1), cap)) <= cap;
};
// Words that make "X something" a different place from "X" ("Parking for High Voltage
// Engineering", "Gymkhana Tennis Court", "Block 2").
const KIND_WORDS = new Set(['parking', 'gate', 'road', 'lane', 'marg', 'path', 'toilet', 'toilets', 'atm', 'canteen', 'mess', 'cafe', 'office',
  'library', 'hall', 'auditorium', 'lab', 'store', 'stores', 'shop', 'bank', 'post', 'box', 'stop', 'ground', 'grounds', 'court', 'garden',
  'hostel', 'annex', 'annexe', 'extension', 'new', 'old', 'quarters', 'pool', 'statue', 'house', 'club', 'cell', 'complex', 'block', 'wing']);
// Two names for one place? 2: the same words (a typo allowed); 1: one name inside the other,
// the extra words harmless ("C Mess" in "Mess C and Mess D"); 0: different places.
function likeness(a, b) {
  const A = sig(norm(a)), B = sig(norm(b));
  if (!A.length || !B.length) return norm(a) === norm(b) ? 2 : 0;
  const has = (list, w) => list.some(x => x === w || (w.length > 3 && x.length > 3 && w[0] === x[0] && lev(w, x, 1) <= 1));
  const exA = A.filter(w => !has(B, w)), exB = B.filter(w => !has(A, w));
  if (!exA.length && !exB.length) return 2;
  if (exA.length && exB.length) return 0;
  return (exA.length ? exA : exB).some(w => KIND_WORDS.has(w) || /^\d+$/.test(w)) ? 0 : 1;
}

// One tenant listed twice ("… Data Sciences" and "… Data Sciences (CDS)")?
const sameTenant = (a, b) => {
  const strip = (s) => norm(String(s || '').replace(/\([^)]*\)/g, ' ')).replace(/\s+/g, ' ').trim();
  return strip(a) === strip(b) || likeness(a, b) === 2;
};

// Acronyms people type: "Computer Science and Automation" -> csa; without a leading
// "Department of / Centre for" too ("ECE", "CDS"). Parenthesised bits are left out.
function acronyms(name) {
  const s = words(norm(String(name || '').replace(/\([^)]*\)/g, ' '))).filter(w => !STOP.has(w));
  if (s.length < 2) return [];
  const out = [s.map(w => w[0]).join('')];
  if (LEAD.has(s[0]) && s.length > 2) out.push(s.slice(1).map(w => w[0]).join(''));
  return out;
}

const splitNames = (v) => (Array.isArray(v) ? v : String(v || '').split(';')).map(s => String(s).trim()).filter(Boolean);
function entry(o, aliasNames = []) {
  const n = norm(o.name);
  const al = [], raw = [];
  for (const a of aliasNames) { const k = norm(a); if (k && k !== n && !al.includes(k)) { al.push(k); raw.push(String(a).trim()); } }
  const acr = o.generic ? [] : [...new Set(acronyms(o.name))].filter(a => a.length >= 2 && a !== n);
  const bare = cut(noLead(n), drops().trail);
  return {
    ...o, n, words: words(n), alias: al, aliasRaw: raw, aliasWords: al.map(words), acr, full: new Set([n, bare, ...al, ...acr]),
    inside: o.inside || [], parts: o.parts || [o.id], kinds: new Set([o.kind, ...(o.kinds || [])].filter(Boolean)),
  };
}
function catsOf(e) {
  const out = new Set();
  for (const c of CATS) {
    if ((c.kinds && c.kinds.some(k => e.kinds.has(k))) || (c.bkinds && e.type === 'building' && c.bkinds.includes(e.kind))
      || (c.plain && c.plain.includes(e.kindText)) || (c.words && c.words.some(w => e.words.includes(w)))) out.add(c.key);
  }
  return out;
}

// The short form for a search field or a label: "Department of X" -> "X", long parentheses dropped.
export function shortName(e) {
  if (!e) return '';
  let s = (e.b?.label || e.name || e.kindText || '').trim();
  s = s.replace(/^(the )?department of /i, '');
  if (s.length > 34) s = s.replace(/\s*\([^)]*\)/g, '');
  return cut(s, drops().shownTrail);
}
// An acronym worth showing next to the name ("ECE", "SERC"), from the data's short names.
function displayShort(b) {
  const s = b.short || b.shortName || b.tags?.short_name;
  if (!s || !b.name) return null;
  const n = norm(b.name), sn = norm(s);
  if (sn === n || n.startsWith(sn)) return null;                 // "Library" for "JRD Tata Memorial Library" adds nothing
  return /^[A-Za-z][A-Za-z.-]{1,7}( ?Block)?$/.test(s) && /[A-Z]{2}/.test(s) ? s : null;
}
// A building named in another row's sub-line: its plain name, or its short name when that is long.
function hostLabel(he) {
  const s = shortName(he);
  if (s.length <= 30) return s;
  const sh = he.short || he.b?.short || he.b?.tags?.short_name;
  return sh && sh.length <= 20 ? sh : s;
}
const dSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
function nearestRoad(list, x, y, max) {
  let best = null, bd = max;
  for (const r of list) for (let i = 1; i < r.line.length; i++) { const d = dSeg(x, y, r.line[i - 1], r.line[i]); if (d < bd) { bd = d; best = r; } }
  return best;
}
const MAIN_ROAD = /^(trunk|primary|secondary|tertiary)$/;

export function buildIndex(data) {
  const B = data.buildings || [];
  const items = [], byId = new Map();
  const bE = new Map();

  // ---- buildings: one entry each (byId); same-name parts next to each other make one row
  for (const b of B) {
    const t = b.tags || {};
    const al = [b.short, b.shortName, ...splitNames(b.aliases), ...splitNames(t.short_name), ...splitNames(t.alt_name),
      ...splitNames(t.official_name), ...splitNames(t.old_name), ...splitNames(t.loc_name), ...splitNames(t['name:en']), b.label].filter(Boolean);
    // "Centre for Sustainable Technologies (formerly ASTRA)": the old name is an alias too
    for (const m of String(b.name || '').matchAll(/\((?:formerly |earlier |old name:? )?([^)]+)\)/gi)) al.push(m[1]);
    const e = entry({
      type: 'building', id: b.id, buildingId: b.id, name: b.name || null, kind: b.kind, kindText: plainKind(b),
      kinds: [t.amenity, t.shop, t.leisure].filter(Boolean), at: b.centroid, size: ringSize(b.footprint), b,
      short: displayShort(b), where: '',
    }, al);
    bE.set(b.id, e); byId.set(b.id, e);
  }
  const groups = new Map();
  for (const e of bE.values()) if (e.name) { if (!groups.has(e.n)) groups.set(e.n, []); groups.get(e.n).push(e); }
  for (const list of groups.values()) {
    list.sort((a, b) => b.size - a.size);
    const clusters = [];
    for (const e of list) {
      const c = clusters.find(c => c.some(o => dist(o.at, e.at) < 150 + (o.size + e.size) / 4));
      if (c) c.push(e); else clusters.push([e]);
    }
    for (const c of clusters) {
      const ids = c.map(e => e.id);
      for (const e of c) { e.parts = ids; e.rep = c[0].id; }
      items.push(c[0]);
    }
  }
  const named = items.filter(e => e.type === 'building');
  const boxes = B.map(b => {
    let a = Infinity, c = Infinity, d = -Infinity, f = -Infinity;
    for (const [x, y] of b.footprint || []) { a = Math.min(a, x); c = Math.min(c, y); d = Math.max(d, x); f = Math.max(f, y); }
    return [a, c, d, f];
  });
  const hostOf = (p) => {
    if (p.building && bE.has(p.building)) return bE.get(p.building);
    const [x, y] = p.at;
    for (let i = 0; i < B.length; i++) {
      const k = boxes[i];
      if (x >= k[0] && x <= k[2] && y >= k[1] && y <= k[3] && inRing(x, y, B[i].footprint)) return bE.get(B[i].id);
    }
    return null;
  };
  const rep = (e) => (e && e.rep && e.rep !== e.id ? bE.get(e.rep) : e);
  const nearestNamed = (at, max, not) => {
    let best = null, bd = max;
    for (const e of named) { const d = dist(e.at, at); if (d < bd && !(not && not(e))) { bd = d; best = e; } }
    return best;
  };
  const fold = (he, name, kind, id) => {          // another name for a building: searchable, no row of its own
    const n = norm(name);
    if (n && n !== he.n && !he.alias.includes(n)) { he.alias.push(n); he.aliasRaw.push(String(name).trim()); he.aliasWords.push(words(n)); he.full.add(n); }
    for (const a of acronyms(name)) if (a.length >= 3 && a !== he.n && !he.acr.includes(a)) { he.acr.push(a); he.full.add(a); }   // "NSSC"
    if (kind) he.kinds.add(kind);
    // the post office's own node says what the building is better than its building kind does
    if (kind && KIND_LABEL[kind] && !VAGUE_KINDS.has(kind) && /^(Campus facility|Academic building|Services|Building)$/.test(he.kindText)) he.kindText = KIND_LABEL[kind];
    if (id) byId.set(id, he);
  };

  // ---- POIs: inside a building they are tenants of it (or another name for it)
  for (const p of data.pois || []) {
    if (!p.name && !USEFUL.has(p.kind)) continue;
    const host = rep(hostOf(p));
    if (p.name && host?.name && likeness(p.name, host.name)) { fold(host, p.name, p.kind, p.id); continue; }
    if (p.name && !host) {                                  // a label node next to its own building
      const twin = nearestNamed(p.at, 45, (e) => !likeness(e.name, p.name));
      if (twin) { fold(twin, p.name, p.kind, p.id); continue; }
    }
    const generic = !p.name;
    const kindText = VAGUE_KINDS.has(p.kind) ? tenantKind(p.name, kindLabel(p.kind))
      : /^(restaurant|fast_food|food_court|cafe)$/.test(p.kind) && /\b(canteen|mess)\b/i.test(p.name || '') ? 'Canteen' : kindLabel(p.kind);
    const e = entry({
      type: 'poi', id: p.id, buildingId: host ? host.id : null, name: p.name || kindLabel(p.kind), kind: p.kind, kindText,
      at: p.at, size: 30, generic, where: '', closed: !!p.closed,
    }, p.name ? splitNames(p.aliases) : []);              // gates: "New BEL Road Gate"; shops: "Campus Book House"
    if (host?.name) { e.host = host; if (!host.inside.some(i => sameTenant(i.name, e.name))) host.inside.push({ name: e.name, kind: kindText, id: e.id }); }
    else if (host) e.host = host;
    items.push(e); byId.set(e.id, e);
  }

  // ---- departments and places the data lists inside a building: findable, they select the building
  for (const b of B) {
    const he = rep(bE.get(b.id));
    for (const [list, isDept] of [[b.depts, true], [b.places, false]]) for (const name of list || []) {
      if (!name || !he) continue;
      const n = norm(name);
      if ((he.name && likeness(name, he.name)) || he.alias.includes(n)) { fold(he, name); continue; }
      if (he.inside.some(i => sameTenant(i.name, name))) continue;
      if (items.some(o => o.n === n && o.type === 'poi' && o.buildingId === he.id)) continue;
      const kindText = tenantKind(name, isDept ? 'Department' : he.kindText || 'Inside');
      he.inside.push({ name, kind: kindText });
      const e = entry({ type: 'poi', id: `${he.id}:${n.replace(/ /g, '-')}`, buildingId: he.id, name, kind: 'tenant', kindText, at: he.at, size: he.size, where: '' });
      e.host = he;
      items.push(e); byId.set(e.id, e);
    }
  }

  // ---- building sites: which works they belong to ("part of the B Tech Complex site")
  const works = (data.areas || []).filter(a => a.kind === 'construction' && a.name && a.ring?.length > 2);
  for (const e of bE.values()) {
    if (e.kindText !== 'Being built' || !e.at) continue;
    const a = works.find(a => inRing(e.at[0], e.at[1], a.ring));
    if (a) e.partOf = a.name;
  }

  // ---- named areas (same name close by: one row)
  for (const a of data.areas || []) {
    if (!a.name || !a.ring?.length) continue;
    const kind = a.kind === 'residential' ? 'residential_area' : a.kind;
    let kindText = kindLabel(kind);
    if (a.kind === 'water' && /pond|lake|tank/i.test(a.name)) kindText = 'Pond';
    if (a.kind === 'water' && /pool/i.test(a.name)) kindText = 'Swimming pool';
    const e = entry({ type: 'area', id: a.id, buildingId: null, name: a.name, kind, kindText, at: ringCentre(a.ring), size: ringSize(a.ring), where: '' });
    items.push(e); byId.set(e.id, e);
  }

  // ---- named roads inside the campus: one row per name, every segment's id finds it
  const roads = new Map();
  for (const r of data.roads || []) {
    if (!r.name || !r.line?.length) continue;
    let len = 0;
    for (let i = 1; i < r.line.length; i++) len += Math.hypot(r.line[i][0] - r.line[i - 1][0], r.line[i][1] - r.line[i - 1][1]);
    const cur = roads.get(r.name) || { r, len: 0, ids: [], lines: [] };
    if (len > cur.len) { cur.r = r; cur.len = len; }
    cur.ids.push(r.id); cur.lines.push(r.line);
    roads.set(r.name, cur);
  }
  for (const [name, { r, len, ids, lines }] of roads) {
    const e = entry({ type: 'road', id: r.id, buildingId: null, name, kind: 'road', kindText: 'Road', at: r.line[r.line.length >> 1], size: Math.min(len, 400), lines, where: '' });
    items.push(e); for (const id of ids) byId.set(id, e);
  }
  // the named main roads round the campus ("CV Raman Road", "New BEL Road")
  const bb = data.meta?.bbox || [-760, -950, 760, 950], outer = new Map();
  for (const r of data.context?.roads || []) {
    if (!r.name || !r.line?.length || !MAIN_ROAD.test(r.kind) || roads.has(r.name)) continue;
    let best = null, bd = Infinity;                       // the point of the road nearest the campus centre
    for (const p of r.line) { const d = Math.hypot(p[0], p[1]); if (d < bd) { bd = d; best = p; } }
    if (best[0] < bb[0] - 250 || best[0] > bb[2] + 250 || best[1] < bb[1] - 250 || best[1] > bb[3] + 250) continue;
    const key = norm(r.name.replace(/^dr\.?\s+/i, ''));    // "Dr. CV Raman Road" = "CV Raman Road"
    const cur = outer.get(key) || { r, best, bd, ids: [], lines: [], names: new Set() };
    if (bd < cur.bd || (cur.r.name.length > r.name.length && Math.abs(bd - cur.bd) < 200)) Object.assign(cur, { r, best, bd: Math.min(bd, cur.bd) });
    cur.ids.push(r.id); cur.lines.push(r.line); cur.names.add(r.name);
    outer.set(key, cur);
  }
  for (const { r, best, ids, lines, names } of outer.values()) {
    const e = entry({ type: 'road', id: r.id, buildingId: null, name: r.name, kind: 'road', kindText: 'Road outside the campus', at: best, size: 400, lines, where: '', outside: true }, [...names]);
    items.push(e); for (const id of ids) byId.set(id, e);
  }

  // ---- one row per place: the same place under two names or kinds close together collapses
  // into the best-ranked row (building > place > area > road), its other names kept as aliases
  const order = [...items].sort((a, b) => TYPE_RANK[b.type] - TYPE_RANK[a.type] || (b.size || 0) - (a.size || 0));
  const same = (k, e) => {
    if (k.type === 'road' || e.type === 'road' || !!k.generic !== !!e.generic) return false;
    const d = dist(k.at, e.at);
    if (d >= 150) return false;
    if (e.generic) return k.kind === e.kind && d < 60;                     // two ATMs side by side
    if (k.n === e.n) return d < 150;
    if (k.type === e.type && k.type !== 'area') return false;              // two buildings with like names stay apart
    if ((k.type === 'area') !== (e.type === 'area')) { const a = k.type === 'area' ? k : e; if (a.size > 250 || d > 100) return false; }
    const l = likeness(k.name, e.name);                                    // "Janatha Bazaar" area = "Janata Bazaar"
    return l === 2 ? d < 150 : l === 1 && k.type === 'building' && e.type === 'poi' && d < 50;
  };
  const kept = [], drop = new Set();
  for (const e of order) {
    const twin = kept.find(k => same(k, e));
    if (!twin) { kept.push(e); continue; }
    drop.add(e);
    if (e.generic) byId.set(e.id, twin); else fold(twin, e.name, e.kind, e.id);
  }
  const rows = items.filter(e => !drop.has(e));

  // ---- where each row is, told apart when two rows share a name
  const byName = new Map();
  for (const e of rows) { const k = e.n; if (!byName.has(k)) byName.set(k, []); byName.get(k).push(e); }
  const landmark = (e) => nearestNamed(e.at, 400, (o) => o.n === e.n || o.id === e.buildingId || (o.parts || []).includes(e.buildingId));
  const outerRoads = (data.context?.roads || []).filter(r => r.name && r.line?.length > 1 && MAIN_ROAD.test(r.kind));
  for (const e of rows) {
    if (e.kind === 'gate') { const r = nearestRoad(outerRoads, e.at[0], e.at[1], 90); if (r) { e.where = `onto ${r.name}`; continue; } }
    if (e.type === 'poi') {
      if (e.host?.name) e.where = `in ${hostLabel(e.host)}`;
      else { const l = landmark(e); e.where = l ? `near ${hostLabel(l)}` : ''; }
    }
  }
  for (const list of byName.values()) {
    if (list.length < 2) continue;
    for (const e of list) {
      if (e.where) continue;
      const l = landmark(e);
      e.where = l ? `near ${hostLabel(l)}` : '';
    }
    // still the same words on two rows: say which side of the campus
    const seen = new Map();
    for (const e of list) seen.set(e.where, (seen.get(e.where) || 0) + 1);
    for (const e of list) if (seen.get(e.where) > 1) e.where = [e.where, side(e.at)].filter(Boolean).join(', ');
  }
  for (const e of rows) e.cats = catsOf(e);
  for (const e of bE.values()) if (!e.cats) e.cats = catsOf(e);
  return { items: rows, byId };
}
function side([x, y]) {
  const ns = y > 300 ? 'north' : y < -300 ? 'south' : '', ew = x > 250 ? 'east' : x < -250 ? 'west' : '';
  return ns || ew ? `${ns}${ns && ew ? '-' : ''}${ew} campus` : 'mid campus';
}

// ---------------------------------------------------------------- matching
// How well one query word matches one word of a name, 0..1.
function matchWord(t, w, last, first) {
  if (t === w) return 1;
  if (t.length > 2 && (w === t + 's' || t === w + 's' || w === t + 'es' || t === w + 'es')) return 0.95;
  if (w.startsWith(t)) {
    // one or two letters only start a name (or an alias) while the word is still being typed
    if (t.length >= 3 || (last && first)) return 0.55 + 0.4 * (t.length / w.length);
    return 0;
  }
  if (t.length >= 5) {
    let cp = 0; while (cp < t.length && t[cp] === w[cp]) cp++;
    if (cp >= 6 && cp >= Math.min(t.length, w.length) - 3) return 0.74;                   // biology ~ biological
  }
  if (t.length >= 4 && w.length > t.length && w.includes(t)) return 0.4;                 // inside a word: biophysics
  if (t.length >= 4 && t[0] === w[0] && typo(t, w)) return 0.5;
  return 0;
}
function bestWord(e, t, last) {
  let m = 0;
  const ws = e.words;
  for (let i = 0; i < ws.length && m < 1; i++) m = Math.max(m, matchWord(t, ws[i], last, i === 0));
  for (const aw of e.aliasWords) for (let i = 0; i < aw.length && m < 0.97; i++) m = Math.max(m, 0.97 * matchWord(t, aw[i], last, i === 0));
  for (const a of e.acr) {
    if (a === t) m = Math.max(m, 0.95);
    else if (last && t.length >= 2 && a.startsWith(t)) m = Math.max(m, 0.95 * (0.55 + 0.4 * (t.length / a.length)));
  }
  return m;
}
function tokenMatch(e, t, last) {
  let m = bestWord(e, t, last);
  if (m < 1 && EQUIV[t]) for (const alt of EQUIV[t]) m = Math.max(m, 0.96 * bestWord(e, alt, false));
  return m;
}
function rate(e, q) {
  let tier = 0, s = 0;
  if (e.full.has(q.qn)) { tier = 1; s = e.n === q.qn || noLead(e.n) === q.qn ? 1.1 : 1; }
  else {
    let min = 1, sum = 0;
    for (const t of q.hard) {
      const m = tokenMatch(e, t, t === q.last);
      if (!m) { min = 0; break; }
      if (m < min) min = m;
      sum += m;
    }
    if (min > 0) {
      s = sum / q.hard.length;
      tier = min >= 0.8 ? 2 : min >= 0.58 ? 4 : 5;
      // "department of …": official names add words the mapped names leave out, so only a missing
      // "building" counts against a match ("main building" is not the Main Guest House)
      for (const t of q.soft) { if (tokenMatch(e, t, t === q.last) >= 0.8) s += 0.02; else if (PHYSICAL.has(t) && tier === 2) tier = 4; }
      // a road named after a place ("Math Department Road") only leads when roads are asked for
      if (e.type === 'road' && !q.roadish && tier === 2) tier = 4;
    }
  }
  if (q.cat && e.cats?.has(q.cat)) { if (!tier || tier > 3) { tier = 3; s = 0.84; } else s += 0.08; }
  if (!tier) return null;
  // names the query covers well first ("Department of Physics" before "Centre for High Energy Physics")
  const own = sig(e.n);
  if (own.length && q.hard.length) {
    let hit = 0;
    for (const w of own) if (q.hard.some(t => matchWord(t, w, t === q.last, false) >= 0.8)) hit++;
    s += 0.2 * (hit / own.length);
  }
  if (e.n.startsWith(q.qn)) s += 0.05;
  if (e.type === 'building') s += 0.03;                  // the place itself before a room inside another
  if (e.type === 'road' && !q.roadish) s -= e.outside ? 0.2 : 0.12;
  if (e.generic) s -= 0.02;
  return { e, tier, s };
}
// When a row matched through another of its names ("Estate Office" for the CCMD), that name.
function viaName(e, q) {
  if (q.qn.length < 3) return null;
  // a word match (whole, plural or a typed prefix; not a typo or the inside of a word) explains a row
  const ok = (ws) => q.hard.every(t => ws.some((w, i) => matchWord(t, w, t === q.last, i === 0) >= 0.55));
  if (e.n === q.qn || noLead(e.n) === q.qn || ok(e.words)) return null;
  if (e.acr.includes(q.qn)) return null;                     // "CDS" explains itself
  for (let i = 0; i < e.alias.length; i++) {
    if (e.alias[i] !== q.qn && !ok(e.aliasWords[i])) continue;
    const raw = e.aliasRaw[i] || '';
    return /^[A-Z0-9.&-]{2,7}$/.test(raw) ? null : raw || null;   // an acronym needs no "also called"
  }
  return null;
}

// opts.near: [x, y] (campus metres): rows that rank alike ("Toilets", "ATM") come nearest first.
export function search(index, query, limit = 8, opts = {}) {
  const qn = norm(query);
  if (!qn) return [];
  const toks = words(qn);
  let hard = toks.filter(t => !STOP.has(t) && !isSoft(t));
  let soft = toks.filter(t => isSoft(t));
  if (!hard.length) { hard = toks.filter(t => !STOP.has(t)); soft = []; }
  if (!hard.length) hard = toks;
  const q = { qn, hard, soft, last: toks[toks.length - 1], cat: CATS.find(c => c.re.test(qn))?.key || null, roadish: ROADISH.test(qn) };
  const res = [];
  for (const e of index.items) { const r = rate(e, q); if (r) res.push(r); }
  const near = Array.isArray(opts.near) ? opts.near : null;
  const close = (a, b) => (near ? dist(a.e.at, near) - dist(b.e.at, near) : 0);
  res.sort((a, b) => a.tier - b.tier || (Math.abs(b.s - a.s) > 0.015 ? b.s - a.s : 0) || TYPE_RANK[b.e.type] - TYPE_RANK[a.e.type]
    || (a.tier === 3 || a.e.generic ? close(a, b) || (b.e.size || 0) - (a.e.size || 0) : 0)
    || a.e.n.length - b.e.n.length || a.e.n.localeCompare(b.e.n));
  // a looser tier only when the better ones have little to offer
  let good = res.filter(r => r.tier <= 3);
  // an exact name was asked for ("main building"): other rows only where the words come together
  if (toks.length > 1 && good.some(r => r.tier === 1)) {
    const phrase = (n) => (' ' + n + ' ').includes(' ' + qn + ' ');
    good = good.filter(r => r.tier === 1 || r.tier === 3 || phrase(r.e.n) || r.e.alias.some(phrase));
  }
  let out;
  if (good.length >= 3 || good.some(r => r.tier === 1)) out = good;
  else if (good.length) out = good.concat(res.filter(r => r.tier === 4).slice(0, Math.max(2, 4 - good.length)));
  else { const loose = res.filter(r => r.tier === 4); out = loose.length ? loose : res.filter(r => r.tier === 5).slice(0, 4); }
  const list = out.slice(0, limit).map(r => r.e);
  // which other name matched, per row (not stored on the shared entries)
  Object.defineProperty(list, 'via', { value: new Map(list.map(e => [e, viaName(e, q)]).filter(x => x[1])) });
  return list;
}

// ---------------------------------------------------------------- around a place
const walkMin = (d) => Math.max(1, Math.round((d * 1.3) / 80));          // paths wind: ×1.3, 80 m a minute
// Named places close to an entry: buildings, gates, gardens; one row per building.
export function nearby(index, e, n = 3, max = 340) {
  if (!e?.at) return [];
  const own = new Set([e.id, e.buildingId, ...(e.parts || []), ...(e.host?.parts || [])].filter(Boolean));
  const out = [];
  for (const o of index.items) {
    if (own.has(o.id) || !o.name || o.generic || o.type === 'road') continue;
    if (o.type === 'poi' && (o.buildingId || o.kind === 'tenant')) continue;          // listed inside their building
    if (o.type === 'area' && (o.size > 450 || o.kind === 'residential_area' || o.kind === 'commercial')) continue;
    const d = Math.max(0, dist(o.at, e.at) - (o.type === 'building' ? Math.min(40, o.size / 3) : 0));
    if (d < max) out.push({ e: o, d });
  }
  out.sort((a, b) => a.d - b.d);
  return out.slice(0, n).map(r => ({ ...r, min: walkMin(r.d) }));
}
// Named buildings beside a road, in order along it.
export function along(index, e, n = 4) {
  if (!e?.lines?.length) return [];
  const out = [];
  for (const o of index.items) {
    if (o.type !== 'building' || !o.name) continue;
    let best = Infinity, pos = 0, acc = 0;
    for (const line of e.lines) for (let i = 1; i < line.length; i++) {
      const a = line[i - 1], b = line[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      const t = Math.max(0, Math.min(1, ((o.at[0] - a[0]) * dx + (o.at[1] - a[1]) * dy) / (L * L)));
      const d = Math.hypot(o.at[0] - a[0] - t * dx, o.at[1] - a[1] - t * dy);
      if (d < best) { best = d; pos = acc + t * L; }
      acc += L;
    }
    if (best < 28 + Math.min(40, o.size / 2.5)) out.push({ o, pos });
  }
  out.sort((a, b) => a.pos - b.pos);
  if (out.length > n) { const step = out.length / n; return Array.from({ length: n }, (_, i) => out[Math.floor(i * step)].o); }
  return out.map(r => r.o);
}

// "On Gulmohar Marg · about 6 min walk from Main Gate": where a place is, from the data alone.
export function makeLocator(data) {
  const gates = (data.pois || []).filter(p => p.kind === 'gate' && p.name);
  const named = (roads, inside) => (roads || []).filter(r => r.name && r.line?.length > 1 && (inside || MAIN_ROAD.test(r.kind)));
  const inner = named(data.roads, true), outer = named(data.context?.roads, false);
  const fn = (e) => {
    if (!e?.at) return '';
    const [x, y] = e.at, parts = [];
    if (e.kind === 'gate') { const r = nearestRoad(outer, x, y, 90); return r ? `Opens onto ${r.name}` : ''; }
    if (e.type === 'road') return '';
    const r = nearestRoad(inner, x, y, 55 + (e.size || 0) / 2) || nearestRoad(outer, x, y, 60);
    if (r) parts.push(`On ${r.name}`);
    const g = fn.gate(e);
    if (g) parts.push(`about ${g.min} min walk from ${g.name}`);
    return parts.join(' · ');
  };
  // the nearest named gate, with a walking time
  fn.gate = (e) => {
    if (!e?.at || e.kind === 'gate') return null;
    let g = null, gd = Infinity;
    for (const p of gates) { const d = Math.hypot(p.at[0] - e.at[0], p.at[1] - e.at[1]); if (d < gd) { gd = d; g = p; } }
    return g ? { name: cut(g.name, drops().shownLead), id: g.id, min: walkMin(gd), d: gd } : null;
  };
  return fn;
}
