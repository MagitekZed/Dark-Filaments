// Builds the numbers of T6 into both engines: the new fields, the eleven cards, T5's three
// numbers, and the checks. The numbers come from slate.json, one folder up.
//
//   node patch.mjs <folder>     the folder that holds game/ and Prototype/
//
// Give it a copy to try it, or the repository itself when T6 is really built. It writes
// nothing at all if one of the places it looks for is not there any more.

import fs from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const root = process.argv[2];
if (!root || !fs.existsSync(path.join(root, 'game/src/engine/data.ts'))) {
  console.log('node patch.mjs <folder that holds game/ and Prototype/>');
  process.exit(1);
}
const slatePath = [path.join(here, '../slate.json'), path.join(here, '../../slate.json')].find((f) => fs.existsSync(f));
const slate = JSON.parse(fs.readFileSync(slatePath, 'utf8'));
const G = 'game/src/';
const P = 'Prototype/src/sim/';

const files = new Map(); // path -> { text, crlf }
const missed = [];
function open(file) {
  if (!files.has(file)) {
    const raw = fs.readFileSync(path.join(root, file), 'utf8');
    files.set(file, { text: raw.replace(/\r\n/g, '\n'), crlf: raw.includes('\r\n') });
  }
  return files.get(file);
}
// Each entry: what stands there now, what comes instead, and how often it stands there.
function edit(file, list) {
  const f = open(file);
  for (const [from, to, times = 1] of list) {
    const found = f.text.split(from).length - 1;
    if (found !== times) missed.push(`${file}: ${found} instead of ${times} x ${JSON.stringify(from.slice(0, 90))}`);
    f.text = f.text.split(from).join(to);
  }
}
if (open(G + 'engine/data.ts').text.includes('---- Tier 6 Local Group ----')) {
  console.log('T6 is already in this game. Nothing was changed.');
  process.exit(1);
}

// ---- What a card gives, and when it comes ----------------------------------------------

