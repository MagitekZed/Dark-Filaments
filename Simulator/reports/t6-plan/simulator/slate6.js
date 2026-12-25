// Turns a file of ways/ into cards the engine can play. What the fields mean stands in ways/tri2.js.
const fs = require('fs'), path = require('path');
const L = require('./lib.js');
const card = (x) => ({ name: x.n, tier: 6, initCost: x.c, costGrowth: x.g || 1, maxLevels: x.m || 1, consolidation: x.line || 0,
  baseMps: x.mps || 0, addMps: x.add || 0, selfMps: x.s || 1, baseMpc: 0, addMpc: x.mpc || 0, selfMpc: 1, baseAps: 0, addAps: x.aps || 0, selfAps: 1,
  allMps: x.am || 1, allMpc: x.ac || 1, allAps: x.aa || 1, synergies: (x.syn || []).map(([target, multiplier]) => ({ target, multiplier })), completionist: !!x.extra, tapSec: x.tapSec || 0, after: x.after, begun: x.begun });
const LINE = 97.65625;
function load(name, tweak) {
  const v = JSON.parse(JSON.stringify(require('./ways/' + name + '.js')));
  for (const k in tweak || {}) { const [c, f] = k.split('.'); const t = v.cards.find(x => x.n === c); if (!t) throw Error('no card ' + c); t[f] = tweak[k]; }
  const sum = v.cards.reduce((a, x) => a + (x.line || 0) * (x.m || 1), 0);
  if (Math.abs(sum - LINE) > 1e-6) throw Error(name + ': the line adds up to ' + sum);
  v.up = L.UPGRADES.map(u => Object.assign({}, u, (v.t5 || {})[u.name] || {})).concat(v.cards.map(card));
  return v;
}
// The players at the moment they arrive in T6, one group for each way of playing T1 to T5.
const arrivals = (v) => JSON.parse(fs.readFileSync(path.join(__dirname, v.entries), 'utf8'));
module.exports = { load, arrivals, LINE };
