// sound/ground/ways.ts — what the course of the game changes in the music, and what the taste of whoever listens does. PURE.
//
// The course: 0 the sun, 6 the high point, 10 the last tier (course.ts says where the game stands). Every table is a line through a
// few points: [course, value].

export type Points = ReadonlyArray<readonly [course: number, value: number]>;
export function along(points: Points, course: number): number {
  let a = points[0];
  if (course <= a[0]) return a[1];
  for (const b of points) {
    if (course <= b[0]) return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (course - a[0])) / (b[0] - a[0]);
    a = b;
  }
  return a[1];
}

/** Seconds, on the average. */
export const TIME = {
  chord: [[0, 62], [3, 52], [6, 42], [8, 52], [10, 72]],
  section: [[0, 165], [6, 235], [8, 180], [9, 140], [10, 95]],
  /** The silence after a section. */
  rest: [[0, 20], [3, 17], [6, 14], [7, 20], [8, 30], [9, 48], [10, 80]],
} satisfies Record<string, Points>;
/** All cycles are longer or shorter by this. */
export const SLOWER: Points = [[0, 1.15], [6, 0.92], [8, 1.1], [10, 1.6]];
/** Tones that may be there at once, all layers together. */
export const MOST: Points = [[0, 5], [3, 8], [6, 11], [7, 10], [8, 9], [9, 6], [10, 3]];
/** dB. */
export const LOUD: Points = [[0, -3.5], [3, -2.5], [5, -1.4], [6, -0.2], [7, -1.4], [8, -2.4], [9, -3.2], [10, -3.5]];
export const BRIGHT: Points = [[0, 0.3], [3, 0.42], [6, 0.68], [7, 0.48], [8, 0.32], [9, 0.22], [10, 0.14]];
export const COLD: Points = [[0, 0], [5, 0.05], [6, 0.08], [7, 0.36], [8, 0.62], [9, 0.8], [10, 0.95]];
export const FAR: Points = [[0, 0.65], [6, 1], [10, 1.15]];
/** Nameless single tones in a minute, and between which heights. */
export const LIGHTS: Points = [[0, 1.3], [2, 2], [5, 3.2], [6, 2.4], [7, 1], [8, 0.3], [9, 0]];
export const LIGHTS_FROM: Points = [[0, 58], [6, 60]], LIGHTS_TO: Points = [[0, 74], [3, 80], [6, 87]];
/** How large a part of the turns of the places is heard. */
export const HEARD: Points = [[5.4, 0.16], [6, 0.24], [7, 0.28], [8, 0.36], [9, 0.42], [10, 0.42]];
/** Seconds between two beginnings of a melody, at least, and how many tones one has. */
export const APART: Points = [[0, 210], [6, 130], [8, 220], [9, 330], [10, 600]];
export const SONG: Points = [[0, 3.4], [6, 4.6], [7, 3.6], [8, 2.8], [9, 1.8], [10, 1]];

export interface ChordVoice {
  every: number;
  pan: number;
  /** Where it likes to be. */
  home: Points;
  /** How surely it sings at its turn. */
  there: Points;
}
/** The voices of the chords. In the end the middle is empty: there is something low, something thin and high, and nothing between. */
export const VOICES: readonly ChordVoice[] = [
  { every: 23.3, pan: -0.12, home: [[0, 50], [6, 48], [10, 48]], there: [[0, 0.95], [6, 0.95], [8, 0.85], [10, 0.6]] },
  { every: 19.1, pan: 0.28, home: [[0, 56], [6, 55], [10, 55]], there: [[0, 0.9], [4, 0.9], [6, 0.98], [8, 0.7], [9, 0.4], [10, 0]] },
  { every: 27.7, pan: -0.38, home: [[0, 62], [6, 62], [10, 62]], there: [[0, 0.6], [3, 0.72], [5, 0.85], [6, 1], [8, 0.55], [9, 0.25], [10, 0]] },
  { every: 31.3, pan: 0.45, home: [[0, 65], [6, 68], [10, 67]], there: [[0, 0.15], [3, 0.42], [5, 0.7], [6, 1], [8, 0.5], [10, 0.12]] },
  { every: 36.7, pan: -0.55, home: [[0, 67], [6, 73], [10, 74]], there: [[0, 0], [3, 0.16], [5, 0.55], [6, 0.95], [8, 0.45], [10, 0.35]] },
  { every: 41.9, pan: 0.6, home: [[0, 70], [6, 79], [10, 79]], there: [[0, 0], [3, 0], [5, 0.3], [6, 0.88], [8, 0.25], [10, 0]] },
];
/** How often a voice takes a breath between two of its tones. */
export const BREATHS: Points = [[0, 0.3], [6, 0.12], [8, 0.3], [10, 0.5]];
/** How gladly the voices come and go together: least at the high point, where it is to be full. */
export const WAVES: Points = [[0, 1], [3, 0.9], [6, 0.6], [8, 1]];

