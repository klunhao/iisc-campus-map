// Building uses: the categories of the map key (campus.json gives every building one; CONTRACT.md).
// The words are plain ones that read anywhere; a campus with its own words for them ("Hostels")
// sets them in its pack (config.json useLabels). Colours are the palette's, read when asked for,
// so a pack's palette counts.
import { palette as P } from './palette.js';
import { pack } from './pack.js';

const DEFAULT = [
  ['academic', 'Departments and centres'], ['office', 'Offices'], ['hall', 'Auditoriums and halls'],
  ['hostel', 'Student housing'], ['housing', 'Staff housing'], ['food', 'Food'], ['amenity', 'Shops and services'],
  ['bank', 'Banks'], ['guest', 'Guest houses'], ['club', 'Clubs and activities'], ['sports', 'Sports'], ['other', 'Other buildings'],
];
const KEYS = new Set(DEFAULT.map(([k]) => k));

// [{ key, label, colour }] in the key's order, for the active pack
export function uses() {
  const own = pack.config.useLabels || {};
  return DEFAULT.map(([key, label]) => ({ key, label: own[key] || label, colour: P.use?.[key] || P.use?.other || '#e2d8c6' }));
}
export const useOf = (b) => (b && KEYS.has(b.use) ? b.use : 'other');
