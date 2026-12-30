// The tables of pace-hands.md §1 to §3 and §6, one word for each:  node run.js length | levels | visit | order | odd | hand | clicker
'use strict';
const X = require('./play.js'); const { run, mean, pct, days, tierDays, f, e, C, NEEDED, ALL, FREE, D } = X, what = process.argv[2] || 'length';
const ok = (R) => R.filter((r) => r.ok), T = [7, 8, 9, 10], real = (R) => R.flatMap((r) => r.V.slice(1).filter((v) => !v.end)), stuck = (R) => R.filter((r) => !r.ok).length;
const avg = (R) => mean(ok(R).map(days)), row = (...x) => console.log(x.join(' | '));
const shape = (R) => T.map((n) => { const v = real(ok(R)).filter((v) => v.tier === n); return f(mean(v.map((x) => x.buys))) + ' (' + pct(v.map((x) => x.buys), .1) + '-' + pct(v.map((x) => x.buys), .9) + ')'; });
const WAYS = [['needed', NEEDED], ['all', ALL], ['any card, some extras', FREE]];

if (what === 'length') { // days, visits, purchases a visit, by tier
  for (const kind of ['three', 'two', 'one', 'weekend']) for (const [name, who] of WAYS) { const R = run(kind, who, {}, 4), o = ok(R);
    row(kind, name, 'days ' + T.map((_, t) => f(mean(o.map((r) => tierDays(r)[t])))).join(' '), '= ' + f(avg(R)) + ' (' + f(pct(o.map(days), .1)) + '-' + f(pct(o.map(days), .9)) + ')', 'with the way up ' + f(mean(o.map((r) => (r.cal - r.a.begin) / D))), 'visits ' + f(mean(o.map((r) => r.V.length)), 0),
      'purchases a visit ' + shape(R).join(', '), 'most ' + pct(real(o).map((v) => v.buys), .99) + '/' + Math.max(...real(o).map((v) => v.buys)), 'visits with none ' + f(100 * mean(real(o).map((v) => v.buys ? 0 : 1)), 0) + '%, with one or two ' + f(100 * mean(real(o).map((v) => v.buys > 0 && v.buys < 3 ? 1 : 0)), 0) + '%', 'highest mass ' + T.map((_, t) => e(pct(o.map((r) => r.peak[t]), .5))).join(' '), 'stuck ' + stuck(R)); }
  const NAMES = ['the bow', 'Shapley', 'Coma', 'Perseus', 'Centaurus', 'Fornax', 'Virgo', 'Messier 83', 'Centaurus A', 'IC 342', 'Messier 81', 'the last thread'];
  for (const [name, who] of WAYS.slice(0, 2)) for (const kind of ['three', 'one']) { const R = ok(run(kind, who, {}, 4)); row('named losses, ' + kind + ', ' + name, 'days after the top, in brackets visits since the one before: ' + NAMES.map((n, i) => n + ' ' + f(mean(R.map((r) => (r.lost[i][0] - r.start) / D))) + ' (' + f(mean(R.map((r) => r.lost[i][1] - (i ? r.lost[i - 1][1] : 0)))) + ')').join(', ')); }
  for (const n of T) { const v = ok(run('three', NEEDED + '+' + ALL, {}, 4)).flatMap((r) => r.V.slice(1).filter((v) => !v.end && v.tier === n && v.w > 9 * 3600)).map((v) => v.buys); row('T' + n + ', the visit after a night', 'purchases ' + pct(v, .5), 'nine in ten at most ' + pct(v, .9), 'most ' + Math.max(...v)); }
  const R = ok(run('three', NEEDED + '+' + ALL, {}, 4)); row('named losses in a visit, at most ' + Math.max(...R.flatMap((r) => r.V.map((v) => v.named))), 'visits with 0/1/2/3 ' + [0, 1, 2, 3].map((n) => f(100 * mean(R.flatMap((r) => r.V).map((v) => v.named === n ? 1 : 0)), 0) + '%').join(' '));
}
if (what === 'levels') { // the same prices and gains in all, cut into fewer or more levels
  const cut = (L) => C.views(C.TIERS.map((t, i) => Object.assign({}, t, { cards: t.cards.map((c, j) => { const q = c.m / L[i][j]; return Object.assign({}, c, { m: L[i][j], p: c.p * q, g: Math.pow(c.g, q), add: c.add * q }); }) })));
  for (const L of [[[2, 2, 5, 1], [2, 1, 1, 1, 1, 1, 2], [2, 2, 3], [2, 1, 2]], C.TIERS.map((t) => t.cards.map((c) => c.m)), [[8, 8, 25, 1], [10, 8, 4, 5, 5, 3, 8], [8, 6, 10], [4, 1, 5]], [[8, 8, 33, 1], [10, 8, 5, 6, 6, 3, 7], [8, 7, 10], [4, 1, 5]]])
    for (const [kind, name, who] of [['three', 'needed', NEEDED], ['three', 'all', ALL], ['one', 'needed', NEEDED], ['one', 'all', ALL]]) { const R = run(kind, who, { tiers: cut(L) }, 3), v = real(ok(R)).map((v) => v.buys);
      row(L.map((l) => l.reduce((a, b) => a + b)).join('+') + ' = ' + L.flat().reduce((a, b) => a + b), kind, name, 'days ' + f(avg(R)), 'a visit ' + shape(R).join(', '), 'most in 99 of 100 visits ' + pct(v, .99), 'most ' + Math.max(...v), 'fewer than three ' + f(100 * mean(v.map((x) => x < 3 ? 1 : 0)), 0) + '%'); }
}
if (what === 'visit') { // when in a visit one buys: with idle hands, with taps and groups, and if a card rests after each level
  for (const [name, o] of [['idle', {}], ['taps and groups', { tap: 900, groups: true }], ['a card rests 20 s', { rest: 20 }], ['a card rests 40 s', { rest: 40 }], ['a card rests 60 s', { rest: 60 }]]) { const R = ok(run('three', NEEDED + '+' + ALL, o, 4)), v = real(R);
    for (const n of T) { const w = v.filter((x) => x.tier === n); row(name, 'T' + n, 'first three minutes ' + f(mean(w.map((x) => x.soon))), 'after ' + f(mean(w.map((x) => x.buys - x.soon))), 'last purchase at minute ' + f(pct(w.filter((x) => x.buys).map((x) => x.times.at(-1) / 60), .5)) + ' (' + f(pct(w.filter((x) => x.buys).map((x) => x.times.at(-1) / 60), .9)) + ')', 'groups ' + f(mean(w.map((x) => x.groups)))); }
    row(name, 'days ' + f(mean(R.map(days)), 2)); }
  for (const rest of [0, 20, 40]) for (const len of [180, 300]) row('visits of ' + len / 60 + ' min, a card rests ' + rest + ' s', 'days ' + f(avg(run('three', NEEDED, { rest, len }, 4)), 2));
}
if (what === 'order') // free spenders: every order of buying, with the players who bought at will before, and with the two others
  for (const b in X.BUYERS) row(b, WAYS.map(([name, who]) => { const R = run('three', who, { buyer: b }, 3); return name + ' ' + f(avg(R), 2) + ' (' + f(pct(ok(R).map(days), 0)) + '-' + f(pct(ok(R).map(days), 1)) + '), most in a visit ' + Math.max(...real(R).map((v) => v.buys)) + ', stuck ' + stuck(R); }).join(' | '));
