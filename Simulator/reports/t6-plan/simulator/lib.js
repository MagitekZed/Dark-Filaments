// Plays the game fast with the prototype's own engine. Rates are worked out again only after a purchase.
'use strict';
const WT = require('./repo.js');
const sim = WT + '/Prototype/src/sim/';
require(sim + 'data.js'); require(sim + 'core.js'); require(sim + 'strategy.js');
const runner = require(sim + 'runner.js'); require(sim + 'offline.js');
const profiles = require(sim + 'profiles.js');
const sweep = require(sim + 'sweep.js');
const { data, core, strategy } = globalThis.DF.sim;
// T6 comes from ways/, also when the game has it by now.
const UPGRADES = data.UPGRADES.filter((u) => u.tier < 6);
const P = data.DEFAULT_PARAMS;
const EPS = 1e-9, H = 3600, D = 86400;

const clone = (o) => JSON.parse(JSON.stringify(o));
const fresh = () => ({ mass: 0, consolidation: 0, currentTier: 1, levels: Object.fromEntries(UPGRADES.map(u => [u.name, 0])),
  carry: { allMps: 1, allMpc: 1, allAps: 1, carryMps: 0, carryMpc: 0, carryAps: 0 }, gate: 1,
  got: { taps: 0, passive: 0, auto: 0 } });

function world(UP) {
  const byTier = {}; for (let t = 1; t <= 11; t++) byTier[t] = [];
  for (const u of UP) (byTier[u.tier] = byTier[u.tier] || []).push(u);
  const providersFor = {};
  for (const t in byTier) {
    const names = new Set(byTier[t].map(u => u.name));
    providersFor[t] = UP.filter(u => names.has(u.name) || (u.synergies || []).some(s => names.has(s.target)));
  }
  return { UP, byTier, providersFor };
}
// f: seconds of everything that comes in by itself which one tap of the hand adds (tapSec in ways/, handSec in the game; since 2026-12-27 T3 to T5 add to it)
function rates(s, w) { const r = core.computeRates(s, w.byTier[s.currentTier], s.carry, { baseMpc: P.baseMpc }, w.UP); r.f = 0; for (const u of w.UP) r.f += (u.tapSec || u.handSec || 0) * Math.min(s.levels[u.name] || 0, u.handLevels || Infinity); return r; }
function tierUp(s, w) {
  s.currentTier++; s.gate = P.consolidationThreshold * Math.pow(P.consolidationGrowth, s.currentTier - 1); s.consolidation = 0;
  const c = runner.composeCarryChain({ mass: s.mass, levels: s.levels }, s.currentTier, w.UP, { baseMpc: P.baseMpc }, core);
  s.carry = Object.assign({}, c.carry, { carryMps: c.carryMps, carryMpc: c.carryMpc, carryAps: c.carryAps });
}
// Cards that wait: `after` names cards that must be complete, `begun` cards that must have one level.
const avail = (s, w) => w.byTier[s.currentTier].filter(u => (!u.begun || u.begun.every(n => (s.levels[n] || 0) >= 1)) && (!u.after || u.after.every(n => (s.levels[n] || 0) >= w.byTier[s.currentTier].find(x => x.name === n).maxLevels)));
const costOf = (u, s) => core.cost(u, s.levels[u.name] || 0);
const gateOpen = (s) => s.consolidation + EPS >= s.gate;

