import { play, D } from './play';
const x = play({ day: 'three', buyer: process.argv[2] ?? 'needed' }, 0, 6, undefined, 40);
console.log(x.ok, x.end.s.currentTier, x.end.s.mass, x.end.s.consolidation, x.visits.length, x.end.cal / D, JSON.stringify(Object.fromEntries(Object.entries(x.end.s.levels).filter(([, n]) => n))));
console.log(x.end.s.tierSnapshots.map((t: any) => t.tier + ':' + (t.startMs / 3.6e6).toFixed(1)).join(' '));