if (what === 'odd') {
  const say = (name, R) => row(name, 'days ' + T.map((_, t) => f(mean(ok(R).map((r) => tierDays(r)[t])))).join(' ') + ' = ' + f(avg(R)), 'most in a visit ' + Math.max(...real(R).map((v) => v.buys)), 'losses in a visit at most ' + Math.max(...R.flatMap((r) => r.V.map((v) => v.named))), 'stuck ' + stuck(R));
  for (const [name, who] of WAYS.slice(0, 2)) {
    say('3 minutes once a day, ' + name, run('one', who, { len: 180 })); say('5 minutes three times, ' + name, run('three', who, { len: 300 })); say('two hours three times, ' + name, run('three', who, { len: 7200 }));
    say('a third of the income, nothing in hand, ' + name, run('three', who, {}, 3, (a) => Object.assign({}, a, { inc: a.inc * .3, mass: 0 }))); say('waited ten days at the top, ' + name, run('three', who, {}, 3, (a) => Object.assign({}, a, { mass: a.mass + a.inc * 10 * D })));
    for (const n of T) { const R = run('three', who, { away: { tier: n, days: 5 } }), v = R.map((r) => r.V[r.mark.back]).filter(Boolean); row('five days away in T' + n + ', ' + name, 'purchases on return ' + pct(v.map((x) => x.buys), .5) + ' (most ' + Math.max(...v.map((x) => x.buys)) + ')', 'named losses ' + Math.max(...v.map((x) => x.named)), 'tier-ups ' + Math.max(...v.map((x) => x.up)), 'stuck ' + stuck(R)); } }
}
// ---- what the hand is worth: percent of the time saved against the same player on the same visits with idle hands
const save = (who, o, base, n = 20) => { const A = run('three', who, Object.assign({}, base, o), n), B = run('three', who, base, n), g = (R, F) => mean(R.map(F)); const p = (F) => 100 * (1 - g(A, F) / g(B, F)); return [0, 1, 2, 3].map((t) => p((r) => tierDays(r)[t])).concat(p((r) => tierDays(r)[0] + tierDays(r)[1]), p(days)); };
const both = (o, base, n) => { const a = save(NEEDED, o, base, n), b = save(ALL, o, base, n); return a.map((x, i) => (x + b[i]) / 2); };
if (what === 'hand') {
  const show = (name, p) => row(name.padEnd(46), 'T7 ' + f(p[0]), 'T8 ' + f(p[1]), 'T7 and T8 ' + f(p[4]), 'T9 ' + f(p[2]), 'T10 ' + f(p[3]), 'all ' + f(p[5]));
  const LITTLE = [{ tap: 500 }, { len: 900 }], MUCH = [{ tap: 2400 }, { len: 2400 }];
  for (const [n, [o, base]] of [['25 min', LITTLE], ['2 h', MUCH]]) {
    show(n + ', taps alone', both(o, base)); for (const [every, minutes] of [[90, 1], [90, 2], [150, 1], [150, 2], [240, 1], [240, 2]]) show(n + `, and a group every ${every} s, ${minutes} min`, both(Object.assign({ groups: true, group: { every, minutes } }, o), base));
    show(n + ', as drafted (T7 150 s, T8 180 s, 1 min)', both(Object.assign({ groups: true }, o), base)); show(n + ', a tap worth three quarters, as drafted', both(Object.assign({ groups: true, worth: .75 }, o), base)); }
  show('no taps, every group caught', both({ groups: true }, { len: 900 }));
}
if (what === 'clicker') for (const [name, who] of WAYS) for (const [n, o] of [['idle', {}], ['25 minutes', { tap: 500, groups: true }], ['clicker nine hours every night', { tap: 900, night: 9, groups: true }], ['clicker day and night', { tap: 900, always: true, groups: true }], ['the same, reckons every purchase', { tap: 900, always: true, groups: true, buyer: 'reckons' }]]) { const R = run('three', who, o, 4);
  row(name, n, 'days ' + T.map((_, t) => f(mean(ok(R).map((r) => tierDays(r)[t])), 2)).join(' ') + ' = ' + f(avg(R), 2) + ' (at least ' + f(pct(ok(R).map(days), 0)) + ')', 'most in a visit ' + Math.max(...real(R).map((v) => v.buys)), 'named losses while the clicker is alone, a game ' + f(mean(R.map((r) => r.V.reduce((x, v) => x + v.asleep, 0)))), 'stuck ' + stuck(R)); }
