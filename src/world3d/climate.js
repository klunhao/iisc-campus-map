// Which climate a campus stands in (owner: look). The trees and the building colours are chosen
// by rule from one of five bands, so a campus looks plausible with no hand work:
//
//   tropical | arid | mediterranean | temperate | cold
//
// climateBand() reads pack.config.climate when it is set (any wording that names a band:
// "tropical-savanna", "hot desert", "humid subtropical", "Csb"...), else works it out from
// pack.config.center { lat, lon } (or the data's meta.origin): a few coarse boxes for the dry and the mediterranean parts
// of the world, then the latitude. No three.js, no DOM: the placement worker runs this too.
import { pack } from '../pack.js';

export const BANDS = ['tropical', 'arid', 'mediterranean', 'temperate', 'cold'];

// words (and Köppen letters) that name a band, most specific first
const WORDS = [
  ['mediterranean', /mediterranean|^cs[abc]$/i],
  ['arid', /arid|desert|steppe|dry|^b[ws][hk]$/i],
  ['cold', /cold|boreal|subarctic|arctic|alpine|tundra|taiga|^d[fsw][a-d]$|^e[tf]$/i],
  ['tropical', /tropical|equatorial|monsoon|savanna|rainforest|^a[fmws]$/i],
  ['temperate', /temperate|oceanic|maritime|continental|subtropical|^c[fw][abc]$/i],
];
export function bandOfName(name) {
  const s = String(name || '').trim();
  if (!s) return null;
  for (const [band, re] of WORDS) if (re.test(s)) return band;
  return null;
}

// [band, south, north, west, east]: the first box that holds the point wins
const BOXES = [
  ['mediterranean', 32, 42, -125, -117],     // California
  ['mediterranean', 30, 45, -10, 37],        // the Mediterranean basin
  ['mediterranean', -38, -30, -74, -70],     // central Chile
  ['mediterranean', -36, -30, 114, 120],     // south-west Australia
  ['mediterranean', -35, -31, 17, 21],       // the Cape
  ['arid', 14, 30, -18, 60],                 // Sahara, Arabia
  ['arid', 30, 40, 44, 68],                  // Iran, Turkmenistan
  ['arid', 23, 31, 66, 74],                  // Thar
  ['arid', 26, 41, -117, -103],              // the American south-west, northern Mexico
  ['arid', -31, -19, 115, 142],              // the Australian interior
  ['arid', -30, -17, 12, 22],                // Namib, Kalahari
  ['arid', -28, -5, -81, -69],               // Atacama, the Peruvian coast
];
export function bandOfPlace(lat, lon) {
  if (!Number.isFinite(lat)) return 'temperate';
  if (Number.isFinite(lon)) for (const [band, s, n, w, e] of BOXES) if (lat >= s && lat <= n && lon >= w && lon <= e) return band;
  const a = Math.abs(lat);
  return a < 30 ? 'tropical' : a < 55 ? 'temperate' : 'cold';
}

/** the active pack's band: its `climate` when that names one, else from where it is */
export function climateBand(data = null) {
  const c = pack.config || {}, at = c.center || data?.meta?.origin || {};
  return bandOfName(c.climate) || bandOfPlace(at.lat, at.lon);
}
