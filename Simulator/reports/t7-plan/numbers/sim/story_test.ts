// The rules of engine/story.ts: visits, the bow, the groups, and that neither the clock nor opening the page again cheats them.
//   sh build.sh story_test && node out/story_test.mjs
import * as S from '../copy/game/src/engine/story';
let bad = 0; const is = (what: string, ok: boolean) => { if (!ok) bad++; console.log(ok ? 'ok  ' : 'NOT ', what); };
const full = { 'Local Sheet': 8, 'Fornax Cluster': 8, 'Virgo Cluster': 7, 'Messier 87': 1 } as Record<string, number>;
const st = (tickCount: number, levels = full) => ({ currentTier: 7, tickCount, levels });
{ // visits
  let t = S.begins(0); t = S.sign(t, 3599); is('59 minutes hidden, closed or untouched: the same visit', t.visit === 1);
  t = S.sign(t, 3599 + 3600); is('an hour: the next one', t.visit === 2);
  let m = S.begins(0); for (let s = 60; s <= 6.5 * 3600; s += 60) m = S.sign(m, s); is('somebody who never pauses: three visits in six and a half hours', m.visit === 3);
}
{ // the bow
  let t = S.flew(S.begins(0)); is('not in the visit of the flight', !S.bowIsDue(t, st(100)));
  const night = 9 * 3600; is('a clicker at one place all night: nobody is seen, nothing is lost', !S.bowIsDue(t, st(night)));
  t = S.sign(t, night); is('its owner looks in: a new visit, and the bow is due', t.visit === 2 && S.bowIsDue(t, st(night + 60)));
  is('not with 23 purchases', !S.bowIsDue(t, st(night + 60, { ...full, 'Virgo Cluster': 6 }))); is('not when nobody has been seen for three minutes', !S.bowIsDue(t, st(night + 180)));
  t = S.lose(t); is('only once', !S.bowIsDue(t, st(night + 60))); is('Consolidate not in the same visit', !S.mayLeaveT7(t)); t = S.sign(t, night + 3600); is('but in the next', S.mayLeaveT7(t));
  let q = { ...S.flew(S.begins(0)), due: 2, visit: 4 }; is('two short visits: still a minute', S.quietFor(q) === 60); q = { ...q, visit: 5 }; is('after the third: ten seconds', S.quietFor(q) === 10);
}
{ // the groups
  const run = (every: number, loses: number) => { let t = S.begins(0), caught = 0; for (let s = 1; s <= 86400; s++) { t = S.second(t, s); if (t.falling) { const n = t.falling.n, c = S.caught(t, n); if (c) { t = c; caught++; } if (S.caught(t, n)) throw Error('twice'); } if (every && s % every === 0) t = { ...JSON.parse(JSON.stringify(t)), falling: null, next: t.next + loses }; } return caught; };
  const calm = run(0, 0); is(`a day in view, every group caught: ${calm}, one every 150 seconds`, Math.abs(calm - 86400 / 150) < 2);
  is(`opening the page again every 20 seconds brings no more: ${run(20, 0)}`, run(20, 0) <= calm); is(`and less, when the last ten seconds were not saved: ${run(20, 10)}`, run(20, 10) < calm);
  let t = S.begins(0); for (let s = 1; s <= 45; s++) t = S.second(t, s); const n = t.falling!.n; for (let s = 46; s <= 95; s++) t = S.second(t, s); is('one that has arrived by itself brings nothing', S.caught(t, n) === null); is('a made-up number brings nothing', S.caught(t, 999) === null);
}
console.log(bad ? bad + ' NOT OK' : 'all as meant');
