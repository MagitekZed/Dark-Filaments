// Engine parity, T3 full runs (see parity.test.ts for what this gate means).
import { describe, it, expect } from 'vitest';
import { itMatchesPrototype, runBoth, yieldBetweenTests, HEAVY_RUN_TIMEOUT_MS } from './parityHarness';

yieldBetweenTests();

describe('engine parity — T3', () => {
  itMatchesPrototype(3, 'completion');
  itMatchesPrototype(3, 'threshold');

  // The run above only proves the Subhalo hidden channel (carryMpsMult) matches
  // if Subhalo was actually bought during it.
  it('runSimulation T3 completion exercises Subhalo carryMpsMult: identical', async () => {
    const { ts, js } = await runBoth(3, 'completion');
    expect(ts.finalState.levels['Subhalo']).toBeGreaterThan(0);
    expect(ts.finalState.levels['Subhalo']).toBe(js.finalState.levels['Subhalo']);
  }, HEAVY_RUN_TIMEOUT_MS);
});
