// A small seeded random number generator (owner: nature). Its own module, with no three.js, so
// that the pure placement code (place.js) can be imported by the 2D map and by a worker without
// pulling in three.js.
export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
