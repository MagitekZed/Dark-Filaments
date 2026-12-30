// The slowing (only a maybe): how long the dark takes under a finger, and how much longer T9 and T10 become.
//   node slow.js
'use strict';
const X = require('./play.js'); const { run, mean, tierDays, f, NEEDED, ALL } = X, row = (...x) => console.log(x.join(' | '));

// A. The dark hesitates. It needs `way` seconds by itself. Each second under the finger holds back a tenth of what can still
// be held back, `most` seconds in all. `least`: the pace it never falls under (null: as the design has it, without a limit).
function dark(way, most, least, from = 0, until = 1e9) { let done = 0, left = most, t = 0, back = 0; const dt = .01;
  while (done < way && t < 600) { let h = t >= from && t < until ? .1 * left : 0; if (least != null) h = Math.min(h, 1 - least); left -= h * dt; done += (1 - h) * dt; if (h > 1) back = Math.max(back, -done); t += dt; } return { t, back }; }
console.log('A. Seconds the dark takes with a finger resting from the first moment on');
for (const way of [12, 6]) for (const most of [0, 5, 10, 20, 30]) { const a = dark(way, most, null), b = dark(way, most, .15); row(`way ${way} s, at most ${most} s held`, 'as designed ' + f(a.t, 0) + (most > 10 ? ' (runs backward at first, by up to ' + f(a.back, 0) + ' s of its way)' : most === 10 ? ' (stands still at first)' : ''), 'never slower than 15 percent ' + f(b.t, 0), 'finger lifted after 3 s ' + f(dark(way, most, .15, 0, 3).t, 0)); }

// How long T9 and T10 are, in hours, for somebody who touches so much, with and without the slowing.
const WHO = [['25 minutes a day', { tap: 500 }], ['two hours a day', { tap: 2400, len: 2400 }], ['clicker nine hours every night', { tap: 900, night: 9 }], ['clicker day and night', { tap: 900, always: true }]];
const late = (R) => mean(R.filter((r) => r.ok).map((r) => { const d = tierDays(r); return (d[2] + d[3]) * 24; })), go = (o) => run('three', NEEDED + '+' + ALL, Object.assign({ max: 40 }, o), 5);
const compare = (w, slowed, plain) => { const A = go(slowed), Z = go(plain), no = A.filter((r) => !r.ok).length; row(w.padEnd(30), 'without the slowing ' + f(late(Z)) + ' h', no ? 'never ends for ' + f(100 * no / A.length, 0) + '%' : 'with it ' + f(late(A)) + ' h', no ? '' : 'longer by ' + f(late(A) - late(Z), 2) + ' h, ' + f(100 * (late(A) / late(Z) - 1)) + '%'); };
console.log('\nnobody touches: T9 and T10 ' + f(late(go({}))) + ' h');
console.log('\nA. Ten seconds at each named loss from T9 on: Centaurus, Fornax, Virgo, the four giants, the last thread. ' + 8 * 10 + ' seconds in all at most');
for (const [w, o] of WHO) compare(w, Object.assign({ hold: 10 }, o), o);
// B. The hidden clock runs more slowly while one touches. In the plan it waits for the purchases and never holds anything up, so
// slowing it changes only how fast the digits run, and nothing here. It makes the game longer only if the losses wait for the
// clock, too. Here it takes as long from one great moment to the next as the purchases do now (T9 12.6 hours, T10 3.9).
console.log('\na clock that needs 3.8 hours between two losses in T9 and 1.2 in T10, nobody touches: ' + f(late(go({ clock: { need: [3.8, 1.2], pace: 1 } }))) + ' h');
const need = [12.6, 3.9];
for (const [m, c] of [['half the pace, without a limit', { pace: .5 }], ['stands still, without a limit', { pace: 0 }], ['half the pace, less each time, two hours in all', { pace: .5, budget: 2 }]]) {
  console.log('\nB. Under a finger the clock runs at: ' + m); for (const [w, o] of WHO) compare(w, Object.assign({ clock: Object.assign({ need }, c) }, o), Object.assign({ clock: { need, pace: 1 } }, o)); }
const asleep = go({ tap: 900, night: 9, clock: { need, pace: .5 } }); console.log('\nnamed losses in a game that go at night, with only the clicker there: ' + f(mean(asleep.map((r) => r.V.reduce((x, v) => x + v.asleep, 0)))));