// --- buyers: (s, ctx) -> upgrade to buy | 'up' | null
function calibrated(name, tapsPerMin) {
  const b = profiles.BUYER_PROFILES[name];
  // A decision to wait is looked at again when another card can be paid, or after ten seconds.
  let key = null, until = 0;
  return { name, tapsPerSec: (t, cpm) => cpm / 60 * P.perTierEngagement[t],
    decide(s, w, ctx) {
      const cards = avail(s, w); let k = s.currentTier + '|' + (gateOpen(s) ? 1 : 0), any = gateOpen(s);
      for (const u of cards) { const l = s.levels[u.name] || 0, c = costOf(u, s), can = c != null && s.mass >= c; if (can) any = true; k += '.' + l + (can ? 'x' : ''); }
      if (!any) return null;
      if (k === key && ctx.cal < until) return null;
      const a = strategy.decideAction(s, { cpm: ctx.cpm, engagement: 1, saveVpcThreshold: b.saveVpcThreshold, consolidationThreshold: s.gate,
        baseMpc: P.baseMpc, baseMps: 0, carry: s.carry, carryMps: s.carry.carryMps, carryMpc: s.carry.carryMpc, carryAps: s.carry.carryAps,
        synergyProviders: w.providersFor[s.currentTier], mode: b.path, longSaveTimeThresholdSec: 90, longSaveTolerance: 1.05 }, cards);
      if (a.action !== 'transition' && a.action !== 'buy') { key = k; until = ctx.cal + 10; return null; }
      if (a.action === 'transition') return 'up';
      if (a.action === 'buy') return cards.find(u => u.name === a.upgrade);
      return null;
    } };
}
// a free player: pick(lit, s, cards) ; leaves when the gate is open and `stay` hours are over (or everything is bought with all=true)
function free(name, pick, o = {}) {
  return { name, free: true, tapsPerSec: () => (o.taps == null ? 1 : o.taps),
    decide(s, w, ctx) {
      const cards = avail(s, w);
      if (gateOpen(s) && ctx.inTier >= (o.late && s.currentTier < 3 ? 0 : o.stay || 0) * H && (!o.all || cards.every(u => costOf(u, s) == null))) return 'up';
      const lit = cards.filter(u => { const c = costOf(u, s); return c != null && s.mass >= c * (1 - 1e-9); });
      return lit.length ? pick(lit, s, cards, ctx, w) : null;
    } };
}

// --- schedules: generator of {gap, len, cpm}
function profileSchedule(timingName, seed, startSec = 0, skip = 0) {
  const timing = profiles.TIMING_PROFILES[timingName];
  const rng = sweep.makeRunRng(seed, 0); for (let i = 0; i < skip; i++) rng();
  let calls = skip, first = startSec === 0;
  return { get calls() { return calls; },
    next(cal) {
      for (;;) {
        const ph = profiles.activePhaseForDay(timing, cal / D);
        if (ph.checkInsPerDay <= 0) return { wait: (ph.toDay - cal / D) * D, len: 0 };
        let gap = 0;
        if (!first) { gap = sweep.sampleIdleGapSec(ph, rng); calls++; }
        first = false;
        const p2 = profiles.activePhaseForDay(timing, (cal + gap) / D) || ph;
        return { wait: gap, len: p2.sessionMinutes * 60, cpm: p2.cpm, oneShotUntil: p2.oneShot ? p2.toDay * D : null };
      }
    } };
}
// fixed: `n` visits a day of `min` minutes, evenly between hour `from` and `to` (like 8, 15, 22 o'clock)
function clockSchedule(hours, min) {
  return { calls: 0, next(cal) {
    const day = Math.floor(cal / D), h = (cal % D) / H;
    for (const x of hours) if (x > h + 1e-6) return { wait: (x - h) * H, len: min * 60, cpm: 60 };
    return { wait: (24 - h + hours[0]) * H, len: min * 60, cpm: 60 };
  } };
}

