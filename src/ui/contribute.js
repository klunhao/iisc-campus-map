// "Help make this map" (owner: ui): the kinds of help the map asks for, each a link to the
// feedback form (or a GitHub issue form), about the selected place when opened from its card.
// Also says the map is open source and links its repos, when the campus pack names them
// (config.json links.repo, links.app).
import { h, ICON } from './dom.js';

const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
const repoName = (url) => url.replace(/\/$/, '').split('/').pop();
// "The map is open source: a and b on GitHub. How to contribute."
function foot(repos) {
  const urls = [repos.repo, repos.app].filter(Boolean);
  if (!urls.length) return null;
  const names = urls.flatMap((u, i) => (i ? [' and ', link(u, repoName(u))] : [link(u, repoName(u))]));
  const onGitHub = urls.every((u) => /^https:\/\/github\.com\//.test(u));
  return h('p', { class: 'contrib-foot' }, 'The map is open source: ', names, onGitHub ? ' on GitHub. ' : '. ',
    repos.repo && onGitHub ? [link(`${repos.repo.replace(/\/$/, '')}/blob/main/CONTRIBUTING.md`, 'How to contribute'), '.'] : null);
}

// pick(place, topic): when given, "Something's missing or wrong" first asks for a pin on the map
// (ui/pinpick.js) instead of going straight to the form.
export function createContribute({ topics, link: linkTo, repos, pick = null }) {
  const el = h('section', { class: 'contribute paper', role: 'dialog', 'aria-label': 'Help make this map', hidden: true });
  let place = null;

  function render() {
    el.replaceChildren(
      h('button', { class: 'icon-btn help-close', type: 'button', 'aria-label': 'Close', html: ICON.close, onclick: () => close() }),
      h('h2', { class: 'contrib-title' }, 'Help make this map'),
      h('p', { class: 'contrib-sub' }, place
        ? ['About ', h('b', {}, place.name || place.kindText || 'this place'), '. ', h('button', { class: 'linkish', type: 'button', onclick: () => { place = null; render(); } }, 'Not this place?')]
        : 'The map is built mostly from OpenStreetMap, so it is only as right as that data. Your corrections fix it. What would you like to add?'),
      h('ul', { class: 'contrib-list' }, topics.filter((t) => !(place && t.key === 'missing')).map((t) => h('li', {}, pick && t.pin && !place
        ? h('button', { class: 'contrib-row', type: 'button', onclick: () => { close(); pick(null, t.key); } },
          h('span', { class: 'contrib-label' }, t.label), h('span', { class: 'contrib-hint' }, `${t.hint}. First, mark it on the map`), h('span', { class: 'near-go', html: ICON.pin }))
        : [h('a', { class: 'contrib-row', href: linkTo(place, t.key), target: '_blank', rel: 'noopener' },
          h('span', { class: 'contrib-label' }, t.label), h('span', { class: 'contrib-hint' }, t.hint), h('span', { class: 'near-go', html: ICON.out })),
          // a place in the wrong spot: show where it really is first
          pick && place && t.key === 'wrong' ? h('button', { class: 'linkish contrib-spot', type: 'button', onclick: () => { const p = place; close(); pick(p, 'wrong'); } }, 'In the wrong spot? Show where it really is') : null]))),
      foot(repos));
  }
  function open(e = null) { place = e; render(); el.hidden = false; document.body.classList.add('contributing'); }
  function close() { el.hidden = true; document.body.classList.remove('contributing'); }
  document.addEventListener('pointerdown', (ev) => { if (!el.hidden && !el.contains(ev.target) && !ev.target.closest('[data-contribute]')) close(); });
  return { el, open, close, get isOpen() { return !el.hidden; } };
}
