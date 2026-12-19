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
