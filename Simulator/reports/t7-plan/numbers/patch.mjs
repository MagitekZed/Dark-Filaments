// Puts T7 into the copies of both engines under copy/. Run again after changing sim/t7cards.json:  node patch.mjs
// It starts from the worktree's files each time, so it can be run as often as one likes.
import fs from 'node:fs';
import path from 'node:path';
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const WT = process.env.WT || 'wt/t7';
const LAST = +(process.env.LAST || 7); // LAST_FINISHED_TIER in the copy
const cards = JSON.parse(fs.readFileSync(path.join(HERE, 'sim/t7cards.json'), 'utf8'));
const levels = cards.reduce((a, c) => a + c.maxLevels, 0), LINE = 2.5 ** 6;
const num = (x) => x.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 6 });
const entry = (c) => `  { name: "${c.name}", tier: 7, initCost: ${num(c.initCost)}, costGrowth: ${c.costGrowth.toFixed(2)}, maxLevels: ${c.maxLevels}, consolidation: ${c.consolidation ?? LINE / levels},
    baseMps: ${num(c.baseMps)}, addMps: ${num(c.addMps)}, selfMps: 1.0,
    baseMpc: 0, addMpc: 0, selfMpc: 1.0,
    baseAps: 0, addAps: 0, selfAps: 1.0,
    allMps: 1.00, allMpc: 1.00, allAps: 1.00,
    synergies: [],
    sameForAll: true,
    completionist: false,
    desc: "" },
`;
const T7 = `\n  // ---- Tier 7 Local Supercluster ----\n${cards.map(entry).join('')}`;
const SYN = `  // T7: each level of Council of Giants makes Local Sheet give a tenth more.
  const giants = UPGRADES.find(u => u.name === "Council of Giants");
  if (giants) giants.synergies = (giants.synergies || []).concat([{ target: "Local Sheet", multiplier: 1.1 }]);
  // From T7 on: every extra of T1 to T6 makes each card give 2 percent more, half of its levels 1 percent.
  const later = UPGRADES.filter(u => u.tier > 6);
  for (const extra of UPGRADES.filter(u => u.completionist)) {
    extra.synergies = (extra.synergies || []).concat(later.map(u => ({ target: u.name, multiplier: 1 + 0.02 / extra.maxLevels, kind: "additive"CONST })));
  }
`;
const once = (s, a, b) => { if (s.split(a).length !== 2) throw Error('not once: ' + a); return s.replace(a, () => b); };
function put(rel, change) { const s = change(fs.readFileSync(path.join(WT, rel), 'utf8').replace(/\r\n/g, '\n')); fs.writeFileSync(path.join(HERE, 'copy', rel), s); }
const endOfCards = (s) => { const at = s.indexOf('];', s.indexOf('name: "Council of Giants"')); return s.slice(0, at).replace(/\s*$/, '\n') + T7 + s.slice(at); };
const synergies = (s, as) => { const at = s.indexOf('})();', s.indexOf('function attachCrossTierSynergies')); return s.slice(0, at) + SYN.replace('CONST', as) + s.slice(at); };
put('game/src/engine/data.ts', (s) => once(synergies(endOfCards(s), ' as const'), 'LAST_FINISHED_TIER = 6;', `LAST_FINISHED_TIER = ${LAST};`));
put('Prototype/src/sim/data.js', (s) => synergies(endOfCards(s), ''));
put('game/src/engine/runner.ts', (s) => once(s, '[1, 2, 3, 4, 5, 6]', '[1, 2, 3, 4, 5, 6, 7]'));
put('Prototype/src/sim/runner.js', (s) => once(s, '[1, 2, 3, 4, 5, 6]', '[1, 2, 3, 4, 5, 6, 7]'));
console.log('T7 is in both copies:', levels, 'levels, line', cards.reduce((a, c) => a + c.maxLevels * (c.consolidation ?? LINE / levels), 0), 'of', LINE);
