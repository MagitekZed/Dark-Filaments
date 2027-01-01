// sound/ground/loudness.ts — how loud the ground is, and how far it swells within a visit. The passages are not meant: they are as loud
// as the owner's pieces.
//
// Three numbers. The dev panel can change them (dev/groundLoudness.ts), so that the owner finds them by ear: the ground looks here
// again and again while it plays. Because of the panel this file ends up in the main file of the build, also without it, and would take
// along whatever it imports.

/** `t1` and `t6`: dB against what the score asks, where the course of the game begins and at the high point. `swells`: so many dB up and
 *  down the weather of the score moves it. */
export interface Loudness { t1: number; t6: number; swells: number }
/** Measured, and not heard yet (sound-plan §11): each tier lies 3 to 4 dB under its passage, hardly a minute is louder than that, and T1
 *  begins about as loud as on the page where the owner found their sliders. Much louder T6 cannot be: the ceiling in play.ts would work often. */
export const BUILT_IN: Readonly<Loudness> = { t1: 5, t6: 1, swells: 1.4 };
export const LOUDNESS: Loudness = { ...BUILT_IN };

/** dB at a place on the course (course.ts), 0 to 6. It goes evenly from the one to the middle and on to the other. The middle lies half a dB
 *  above halfway. */
export function dBAt(course: number, { t1, t6 }: Loudness = LOUDNESS): number {
  const middle = (t1 + t6) / 2 + 0.5;
  return course < 3 ? t1 + ((middle - t1) * course) / 3 : middle + ((t6 - middle) * (Math.min(6, course) - 3)) / 3;
}
