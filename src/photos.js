// Photos for the info card (the pack's photos file, config.json `photos`): openly licensed pictures of
// a place, keyed by its id. Fetched once, the first time a card asks; nothing loads before that. Image
// paths in the file are relative to it. A department in a shared building shows its building's photos.
// url null: this campus has no photos yet.
export function createPhotos(url) {
  let listP = null;
  const load = () => (listP ||= !url ? Promise.resolve({}) : fetch(url)
    .then((r) => (r.ok ? r.json() : {}))
    .catch((err) => { console.error('the photos file did not load:', err); return {}; }));
  return {
    async of(e) {
      if (!e) return [];
      const all = await load();
      const list = all[e.id] || (e.type === 'poi' && e.kind === 'tenant' && all[e.buildingId]) || [];
      return list.map((p) => ({ ...p, src: new URL(p.src, url).href, licenseUrl: licenseUrl(p.license) }));
    },
  };
}

const CC = { 'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/' };
export function licenseUrl(name) {
  if (CC[name]) return CC[name];
  const m = /^CC (BY(?:-SA)?) (\d\.\d)$/.exec(name || '');
  return m ? `https://creativecommons.org/licenses/${m[1].toLowerCase()}/${m[2]}/` : null;
}
