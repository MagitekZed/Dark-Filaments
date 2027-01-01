// Do the game's engine and the prototype's agree on T7? Every number, what 500 random states give, and whole runs of the tier.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import * as core from '../copy/game/src/engine/core';
import * as runner from '../copy/game/src/engine/runner';
import { UPGRADES, DEFAULT_PARAMS as P } from '../copy/game/src/engine/data';
import { applyTierUp } from '../copy/game/src/workers/engineCore';
import type { At } from './play';
const require = createRequire(import.meta.url), dir = process.cwd().replace(/\\/g, '/') + '/copy/Prototype/src/sim/';
for (const f of ['data', 'core', 'strategy', 'runner', 'offline']) require(dir + f + '.js');
const proto = (globalThis as any).DF.sim, strip = (l: any[]) => l.map((u) => JSON.stringify(Object.fromEntries(Object.entries(u).filter(([k]) => !k.startsWith('desc')))));
console.log('numbers the same:', JSON.stringify(strip(proto.data.UPGRADES)) === JSON.stringify(strip(UPGRADES)));
const load = (w: string) => (JSON.parse(fs.readFileSync(`players/${w}.json`, 'utf8')) as At[]).map((a) => a.s), S = [...load('three_needed'), ...load('three_all'), ...load('free_any')];
const T7 = UPGRADES.filter((u) => u.tier === 7), p7 = proto.data.UPGRADES.filter((u: any) => u.tier === 7); let x = 7, off = 0, most = 0; const random = () => (x = (x * 48271) % 2147483647) / 2147483647;
for (let n = 0; n < 500; n++) { const s = structuredClone(S[n % S.length]); applyTierUp(s); for (const u of T7) s.levels[u.name] = Math.floor(random() * (u.maxLevels + 1)); const a = core.computeRates(s, T7, s.carry, { baseMpc: P.baseMpc }, UPGRADES), b = proto.core.computeRates(s, p7, s.carry, { baseMpc: P.baseMpc }, proto.data.UPGRADES); if (JSON.stringify(a) !== JSON.stringify(b)) off++; }
console.log('of 500 states different:', off);
for (const [who, mode] of [['three_needed', 'threshold'], ['three_all', 'completion']] as const) { const from = () => structuredClone({ tier: 7, mode, carryFrom: load(who)[1] }), a = runner.runSimulation({ cpm: 100, engagement: 1, saveVpcThreshold: 1.5, maxTicks: 400000 }, from()), b = proto.runner.runSimulation({ cpm: 100, engagement: 1, saveVpcThreshold: 1.5, maxTicks: 400000 }, from()); console.log(who, mode, 'the same:', JSON.stringify(a.finalState) === JSON.stringify(b.finalState), a.headline.exitReason, 'hours', (a.finalState.tick / 3600).toFixed(1)); }
// T1 to T6 as before: what comes in with T7's numbers in the code and nothing of T7 bought
{ let d = 0; for (const s0 of S) { const s = structuredClone(s0); const t6 = UPGRADES.filter((u) => u.tier === 6), old = core.computeRates(s, t6, s.carry, P, UPGRADES.filter((u) => u.tier < 7)), now = core.computeRates(s, t6, s.carry, P, UPGRADES); d = Math.max(d, Math.abs(now.mps / old.mps - 1)); applyTierUp(s); const then = core.computeRates(s, T7, s.carry, P, UPGRADES); most = Math.max(most, ...(['mps', 'mpc', 'aps', 'hand'] as const).map((k) => Math.abs(then[k] / now[k] - 1))); } console.log('T6 with T7 in the code, largest difference', d, '| on the way into T7', most); }
// what one level of each card gives to somebody without an extra and with all fifteen
for (const [name, ex] of [['no extra', false], ['all fifteen', true]] as const) { const s = structuredClone(load(ex ? 'three_all' : 'three_needed')[0]); for (const u of UPGRADES) if (u.completionist) s.levels[u.name] = ex ? u.maxLevels : 0; applyTierUp(s); const base = core.computeRates(s, T7, s.carry, P, UPGRADES).mps; console.log(name, T7.map((u) => { s.levels[u.name] = 1; const g = core.computeRates(s, T7, s.carry, P, UPGRADES).mps - base; s.levels[u.name] = 0; return u.name + ' ' + (g / 1e9).toFixed(4); }).join(', ')); }
