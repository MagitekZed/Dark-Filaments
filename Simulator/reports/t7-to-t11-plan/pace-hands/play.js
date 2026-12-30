// Plays T7 to the end: in steps of five seconds while somebody is there, in one step while nobody is.
// It knows of the story when a named loss may come (never in the first minute, only after a quiet minute, at most so many
// a visit), what waits for the next visit, and what each loss takes. The players come from players.json (arrive.js).
'use strict';
const os = require('os'); try { os.setPriority(os.constants.priority.PRIORITY_LOW); } catch {}
const fs = require('fs'), path = require('path'), C = require('./cards.js');
const D = 86400, H = 3600, STEP = 5;
const SCHEDULES = { // the hours of the day at which somebody looks in, and for how many seconds
  three: { hours: () => [8, 14, 21], len: 900 }, two: { hours: () => [8, 20], len: 900 }, one: { hours: () => [20], len: 900 },
  weekend: { hours: (d) => d % 7 < 2 ? [10, 15, 21] : [], len: 900 } };
function rng(seed) { let a = (seed * 2654435761) >>> 0 || 1; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// Ways of choosing. Every level is needed to go on, so they differ only in the order. `now` is the price of the next level.
const can = (open, s) => open.filter((c) => c.now <= s.mass), top = (l, f) => l.reduce((a, b) => f(b) > f(a) ? b : a), wait = (c, s) => c.now <= s.mass ? c : null;
const BUYERS = {
  cheapest: () => (open, s) => wait(top(open, (c) => -c.now), s),
  dearest: () => (open, s) => { const l = can(open, s); return l.length ? top(l, (c) => c.now) : null; },
  first: () => (open, s) => can(open, s)[0] || null,
  last: () => (open, s) => can(open, s).pop() || null,
  any: (r) => (open, s) => { const l = can(open, s); return l.length ? l[Math.floor(r() * l.length)] : null; },
  stubborn: (r) => { let want = null; return (open, s) => { const c = open.find((x) => x.n === want) || open[Math.floor(r() * open.length)]; want = c.n; if (c.now > s.mass) return null; want = null; return c; }; }, // sets the mind on any card and saves for it
  reckons: () => (open, s) => wait(top(open, (c) => c.add / c.now), s),  // always what brings most for its price, and waits for it
  worst: () => (open, s) => wait(top(open, (c) => -c.add / c.now), s),   // always what brings least for its price
};

// a: a player { mass, inc, hand, extras, end }
// o: kind (SCHEDULES), len (of a visit), buyer, tap (seconds tapped in a visit), groups, night (hours a clicker runs on after
//    the last visit of a day), always (it never stops), pause (between two purchases), rest (seconds a card rests after a level),
//    away { tier, days }, tiers (other cards), max (days, then it gives up),
//    bowShares (Consolidate already in the visit of the bow), hold (seconds a touch adds to a named loss from T9 on),
//    clock { need: hours the hidden clock takes from one great moment to the next, [T9, T10]; pace while touched; budget in hours }
function play(a, i, o = {}) {
  const T = o.tiers || C.TIERS, sch = SCHEDULES[o.kind || 'three'], r = rng(500 + i), choose = BUYERS[o.buyer || 'cheapest'](rng(900 + i));
  const bonus = 1 + (o.extra ?? C.EXTRA) * a.extras, pause = o.pause ?? 10, pay = (t) => a.hand * T[t].tap * (o.worth ?? 1);
  const s = { mass: a.mass, old: a.inc, own: 0, sunk: 1, scale: 1 }; let cal = a.end, t = 0, lv = {}, bought = 0, seen = 0, k = 0;
  const V = [], ends = [], lost = [], mark = {}, peak = T.map(() => 0), G = (n) => o.group || T[n].group;
  const inc = () => (s.old + s.own) * s.sunk * s.scale, many = T.map((t) => t.cards.reduce((x, c) => x + c.m, 0));
  const early = T[1].cards.filter((c) => !c.late).reduce((x, c) => x + c.m, 0);
  const next = (c) => { for (let d = Math.floor(c / D); ; d++) for (const h of sch.hours(d)) { const b = d * D + h * H; if (b > c + (o.night ? .75 : 2) * H) return { wait: Math.max(o.night ? .5 * H : 0, b - c + (r() - .5) * 2 * H), late: h === Math.max(...sch.hours(d)) }; } };
  const flows = () => G(t) && T[t].tier < 9 && mark.dark == null; // groups fall in, in T7 and in T8 until the last mist goes
  // the hidden clock, only for the slowing: hours since the last great moment, and what may still be held back
  let clk = 0, left = o.clock ? o.clock.budget ?? Infinity : 0;
  const runs = (dt, touched) => { if (!o.clock || T[t].tier < 9) return; dt /= H; if (!touched || left <= 0) { clk += dt; return; }
    const b = o.clock.budget; const back = b ? left * (1 - Math.exp(-dt * (1 - o.clock.pace) / b)) : dt * (1 - o.clock.pace); left -= back; clk += dt - back; };
  const struck = () => !o.clock || T[t].tier < 9 || clk >= o.clock.need[T[t].tier - 9];
  const LOSSES = { 7: 1, 8: 2, 9: 3, 10: 4 }, CAP = { 7: 1, 8: 1, 9: 2, 10: 3 }; // Perseus goes on the way into T9 and is not in LOSSES
  const due = () => { const n = T[t].tier; // how many named losses may have come by now
    if (n === 7) return bought >= Math.round(C.BOW_AT * many[0]) && mark.flight != null && k > mark.flight ? 1 : 0;
    if (n === 8) return mark.dark == null || k <= mark.dark ? 0 : bought >= many[1] ? 2 : 1;
    return Math.floor(bought / many[t] * LOSSES[n] + 1e-9); };
  for (k = 0; k < 4000; k++) {
    let w = 0, len = o.len || sch.len, late = false;
    if (k === 0) len = 300; else { const n = next(cal); w = n.wait; late = n.late; if (o.away && !mark.back && T[t].tier === o.away.tier && bought >= many[t] * .3) { w += o.away.days * D; mark.back = k; } }
    s.mass += inc() * w * (o.always ? 1 + pay(t) + (o.groups && flows() ? 60 * G(t).minutes / G(t).every : 0) : 1); cal += w; runs(w, o.always); if (cal - a.end > (o.max || 400) * D) break;
    const v = { tier: T[t].tier, at: cal, w, buys: 0, soon: 0, named: 0, asleep: 0, up: 0, groups: 0, times: [], by: {} }; V.push(v);
    if (mark.done) { v.end = mark.after = (mark.after || 0) + 1; if (v.end === 1) { v.named = 1; lost.push([cal, k]); } cal += 600; if (v.end === 2) { ends[t] = cal; return { ok: true, V, ends, start: a.end, cal, peak, inc: inc(), mark, lost }; } continue; }
    const night = o.night && late ? o.night * H : 0, rest = {}; let quiet = 0, busy = 0, lossAt = -1e9, still = false;
    for (let x = 0; x < len + night; x += STEP) {
      const N = T[t].tier, awake = x < len, touched = !!(o.always || (awake ? x < (o.tap || 0) : true));
      s.mass += inc() * STEP * (1 + (touched ? pay(t) : 0)); cal += STEP; quiet += STEP; peak[t] = Math.max(peak[t], s.mass); runs(STEP, touched);
      if (o.groups && flows() && x > 0 && x % G(t).every === 45) { s.mass += inc() * 60 * G(t).minutes; v.groups++; }
      if (seen < due() && struck() && v.named < CAP[N] && x >= 60 && quiet >= 60 && x - lossAt >= 90) { // a named loss
        seen++; v.named++; lost.push([cal, k]); if (!awake) v.asleep++; lossAt = x; quiet = 0; clk = 0; if (N === 8 && seen === 1) v.shapley = 1; if (N >= 9) { s.sunk *= C.LOSS; if (o.hold) cal += o.hold; } continue; }
      if (N === 8 && mark.dark == null && bought >= early && quiet >= 60) { mark.dark = k; still = true; v.realize = 1; } // the last mist goes; nothing else in this visit
      if (!awake || still) continue;
      if (bought < many[t] && x >= busy) {
        const open = T[t].cards.filter((c) => (lv[c.n] || 0) < c.m && !(c.late && seen < 1) && !(rest[c.n] > x)).map((c) => ({ n: c.n, add: c.add, now: C.price(c, lv[c.n] || 0) })), c = open.length ? choose(open, s) : null;
        if (c) { s.mass -= c.now; s.own += c.add * bonus / T[t].view0; lv[c.n] = (lv[c.n] || 0) + 1; bought++; v.buys++; v.by[N] = (v.by[N] || 0) + 1; if (x <= 180) v.soon++; v.times.push(x);
          quiet = 0; busy = x + pause; if (o.rest) rest[c.n] = x + o.rest; if (c.n === 'Messier 87') { mark.flight = k; busy = x + 60; } if (o.log) o.log(N, c, cal, k, s, inc()); continue; } }
      if (bought >= many[t] && seen >= LOSSES[N] && quiet >= 30 && !(N === 7 && !o.bowShares && k <= lost[0][1])) {
        if (N === 10) { mark.done = true; break; }
        ends[t] = cal; t++; lv = {}; bought = 0; seen = 0; v.up++; quiet = 0; busy = x + 60; s.scale *= T[t].view; s.mass *= T[t].view; clk = 0;
        if (T[t].tier === 9) { v.named++; lost.push([cal, k]); s.sunk *= C.LOSS; lossAt = x; } }
    }
  }
  return { ok: false, V, ends, start: a.end, cal, peak, inc: inc(), mark, lost };
}
let P = null; const file = path.join(__dirname, 'players.json');
const players = (kind, who) => { P = P || JSON.parse(fs.readFileSync(file)); return who.split('+').flatMap((w) => P[kind + '/' + w]).map(([mass, inc, hand, extras, start, end]) => ({ mass, inc, hand, extras, end: end * D, begin: start * D })); };
const NEEDED = 'needed+needed, quick', ALL = 'all+all, quick', FREE = 'free, any card';
// every player so many times, with other hours each time
const run = (kind, who, o = {}, times = 3, change) => { const G = players(['one', 'weekend'].includes(kind) ? kind : 'three', who).map(change || ((a) => a)), out = []; for (let z = 0; z < times; z++) G.forEach((a, i) => out.push(Object.assign(play(a, i + 1000 * z, Object.assign({ kind }, o)), { a }))); return out; };
const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length, pct = (x, p) => { const b = x.filter(Number.isFinite).sort((a, c) => a - c); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : NaN; };
const days = (r) => (r.cal - r.start) / D, tierDays = (r) => r.ends.map((e, i) => (e - (i ? r.ends[i - 1] : r.start)) / D), f = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d) : '-', e = (x) => x.toExponential(1).replace('e+', 'e');
module.exports = { play, run, players, SCHEDULES, BUYERS, NEEDED, ALL, FREE, mean, pct, days, tierDays, f, e, D, H, C };
