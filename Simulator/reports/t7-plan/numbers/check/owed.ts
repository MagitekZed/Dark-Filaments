import fs from 'node:fs';
import { playT7, KINDS } from './ref';
const load = (w: string) => JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8')) as any[];
for (const [n, o] of [KINDS[0], KINDS[4], KINDS[8], KINDS[10]]) for (const who of ['three_needed', 'three_all', 'free_any']) { const R = load(who).slice(0, 60).map((a, i) => playT7(a.s, a.cal, o, 500 + i)).filter((x) => x.ok); console.log(n, '|', who, '| all 32 bought when the bow goes, so Virgo\'s last line is owed and waiting:', Math.round(100 * R.filter((x) => x.buysAtBow === 32).length / R.length) + '%'); }
for (const a of [20, 30, 45, 55]) { const R = load('three_needed').slice(0, 60).map((x, i) => playT7(x.s, x.cal, { ...KINDS[0][1], attention: a }, 500 + i)).filter((x) => x.ok); console.log('looks away', a, 's after the last thing to buy, leaves it on: lost unseen', Math.round(100 * R.filter((x) => x.bowAbsent).length / R.length) + '%'); }
