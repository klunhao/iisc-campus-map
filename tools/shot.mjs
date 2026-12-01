// Headless screenshot + console-error check for any page in this repo.
//
//   node tools/shot.mjs <page-path-with-query> [out.png] [--w=1400] [--h=900] [--wait=8000] [--mobile] [--eval="js"] [--now] [--transparent]
//   (3D at 3 pm at the campus unless the query has time=HH:MM; --now: the real time)
//   e.g. node tools/shot.mjs "index.html?view=3d" .shots/3d.png
//
// Starts its own static server on a free port and its own headless Chrome for
// Testing (SwiftShader WebGL, so slow but real), so several agents can run it
// at once. Prints console logs, errors and page exceptions; exits 1 if any page
// exception or console.error happened. The page should set
// window.__ready = true when it has finished its first full draw; otherwise we
// wait --wait ms. --eval runs JS in the page after ready, before the shot.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from './serve.mjs';

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
const pos = args.filter(a => !a.startsWith('--'));
if (!pos[0]) { console.error('usage: node tools/shot.mjs <page?query> [out.png]'); process.exit(2); }
// the 3D view shows the time of day at the campus: shots are taken at 3 pm (the look the map was
// tuned at) unless the query asks for a time (time=HH:MM), so two runs compare
const page0 = pos[0].replace(/^\//, '');
const page = /[?&]time=/.test(page0) || flags.now ? page0 : page0 + (page0.includes('?') ? '&' : '?') + 'time=15:00';
const out = pos[1] || `.shots/${page.replace(/[^a-z0-9]+/gi, '_').slice(0, 60)}.png`;
const W = Number(flags.w || (flags.mobile ? 390 : 1400));
const H = Number(flags.h || (flags.mobile ? 844 : 900));
const WAIT = Number(flags.wait || 8000);

// Chrome for Testing from Playwright's cache (npx playwright install chromium); CHROME=/path/to/chrome overrides it
const CHROME = process.env.CHROME || path.join(os.homedir(), 'Library/Caches/ms-playwright/chromium-1248/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const server = await startServer(0);
const url = `http://127.0.0.1:${server.address().port}/${page}`;
const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'cm-shot-'));
const chrome = spawn(CHROME, [
  '--headless=new', `--user-data-dir=${udd}`, '--remote-debugging-port=0',
  '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', `--window-size=${W},${H}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore'] });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} server.close(); setTimeout(() => { try { fs.rmSync(udd, { recursive: true, force: true, maxRetries: 5 }); } catch {} }, 300); };
const hardTimer = setTimeout(() => { console.error('shot.mjs: hard timeout'); cleanup(); process.exit(3); }, WAIT + 60000);

let port;
for (let i = 0; i < 150 && !port; i++) {
  await new Promise(r => setTimeout(r, 100));
  try { port = fs.readFileSync(path.join(udd, 'DevToolsActivePort'), 'utf8').split('\n')[0]; } catch {}
}
const ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
if (!/Headless/i.test(ver['User-Agent'] || '')) { console.error('not a headless chrome, refusing'); cleanup(); process.exit(2); }
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const tgt = targets.find(t => t.type === 'page');
const ws = new WebSocket(tgt.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pending = new Map(); const problems = []; const logs = [];
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
  if (m.method === 'Runtime.exceptionThrown') { const d = m.params.exceptionDetails; problems.push(`EXCEPTION ${d.exception?.description || d.text} @ ${d.url || ''}:${d.lineNumber}`); }
  if (m.method === 'Runtime.consoleAPICalled') {
    const text = m.params.args.map(a => a.value ?? a.description ?? '').join(' ');
    if (m.params.type === 'error') problems.push(`console.error ${text}`);
    else logs.push(`${m.params.type} ${text}`);
  }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error' && !/favicon\.ico/.test(m.params.entry.url || '')) problems.push(`log.error ${m.params.entry.text} ${m.params.entry.url || ''}`);
});
const send = (method, params = {}) => new Promise(r => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: flags.mobile ? 2 : 1, mobile: !!flags.mobile });
if (flags.mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
if (flags.transparent) await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });   // e.g. app icons
if (flags.cpu) await send('Emulation.setCPUThrottlingRate', { rate: Number(flags.cpu) }); // e.g. --cpu=4 ≈ budget phone
await send('Page.navigate', { url });
const t0 = Date.now(); let ready = false;
while (Date.now() - t0 < WAIT) {
  await new Promise(r => setTimeout(r, 300));
  const r = await send('Runtime.evaluate', { expression: 'window.__ready === true', returnByValue: true });
  if (r.result?.result?.value === true) { ready = true; await new Promise(r => setTimeout(r, 500)); break; }
}
if (flags.eval) {
  const r = await send('Runtime.evaluate', { expression: String(flags.eval), returnByValue: true, awaitPromise: true });
  console.log('eval:', JSON.stringify(r.result?.result?.value ?? r.result));
  await new Promise(r => setTimeout(r, 1000));
}
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log(`screenshot: ${out} (${W}x${H}) ${ready ? 'ready' : 'NOT ready (window.__ready never set)'} after ${Date.now() - t0} ms`);
for (const l of logs.slice(0, 40)) console.log('  ' + l);
for (const p of problems) console.log('  PROBLEM ' + p);
clearTimeout(hardTimer); ws.close(); cleanup();
setTimeout(() => process.exit(problems.length ? 1 : 0), 400);
