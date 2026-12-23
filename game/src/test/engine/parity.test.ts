// Dark Filaments — engine parity gate (scaffold plan §5.3).
//
// The proof that the TS port did not drift from the tuned prototype JS engine.
// Runs BOTH engines over a scenario battery and asserts byte-equality on the
// full returned objects (mass, levels, carry, consolidation, milestones).
//
// THIS IS THE GATE: it must be green before any Worker/store/scene/UI work
// proceeds. A red parity test means the TS port has a bug to find — not a
// tolerance to widen.
//
// This file holds the T1/T2 runs and the targeted scenarios. The slow full-tier
// runs live in parity.t3 / parity.t4.* so they run in parallel; the loader and
// the comparison are shared in parityHarness.ts.
//
// Tolerance (§5.3): EXACT toEqual first. The IIFE-strip did not reorder any
// operations — the TS bodies are line-for-line copies of the JS — so exact
// byte-equality is expected. No toBeCloseTo fallback was needed (see report).

import { describe, it, expect } from 'vitest';

// TS engine under test.
import * as tsRunner from '../../engine/runner';
import * as tsCore from '../../engine/core';
import { reconstructFromOfflineWindow as tsOffline } from '../../engine/offline';
import { UPGRADES as TS_UPGRADES } from '../../engine/data';
import type { Upgrade } from '../../engine/types';

import { itMatchesPrototype, proto, PARAMS, runBoth, yieldBetweenTests, type Any } from './parityHarness';

// A fresh canonical saved-state for the offline window scenario.
function freshT3SubhaloState(): Any {
  const levels = Object.fromEntries(TS_UPGRADES.map(u => [u.name, 0]));
  levels['Subhalo'] = 2;
  return {
    mass: 0,
    consolidation: 0,
    currentTier: 3,
    levels,
    carry: { allMps: 1.0, allMpc: 1.0, allAps: 1.0, carryMps: 50, carryMpc: 0, carryAps: 0 },
    consolidationThreshold: 6.25,
    consolidationHitMs: null,
    totalClicks: 0,
    sessionStart: 0,
    totalPausedMs: 0,
    massGainedClicks: 0,
    massGainedPassive: 0,
    massGainedAuto: 0,
    tickCount: 0,
    tierSnapshots: [{
      tier: 3, startMs: 0, thresholdHitMs: null, endMs: null,
      levelsAtEnd: null, massAtEnd: null, consolidationHitMs: null,
    }],
  };
}

yieldBetweenTests();