// Plays from `st` ({s, cal, rest: seconds left in the current visit, cpm}) until leaving tier `last`, or maxDays.
// onVisit(record) is called for every visit.
function play(st, player, sched, w, last, o = {}) {
  const s = st.s; let cal = st.cal; const maxCal = cal + (o.maxDays || 365) * D;
  const entry = o.entry || { [s.currentTier]: cal }; const buys = []; const visits = [];
  const peaks = { [s.currentTier]: s.mass }; const active = {}; const inc = {};
  let r = rates(s, w); let rest = st.rest || 0, cpm = st.cpm || 60, oneShot = null, visitNo = 0;
  const add = (sec, taps) => {
    const g = inc[s.currentTier] || (inc[s.currentTier] = { taps: 0, passive: 0, auto: 0, visitTaps: 0, visitPassive: 0, visitAuto: 0 });
    const a = r.mps * sec, b = r.aps * r.mpc * sec, c = r.mpc * taps + (r.f ? r.f * Math.min(taps, (o.tapLimit || 1) * sec) * (r.mps + r.aps * r.mpc) : 0);
    s.mass += a + b + c; g.passive += a; g.auto += b; g.taps += c;
    if (taps != null && sec === 1 && o._inVisit) { g.visitTaps += c; g.visitPassive += a; g.visitAuto += b; }
    if (s.mass > (peaks[s.currentTier] || 0)) peaks[s.currentTier] = s.mass;
  };
  let first = true;
  for (;;) {
    if (!(first && rest > 0)) {
      const n = sched.next(cal);
      if (oneShot != null) { /* the rest of the first hour passes */ }
      let wait = n.wait; if (cal + wait > maxCal) { add(maxCal - cal, 0); cal = maxCal; break; }
      add(wait, 0); cal += wait; rest = n.len; cpm = n.cpm || 60; oneShot = n.oneShotUntil;
      if (!rest) { first = false; continue; }
    }
    first = false; visitNo++;
    const v = { tier: s.currentTier, at: cal, mass0: s.mass, buys: [], mps0: r.mps, all0: r.mps + r.aps * r.mpc };
    o._inVisit = true;
    for (let i = 0; i < rest; i++) {
      add(1, player.tapsPerSec(s.currentTier, cpm)); cal++;
      active[s.currentTier] = (active[s.currentTier] || 0) + 1;
      const ctx = { cpm, inTier: cal - entry[s.currentTier], cal, r };
      const a = player.decide(s, w, ctx);
      if (!a) continue;
      if (a === 'up') {
        if (s.currentTier >= last) { v.end = true; visits.push(v); return done(true); }
        const from = s.currentTier; tierUp(s, w); r = rates(s, w); entry[s.currentTier] = cal; peaks[s.currentTier] = s.mass;
        v.buys.push('>> T' + s.currentTier);
        if (o.stopAtEntry === s.currentTier) return { s, cal, rest: rest - i - 1, cpm, calls: sched.calls, entry, peaks };
        continue;
      }
      const c = costOf(a, s); if (c == null || s.mass < c * (1 - 1e-9)) continue;
      s.mass = Math.max(0, s.mass - c); s.levels[a.name]++; s.consolidation += a.consolidation || 0; r = rates(s, w);
      const b = { name: a.name, level: s.levels[a.name], cost: c, before: s.mass + c, cal, tier: s.currentTier, sinceEntry: cal - entry[s.currentTier] };
      buys.push(b); v.buys.push(b);
    }
    o._inVisit = false;
    v.mass1 = s.mass; v.mps1 = r.mps; v.auto1 = r.aps * r.mpc; v.mpc1 = r.mpc; v.all1 = r.mps + r.aps * r.mpc; v.f1 = r.f; visits.push(v);
    if (oneShot != null && cal < oneShot) { add(oneShot - cal, 0); cal = oneShot; }
    if (cal >= maxCal || !isFinite(s.mass) || s.mass > 1e60) break;
  }
  return done(false);
  function done(ok) { return { ok, s, cal, entry, peaks, buys, visits, active, inc, rate: r }; }
}

const pct = (a, p) => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : NaN; };
const fmt = (x) => x == null || !isFinite(x) ? String(x) : x >= 1e5 || (x < 0.1 && x > 0) ? x.toExponential(2) : x >= 100 ? x.toFixed(0) : x.toFixed(2);
module.exports = { WT, UPGRADES, data, core, strategy, profiles, sweep, P, H, D, clone, fresh, world, rates, tierUp, costOf, gateOpen, calibrated, free, profileSchedule, clockSchedule, play, pct, fmt };
