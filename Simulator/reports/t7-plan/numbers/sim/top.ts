// The end of T6 with the way into T7 behind it: what the last visit holds, and who can buy at once in T7.
import fs from 'node:fs';
import { play, type At, H } from './play';
import { KINDS } from './arrive';
const q = (a: number[], p: number) => a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))], mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length, pc = (a: boolean[]) => (100 * mean(a.map(Number))).toFixed(0) + '%';
for (const k of ['three/needed', 'three/needed, quick', 'three/all', 'three/all, quick', 'one/needed', 'one/all', 'tap2h/all', 'free/any', 'free/first lit']) {
  const R = Array.from({ length: 40 }, (_, i) => play(KINDS[k], i, 6)).filter((r) => r.ok), at = (r: (typeof R)[0], n: string) => r.log.find((x) => x.name === n)!.at;
  const lastVisit = R.map((r) => r.log.filter((x) => x.visit === r.visits.length));
  const P = (JSON.parse(fs.readFileSync(`players/${k.replace(/\W+/g, '_')}.json`, 'utf8')) as At[]).map((a) => a.s.mass);
  console.log(k.padEnd(22), 'hours from Andromeda to Consolidate', q(R.map((r) => (r.end.cal - at(r, 'Andromeda')) / H), .5).toFixed(0), `(${q(R.map((r) => (r.end.cal - at(r, 'Andromeda')) / H), .1).toFixed(0)}-${q(R.map((r) => (r.end.cal - at(r, 'Andromeda')) / H), .9).toFixed(0)})`,
    '| purchases of T6 in the last visit', mean(lastVisit.map((l) => l.length)).toFixed(1), 'Council of Giants first bought in it', pc(lastVisit.map((l) => l.some((x) => x.name === 'Council of Giants' && x.level === 1))), 'Triangulum too', pc(lastVisit.map((l) => l.some((x) => x.name === 'Triangulum'))), 'seconds into it at Consolidate', q(R.map((r) => r.end.cal - r.visits.at(-1)!.at), .5).toFixed(0),
    '| can pay the first level in T7 at once', pc(P.map((m) => m >= .82e12)), 'and Messier 87 after all that is cheaper', pc(P.map((m) => m >= 17.6e12)));
}
