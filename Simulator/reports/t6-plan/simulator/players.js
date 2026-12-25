// Free players, by name. One look at the menu and at most one purchase a second.
const L = require('./lib.js');
const cheapest = (lit, s) => lit.reduce((a, u) => L.costOf(u, s) < L.costOf(a, s) ? u : a);
const dearest = (lit, s) => lit.reduce((a, u) => L.costOf(u, s) > L.costOf(a, s) ? u : a);
const first = (lit) => lit[0];
const fav = (...names) => (lit) => { for (const n of names) { const u = lit.find(x => x.name === n); if (u) return u; } return lit[0]; };
const only = (...names) => (lit, s, cards) => { for (const n of names) { const u = lit.find(x => x.name === n); if (u) return u; } return lit.find(u => u.consolidation > 0) || null; };
// only what fills the line, and once what the line waits for (begun)
const lean = (lit, s, cards, ctx, w) => lit.find(u => u.consolidation > 0) || lit.find(u => !s.levels[u.name] && w.byTier[s.currentTier].some(x => (x.begun || []).includes(u.name))) || null;
const extras = (lit) => lit.find(u => u.completionist) || lit[0];
function random(seed) { const rng = L.sweep.makeRunRng(seed, 7); return (lit) => lit[Math.floor(rng() * lit.length)]; }
// best return a second for the price, by trying each card
function best(lit, s, cards, ctx, w) {
  const inc = (r) => r.mps + r.mpc * (r.aps + 1);
  const r0 = inc(L.rates(s, w)); let top = null, v = 0;
  for (const u of cards) { const c = L.costOf(u, s); if (c == null) continue; s.levels[u.name]++; const g = inc(L.rates(s, w)) - r0; s.levels[u.name]--; if (g / c > v) { v = g / c; top = u; } }
  const gate = lit.find(u => u.consolidation > 0); if (gate) return gate;
  return top && lit.includes(top) ? top : null;
}
module.exports = { cheapest, dearest, first, fav, only, lean, extras, random, best };
