// Engine parity, T5 full runs (see parity.test.ts for what this gate means). They begin
// where a player who bought everything enters T5: the way there is compared in the other
// files. He has most of the mass he needs with him, so the runs stay short.
import { describe, it, expect } from 'vitest';
import * as tsRunner from '../../engine/runner';
import { UPGRADES } from '../../engine';
import { HEAVY_RUN_TIMEOUT_MS, PARAMS, proto, yieldBetweenTests } from './parityHarness';
import { MUCH } from './t5Arrivals';

yieldBetweenTests();

describe('engine parity — T5', () => {
  it.each([['completion', 3e13], ['threshold', 1.2e12]] as const)('runSimulation T5 %s: headline + finalState identical', (mode, mass) => {
    const from = () => structuredClone({ tier: 5, mode, carryFrom: { ...MUCH, mass } });
    const ts = tsRunner.runSimulation(PARAMS, from());
    const js = proto.runner.runSimulation(PARAMS, from());
    expect(ts.headline).toEqual(js.headline);
    expect(ts.finalState).toEqual(js.finalState);
    const wanted = UPGRADES.filter((u) => u.tier === 5 && (mode === 'completion' || !u.completionist));
    expect(wanted.filter((u) => !ts.finalState.levels[u.name]).map((u) => u.name)).toEqual([]);
  }, HEAVY_RUN_TIMEOUT_MS);
});
