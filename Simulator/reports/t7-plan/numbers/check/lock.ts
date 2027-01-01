import fs from 'node:fs';
import { playT7, KINDS, H, D } from './ref';
const load = (w: string) => JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8')) as any[];
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, f = (x: number, d = 2) => (Number.isFinite(x) ? x.toFixed(d) : '-');
const three = KINDS[0][1], marathon = (h: number) => () => [{ at: 0, len: h * H }];
const T: Array<[string, any]> = [
  ['never leaves, ten taps a second, 48 h', { sessions: marathon(48), taps: 10 }], ['never leaves, hands still, 48 h', { sessions: marathon(48) }],
  ['never leaves, ten taps a second, rule without "a purchase or a line"', { sessions: marathon(48), taps: 10, needsWord: false }],
  ['wandering clicker, three visits, tapping', { ...three, taps: 4, clicker: 'moves' }], ['wandering clicker, three visits, tapping, Messier 87 last', { ...three, taps: 4, clicker: 'moves', pick: 'm87last' }],
  ['the last one without "a purchase or a line"', { ...three, taps: 4, clicker: 'moves', pick: 'm87last', needsWord: false }],
  ['three visits, tapping, Messier 87 last, no greetings left (question 7: no)', { ...three, taps: 4, pick: 'm87last', greetAgain: 'never' }],
];
for (const [n, o] of T) for (const who of ['three_needed', 'three_all']) { const R = load(who).slice(0, 60).map((a, i) => playT7(a.s, a.cal, o, 500 + i)), ok = R.filter((x) => x.ok);
  console.log(`${n} | ${who} | no loss or no way on: ${R.length - ok.length} of ${R.length} | days ${f(mean(ok.map((x) => x.days)))} | flight h ${f(mean(R.map((x) => x.flight / H)))} full h ${f(mean(R.map((x) => x.full / H)))} bow h ${f(mean(R.filter((x) => x.bow > 0).map((x) => x.bow / H)))} | bow to going on, least ${f(Math.min(...ok.map((x) => x.bowToLeave)) / 60, 1)} min, flight to bow, least ${f(Math.min(...R.filter((x) => x.bow > 0).map((x) => x.flightToBow)) / 60, 1)} min`); }
