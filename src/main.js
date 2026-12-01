// Which campus: ?pack=<id> opens campuses/<id>/ (ids only: no other paths or sites), else the
// campus this copy of the map is published for.
const DEFAULT_PACK = 'iisc';
const id = new URLSearchParams(location.search).get('pack');
const pack = `campuses/${/^[a-z0-9-]+$/.test(id || '') ? id : DEFAULT_PACK}/`;
// the campus data is the big download: ask for it now, while the map's code is still coming in
// (the shell's fetch picks this up)
const pre = document.createElement('link');
pre.rel = 'preload'; pre.as = 'fetch'; pre.crossOrigin = 'anonymous'; pre.href = `${pack}campus.json`;
document.head.append(pre);
// Chrome's install offer can come before the map has loaded: keep it for the map's own Install
// button (ui.js) instead of Chrome's small bar
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); window.__installPrompt = ev; dispatchEvent(new Event('campus-install')); });
const { startCampusMap } = await import('./shell.js');
// dev only (dev/ is not published): ?changes=1 marks what changed in the data since the last commit
const plugins = [];
if (new URLSearchParams(location.search).has('changes')) try { plugins.push((await import('../dev/changes.js')).changesPlugin()); } catch { /* published copy: no dev tools */ }
startCampusMap({ pack, plugins });
// installable and offline (sw.js): on the published site and on this machine, not in other folders
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  const keep = () => navigator.serviceWorker.ready.then((reg) => reg.active?.postMessage({
    keep: performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin) && !u.includes('/dev/')) }));
  const go = () => navigator.serviceWorker.register('sw.js').then(() => setTimeout(keep, 4000)).catch(() => {});
  if (document.readyState === 'complete') go(); else addEventListener('load', go);

  // a new version published while the app stays open (an installed app can live for days): check
  // version.json (written by tools/site.sh) when it comes back to the screen, and offer a reload
  const version = () => fetch('version.json', { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => j?.v || null).catch(() => null);
  let booted = null, offered = false, last = 0;
  if (location.protocol === 'https:') version().then((v) => { booted = v; });   // only the published site has version.json
  const check = async () => {
    if (!booted || offered || document.hidden || Date.now() - last < 60000) return;
    last = Date.now();
    const v = await version();
    if (!v || v === booted) return;
    offered = true;
    const bar = document.createElement('div');
    bar.className = 'install-bar update-bar paper'; bar.setAttribute('role', 'status');
    const text = document.createElement('span'); text.textContent = 'The map has been updated.';
    const go = document.createElement('button'); go.className = 'btn primary'; go.type = 'button'; go.textContent = 'Reload';
    go.onclick = () => location.reload();
    bar.append(text, go);
    (document.getElementById('ui') || document.body).append(bar);
  };
  document.addEventListener('visibilitychange', check);
  setInterval(check, 30 * 60000);
}
