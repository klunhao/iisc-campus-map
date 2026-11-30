// OpenStreetMap through the public Overpass API: the queries a pack needs and a polite client
// (one request at a time, a pause between requests, waits when the server says it is busy).
const ENDPOINTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const USER_AGENT = 'campus-map-engine';   // says what the client is; never who runs it
const PAUSE_MS = 3000, TRIES = 5;

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let lastDone = 0;

// Run one query; -> the response text (Overpass JSON, as sent). Throws after TRIES failures.
export async function overpass(query, { log = () => {} } = {}) {
  let wait = 0, why = '';
  for (let i = 0; i < TRIES; i++) {
    const idle = Date.now() - lastDone; if (lastDone && idle < PAUSE_MS) await sleep(PAUSE_MS - idle);
    if (wait) { log(`  ${why}: waiting ${Math.round(wait / 1000)} s`); await sleep(wait); }
    const url = ENDPOINTS[i < 3 ? 0 : 1];   // the second server only after the first failed three times
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(240000), method: 'POST', headers: { 'User-Agent': USER_AGENT, 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(query) });
      lastDone = Date.now();
      if ([429, 502, 503, 504].includes(res.status)) {
        const after = parseInt(res.headers.get('retry-after'), 10);
        wait = (after > 0 ? Math.min(after, 300) : 30 * (i + 1)) * 1000; why = `${new URL(url).host} is busy (HTTP ${res.status})`; continue;
      }
      const text = await res.text();
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${text.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300)}`);
      const remark = /"remark":\s*"([^"]*)"/.exec(text.slice(-600));
      if (remark && /error|timed out/i.test(remark[1])) { wait = 20000 * (i + 1); why = `the query did not finish (${remark[1].slice(0, 120)})`; continue; }
      return text;
    } catch (e) {
      lastDone = Date.now();
      if (/^HTTP 4/.test(e.message)) throw e;   // a bad query stays bad
      wait = 15000 * (i + 1); why = `request failed (${e.message})`;
    }
  }
  throw new Error(`Overpass gave no answer after ${TRIES} tries: ${why}`);
}

const el = (ref) => `${ref.type === 'relation' ? 'rel' : 'way'}(${ref.id})`;

// Everything inside the campus outline (ref = { type: 'relation' | 'way', id }), with geometry.
export const campusQuery = (ref) => `[out:json][timeout:180];
${el(ref)}->.campus;
.campus map_to_area->.a;
(
  .campus;
  wr["building"](area.a);
  way["highway"](area.a);
  wr["landuse"](area.a);
  wr["natural"](area.a);
  wr["leisure"](area.a);
  wr["amenity"](area.a);
  wr["water"](area.a);
  way["waterway"](area.a);
  wr["man_made"](area.a);
  wr["tourism"](area.a);
  wr["historic"](area.a);
  wr["sport"](area.a);
  way["barrier"](area.a);
  node(area.a)[~"."~"."];
);
out geom;
`;

// The streets, water and green around the campus: bounds = { minlat, minlon, maxlat, maxlon } of
// the campus, grown by `margin` metres.
export function contextQuery(bounds, margin) {
  const dLat = margin / 110574, dLon = margin / (111320 * Math.cos((bounds.minlat + bounds.maxlat) / 2 * Math.PI / 180));
  const f = (v) => v.toFixed(4);
  const bbox = `${f(bounds.minlat - dLat)},${f(bounds.minlon - dLon)},${f(bounds.maxlat + dLat)},${f(bounds.maxlon + dLon)}`;
  return `[out:json][timeout:180];
(
  way["highway"~"motorway|trunk|primary|secondary|tertiary|residential|unclassified"](${bbox});
  wr["natural"~"water|wood"](${bbox});
  wr["landuse"~"forest|grass|recreation_ground"](${bbox});
);
out geom;
`;
}

// Tags and bounds of one element (for `new`).
export const elementQuery = (ref) => `[out:json][timeout:60];\n${el(ref)};\nout tags bb;\n`;

// The country, state and town a point is in (for `new`).
export const placeQuery = (lat, lon) => `[out:json][timeout:60];\nis_in(${lat},${lon})->.a;\narea.a["boundary"="administrative"]["admin_level"~"^(2|4|8)$"];\nout tags;\n`;

// Campuses whose name (or short / alternative name) contains `name`, any case (for `new --find`).
export function findQuery(name) {
  const re = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\\\$&').replace(/"/g, '\\"');
  const kinds = '"amenity"~"^(university|college|research_institute)$"';
  return `[out:json][timeout:90];
(
  nwr[${kinds}]["name"~"${re}",i];
  nwr[${kinds}]["short_name"~"^${re}$",i];
  nwr[${kinds}]["alt_name"~"${re}",i];
  nwr[${kinds}]["name:en"~"${re}",i];
);
out tags bb center;
`;
}
