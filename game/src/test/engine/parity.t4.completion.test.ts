// Engine parity, T4 completion full run (see parity.test.ts for what this gate means).
import { describe } from 'vitest';
import { itMatchesPrototype, yieldBetweenTests } from './parityHarness';

yieldBetweenTests();

describe('engine parity — T4 completion', () => {
  itMatchesPrototype(4, 'completion');
});
