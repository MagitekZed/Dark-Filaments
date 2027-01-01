// sound/ground/pitches.ts — the names of the notes, and how high they are. PURE.

export type Note = 'C' | 'Db' | 'D' | 'Eb' | 'E' | 'F' | 'Gb' | 'G' | 'Ab' | 'A' | 'Bb' | 'B';
/** Half tones above the C below. */
export const NOTES: readonly Note[] = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

/** 'Eb4' to 63. C4 is the C in the middle of a piano, A4 is 440 Hz. */
export const midiOf = (pitch: string): number => NOTES.indexOf(pitch.slice(0, -1) as Note) + 12 * (Number(pitch.at(-1)) + 1);
export const noteOf = (midi: number): Note => NOTES[midi % 12];
export const pitchOf = (midi: number): string => noteOf(midi) + (Math.floor(midi / 12) - 1);
export const hzOf = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

/** The five notes of the glass that answers taps (sound/tones.ts). */
export const FIVE: readonly Note[] = ['C', 'Eb', 'F', 'G', 'Bb'];
