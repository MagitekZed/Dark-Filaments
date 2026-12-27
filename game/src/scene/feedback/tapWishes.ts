// scene/feedback/tapWishes.ts — how the taps of T5 and T6 differ from what is recommended, for as long as
// the owner tries them out. Only the dev panel changes these numbers (dev/TapTool.tsx).

export interface Wishes {
  /** Of what is recommended, 1 each: how many motes, how large they are, how far from the finger they fly,
   *  how long that takes, and how bright it all is. */
  many: number;
  large: number;
  far: number;
  long: number;
  bright: number;
  /** How far a wave of light runs from the touched place. At 1 it is the one there was before the motes. */
  wave: number;
  /** T6: how long the motes from the other galaxies take. */
  others: number;
  /** The taps as they were before the motes. */
  old: boolean;
}

export const RECOMMENDED: Readonly<Wishes> = { many: 1, large: 1, far: 1, long: 1, bright: 1, wave: 0, others: 1, old: false };
export const tapWishes: Record<5 | 6, Wishes> = { 5: { ...RECOMMENDED }, 6: { ...RECOMMENDED } };

/** If more motes are wished for, or slower ones, there has to be room for so many times as many at once: with
 *  the sliders at their ends and two taps a second, for AT_MOST times. */
export const AT_MOST = 2;
export const timesAsMany = ({ many, long, others }: Wishes): number => Math.min(AT_MOST, Math.max(1, many * Math.max(long, others)));
