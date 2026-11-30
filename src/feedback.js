// Contributing: the kinds of help the map asks for, and where each goes. The targets are the
// campus pack's (config.json `links`, PACKS.md):
//   feedbackForm  a form that takes the topic (its label) and the place in the link (hidden fields
//                 about, id, place, source). When set, every topic goes there.
//   repo, app     GitHub repos of the map and of the app built on it (directions, floor plans):
//                 without a form, each topic opens one of the repo's issue forms (needs an account).
// A topic with nowhere to go is not offered, and a pack with no links has no "Help make this map".
export const TOPICS = [
  { key: 'place', label: "Something's missing or wrong", hint: 'Its name, where it is, what it is', repo: 'repo', template: 'place.yml' },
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

// e: the place it is about, or null; topic: a TOPICS key. null when the topic has no target.
export function feedbackLink(links, e, topic = 'idea', source = 'map') {
  const l = links || {};
  const t = TOPICS.find((x) => x.key === topic) || TOPICS.at(-1);
  const name = e ? e.name || e.kindText || '' : '';
  if (l.feedbackForm) {
    const u = new URL(l.feedbackForm);
    u.searchParams.set('about', t.label);                 // shown at the top of the form as it is
    if (e) { u.searchParams.set('id', e.id); u.searchParams.set('place', name); }
    u.searchParams.set('source', source);
    return u.href;
  }
  if (!l[t.repo]) return null;
  const u = new URL(`${l[t.repo].replace(/\/$/, '')}/issues/new`);
  u.searchParams.set('template', t.template);
  if (e) { u.searchParams.set('title', `${name || 'Place'}: `); u.searchParams.set('place', `${name} (${e.id})`); }
  return u.href;
}
