// The campus this map opens on (campuses/<id>/); ?pack=<id> opens another pack in this repo.
export const pack = 'iisc';

// Visits, counted by GoatCounter (no cookies; it keeps no IP address or anything that names a
// visitor) and shown after the attribution line as "· 1,234 visits". Only the published site
// counts: not localhost, not dev mode (?changes). Every view counts as the one page, whatever
// its ?cam= or ?view=. GoatCounter's settings must allow "visitor counts on your website".
const GOATCOUNTER = 'iisc-campus';   // the code name from goatcounter.com: https://<code>.goatcounter.com
if (GOATCOUNTER && typeof location !== 'undefined' && location.hostname.endsWith('.github.io')
    && !new URLSearchParams(location.search).has('changes')) {
  const base = `https://${GOATCOUNTER}.goatcounter.com`, page = location.pathname;
  window.goatcounter = { path: () => page };
  const s = document.createElement('script');
  s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = `${base}/count`;
  document.head.append(s);
  // the attribution line is built after this module loads: wait for it, then add the count
  fetch(`${base}/counter/${encodeURIComponent(page)}.json`).then((r) => r.ok ? r.json() : null).then((d) => {
    if (!d?.count) return;
    const put = (tries) => {
      const el = document.querySelector('.attribution');
      if (!el) { if (tries) setTimeout(put, 500, tries - 1); return; }
      const n = document.createElement('span');
      n.className = 'visits'; n.textContent = ` · ${d.count} visits`;
      el.append(n);
    };
    put(20);
  }).catch(() => {});
}

// Two looks: the map as it is now, and the painted one it had before ("Ghibli": the earlier site,
// frozen, at ghibli/; tools/ghibli.mjs). The help's settings switch between them, keeping the view,
// the place and the time in the address. Only where both are published, not on a dev server.
if (typeof document !== 'undefined' && location.hostname.endsWith('.github.io')) {
  const old = /\/ghibli\/(index\.html)?$/.test(location.pathname);
  const root = new URL(old ? '../' : './', location.href);
  const go = (ghibli) => {
    if (ghibli === old) return;
    const to = new URL(ghibli ? 'ghibli/' : './', root);
    to.search = location.search; to.searchParams.delete('rel'); to.hash = location.hash;
    window.top.location.assign(to.href);               // (the comparison map is in a frame)
  };
  const add = (prefs) => {
    const label = document.createElement('span'), segs = document.createElement('div');
    label.className = 'detail-label'; label.id = 'look-label'; label.textContent = 'Look';
    segs.className = 'segs'; segs.setAttribute('role', 'group'); segs.setAttribute('aria-labelledby', 'look-label');
    for (const [name, ghibli] of [['Signboard', false], ['Ghibli', true]]) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'seg'; b.textContent = name;
      b.setAttribute('aria-pressed', String(ghibli === old));
      b.onclick = () => go(ghibli);
      segs.append(b);
    }
    if (!old) { prefs.prepend(label, segs); return; }
    const row = document.createElement('div');         // (the old panel wraps: keep the two on one line)
    row.style.cssText = 'display:flex;flex:1 0 100%;align-items:center;justify-content:space-between';
    row.append(label, segs); prefs.append(row);
  };
  const both = old ? Promise.resolve(true) : fetch(new URL('ghibli/version.json', root)).then((r) => r.ok, () => false);
  both.then((ok) => {
    if (!ok) return;
    const find = () => { const p = document.querySelector('.help .prefs'); if (p) add(p); return !!p; };
    if (find()) return;
    const seen = new MutationObserver(() => { if (find()) seen.disconnect(); });
    seen.observe(document.documentElement, { childList: true, subtree: true });
  });
}