interface Section {
  /** How often its voices come and go together, as one breath of 25 to 50 seconds. Two of three such waves hand a tone or two over to the
   *  next one, the third sinks nearly into silence. Otherwise each voice goes its own way, and the whole only drifts. */
  waves: number;
  /** How much of each layer, and which voices sing. */
  deep: number;
  air: number;
  far: number;
  song: number;
  voices: readonly number[];
  often: Points;
}
/** What a section is made of. */
const SECTION_TABLE = {
  wide: { waves: 0.8, deep: 1, air: 0.4, far: 0.7, song: 0.05, voices: [1, 1, 1, 1, 1, 1], often: [[0, 0.6], [4, 0.9], [6, 3.4], [8, 0.6], [9.5, 0]] },
  glow: { waves: 0.65, deep: 0, air: 0.8, far: 0.5, song: 0.08, voices: [0, 0.8, 1, 1, 1, 0.8], often: [[0, 0.9], [6, 1.5], [8, 0.8], [10, 0.3]] },
  depth: { waves: 0.55, deep: 1, air: 0, far: 0.4, song: 0, voices: [1, 1, 0.2, 0, 0, 0], often: [[0, 1], [6, 0.4], [8, 0.9], [10, 0.8]] },
  lights: { waves: 0.4, deep: 0.35, air: 0.7, far: 1.7, song: 0, voices: [0, 0.4, 0.5, 0.4, 0.3, 0], often: [[0, 0.5], [6, 0.8], [8, 1.1], [10, 0.9]] },
  song: { waves: 0.35, deep: 0.6, air: 0.3, far: 0.25, song: 1, voices: [0.9, 0.8, 0.4, 0.5, 0, 0], often: [[0, 0.8], [6, 0.9], [8, 0.6], [10, 0.12]] },
  breath: { waves: 0, deep: 0.15, air: 1, far: 0.5, song: 0, voices: [0.35, 0.3, 0.35, 0.3, 0.3, 0], often: [[0, 0.5], [6, 0.2], [8, 0.9], [10, 1]] },
} satisfies Record<string, Section>;
export type SectionKind = keyof typeof SECTION_TABLE;
export const SECTIONS: Readonly<Record<SectionKind, Section>> = SECTION_TABLE;
export const SECTION_KINDS = Object.keys(SECTIONS) as SectionKind[];

export type Layer = 'deep' | 'chord' | 'air' | 'far' | 'song';
/** LUFS of one tone of a layer while it stands. */
export const LEVEL: Readonly<Record<Layer, number>> = { deep: -25.5, chord: -28, air: -37, far: -30, song: -28 };

// ─── Taste ───

/** How full, how warm, how much silence, how wide the room, how fast it changes. 0 to 1 each. */
export interface Taste { full: number; warm: number; silence: number; room: number; pace: number }
/** The owner's own, in every tier (2026-12-30). */
export const OWNERS_TASTE: Readonly<Taste> = { full: 0.75, warm: 0.4, silence: 0.4, room: 0.7, pace: 0.55 };

/** `low` at 0, 1 in the middle, `high` at 1. */
export const bend = (x: number, low: number, high: number) => (x < 0.5 ? low + (1 - low) * x * 2 : 1 + (high - 1) * (x - 0.5) * 2);
/** With all at 0.5 everything is exactly as it is written above. */
export function flavorOf({ full = 0.5, warm = 0.5, silence = 0.5, room = 0.5, pace = 0.5 }: Partial<Taste>) {
  return {
    /** Tones at once, how surely a voice sings, and single tones. */
    most: bend(full, 0.45, 1.3),
    sure: (p: number) => (full <= 0.5 ? p * bend(full, 0.35, 1) : 1 - (1 - Math.min(1, p)) ** bend(full, 1, 2.6)),
    lights: bend(full, 0.3, 2.4),
    db: (0.5 - full) * 3,
    /** How much of a layer a kind of section has: fuller, and what would be left out joins in. */
    share: (w: number) => w + (1 - w) * Math.max(0, full - 0.5) * 1.3,
    bright: (warm - 0.5) * 0.4,
    cold: (0.5 - warm) * 0.9,
    rest: bend(silence, 0.1, 3.2),
    section: bend(silence, 1.6, 0.5),
    breaths: (silence - 0.5) * 0.5,
    pan: bend(room, 0.35, 1.25),
    far: (room - 0.5) * 0.5,
    fast: 2 ** ((pace - 0.5) * 1.9),
  };
}
