// What the players have at the full line of T6, beside those of pace-hands (players.json): median, tenth and ninetieth of a hundred
import fs from 'node:fs';
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))], f = (x) => x >= 1e6 ? x.toExponential(1).replace('e+', 'e') : x.toFixed(1), three = (a) => `${f(q(a, .5))} (${f(q(a, .1))}-${f(q(a, .9))})`;
const old = JSON.parse(fs.readFileSync((process.env.WT || 'wt/t7') + '/Simulator/reports/t7-to-t11-plan/pace-hands/players.json'));
for (const k in old) console.log('old', k.padEnd(22), 'day', three(old[k].map((x) => x[5])), 'mass', three(old[k].map((x) => x[0])), 'income', three(old[k].map((x) => x[1])), 'hand', three(old[k].map((x) => x[2])));
for (const file of fs.readdirSync('players')) { const l = JSON.parse(fs.readFileSync('players/' + file)); console.log('new', file.padEnd(28), l.length, 'day', three(l.map((a) => a.cal / 86400)), 'mass', three(l.map((a) => a.s.mass)), 'left in the visit', three(l.map((a) => a.left / 60))); }
