// The slate of the plan. Its numbers are read from ../../slate.json, so there is only one set of them.
// To try another one, give full.js Card.field=value, or put a file like this one beside it.
// Fields of a card: n name, c first price, g price growth, m levels, line share of the progress line,
// extra, mps once, add each level, mpc a tap, aps pulls a second, am / ac / aa everything x,
// tapSec the hand's share of a second, after / begun what it waits for.
const slate = require('../../slate.json');
module.exports = {
  t5: Object.fromEntries(Object.entries(slate.t5Changes).map(([name, change]) => [name, Object.fromEntries(Object.entries(change).map(([field, v]) => [field, v.to]))])),
  t5Before: Object.fromEntries(Object.entries(slate.t5Changes).map(([name, change]) => [name, Object.fromEntries(Object.entries(change).map(([field, v]) => [field, v.from]))])),
  entries: 'arrivals.json',
  equal: 1, // the older bonuses of T1 to T5 do not raise these cards
  cards: slate.upgrades.map((u) => ({
    n: u.name, c: u.initCost, g: u.costGrowth, m: u.maxLevels, line: u.consolidation, extra: u.completionist,
    mps: u.baseMps, add: u.addMps, mpc: u.addMpc, aps: u.addAps, am: u.allMps, ac: u.allMpc, aa: u.allAps,
    tapSec: u.handSec, after: u.after, begun: u.begun,
  })),
};
