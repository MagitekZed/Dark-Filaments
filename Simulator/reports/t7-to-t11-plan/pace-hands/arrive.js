// The players at the moment T6 is full: T1 to T6 played from the very beginning with the real prices of the
// prototype and the simulator of Simulator/reports/t6-plan. Writes players.json, which all the others read.
// Only needed again when a number of T1 to T6 has changed.
//
//   node Simulator/reports/t7-to-t11-plan/pace-hands/arrive.js [runs of each kind, 40]
'use strict';
const fs = require('fs'), path = require('path'), S6 = path.join(__dirname, '../../t6-plan/simulator/');
const L = require(S6 + 'lib.js'), F = require(S6 + 'full.js'), B = require(S6 + 'players.js');
const { SCHEDULES } = require('./play.js');
const D = 86400, H = 3600, N = +(process.argv[2] || 40);
const BUYERS = { 'needed': () => L.calibrated('thr-hoarder'), 'needed, quick': () => L.calibrated('thr-rusher'),
  'all': () => L.calibrated('comp-hoarder'), 'all, quick': () => L.calibrated('comp-rusher'), 'free, any card': (i) => L.free('', B.random(i)) };

// The first visit is an hour long, then come the hours of the schedule.
function visits(kind, i) {
  const k = SCHEDULES[kind], r = L.sweep.makeRunRng(77, i); let first = true;
  const start = ({ one: 20, weekend: 10 }[kind] || [10, 17, 20][i % 3]) * H + (r() - .5) * 2 * H;
  return { start, next(c) { if (first) { first = false; return { wait: 0, len: 3600, cpm: 60 }; }
    for (let d = Math.floor(c / D); ; d++) for (const h of k.hours(d)) { const b = d * D + h * H; if (b > c + 2 * H) return { wait: Math.max(0, b - c + (r() - .5) * 2 * H), len: k.len, cpm: 60 }; } } };
}
const v = F.setup('tri2', {}), w = L.world(v.up), out = {};
for (const kind of ['three', 'one', 'weekend']) for (const b in BUYERS) {
  const list = out[kind + '/' + b] = [];
  for (let i = 0; i < (kind === 'three' ? N : Math.ceil(N / 2)); i++) {
    const s = L.fresh(); for (const u of v.up) if (!(u.name in s.levels)) s.levels[u.name] = 0;
    const sc = visits(kind, i), a = L.play({ s, cal: sc.start }, BUYERS[b](i), sc, w, 5, { maxDays: 150, stopAtEntry: 6 }); if (!a.ok) continue;
    const cal = a.cal; L.tierUp(a.s, w);
    const r = L.play({ s: a.s, cal, rest: 300, cpm: 60 }, BUYERS[b](i), sc, F.own(v, w, { s: a.s }), 6, { maxDays: 150 }); if (!r.ok) continue;
    const x = r.rate, extras = v.up.filter((u) => u.completionist && (r.s.levels[u.name] || 0) > 0).length;
    // mass in hand, mass per second, what a tap is worth in seconds, extras owned, day of the start and of the top
    list.push([+r.s.mass.toPrecision(3), +(x.mps + x.aps * x.mpc).toPrecision(3), +x.f.toFixed(2), extras, +(sc.start / D).toFixed(3), +(r.cal / D).toFixed(3)]);
  }
}
fs.writeFileSync(path.join(__dirname, 'players.json'), '{\n' + Object.keys(out).map((k) => JSON.stringify(k) + ':' + JSON.stringify(out[k])).join(',\n') + '\n}\n');
for (const k in out) console.log(k.padEnd(24), out[k].length, 'extras', out[k].map((x) => x[3]).sort((a, b) => a - b)[out[k].length >> 1], 'income', L.pct(out[k].map((x) => x[1]), .5).toExponential(1));
