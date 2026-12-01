// Time of day (owner: world, shared with the UI): where the sun is over the campus at a moment,
// what the sky and light look like then, and the campus's own clock.
//
//   sunAt(date, lat, lon) -> { alt, az }      radians; az from north, clockwise (east = +pi/2)
//   lookAt(alt, palette) -> { sky, light, night, lit, glow }
//        sky:   colours for the painted sky (top, mid, horizon, sun, cloud, cloudShade, cloudWarm)
//        light: { sun, sunI, skyFill, groundFill, hemiI, shadow }  the directional and fill lights
//        night  0 by day .. 1 at full night (stars, moonlight)
//        lit    share of lit windows (0 by day)
//        glow   street lamps' glow (0 by day .. 1 after dusk)
//   campusClock({ timezone, lon }) -> { offsetMin(date), wallMinutes(date), dateAt(minutes, date), label(date) }
//        the campus's wall clock: the pack's IANA time zone (config.json `timezone`), else one
//        guessed from the longitude
//
// The look is painted, not physical: four keys (night, blue hour, golden hour, day) blended by
// the sun's height, so the map stays readable at any hour.
const RAD = Math.PI / 180;

export function sunAt(date, lat, lon) {
  const d = date.getTime() / 86400000 - 10957.5;                  // days since J2000.0
  const g = (357.529 + 0.98560028 * d) * RAD;                     // mean anomaly
  const q = 280.459 + 0.98564736 * d;                             // mean longitude (deg)
  const L = (q + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g)) * RAD;
  const e = (23.439 - 0.00000036 * d) * RAD;                      // obliquity
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = ((18.697374558 + 24.06570982441908 * d) % 24 + 24) % 24;
  const H = (gmst * 15 + lon) * RAD - ra;                         // hour angle
  const la = lat * RAD;
  const alt = Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(dec) * Math.cos(la)) + Math.PI;
  return { alt, az };
}

// ---------------------------------------------------------------- the look
const KEYS = {
  night: {
    sky: { top: '#03060f', mid: '#0a1026', horizon: '#18203c', sun: '#cfd8ff', cloud: '#1c2442', cloudShade: '#0c1024', cloudWarm: '#2a2a44' },
    light: { sun: '#9fb2ff', sunI: 0.42, skyFill: '#3a4a8c', groundFill: '#141828', hemiI: 0.62, shadow: 0.5 },
  },
  blue: {
    sky: { top: '#1a2758', mid: '#4d5291', horizon: '#d98a7e', sun: '#ffb38c', cloud: '#7d74a3', cloudShade: '#3b3966', cloudWarm: '#d3827f' },
    light: { sun: '#ff9f7a', sunI: 0.45, skyFill: '#6670b0', groundFill: '#454160', hemiI: 0.95, shadow: 0.45 },
  },
  golden: {
    sky: { top: '#7db2da', mid: '#f1caa3', horizon: '#ffbd88', sun: '#ffdba3', cloud: '#ffe4c6', cloudShade: '#c99da8', cloudWarm: '#ffb38c' },
    light: { sun: '#ffc68c', sunI: 1.7, skyFill: '#e9d6d2', groundFill: '#ecc99f', hemiI: 1.32, shadow: 0.55 },
  },
};

const hex = (s) => { const n = parseInt(String(s).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const toHex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function mixKey(a, b, t) {
  const out = { sky: {}, light: {} };
  for (const k in a.sky) out.sky[k] = mixHex(a.sky[k], b.sky[k], t);
  for (const k in a.light) out.light[k] = typeof a.light[k] === 'number' ? a.light[k] + (b.light[k] - a.light[k]) * t : mixHex(a.light[k], b.light[k], t);
  return out;
}

export function lookAt(alt, palette) {
  const deg = alt / RAD;
  const day = {
    sky: { top: palette.sky.top, mid: palette.sky.mid, horizon: palette.sky.horizon, sun: palette.sky.sun, cloud: palette.sky.cloud, cloudShade: palette.sky.cloudShade, cloudWarm: palette.sky.cloudWarm },
    light: { sun: palette.lookRefiner?.light?.sun || palette.light.sun, sunI: 2.0, skyFill: palette.lookRefiner?.light?.skyFill || palette.light.skyFill,
      groundFill: palette.lookRefiner?.light?.groundFill || palette.light.groundFill, hemiI: 1.46, shadow: 0.62 },
  };
  let k;
  if (deg <= -10) k = mixKey(KEYS.night, KEYS.night, 0);
  else if (deg <= -3) k = mixKey(KEYS.night, KEYS.blue, ss(-10, -3, deg));
  else if (deg <= 4) k = mixKey(KEYS.blue, KEYS.golden, ss(-3, 4, deg));
  else k = mixKey(KEYS.golden, day, ss(4, 16, deg));
  return {
    ...k,
    night: 1 - ss(-9, -2, deg),
    lit: 0.5 * (1 - ss(-4, 4, deg)) + 0.25 * (1 - ss(-12, -4, deg)),      // more come on as it gets dark
    glow: 1 - ss(-3, 3, deg),
  };
}

// ---------------------------------------------------------------- the campus clock
export function campusClock({ timezone = null, lon = 0 } = {}) {
  let tz = null;
  try { if (timezone) { new Intl.DateTimeFormat('en', { timeZone: timezone }); tz = timezone; } } catch { tz = null; }
  const guess = Math.round((lon / 15) * 2) * 30;                // minutes, to the half hour
  function offsetMin(date) {
    if (!tz) return guess;
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
      .formatToParts(date).map((x) => [x.type, x.value]));
    const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute);
    return Math.round((asUtc - Math.floor(date.getTime() / 60000) * 60000) / 60000);
  }
  const wallMinutes = (date) => ((Math.floor(date.getTime() / 60000) + offsetMin(date)) % 1440 + 1440) % 1440;
  // the moment today (at the campus) when its clock shows `minutes`
  function dateAt(minutes, date = new Date()) {
    const off = offsetMin(date);
    const localDay = Math.floor((date.getTime() / 60000 + off) / 1440);
    return new Date((localDay * 1440 + minutes - off) * 60000);
  }
  const label = (minutes) => { const h = Math.floor(minutes / 60), m = minutes % 60; return `${(h + 11) % 12 + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  // true when the viewer's own clock is the campus's (then "now" needs no "at the campus")
  const sameAsViewer = (date = new Date()) => offsetMin(date) === -date.getTimezoneOffset();
  return { offsetMin, wallMinutes, dateAt, label, sameAsViewer };
}
