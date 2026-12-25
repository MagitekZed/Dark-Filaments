// When a player looks in, and for how long.
//   clock     three visits a day of 15 minutes, at about 8, 14 and 21 o'clock, each up to an hour and a half off
//   three     three a day at random hours        two   two a day at random hours
//   moderate, casual   as the prototype's own timing profiles have them
'use strict';
const L = require('./lib.js');
function profile(name, i, skip) {
  const timing = L.profiles.TIMING_PROFILES['realistic-' + name]; const rng = L.sweep.makeRunRng(1, i); for (let k = 0; k < skip; k++) rng();
  return { next(cal) {
    const ph = L.profiles.activePhaseForDay(timing, cal / L.D);
    if (ph.checkInsPerDay <= 0) return { wait: (ph.toDay - cal / L.D) * L.D, len: 0 };
    const gap = L.sweep.sampleIdleGapSec(ph, rng); const p2 = L.profiles.activePhaseForDay(timing, (cal + gap) / L.D) || ph;
    return { wait: gap, len: p2.sessionMinutes * 60, cpm: p2.cpm, oneShotUntil: p2.oneShot ? p2.toDay * L.D : null };
  } };
}
module.exports = function visits(kind, i, e) {
  if (kind === 'moderate' || kind === 'casual') return profile(kind, i, e.calls);
  const rng = L.sweep.makeRunRng(77, i);
  if (kind === 'three' || kind === 'two') { const mean = (kind === 'three' ? 8 : 12) * L.H - 900; return { next: () => ({ wait: Math.min(-Math.log(1 - rng()) * mean, 2.5 * L.D), len: 900, cpm: 60 }) }; }
  if (kind !== 'clock') throw Error('no such visits: ' + kind);
  return { next(c) { const day = Math.floor(c / L.D); for (let d = day; ; d++) for (const h of [8, 14, 21]) { const base = d * L.D + h * L.H; if (base > c + 2 * L.H) return { wait: base - c + (rng() - .5) * 3 * L.H, len: 900, cpm: 60 }; } } };
};
