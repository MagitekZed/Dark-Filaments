// Engine parity, T5 full runs (see parity.test.ts for what this gate means). They begin
// where a player who bought everything enters T5: the way there is compared in the other
// files, and every T5 upgrade gets bought.
import { describe, it, expect } from 'vitest';
import * as tsRunner from '../../engine/runner';
import { UPGRADES } from '../../engine';
import { PARAMS, proto, yieldBetweenTests } from './parityHarness';
import { MUCH } from './t5Arrivals';

yieldBetweenTests();

describe('engine parity — T5', () => {
  it.each(['completion', 'threshold'] as const)('runSimulation T5 %s: headline + finalState identical', (mode) => {
    const from = () => structuredClone({ tier: 5, mode, carryFrom: MUCH });
    const ts = tsRunner.runSimulation(PARAMS, from());
    const js = proto.runner.runSimulation(PARAMS, from());
    expect(ts.headline).toEqual(js.headline);
    expect(ts.finalState).toEqual(js.finalState);
    const kept = UPGRADES.filter((u) => u.tier === 5 && (mode === 'completion' || u.consolidation > 0));
    expect(kept.every((u) => ts.finalState.levels[u.name] > 0)).toBe(true);
  });
});