const ownShare = (ts) => `// A card that gives everyone the same (sameForAll, from T6 on): what the bonuses of the tiers
// before its own would add to it is taken out again. \`before\` is their product.
${ts ? `function ownShare(u: Upgrade, before: number): number {` : `function ownShare(u, before) {`}
  return u.sameForAll ? 1 / before : 1;
}
`;
const isOpen = (ts) => `// A card that waits comes when the cards named under \`after\` are complete and those named
// under \`begun\` have at least one level.
${ts ? `function isOpen(u: Upgrade, levels: Record<string, number>, upgrades: Upgrade[]): boolean {` : `function isOpen(u, levels, upgrades) {`}
  ${ts ? `const reached = (names: string[] | undefined, complete: boolean) => (names || []).every((name) => {` : `const reached = (names, complete) => (names || []).every((name) => {`}
    const first = upgrades.find((x) => x.name === name);
    return !first || (levels[name] || 0) >= (complete ? first.maxLevels : 1);
  });
  return reached(u.after, true) && reached(u.begun, false);
}
`;
const inside = (code) => code.replace(/^(?=.)/gm, '  '); // the prototype's files are one step further in
const asExport = (code) => code.replace('\nfunction', '\nexport function');

const raised = (kind) => [
  `sum${kind} += selfContrib(N, u.base${kind}, u.add${kind}, u.self${kind}) * syn;`,
  `sum${kind} += selfContrib(N, u.base${kind}, u.add${kind}, u.self${kind}) * syn * ownShare(u, all${kind}Carry);`,
];
const ratesBefore = `return {
    mps: (carryMps * hiddenMpsFactor + sumMps) * allMps * allMpsCarry,
    mpc: (baseMpc + carryMpc + sumMpc) * allMpc * allMpcCarry,
    aps: (carryAps + sumAps) * allAps * allApsCarry,
  };`;
const ratesAfter = `const mps = (carryMps * hiddenMpsFactor + sumMps) * allMps * allMpsCarry;
  const mpc = (baseMpc + carryMpc + sumMpc) * allMpc * allMpcCarry;
  const aps = (carryAps + sumAps) * allAps * allApsCarry;
  // Only for the hand: a share of a second of everything that comes by itself. What pulls by
  // itself never gets it, and it counts for one tap a second.
  let share = 0;
  for (const u of providers) share += (u.handSec || 0) * (state.levels[u.name] || 0);
  return { mps, mpc, aps, hand: share * (mps + aps * mpc) };`;

edit(G + 'engine/core.ts', [
  ['  aps: number;\n}\n', `  aps: number;\n  /** What a tap of the hand adds to \`mpc\`, once a second. */\n  hand: number;\n}\n\n${asExport(ownShare(true))}\n${asExport(isOpen(true))}`],
  raised('Mps'), raised('Mpc'), raised('Aps'),
  [ratesBefore, ratesAfter],
]);
edit(P + 'core.js', [
  ['  // computeRates(state, upgrades, carry, params, synergyProviders?) — single-pass\n', `${inside(ownShare(false))}\n${inside(isOpen(false))}\n  // computeRates(state, upgrades, carry, params, synergyProviders?) — single-pass\n`],
  raised('Mps'), raised('Mpc'), raised('Aps'),
  [ratesBefore.replace(/\n/g, '\n  '), ratesAfter.replace(/\n/g, '\n  ')],
  ['    computeRates,\n', '    computeRates,\n    ownShare,\n    isOpen,\n'],
]);

// ---- What a tier hands on, and the hand in simulated play ---------------------------------

const handsOn = (indent, core) => {
  const line = (kind, extra = '') => `${indent}      base${kind} += ${core}.selfContrib(N, u.base${kind}, u.add${kind}, u.self${kind}) * syn${extra};\n`;
  const own = (kind) => ` * ${core}.ownShare(u, before.${kind.toLowerCase()})`;
  const share = `${indent}    const share = shareInCarry(priorT, priorFinal.levels, allUpgrades, ${core});\n`;
  return [
    [share, `${share}${indent}    const before = { mps: allMps, mpc: allMpc, aps: allAps };\n`],
    [line('Mps', ' * share') + line('Mpc') + line('Aps'), line('Mps', ` * share${own('Mps')}`) + line('Mpc', own('Mpc')) + line('Aps', own('Aps'))],
    ['const TIERS_IMPLEMENTED = [1, 2, 3, 4, 5];', 'const TIERS_IMPLEMENTED = [1, 2, 3, 4, 5, 6];'],
    ['clickInc = mpc * p.cpm / 60 * effEngagement;', 'clickInc = mpc * p.cpm / 60 * effEngagement + rates.hand * Math.min(1, p.cpm / 60 * effEngagement);'],
  ];
};
edit(G + 'engine/runner.ts', handsOn('', 'coreMod'));
edit(P + 'runner.js', handsOn('  ', 'core'));
for (const file of [G + 'engine/offline.ts', P + 'offline.js']) edit(file, [
  ['const clickInc = mpc * cpm / 60 * effEngagement;', 'const clickInc = mpc * cpm / 60 * effEngagement + rates.hand * Math.min(1, cpm / 60 * effEngagement);'],
]);

// ---- The simulated buyers and the dev tools (strategy keeps its own copies of core's functions)

const buyers = (ts) => {
  const step = ts ? (code) => code : inside;
  const own = (kind, times) => { const s = `selfContrib(N, uu.base${kind}, uu.add${kind}, uu.self${kind})`; return [s, `${s} * ownShare(uu, carry.all${kind})`, times]; };
  const next = (kind) => { const s = `const dSelf = marginalSelf(u.base${kind}, u.add${kind}, u.self${kind})`; return [`${s};`, `${s} * ownShare(u, carry.all${kind});`]; };
  const find = `${ts ? '' : '  '}// Look up an upgrade by name (small-list linear scan; N is tiny).\n`;
  const maxed = ts ? 'if (lvl >= (u as Upgrade).maxLevels) continue;\n      const c = ' : 'if (lvl >= u.maxLevels) continue;\n        const c = ';
  return [
    [find, `${step(ownShare(ts))}\n${step(isOpen(ts))}\n${find}`],
    own('Mps', 2), own('Mpc', 3), own('Aps', 3),
    next('Mps'), next('Mpc'), next('Aps'),
    ['value += u.baseMps * gMps * carry.allMps;', 'value += u.baseMps * gMps * carry.allMps * ownShare(u, carry.allMps);'],
    ['value += u.baseMpc * gMpc * carry.allMpc * (cpm / 60 * engagement + aps);', 'value += u.baseMpc * gMpc * carry.allMpc * ownShare(u, carry.allMpc) * (cpm / 60 * engagement + aps);'],
    ['costs[u.name] = nextCost(u, state.levels[u.name] || 0);', 'costs[u.name] = isOpen(u, state.levels, upgrades) ? nextCost(u, state.levels[u.name] || 0) : null;'],
    [`${maxed}nextCost(${ts ? 'u as Upgrade' : 'u'}, lvl);`, `${maxed}costs[name];`],
  ];
};
edit(G + 'engine/strategy.ts', buyers(true));
edit(P + 'strategy.js', buyers(false));

// ---- The live game ----------------------------------------------------------------------

edit(G + 'engine/types.ts', [
  ['  completionist: boolean;\n  /** What', `  completionist: boolean;
  /** What it gives is the same for everyone: the bonuses of earlier tiers do not raise it. */
  sameForAll?: boolean;
  /** Its card comes when these cards of the same tier are complete. */
  after?: string[];
  /** And when each of these cards of the same tier has at least one level. */
  begun?: string[];
  /** Only for the hand: what one tap adds for each level, as a share of a second of everything
   *  that comes by itself. It counts for one tap a second. */
  handSec?: number;
  /** What`],
  ['  aps: number;\n  currentTier: number;', '  aps: number;\n  hand: number; // what a tap adds to mpc once a second (0 without an upgrade for it)\n  handFree: boolean; // whether the next tap gets it\n  open: string[]; // the cards that have come\n  currentTier: number;'],
]);
edit(G + 'workers/engineCore.ts', [
  ['  count: number,\n): EngineState {', '  count: number,\n  handTaps = Math.min(count, 1),\n): EngineState {'],
  ['const inc = rates.mpc * count;', 'const inc = rates.mpc * count + rates.hand * handTaps;'],
  ["reason: 'unaffordable' | 'maxed' | 'unknown' };", "reason: 'unaffordable' | 'maxed' | 'unknown' | 'waits' };"],
  ["  if (!u) return { ok: false, upgrade: upgradeName, reason: 'unknown' };", "  if (!u) return { ok: false, upgrade: upgradeName, reason: 'unknown' };\n  if (!core.isOpen(u, s.levels, activeUpgrades)) return { ok: false, upgrade: upgradeName, reason: 'waits' };"],
  ['  applyClick(state, active, DEFAULT_PARAMS, taps);', '  applyClick(state, active, DEFAULT_PARAMS, taps, Math.min(taps, seconds));'],
  ['return activeUpgradesFor(s.currentTier).some((u) => canAfford(', 'return activeUpgradesFor(s.currentTier).some((u) => core.isOpen(u, levels, UPGRADES) && canAfford('],
  ['  tapsCounted: number,\n): EngineSnapshot {', '  tapsCounted: number,\n  handFree = true,\n): EngineSnapshot {'],
  ['  const affordable: string[] = [];\n  for (const u of activeUpgrades) {', '  const affordable: string[] = [];\n  const open = activeUpgrades.filter((u) => core.isOpen(u, s.levels, activeUpgrades));\n  for (const u of open) {'],
  ['    aps: rates.aps,\n    currentTier', '    aps: rates.aps,\n    hand: rates.hand,\n    handFree,\n    open: open.map((u) => u.name),\n    currentTier'],
]);
edit(G + 'workers/protocol.ts', [["'unaffordable' | 'maxed' | 'unknown'", "'unaffordable' | 'maxed' | 'unknown' | 'waits'"]]);
edit(G + 'workers/engine.worker.ts', [
  ['  tapsCounted: number;\n  // One-shot', '  tapsCounted: number;\n  // Whether a tap in this second gets what only the hand gives.\n  handFree: boolean;\n  // One-shot'],
  ['  tapsCounted: 0,\n  recentPurchase', '  tapsCounted: 0,\n  handFree: true,\n  recentPurchase'],
  ['rt.offlineReturn, rt.tapsCounted,\n', 'rt.offlineReturn, rt.tapsCounted, rt.handFree,\n'],
  ['  rt.nextTickAt += due * rt.coreIntervalMs;\n', '  rt.nextTickAt += due * rt.coreIntervalMs;\n  if (due > 0) rt.handFree = true;\n'],
  ['      applyClick(rt.state, rt.activeUpgrades, rt.params, count);\n', '      applyClick(rt.state, rt.activeUpgrades, rt.params, count, rt.handFree ? 1 : 0);\n      rt.handFree = false;\n'],
]);

// ---- The numbers, in the shape the other tiers have. What the narrator says of them (desc)
// comes from the texts and is not written here.

const dec = (x, digits) => (+x.toFixed(digits) === x ? x.toFixed(digits) : String(x));
const list = (names) => `[${names.map((n) => JSON.stringify(n)).join(', ')}]`;
const card = (u) => `{ name: ${JSON.stringify(u.name)}, tier: ${u.tier}, initCost: ${u.initCost}, costGrowth: ${dec(u.costGrowth, 2)}, maxLevels: ${u.maxLevels}, consolidation: ${u.consolidation},
  baseMps: ${u.baseMps}, addMps: ${u.addMps}, selfMps: ${dec(u.selfMps, 1)},
  baseMpc: ${u.baseMpc}, addMpc: ${u.addMpc}, selfMpc: ${dec(u.selfMpc, 1)},
  baseAps: ${u.baseAps}, addAps: ${u.addAps}, selfAps: ${dec(u.selfAps, 1)},
  allMps: ${dec(u.allMps, 2)}, allMpc: ${dec(u.allMpc, 2)}, allAps: ${dec(u.allAps, 2)},
  synergies: [],
${u.sameForAll ? '  sameForAll: true,\n' : ''}${u.handSec ? `  handSec: ${u.handSec},\n` : ''}${u.after ? `  after: ${list(u.after)},\n` : ''}${u.begun ? `  begun: ${list(u.begun)},\n` : ''}  completionist: ${u.completionist} },
`;
const head = `
// ---- Tier 6 Local Group ----
// Scale: the group weighs about 5 × 10^12 M☉. Andromeda costs that and is the dearest thing
// anybody needs; every extra costs more.
//
// Progress line: 7.65625 (Magellanic Clouds) + 8 × 2.5 (Dwarf Galaxies) + 30 (Andromeda)
// + 20 (Triangulum) + 4 × 5 (Council of Giants) = 97.65625 = 1.0 × 2.5^5.
//
// The bonuses of T1 to T5 do not raise what these cards give (sameForAll). The list comes in
// two parts, before and after Andromeda (after, begun). Council of Giants gives nothing here;
// its synergy goes to one card of T7 and is added with T7.
`;
const known = new Set(['name', 'tier', 'initCost', 'costGrowth', 'maxLevels', 'consolidation', 'baseMps', 'addMps', 'selfMps', 'baseMpc', 'addMpc', 'selfMpc', 'baseAps', 'addAps', 'selfAps', 'allMps', 'allMpc', 'allAps', 'synergies', 'completionist', 'sameForAll', 'handSec', 'after', 'begun']);
for (const u of slate.upgrades) for (const k of Object.keys(u)) if (!known.has(k) || (k === 'synergies' && u[k].length)) missed.push(`slate.json: this script does not know ${k} of ${u.name}`);
for (const [file, step] of [[G + 'engine/data.ts', inside], [P + 'data.js', (code) => inside(inside(code))]]) {
  const f = open(file);
  for (const [name, change] of Object.entries(slate.t5Changes)) {
    for (const [field, { from, to }] of Object.entries(change)) {
      const start = f.text.indexOf(`{ name: "${name}"`);
      const at = start < 0 ? -1 : f.text.indexOf(`${field}: ${from},`, start);
      if (at < 0 || at > start + 200) { missed.push(`${file}: ${name} ${field} ${from}`); continue; }
      f.text = f.text.slice(0, at) + `${field}: ${to},` + f.text.slice(at + `${field}: ${from},`.length);
    }
  }
  const last = f.text.indexOf('{ name: "Dark Matter Halo"');
  const end = f.text.indexOf('" },\n', last) + '" },\n'.length;
  if (last < 0 || end < last) { missed.push(`${file}: the end of T5's cards`); continue; }
  f.text = f.text.slice(0, end) + step(head + slate.upgrades.map(card).join('')) + f.text.slice(end);
}
const levels = slate.t5Changes['Galactic Rotation'].maxLevels;
edit(G + 'engine/data.ts', [[
  `Their ${levels.from} levels bound that: with\n  // 50 the rate at the end would be twice as high. Galactic Coupling`,
  `Their ${levels.to} levels bound that.\n  // Galactic Coupling`,
]]);

// ---- The checks -------------------------------------------------------------------------

const T = G + 'test/engine/';
edit(T + 'dev_jumps.test.ts', [
  ['expect(playToTier(freshEngineState(0), 6)).toBeNull();', 'expect(playToTier(freshEngineState(0), 7)).toBeNull();'],
  ['expect([1, 2, 3, 4, 5].map(offered)).toEqual([true, true, true, true, false]);', 'expect([1, 2, 3, 4, 5, 6].map(offered)).toEqual([true, true, true, true, true, false]);'],
  ['currentTier: 5, levels: everything, consolidation: 40, consolidationThreshold: 2.5 ** 4 };', 'currentTier: 6, levels: everything, consolidation: 100, consolidationThreshold: 2.5 ** 5 };'],
  ['.toEqual([sec, 5, everything]);', '.toEqual([sec, 6, everything]);'],
]);
edit(T + 'profiles_smoke.test.ts', [["(5 today)',\n    harness.parseTargetTier(null) === 5);", "(6 today)',\n    harness.parseTargetTier(null) === 6);"]]);
if (fs.existsSync(path.join(root, 'Prototype/src/test/profiles_smoke.js'))) {
  edit('Prototype/src/test/profiles_smoke.js', [["(5 today)',\n    harness.parseTargetTier(null) === 5);", "(6 today)',\n    harness.parseTargetTier(null) === 6);"]]);
}
edit(T + 'parity.t5.test.ts', [["[['completion', 3e13],", "[['completion', 1e13],"]]); // with 3e13 he skips four cards of the quieter T5
edit(T + 'progress_line.test.ts', [['.toEqual([0, 29, 36, 38, 39]);', '.toEqual([0, 29, 36, 38, 39, 40]);']]);

if (missed.length) {
  console.log(`Nothing was changed. ${missed.length} places were not found:\n  ${missed.join('\n  ')}`);
  process.exit(1);
}
for (const [file, { text, crlf }] of files) fs.writeFileSync(path.join(root, file), crlf ? text.replace(/\n/g, '\r\n') : text);
for (const name of ['t6.test.ts', 't6Arrivals.ts']) fs.copyFileSync(path.join(here, name), path.join(root, T, name));
console.log(`T6 is built into ${files.size} files of ${root}, with t6.test.ts and t6Arrivals.ts beside the other checks.`);