describe('engine parity — TS port vs prototype JS, byte-for-byte', () => {
  // --- runSimulation for the quick tiers, both modes --------------------
  for (const tier of [1, 2]) {
    for (const mode of ['completion', 'threshold'] as const) itMatchesPrototype(tier, mode);
  }

  // --- T2 with explicit carry-from a completed T1 -----------------------
  it('runSimulation T2 with carryFrom a completed T1: identical', async () => {
    const t1 = await runBoth(1, 'completion');
    const ts = tsRunner.runSimulation(PARAMS, { tier: 2, mode: 'completion', carryFrom: structuredClone(t1.ts.finalState) });
    const js = proto.runner.runSimulation(PARAMS, { tier: 2, mode: 'completion', carryFrom: structuredClone(t1.js.finalState) });
    expect(ts.headline).toEqual(js.headline);
    expect(ts.finalState).toEqual(js.finalState);
  });

  // --- computeRates direct: T3 state with Subhalo + synergy providers ---
  it('computeRates T3 with Subhalo + Pop II + Brown Dwarf: identical mps/mpc/aps', () => {
    const levels = Object.fromEntries(TS_UPGRADES.map(u => [u.name, 0]));
    levels['Subhalo'] = 3;
    levels['Population II'] = 7;
    levels['Brown Dwarf'] = 4;
    const state = { mass: 0, consolidation: 0, levels };
    const carry = { allMps: 1.5, allMpc: 1.2, allAps: 1.0, carryMps: 200, carryMpc: 5, carryAps: 1 };
    const params = { baseMpc: 0.00120 };
    const t3ts = TS_UPGRADES.filter((u: Upgrade) => u.tier === 3);
    const t3js = proto.data.UPGRADES.filter((u: Any) => u.tier === 3);
    const tsRates = tsCore.computeRates(state, t3ts, carry, params, TS_UPGRADES);
    const jsRates = proto.core.computeRates(state, t3js, carry, params, proto.data.UPGRADES);
    expect(tsRates).toEqual(jsRates);
  });

  // --- reconstructFromOfflineWindow pure-idle window --------------------
  it('reconstructFromOfflineWindow pure-idle (Subhalo hidden channel): identical', () => {
    const tsState = freshT3SubhaloState();
    const jsState = freshT3SubhaloState();
    const tsRes = tsOffline(tsState, 600, { cpm: 0, allowPurchases: false });
    const jsRes = proto.offline.reconstructFromOfflineWindow(jsState, 600, { cpm: 0, allowPurchases: false });
    expect(tsRes.newState).toEqual(jsRes.newState);
    expect(tsRes.milestones).toEqual(jsRes.milestones);
    expect(tsRes.buyLog).toEqual(jsRes.buyLog);
    expect(tsRes.endReason).toEqual(jsRes.endReason);
    expect(tsRes.ticks).toEqual(jsRes.ticks);
  });

  // --- reconstructFromOfflineWindow active window (allowPurchases) ------
  it('reconstructFromOfflineWindow active window crosses T1->T2: identical', () => {
    const tsState = (() => {
      const levels = Object.fromEntries(TS_UPGRADES.map(u => [u.name, 0]));
      return {
        mass: 0, consolidation: 0, currentTier: 1, levels,
        carry: { allMps: 1.0, allMpc: 1.0, allAps: 1.0, carryMps: 0, carryMpc: 0, carryAps: 0 },
        consolidationThreshold: 1.0, consolidationHitMs: null,
        totalClicks: 0, sessionStart: 0, totalPausedMs: 0,
        massGainedClicks: 0, massGainedPassive: 0, massGainedAuto: 0, tickCount: 0,
        tierSnapshots: [{ tier: 1, startMs: 0, thresholdHitMs: null, endMs: null, levelsAtEnd: null, massAtEnd: null, consolidationHitMs: null }],
      };
    })();
    const jsState = JSON.parse(JSON.stringify(tsState));
    const pp = { cpm: 100, engagement: 1.0, allowPurchases: true, mode: 'completion' as const, saveVpcThreshold: 1.5 };
    const tsRes = tsOffline(tsState, 900, pp);
    const jsRes = proto.offline.reconstructFromOfflineWindow(jsState, 900, pp);
    expect(tsRes.newState.currentTier).toBeGreaterThanOrEqual(2);
    expect(tsRes.newState).toEqual(jsRes.newState);
    expect(tsRes.milestones).toEqual(jsRes.milestones);
    expect(tsRes.buyLog).toEqual(jsRes.buyLog);
  });

  // --- composeCarryChain identical across a T1->T3 chain ----------------
  it('composeCarryChain at T3 from a completed T2: identical', async () => {
    const t2 = await runBoth(2, 'completion');
    const tsCarry = tsRunner.composeCarryChain(structuredClone(t2.ts.finalState), 3, TS_UPGRADES, { baseMpc: 1.0 }, tsCore);
    const jsCarry = proto.runner.composeCarryChain(structuredClone(t2.js.finalState), 3, proto.data.UPGRADES, { baseMpc: 1.0 }, proto.core);
    expect(tsCarry).toEqual(jsCarry);
  });

  // --- data parity: UPGRADES + DEFAULT_PARAMS + SAVE_VERSION lineage ----
  it('UPGRADES array is byte-identical to the prototype', () => {
    expect(TS_UPGRADES).toEqual(proto.data.UPGRADES);
  });
});
