// both.js: the two sets together, as one instrument in one room. What is held in the middle (chord, air) is won from the owner's pieces (b.js).
// What rings (far, song) is glass made by the browser (a.js), of one family with the glass of the taps, and so is the deep (a.js): its overtones
// are what a small loudspeaker hears of it.

export const name = 'both together';
const MADE = new Set(['far', 'song', 'deep']);
/** dB. So much louder the tones of b.js have to be in the room of a.js, measured tone by tone. */
const IN_ROOM_A = 2;

/** Two sets that are ready become one. All of it stands in the room of a.js. */
export const join = (kitA, kitB) => ({
  name,
  makeRoom: kitA.makeRoom,
  play: (ctx, room, e) => (MADE.has(e.layer) ? kitA.play(ctx, room, e) : kitB.play(ctx, room, { ...e, db: e.db - kitA.louder(e) + IN_ROOM_A })),
});
