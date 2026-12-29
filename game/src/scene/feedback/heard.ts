// scene/feedback/heard.ts — what a tap has touched, for whoever lets it be heard (sound/play.ts).
//
// Each tier says so once per tap, where it has found out what is under the finger. In T6 the other
// galaxies answer, and it says when each of them does. Nobody may be listening: the sound is a file
// of its own that comes later, or never.

export interface Heard {
  /** What it is, by name. The same thing always has the same one: its tone hangs on it (sound/tones.ts). */
  of: string;
  /** Where on the screen, from 0 at the left to 1 at the right. May be a little outside. */
  x: number;
}
export interface Answer extends Heard {
  /** Seconds from now until it is there. */
  after: number;
}
export interface Ear {
  touched(thing: Heard): void;
  answered(all: readonly Answer[]): void;
}

let ear: Ear | null = null;
/** One listens at a time. null: nobody. */
export const listen = (by: Ear | null): void => void (ear = by);

export const touched = (of: string, x: number): void => ear?.touched({ of, x });
export const answered = (all: readonly Answer[]): void => ear?.answered(all);
