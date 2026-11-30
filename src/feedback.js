// Contributing: the kinds of help the map asks for, and where each goes. The map's form takes
// the topic (its label) and the place in the link (hidden fields about, id, place, source); without a form,
// each topic falls back to a GitHub issue form, which needs a GitHub account.
export const FEEDBACK_FORM = 'https://tally.so/r/2jP9Og';  // Tally form "Help make the IISc campus map"
export const REPOS = {
  map: 'https://github.com/klunhao/iisc-campus-map',
  app: 'https://github.com/klunhao/iisc-campus-app',
};
export const TOPICS = [
  { key: 'place', label: "Something's missing or wrong", hint: 'Its name, where it is, what it is', repo: 'map', template: 'place.yml' },
  { key: 'story', label: 'Details or history', hint: 'What happens there, timings, its story', repo: 'map', template: 'story.yml' },
  { key: 'photo', label: 'A photo', hint: 'Your own, or one already on Wikimedia Commons', repo: 'map', template: 'photo.yml' },
  { key: 'floors', label: "What's on each floor", hint: 'Rooms, labs and offices of a building, for the indoor maps', repo: 'app', template: 'floors.yml' },
  { key: 'idea', label: 'An idea or a bug', hint: 'Something to add, or something that broke', repo: 'map', template: 'idea.yml' },
];

// e: the place it is about, or null; topic: a TOPICS key
export function feedbackLink(form, e, topic = 'idea', source = 'map') {
  const t = TOPICS.find((x) => x.key === topic) || TOPICS.at(-1);
  const name = e ? e.name || e.kindText || '' : '';
  if (form) {
    const u = new URL(form);
    u.searchParams.set('about', t.label);                 // shown at the top of the form as it is
    if (e) { u.searchParams.set('id', e.id); u.searchParams.set('place', name); }
    u.searchParams.set('source', source);
    return u.href;
  }
  const u = new URL(`${REPOS[t.repo]}/issues/new`);
  u.searchParams.set('template', t.template);
  if (e) { u.searchParams.set('title', `${name || 'Place'}: `); u.searchParams.set('place', `${name} (${e.id})`); }
  return u.href;
}
