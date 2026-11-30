// "Help make this map" (owner: ui): the kinds of help the map asks for, each a link to the
// feedback form (or a GitHub issue form), about the selected place when opened from its card.
// Also says the map is open source and links the repos.
import { h, ICON } from './dom.js';

export function createContribute({ topics, link, repos }) {
  const el = h('section', { class: 'contribute paper', role: 'dialog', 'aria-label': 'Help make this map', hidden: true });
  let place = null;

  function render() {
    el.replaceChildren(
      h('button', { class: 'icon-btn help-close', type: 'button', 'aria-label': 'Close', html: ICON.close, onclick: () => close() }),
      h('h2', { class: 'contrib-title' }, 'Help make this map'),
      h('p', { class: 'contrib-sub' }, place
        ? ['About ', h('b', {}, place.name || place.kindText || 'this place'), '. ', h('button', { class: 'linkish', type: 'button', onclick: () => { place = null; render(); } }, 'Something else?')]
        : 'Know the campus? Tell us what is missing or wrong, or add what you know.'),
      h('ul', { class: 'contrib-list' }, topics.map((t) => h('li', {},
        h('a', { class: 'contrib-row', href: link(place, t.key), target: '_blank', rel: 'noopener' },
          h('span', { class: 'contrib-label' }, t.label), h('span', { class: 'contrib-hint' }, t.hint), h('span', { class: 'near-go', html: ICON.out }))))),
      h('p', { class: 'contrib-foot' }, 'The map is open source: ',
        h('a', { href: repos.map, target: '_blank', rel: 'noopener' }, 'iisc-campus-map'), ' and ',
        h('a', { href: repos.app, target: '_blank', rel: 'noopener' }, 'iisc-campus-app'), ' on GitHub. ',
        h('a', { href: `${repos.map}/blob/main/CONTRIBUTING.md`, target: '_blank', rel: 'noopener' }, 'How to contribute'), '.'));
  }
  function open(e = null) { place = e; render(); el.hidden = false; document.body.classList.add('contributing'); }
  function close() { el.hidden = true; document.body.classList.remove('contributing'); }
  document.addEventListener('pointerdown', (ev) => { if (!el.hidden && !el.contains(ev.target) && !ev.target.closest('[data-contribute]')) close(); });
  return { el, open, close, get isOpen() { return !el.hidden; } };
}
