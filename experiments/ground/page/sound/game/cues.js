// Stands in for the game's own cues.ts, so that glass.js can let any glass sound that the page wants: the "move" handed to
// glass.goOn() is a list of cues here, and all of them are due at once. How a cue is written: src/sound/cues.ts of the game.
export const due = (cues) => cues;
