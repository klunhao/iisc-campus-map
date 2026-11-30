// Contributing: the kinds of help the map asks for, and where each goes. The targets are the
// campus pack's (config.json `links`, PACKS.md):
//   feedbackForm  a form that takes the topic (its label) and the place in the link (hidden fields
//                 about, id, place, source). When set, every topic goes there.
//   repo, app     GitHub repos of the map and of the app built on it (directions, floor plans):
//                 without a form, each topic opens one of the repo's issue forms (needs an account).
// A topic with nowhere to go is not offered, and a pack with no links has no "Help make this map".
export const TOPICS = [
  // missing: a pin on the map first (ui/pinpick.js). wrong: straight to the form; a place in the
  // wrong spot gets a pin too (the card's "In the wrong spot?" link)
  { key: 'missing', label: "Something's missing", hint: 'A building, shop or place the map does not show', repo: 'repo', template: 'place.yml', pin: true },
  { key: 'wrong', label: "Something's wrong", hint: 'A wrong name or detail, or something that has closed', repo: 'repo', template: 'place.yml' },
  { key: 'story', label: 'Details or history', hint: 'What happens there, timings, its story', repo: 'repo', template: 'story.yml' },
  { key: 'photo', label: 'A photo', hint: 'Your own, or one already on Wikimedia Commons', repo: 'repo', template: 'photo.yml' },
  // indoor maps are the app's: only a campus that has one asks for them
  { key: 'floors', label: "What's on each floor", hint: 'Rooms, labs and offices of a building, for the indoor maps', repo: 'app', template: 'floors.yml', needs: 'app' },
  { key: 'idea', label: 'An idea or a bug', hint: 'Something to add, or something that broke', repo: 'repo', template: 'idea.yml' },
];

// the topics this campus can take: links = the pack's links
export function topicsFor(links) {
  const l = links || {};
  return TOPICS.filter((t) => (!t.needs || l[t.needs]) && (l.feedbackForm || l[t.repo]));
}

// Pins marked on the map (ui/pinpick.js) go with the link: [{ lat, lon, near }]. The form gets them
// as hidden fields points ("lat,lon; lat,lon"), lat, lon, near, osm (the first pin); an issue form
// gets them in its text.
const fix6 = (n) => n.toFixed(6);
function pinFields(pins) {
  if (!pins?.length) return null;
  const [p] = pins;
  return {
    points: pins.map(q => `${fix6(q.lat)},${fix6(q.lon)}`).join('; '),
    lat: fix6(p.lat), lon: fix6(p.lon),
    near: pins.map((q, i) => (pins.length > 1 ? `${i + 1}: ${q.near || '?'}` : q.near)).filter(Boolean).join('; '),
    osm: `https://www.openstreetmap.org/?mlat=${fix6(p.lat)}&mlon=${fix6(p.lon)}#map=19/${fix6(p.lat)}/${fix6(p.lon)}`,
  };
}

// e: the place it is about, or null; topic: a TOPICS key. null when the topic has no target.
export function feedbackLink(links, e, topic = 'idea', source = 'map', pins = null) {
  const pf = pinFields(pins);
  const l = links || {};
  const t = TOPICS.find((x) => x.key === topic) || TOPICS.at(-1);
  const name = e ? e.name || e.kindText || '' : '';
  if (l.feedbackForm) {
    const u = new URL(l.feedbackForm);
    u.searchParams.set('about', t.label);                 // shown at the top of the form as it is
    if (e) { u.searchParams.set('id', e.id); u.searchParams.set('place', name); }
    u.searchParams.set('source', source);
    if (pf) for (const [k, v] of Object.entries(pf)) u.searchParams.set(k, v);
    return u.href;
  }
  if (!l[t.repo]) return null;
  const u = new URL(`${l[t.repo].replace(/\/$/, '')}/issues/new`);
  u.searchParams.set('template', t.template);
  const where = pf ? `On the map: ${pf.points}${pf.near ? ` (${pf.near})` : ''}\n${pf.osm}` : '';
  if (e) { u.searchParams.set('title', `${name || 'Place'}: `); u.searchParams.set('place', [`${name} (${e.id})`, where].filter(Boolean).join('\n')); }
  else if (where) u.searchParams.set('place', where);
  return u.href;
}
