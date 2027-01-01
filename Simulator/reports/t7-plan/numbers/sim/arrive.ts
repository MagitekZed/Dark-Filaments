// The players at the full line of T6: T1 to T6 from the first second with the game's own engine. Writes players/<habit>.json.
//   sh build.sh arrive && node out/arrive.mjs <habit|all> [runs, 20] [part/parts]
import fs from 'node:fs';
import { play, type Habit, D } from './play';
export const KINDS: Record<string, Habit> = {};
for (const b of ['needed', 'needed, quick', 'all', 'all, quick']) {
  KINDS['three/' + b] = { day: 'three', buyer: b }; KINDS['one/' + b] = { day: 'one', buyer: b };
  KINDS['tap25/' + b] = { day: 'three', buyer: b, tap: 500 }; KINDS['tap2h/' + b] = { day: 'long', buyer: b, tap: 2400 }; KINDS['long/' + b] = { day: 'long', buyer: b };
  KINDS['always/' + b] = { day: 'three', buyer: b, clicker: 'always' };
}
for (const b of ['cheapest', 'first lit', 'any', 'extras first', 'dearest']) KINDS['free/' + b] = { day: 'three', buyer: b };
const what = process.argv[2] ?? 'all', runs = +(process.argv[3] ?? 20), [part, parts] = (process.argv[4] ?? '0/1').split('/').map(Number);
if (process.argv[1].endsWith('arrive.mjs')) {
  fs.mkdirSync('players', { recursive: true });
  Object.keys(KINDS).filter((k) => what === 'all' || k.startsWith(what)).forEach((k, n) => {
    if (n % parts !== part) return;
    const t = Date.now(), list = [];
    for (let i = 0; i < runs; i++) { const x = play(KINDS[k], i, 6, undefined, 200); if (x.ok) list.push(x.end); }
    fs.writeFileSync('players/' + k.replace(/\W+/g, '_') + '.json', JSON.stringify(list));
    console.log(k.padEnd(24), list.length, 'of', runs, 'day', list.map((a) => (a.cal / D).toFixed(1)).slice(0, 6).join(' '), ((Date.now() - t) / 1000).toFixed(0) + ' s');
  });
}
