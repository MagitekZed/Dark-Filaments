// ui/quietLines.ts — what the narrator says when nothing has been bought. There are no such
// lines yet, and where there is none the narrator keeps silent.

/** By tier: spoken after a quiet minute, at most one per visit, and each only once in a
 *  universe (narrator.ts). */
export const QUIET_LINES: Readonly<Record<number, readonly string[]>> = {};

/** Spoken on coming back after a minute or more, and after half a day or more: the longer
 *  the absence, the quieter the line. */
export const RETURN_LINES = { short: '', long: '' };
