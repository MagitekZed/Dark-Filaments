// components/flow.ts — the pace of all that turns and flows in T5 and T6.
//
// Our disc goes round once in 157 seconds. In truth that takes about 227 million years where its arms and its
// stars go round together, 8.5 kpc out at 229 km/s. So in T5 a second stands for 1.45 million years, and what a thing
// really does in that time says how fast it goes here. What would race at that pace goes slower. Nothing goes faster.
//
// In T6 a second stands for 2.03 million years, 1.4 times as many: the owner tried it out and chose it (2026-12-30).
// Measured by that nothing goes faster than in truth there either. Only our own galaxy goes on as it did in T5, so
// against all others it is too slow, at five sevenths of their pace. Wherever a file of T6 says how many seconds
// something takes, that is at the pace of T5. In T6 it takes five sevenths of it.
//
// What flows keeps no time in seconds. It is told how far ROUND is round, 0 to 1, and everything in it goes
// round a whole number of times until then, so that the count starts over without a jump. (A shader's numbers get
// coarse if they are left to grow.) With less movement set it stands still. The great discs go on turning, as T4 and
// T5 always have.
//
// T6 is only faster at going through ROUND, which so is over there after 43 minutes. How often something goes round in
// it stays the same whole number.

/** Seconds after which all that flows is back where it began, at the pace of T5. */
export const ROUND = 3600;
/** What one km/s comes to in a second at that pace, in kpc. */
export const KPC_PER_KMS = 1.45 * 1.0227e-3;

/** T6 goes so many times as fast. */
export const FASTER_IN_T6 = 1.4;

/** So much farther round after `dt` seconds. */
export const onward = (round: number, dt: number): number => (round + dt / ROUND) % 1;
