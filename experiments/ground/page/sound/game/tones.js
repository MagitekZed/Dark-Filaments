// The game's own src/sound/tones.ts, without its types. Made by page-work/compile.mjs, not to be changed here.
const HALF_TONES = { C: 0, Eb: 3, F: 5, G: 7, Bb: 10 };
const noteOf = (pitch) => pitch.slice(0, -1);
const numberOf = (pitch) => HALF_TONES[noteOf(pitch)] + 12 * (Number(pitch.at(-1)) + 1);
const hzOfNumber = (n) => 440 * 2 ** ((n - 69) / 12);
const hzOf = (pitch) => hzOfNumber(numberOf(pitch));
const SHINE = { C: 19, Eb: 14, F: 14, G: 17, Bb: 14 };
const FIFTH = { C: 7, Eb: 7, F: 7, G: 5, Bb: 7 };
const KINDS = {
  // Tapped most of all, for hours: round, with its octave as strong as itself and hardly any overtone.
  sun: { up: 0.045, ring: 1.05, loud: 0.85, shine: 0.05, octave: 0.9 },
  great: { up: 0.05, ring: 1.5, loud: 1, shine: 0.12, beat: 0.35 },
  big: { up: 0.045, ring: 1.25, loud: 1.1, shine: 0.16 },
  world: { up: 0.035, ring: 0.95, loud: 1, shine: 0.2 },
  star: { up: 0.03, ring: 0.8, loud: 0.85, shine: 0.2 },
  // A star that swells and sinks.
  pulse: { up: 0.04, ring: 1, loud: 0.9, shine: 0.14, beat: 1.1 },
  // Many old stars at once.
  many: { up: 0.07, ring: 1.1, loud: 0.95, shine: 0.1, beat: 0.8 },
  small: { up: 0.035, ring: 0.65, loud: 0.7, shine: 0.12 },
  gas: { up: 0.2, ring: 1, loud: 0.95, shine: 0.04, air: 0.5 },
  // Gas in which stars are being born.
  birth: { up: 0.09, ring: 0.85, loud: 0.8, shine: 0.16, air: 0.35 },
  dark: { up: 0.28, ring: 1.1, loud: 0.48, shine: 0.03, beat: -2, air: 0.7 },
  // What is only the sky behind everything.
  black: { up: 0.12, ring: 0.9, loud: 0.55, shine: 0.03, air: 0.5 },
  far: { up: 0.11, ring: 1.3, loud: 1, shine: 0.08, beat: 0.4, far: true }
};
const THINGS = {
  // T1. The planets from the sun outward, the largest deepest.
  sun: ["sun", "C3"],
  body: ["world", "F5", "Bb4", "G4", "C5", "F3", "Bb3", "Eb4", "Bb5"],
  belt: ["small", "Eb5", "G5"],
  comet: ["birth", "G5"],
  nothing: ["black", "G3"],
  // T2. Fourteen stars of the field, the sun's partner, the companion of the last one, and five that hardly glow.
  light: ["star", "C5", "G4", "Eb5", "Bb4", "F5", "C5", "G5", "Eb4", "Bb4", "F5", "C4", "F4", "Eb4", "F4", "G3", "C5", "G4", "Bb5", "F5", "C6", "G5", "Eb6"],
  gas: ["gas", "F4", "C4"],
  cluster: ["many", "Bb4"],
  bubble: ["gas", "F3"],
  // T3
  pulsator: ["pulse", "C5", "F5", "Eb5", "Bb4", "G5", "C6", "F5", "G4", "Bb5", "Eb5", "C5", "G5", "F4", "Bb5"],
  "Orphan Stream": ["gas", "Eb5"],
  "Sagittarius Stream": ["gas", "Bb4"],
  lens: ["far", "C6"],
  cloud: ["many", "G4"],
  space: ["black", "C4"],
  // T4 and T5
  nucleus: ["big", "C3"],
  center: ["great", "C3"],
  sgrB2: ["birth", "F4"],
  globular: ["many", "Eb5"],
  dwarf: ["world", "G4"],
  region: ["birth", "C5", "G5", "Eb5", "Bb4", "F5", "C6", "G4", "Bb5", "F5", "Eb5", "G5", "C5", "Bb5"],
  arm: ["big", "C4"],
  dust: ["gas", "Bb3"],
  disc: ["black", "F3"],
  bar: ["big", "F3"],
  beside: ["dark", "F3"],
  "fermi-bubbles": ["gas", "C4"],
  // Nearly all of T5's black sky is called this once it is bought, and nothing on the screen says so.
  "dark-matter-halo": ["dark", "F3"],
  // T6
  andromeda: ["great", "F3"],
  "milky-way": ["big", "C4"],
  triangulum: ["big", "G4"],
  "large-cloud": ["world", "C5"],
  "small-cloud": ["pulse", "F5"],
  "NGC 4945": ["far", "G3"],
  "Centaurus A": ["far", "F3"],
  Circinus: ["far", "Bb3"],
  "Messier 83": ["far", "Eb4"],
  stream: ["gas", "Eb4"],
  hydrogen: ["gas", "G4"],
  // The one the player hears in Settings.
  sample: ["big", "C4"]
};
const APART = {
  gas: ["dark", "C3"],
  cloud0: ["gas", "C4"],
  cloud1: ["gas", "F4"],
  cloud2: ["gas", "Bb3"],
  cloud3: ["gas", "Eb4"],
  cloud4: ["gas", "G4"],
  "Antlia II": ["gas", "Eb4"],
  "NGC 147": ["pulse", "Bb5"]
};
const SMALL = [
  ["Eb4", "ngc-6822"],
  ["F4", "ic-10"],
  ["Bb4", "NGC 205 (Messier 110)", "NGC 185"],
  ["G5", "Messier 32", "IC 1613", "NGC 3109", "Sextans B"],
  ["Bb5", "WLM (Wolf-Lundmark-Melotte)", "Sextans A", "Sagittarius Dwarf", "Andromeda VII (Cassiopeia Dwarf)"],
  ["C6", "Fornax Dwarf", "Cassiopeia III (Andromeda XXXII)", "UGC 4879 (VV 124)", "Pegasus Dwarf Irregular", "Leo A", "Leo I", "Sagittarius Dwarf Irregular"],
  ["Eb6", "Andromeda II", "Andromeda I", "Andromeda VI (Pegasus Dwarf)", "Lacerta I (Andromeda XXXI)", "Cetus Dwarf", "Sculptor Dwarf", "Aquarius Dwarf (DDO 210)", "Antlia Dwarf", "Andromeda XIX", "Phoenix Dwarf", "Andromeda XXIII", "Antlia B", "Cassiopeia II (Andromeda XXX)"],
  ["F6", "LGS 3 (Pisces Dwarf)", "Leo II", "Andromeda III", "Tucana Dwarf", "Carina Dwarf", "Andromeda V", "Andromeda XVIII", "Andromeda XXV", "Andromeda XXI", "Ursa Minor Dwarf", "Draco Dwarf", "Perseus I (Andromeda XXXIII)", "Canes Venatici I", "Sextans Dwarf", "Andromeda IX", "Andromeda XIV"],
  ["G6", "Crater II", "Leo T", "Andromeda XXVII", "Andromeda XVI", "Eridanus II", "Andromeda XXII", "Triangulum IV", "Pisces VII (Triangulum III)", "Andromeda XXXVI"]
];
const SMALL_ONES = new Map(SMALL.flatMap(([pitch, ...names]) => names.map((name) => [name, pitch])));
const ALSO = { "Ursa Minor": "Ursa Minor Dwarf", Carina: "Carina Dwarf" };
const numberFor = (name) => [...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
const own = (table, name) => Object.hasOwn(table, name) ? table[name] : void 0;
const isKnown = (of) => {
  const name = ALSO[of] ?? of, [, counted] = /^([a-z]+)\d+$/.exec(name) ?? [];
  return !!(own(APART, name) ?? own(THINGS, name) ?? (counted && own(THINGS, counted))) || SMALL_ONES.has(name);
};
function find(of) {
  const name = ALSO[of] ?? of, single = own(APART, name) ?? own(THINGS, name), small = SMALL_ONES.get(name);
  if (single) return [single[0], single[1]];
  if (small) return [numberOf(small) < numberOf("Bb4") ? "world" : "small", small];
  const [, counted, which] = /^([a-z]+)(\d+)$/.exec(name) ?? [], row = counted ? own(THINGS, counted) : void 0;
  if (row) {
    const pitches = row.slice(1);
    return [row[0], pitches[Number(which) % pitches.length]];
  }
  const [pitch] = SMALL[5 + numberFor(name) % 4];
  return ["small", pitch];
}
const loudAt = (hz) => 0.105 * (174.6 / hz) ** 0.55;
function bodyOf(pitch, octave) {
  const hz = hzOf(pitch), third = noteOf(pitch) === "G" ? 0 : 1;
  if (hz < 100) return [0.7, octave ?? 1, 0.3 * third, 0.4, 0, 0.06 * third];
  if (hz < 200) return [1, octave ?? 0.55, 0.08 * third, 0.1];
  return [1, octave ?? (hz < 300 ? 0.25 : 0.06)];
}
const shineOf = (pitch) => hzOfNumber(numberOf(pitch) + SHINE[noteOf(pitch)] + (hzOf(pitch) < 200 ? 12 : 0));
function pitchesOf(of) {
  const [, pitch] = find(of), own2 = numberOf(pitch), n = own2 < numberOf("Bb5") ? own2 : own2 - 12;
  const at = (m) => `${Object.keys(HALF_TONES).find((note) => HALF_TONES[note] === m % 12)}${Math.floor(m / 12) - 1}`;
  return [pitch, at(n + FIFTH[noteOf(pitch)]), at(own2 === n ? n + 12 : n)];
}
function toneOf(of, step = 0, share = 1) {
  const [name] = find(of), kind = KINDS[name], pitch = pitchesOf(of)[step], hz = hzOf(pitch);
  return {
    hz,
    up: kind.up * (2.2 - 1.2 * share),
    ring: kind.ring,
    loud: loudAt(hz) * kind.loud * Math.sqrt(share),
    body: bodyOf(pitch, kind.octave),
    shine: { hz: shineOf(pitch), loud: kind.shine * share },
    beat: kind.beat ?? 0,
    air: kind.air ?? 0,
    far: kind.far ?? false
  };
}
const ORDER = [0, 0, 1, 0, 2, 1, 0, 1, 0, 0, 2, 0, 1, 2, 1, 0, 0, 1, 0, 2, 0, 1, 1, 0, 2, 1, 0];
const HAND = {
  /** After so many seconds without a tap on it a thing begins at its own tone again. */
  rests: 2.6,
  /** It does not move to another tone sooner than this, however fast the taps. */
  moves: 0.28,
  /** A tap so soon after the last sound of the same thing is part of that sound. */
  together: 0.15,
  /** Seconds after which a tap has all the loudness again. Quicker ones share it. */
  whole: 0.8,
  /** But this much is always left for one, or of two fingers at once only one would be heard. */
  least: 0.15,
  /** Whoever goes on and on hears it a little fainter: in the end so much of its loudness is left, after about so many
   *  changes of the tone. */
  settles: { to: 0.55, after: 9 }
};
const ANSWER = {
  /** An answer against the same thing when it is touched. It also stands in the back of the room: 9 dB fainter in all. */
  loud: 0.6,
  /** What rings since less than this is not touched by an answer. */
  rings: 2.4
};
function createHand() {
  const things = /* @__PURE__ */ new Map();
  const begun = /* @__PURE__ */ new Map();
  let last = -Infinity;
  return {
    tap(of, at) {
      const was = things.get(of), goesOn = was && at - was.at < HAND.rests;
      if (was && at - was.at < HAND.together) return null;
      const moves = goesOn && at - was.moved >= HAND.moves, place = goesOn ? was.place + (moves ? 1 : 0) : 0;
      things.set(of, { at, place, moved: goesOn && !moves ? was.moved : at });
      const share = Math.min(1, Math.max(HAND.least, (at - last) / HAND.whole)), { to, after } = HAND.settles;
      last = at;
      const glass = toneOf(of, ORDER[place % ORDER.length], share);
      glass.loud *= Math.sqrt(to + (1 - to) * Math.exp(-place / after));
      begun.set(glass.hz, at);
      return glass;
    },
    answer(of, at) {
      const glass = toneOf(of), before = begun.get(glass.hz);
      if (before !== void 0 && Math.abs(at - before) < ANSWER.rings) return null;
      begun.set(glass.hz, Math.max(at, before ?? at));
      return { ...glass, loud: glass.loud * ANSWER.loud, ring: glass.ring * 0.75, shine: { ...glass.shine, loud: glass.shine.loud * 0.6 }, far: true };
    }
  };
}
export {
  ANSWER,
  HAND,
  ORDER,
  bodyOf,
  createHand,
  hzOf,
  isKnown,
  loudAt,
  pitchesOf,
  shineOf,
  toneOf
};
