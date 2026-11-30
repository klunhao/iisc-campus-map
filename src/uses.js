// Building uses: the categories of the map key, after the official IISc campus map's index
// (tools/build-data.mjs gives every building one, data/overrides.json can correct it).
// Shared by the 2D map ("by use" colours) and the key in the UI.
import { palette as P } from './palette.js';

export const USES = [
  ['academic', 'Departments and centres'], ['office', 'Offices'], ['hall', 'Auditoriums and halls'],
  ['hostel', 'Hostels'], ['housing', 'Staff housing'], ['food', 'Food'], ['amenity', 'Shops and services'],
  ['bank', 'Banks'], ['guest', 'Guest houses'], ['club', 'Clubs and activities'], ['sports', 'Sports'], ['other', 'Other buildings'],
].map(([key, label]) => ({ key, label, colour: P.use?.[key] || P.use?.other || '#e2d8c6' }));

export const USE = Object.fromEntries(USES.map((u) => [u.key, u]));
export const useOf = (b) => (b && USE[b.use] ? b.use : 'other');
