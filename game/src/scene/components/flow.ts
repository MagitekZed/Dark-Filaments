// components/flow.ts — the one pace of all that turns and flows in T5 and T6.
//
// Our disc goes round once in 157 seconds. In truth that takes about 227 million years where its arms and its
// stars go round together, 8.5 kpc out at 229 km/s. So a second stands for 1.45 million years, and what a thing
// really does in that time says how fast it goes here. What would race at that pace goes slower. Nothing goes faster.
//
// What flows keeps no time in seconds. It is told how far ROUND is round, 0 to 1, and everything in it goes
// round a whole number of times until then, so that the count starts over without a jump. (A shader's numbers get
// coarse if they are left to grow.) With less movement set it stands still. The great discs go on turning, as T4 and
// T5 always have.

/** Seconds after which all that flows is back where it began. */
export const ROUND = 3600;
/** What one km/s comes to in a second here, in kpc. */
export const KPC_PER_KMS = 1.45 * 1.0227e-3;

/** How fast all of it goes against that: 1 is as meant, 0 stands still. Only the dev panel changes it
 *  (dev/MotionTool.tsx), for as long as the owner looks for the right pace. */
export const pace = { t5: 1, t6: 1 };

/** So much farther round after `dt` seconds. */
export const onward = (round: number, dt: number): number => (round + dt / ROUND) % 1;
