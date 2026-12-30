// The mist under the finger: which share a tap takes. A phone held upright (65 by 140 mm), one place 16 mm across with soft
// edges, one tap a second at most. A tap takes `share` of what a finger can still take there; `floor` always stays.
//   node mist.js
'use strict';
const W = 65, HI = 140, Q = 1, f = (x, d = 0) => (100 * x).toFixed(d) + '%', row = (...x) => console.log(x.join(' | '));
const left = (share, n, floor) => floor + (1 - floor) * Math.pow(1 - share, n);
console.log('One place, always the same: what is left after so many taps');
for (const floor of [.25, 0]) for (const share of [.01, .02, .03, .05, .08, .12]) row(`a tap takes ${f(share)}, ${f(floor)} always stays`, [1, 5, 10, 20, 50, 100, 500].map((n) => n + ': ' + f(left(share, n, floor), floor ? 0 : n > 99 ? 3 : 0)).join('  '), 'taps until it is 15 percent darker ' + (.85 > floor ? Math.ceil(Math.log((.85 - floor) / (1 - floor)) / Math.log(1 - share)) : '-'));

let a = 7; const r = () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }, gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
const soft = (d) => d < 4 ? 1 : d > 8 ? 0 : (1 + Math.cos((d - 4) / 4 * Math.PI)) / 2;
// where somebody taps: always about the same place, five places in turn, or all over
const WAYS = { 'one place': () => [32 + 2.5 * gauss(), 60 + 2.5 * gauss()], 'five places': (i) => { const p = [[15, 25], [50, 40], [30, 65], [14, 95], [48, 115]][Math.floor(i / 8) % 5]; return [p[0] + 4 * gauss(), p[1] + 4 * gauss()]; }, 'all over': () => [r() * W, r() * HI] };
function visit(m, share, floor, n, way) { for (let i = 0; i < n; i++) { const [x, y] = WAYS[way](i); for (let v = Math.max(0, Math.floor(y - 8)); v < Math.min(HI, y + 8); v++) for (let u = Math.max(0, Math.floor(x - 8)); u < Math.min(W, x + 8); u++) { const k = v * W + u; m[k] -= share * soft(Math.hypot(u + .5 - x, v + .5 - y)) * Math.max(0, m[k] - floor); } } return m; }
const see = (m) => { const s = Float64Array.from(m).sort(), dark = m.reduce((q, x) => q + (x < .85 ? 1 : 0), 0) / m.length; return `thinnest ${f(s[Math.floor(s.length * .01)])}, on the average ${f(m.reduce((p, x) => p + x, 0) / m.length)}, ${f(dark)} of the picture at least 15 percent darker`; };
for (const [name, n] of [['a visit with a minute of taps', 60], ['a visit of a calm tapper, 25 minutes a day', 500], ['the whole of T7, 25 minutes a day', 1600], ['the whole of T7, two hours a day', 7200]]) { console.log('\n' + name + ', ' + n + ' taps'); for (const share of [.02, .03, .05, .08]) for (const way in WAYS) row(`${f(share)}`, way.padEnd(11), see(visit(new Float64Array(W * HI).fill(1), share, .25, n, way))); }
console.log('\nSaved in 16 steps on 15 by 30 squares, 450 half bytes, 300 characters: one step is ' + f(.75 / 15, 1) + ' of the mist. One tap takes ' + [.02, .03, .05, .08].map((s) => f(s) + ' of the rest = ' + f(s * .75, 1)).join(', '));
