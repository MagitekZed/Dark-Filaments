// Is play.ts right? The same T7 second by second, with the worker's own functions and nothing skipped, for some players.
import fs from 'node:fs';
import { play, type At, D, H } from './play';
import { activeUpgradesFor, applyBuy, applyClick, applyTick, applyTierUp, deriveSnapshot } from '../copy/game/src/workers/engineCore';
import { DEFAULT_PARAMS as P } from '../copy/game/src/engine/data';
import { cost } from '../copy/game/src/engine/core';
for (const [who, i, tap] of [['three_needed', 0, 0], ['three_all', 3, 0], ['tap25_all', 5, 500], ['one_needed', 2, 0]] as const) {
  const from = (JSON.parse(fs.readFileSync(`players/${who}.json`, 'utf8')) as At[])[i], r = play({ day: who.startsWith('one') ? 'one' : 'three', buyer: 'needed', tap, groups: !!tap }, i, 7, from);
  const s = structuredClone(from.s); applyTierUp(s); const T7 = activeUpgradesFor(7); let cal = from.cal; const got: string[] = []; let off = 0;
  for (const [k, v] of r.visits.entries()) {
    const end = k === 0 ? from.cal + from.left : v.at + 900, tapEnd = v.at + tap; let busy = k === 0 ? v.at + 60 : v.at, bow = v.bow ? r.t.bow : Infinity, next = -1;
    for (; cal < v.at - 1e-6; cal++) applyTick(s, T7, P); // away, second by second
    let group = k === 0 ? 45 : (globalThis as any).left; 
    for (; cal < end; cal++) {
      if (r.t.left && cal >= r.t.left) break;
      if (cal >= busy && !(cal >= bow && cal < bow + 80)) { const lit = T7.filter((u) => deriveSnapshot(s, T7, P, 0, false, null, null, null, 0).affordable.includes(u.name)); const u = lit.sort((a, b) => cost(a, s.levels[a.name])! - cost(b, s.levels[b.name])!)[0]; if (u) { applyBuy(s, T7, u.name); got.push(u.name); const l = r.log[got.length - 1]; if (l?.name !== u.name) off++; next = Math.max(next, Math.abs((l?.at ?? 0) - cal)); busy = cal + (u.name === 'Messier 87' ? 60 : 10); } }
      applyTick(s, T7, P); if (cal < tapEnd) applyClick(s, T7, P, 1);
      if (tap && --group <= 0) { const { mps, mpc, aps } = deriveSnapshot(s, T7, P, 0, false, null, null, null, 0); s.mass += 60 * (mps + aps * mpc); group = 150; }
    }
    (globalThis as any).left = group;
  }
  console.log(who, i, 'bought', got.length, 'of', r.log.length, 'in another order', off, '| mass', s.mass.toExponential(5), 'and', r.end.s.mass.toExponential(5), '| consolidation', s.consolidation, s.consolidationThreshold);
}
