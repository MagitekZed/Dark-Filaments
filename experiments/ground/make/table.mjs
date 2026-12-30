// table.mjs: which note is won from which second of which piece. The places come from find.mjs (strong, clean, even).
/** How strong an overtone may be at most, dB against the note itself. The fifth and the seventh are kept down: in C minor the fifth overtone
 *  of C is an E, a half tone beside the E flat. What is weaker in the recording stays as weak as it is. */
const DEEP = [0, -6, -10, -13, -30, -17, -38, -20, -32, -40, -46, -28];
const LOW = [0, -8, -13, -18, -34, -23, -42, -28, -38, -46, -50, -36];
const MIDDLE = [0, -12, -19, -26, -42, -34, -50, -42];
const HIGH = [0, -22, -32, -42, -54];
const TOP = [0, -32, -42];
const LONG = 65536;
export const NOTES = [
  // Where most of the score lies there is a second one, from the other piece.
  { name: 'C3-space', midi: 48, piece: 'space', at: [159.6, 162.6], loop: 17, caps: LOW },
  { name: 'G3-space', midi: 55, piece: 'space', at: [79.8, 82.4], loop: 16, caps: LOW },
  { name: 'C4-minor', midi: 60, piece: 'minor', at: [132.8, 135.8], loop: 19, caps: MIDDLE },
  { name: 'Eb4-space', midi: 63, piece: 'space', at: [100.2, 102.6], loop: 14, caps: MIDDLE },
  { name: 'G4-space', midi: 67, piece: 'space', at: [20.8, 23.2], loop: 15, caps: MIDDLE },
  { name: 'C5-minor', midi: 72, piece: 'minor', at: [63.6, 66.6], loop: 17, caps: HIGH },
  { name: 'Ab1', midi: 32, piece: 'minor', at: [250.8, 254.7], loop: 19, window: LONG, bed: -25, caps: DEEP },
  { name: 'C2', midi: 36, piece: 'minor', at: [208, 212.2], loop: 23, window: LONG, bed: -25, caps: DEEP },
  { name: 'Eb2', midi: 39, piece: 'minor', at: [10, 13.8], loop: 17, window: LONG, bed: -25, caps: DEEP },
  { name: 'G2', midi: 43, piece: 'minor', at: [80.5, 84.6], loop: 21, window: LONG, bed: -25, caps: DEEP },
  { name: 'Bb2', midi: 46, piece: 'space', at: [30.2, 33.6], loop: 16, window: LONG, caps: LOW },
  { name: 'C3', midi: 48, piece: 'minor', at: [67, 70], loop: 20, caps: LOW },
  { name: 'Eb3', midi: 51, piece: 'space', at: [21.2, 23.8], loop: 17, caps: LOW },
  { name: 'G3', midi: 55, piece: 'minor', at: [192, 195], loop: 19, caps: LOW },
  { name: 'Bb3', midi: 58, piece: 'space', at: [31, 33.2], loop: 14, caps: LOW },
  { name: 'C4', midi: 60, piece: 'space', at: [199.6, 202.2], loop: 16, caps: MIDDLE },
  { name: 'Eb4', midi: 63, piece: 'minor', at: [43.2, 46.2], loop: 17, caps: MIDDLE },
  { name: 'G4', midi: 67, piece: 'minor', at: [63.6, 66.8], loop: 19, caps: MIDDLE },
  { name: 'Bb4', midi: 70, piece: 'minor', at: [39.8, 42.4], loop: 14, caps: MIDDLE },
  { name: 'C5', midi: 72, piece: 'space', at: [19.8, 22.4], loop: 15, caps: HIGH },
  { name: 'D5', midi: 74, piece: 'space', at: [29.4, 31.7], loop: 13, caps: HIGH },
  { name: 'F5', midi: 77, piece: 'minor', at: [33.2, 35.8], loop: 16, caps: HIGH },
  { name: 'Bb5', midi: 82, piece: 'minor', at: [41.6, 44], loop: 13, caps: TOP },
  { name: 'Eb6', midi: 87, source: 86, piece: 'minor', at: [8, 11.2], loop: 14, caps: TOP },
  { name: 'C6', midi: 84, piece: 'minor', at: [80, 83.4], loop: 17, caps: TOP },
];
export const BREATHS = [
  { name: 'breath-C5', midi: 72, piece: 'minor', at: [155, 200], loop: 19 },
  { name: 'breath-F5', midi: 77, piece: 'minor', at: [103, 109], loop: 14 },
];
