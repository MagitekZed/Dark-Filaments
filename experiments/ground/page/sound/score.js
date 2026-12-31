// score.js — the ground that composes itself: which tone comes when. PURE: no audio, no clock, chance only from the seed.
// What it does and how to play it: score.md. The instruments are elsewhere.
//
//   const score = compose('a universe', 3);
//   const { tones, releases } = score.until(8);   // all that begins before second 8, once; ask again with a later time
//   score.course(4, 7.2); score.lose('Virgo', 7.2); score.piece('space', 7.2);
//
// Times are seconds of the score. They begin at 0 and only go on. The same calls at the same times give the same music,
// however often until() is asked.

// ─── Pitches ───

const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
/** 'Eb4' to 63. C4 is the C in the middle of a piano, A4 is 440 Hz. */
export const midiOf = (pitch) => NAMES.indexOf(pitch.slice(0, -1)) + 12 * (Number(pitch.at(-1)) + 1);
export const pitchOf = (midi) => NAMES[midi % 12] + (Math.floor(midi / 12) - 1);
export const hzOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
/** The five notes of the glass that answers taps. */
export const FIVE = ['C', 'Eb', 'F', 'G', 'Bb'];

// ─── Chance, always the same for a seed ───

function chance(text) {
  let h = 1779033703 ^ text.length;
  const next = () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = next(), b = next(), c = next(), d = next();
  const roll = () => { // sfc32: comes back to its beginning after about 2^127 numbers
    const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = ((c << 21) | (c >>> 11)) + t | 0; return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 16; i++) roll();
  roll.between = (from, to) => from + (to - from) * roll();
  roll.of = (list) => list[Math.floor(roll() * list.length)];
  /** One of [[thing, weight], ...]. */
  roll.weighted = (list) => { let r = roll() * list.reduce((s, [, w]) => s + w, 0); for (const [thing, w] of list) if ((r -= w) <= 0) return thing; return list.at(-1)[0]; };
  return roll;
}

// ─── How a tone comes and goes ───

const smooth = (u) => u * u * (3 - 2 * u);
/** 0 to 1: how much of a tone is there at a time. The instruments follow this, and the score counts on it. What is held
 *  goes as softly as it came; what rings (far, song) falls at once and then ever more slowly, like something struck. */
export function levelAt(e, t) {
  if (t <= e.at || t >= e.ends) return 0;
  if (t < e.at + e.swell) return smooth((t - e.at) / e.swell);
  const u = (t - e.at - e.swell - e.stand) / e.fade;
  return u <= 0 ? 1 : e.rings ? (1 - u) ** 3 : 1 - smooth(u);
}
/** The time in which both of two tones are clearly there. */
const CLEAR = 0.2;
function clearlyFrom(e) { return e.at + e.swell * 0.29; }
function clearlyTo(e) { return e.at + e.swell + e.stand + e.fade * (e.rings ? 1 - Math.cbrt(CLEAR) : 0.71); }

// ─── The harmony ───

/** `needs`: without these it is not itself any more. `open`: neither dark nor bright. `bass`: what may lie under it. */
const CHORDS = {
  Cm9: { root: 'C', notes: ['C', 'Eb', 'G', 'D'], needs: ['C', 'Eb', 'G'], bass: ['C', 'C', 'G'] },
  'Cm7/G': { root: 'G', notes: ['G', 'C', 'Eb', 'Bb'], needs: ['G', 'Eb', 'Bb'], bass: ['G'] },
  Abmaj7: { root: 'Ab', notes: ['Ab', 'C', 'Eb', 'G'], needs: ['Ab', 'C', 'Eb'], bass: ['Ab', 'Ab', 'C'] },
  Eb9: { root: 'Eb', notes: ['Eb', 'G', 'Bb', 'F'], needs: ['Eb', 'G', 'Bb'], bass: ['Eb', 'Bb'] },
  Ebmaj7: { root: 'Eb', notes: ['Eb', 'G', 'Bb', 'D'], needs: ['Eb', 'G', 'D'], bass: ['Eb', 'G'] },
  Fm9: { root: 'F', notes: ['F', 'Ab', 'C', 'Eb', 'G'], needs: ['F', 'Ab', 'C'], bass: ['F', 'F', 'C'] },
  Bbsus: { root: 'Bb', notes: ['Bb', 'F', 'Eb', 'C'], needs: ['Bb', 'F'], bass: ['Bb', 'F'] },
  'F open': { root: 'F', notes: ['F', 'C', 'G'], needs: ['F', 'C'], bass: ['F', 'C'], open: true },
  'Eb open': { root: 'Eb', notes: ['Eb', 'Bb', 'F', 'C', 'G'], needs: ['Eb', 'Bb', 'F'], bass: ['Eb'], open: true },
  'C open': { root: 'C', notes: ['C', 'G', 'D'], needs: ['C', 'G'], bass: ['C'], open: true },
  /** Only when the great places are lost, and nothing but C, G and D is left. */
  'G open': { root: 'G', notes: ['G', 'D', 'C'], needs: ['G', 'D'], bass: ['G'], open: true, late: true },
  'C five': { root: 'C', notes: ['C', 'G'], needs: ['C', 'G'], bass: ['C', 'G'], open: true, late: true },
  /** When everything else is gone. */
  C: { root: 'C', notes: ['C'], needs: ['C'], bass: ['C'], open: true },
};
/** How gladly each comes, by the course. */
const GLADLY = {
  Cm9: [[0, 1.3], [6, 1], [10, 0.7]], 'Cm7/G': [[0, 0.4], [6, 0.9], [9, 0.8]], Abmaj7: [[0, 1], [6, 1.1], [8, 0.8], [10, 0.1]],
  Eb9: [[0, 0.6], [6, 1.2], [8, 0.6], [10, 0.2]], Ebmaj7: [[0, 0.7], [6, 1], [8, 0.6], [10, 0.1]], Fm9: [[0, 0.4], [6, 1], [8, 1], [10, 0.2]],
  Bbsus: [[0, 0], [2, 0.5], [6, 0.9], [8, 0.7]], 'F open': [[0, 0.3], [6, 0.7], [8, 0.9]], 'Eb open': [[0, 0], [3, 0.3], [6, 1], [8, 0.4], [9, 0]],
  'C open': [[0, 0.7], [6, 0.4], [8, 0.9], [10, 1.6]], 'G open': [[0, 1.1]], 'C five': [[0, 0.9]], C: [[0, 0]],
};
/** Moves that sound like an ending. They come, but seldom. */
const ENDINGS = { 'Bb Eb': 0.2, 'F Bb': 0.5, 'G C': 0.45, 'C F': 0.75 };

// ─── The places ───

/** Whose tone is whose. The heavier, the deeper, as with the glass of the taps. `from`: where on the course it is first
 *  heard. `every`: about so many seconds from one time to the next. `takes`: what else goes with it for good. */
export const PLACES = {
  Shapley: { pitch: 'Bb2', from: 7.4, every: 71.3, pan: 0.55, takes: ['Bb1'] },
  Coma: { pitch: 'F3', from: 7.4, every: 59.9, pan: -0.5, takes: ['F1', 'F2'] },
  Perseus: { pitch: 'Bb3', from: 7.4, every: 53.1, pan: -0.7, takes: [] },
  Centaurus: { pitch: 'F4', from: 7.4, every: 47.3, pan: 0.7, takes: ['F5'] },
  Fornax: { pitch: 'Bb4', from: 6.4, every: 43.7, pan: 0.3, takes: [] },
  Virgo: { pitch: 'Eb4', from: 6.4, every: 37.9, pan: -0.2, takes: ['Eb2', 'Eb3', 'Eb5'] },
  // The last thread, seen since T6. NGC 3109, Sextans A and Antlia have these tones in the game already.
  'Leo P': { pitch: 'F6', from: 5.4, every: 83.9, pan: 0.6, takes: [], small: true },
  'Antlia Dwarf': { pitch: 'Eb6', from: 5.4, every: 73.3, pan: 0.45, takes: [], small: true },
  'Sextans A': { pitch: 'Bb5', from: 5.4, every: 67.1, pan: -0.35, takes: [], small: true },
  'Sextans B': { pitch: 'C6', from: 5.4, every: 79.9, pan: -0.55, takes: [], small: true },
  'NGC 3109': { pitch: 'G5', from: 5.4, every: 61.7, pan: 0.15, takes: [], small: true },
};

// ─── The owner's two pieces, as measured (yardstick.md) ───

const seconds = (text) => text.trim().split(/\s*\|\s*/).map((part) => { const [at, ...notes] = part.split(' '); return { at: Number(at), notes }; });
/** `chords`: from which second which notes stand. `ins`: good seconds to come in, each just before a chord. `outs`: good
 *  seconds to be gone, with how long the way out may take. */
export const PIECES = {
  space: {
    length: 299.5,
    chords: seconds('0 C G D Eb | 9.4 Eb Bb G D | 19.4 Ab Eb C G | 29 Eb Bb D G | 37.8 F C Ab | 46.8 G Eb Bb C D | 57 F C Ab | 66.7 Eb G C | 77.4 C G D Eb | 87.3 G Eb C Bb D | 97.2 Ab C G Eb D | 106.7 Eb Bb C G D | 116 F C Ab | 126.7 G Eb C | 137.5 F Ab C | 148.1 G Eb C | 158.6 C G D Eb | 168.6 G Eb Bb D C | 178.4 Ab G Eb C D | 188.1 Eb Bb G D C | 197 F C Ab | 207.8 G Eb C | 217.9 F C Ab | 227.8 G Eb C | 237.8 C G D Eb | 247.3 G Bb Eb D C | 256.9 Ab G C Eb D | 266.6 Eb Bb G C D | 276.2 F Ab C | 285.8 G Eb C'),
    ins: [0, 77.3, 158.5, 237.7],
    outs: [[77.3, 5], [116, 5], [158.4, 5], [237.6, 5], [299.5, 0]],
    /** So much of the ground stays under it: voices of the chord layer, and dB. */
    under: { voices: 1, db: -7 },
  },
  minor: {
    length: 300,
    chords: seconds('0 C G Eb D | 7.6 Eb Bb D G C | 16 Ab C Eb G | 24.9 Eb Bb D G C | 33 F C G Ab | 41.2 Ab Eb C D Bb | 51.2 F C Ab Eb | 60.6 C G D | 90 Eb Bb G C D | 100.1 Ab C Eb G D | 110.4 F C Ab | 120.2 Db Ab F C | 130.3 C G | 140.9 F C Ab | 151.5 C G D | 240.2 F C Ab | 250 Ab C Eb | 260.2 C G D'),
    ins: [0, 89.7, 239.9],
    outs: [[88, 16], [178, 18], [236, 18], [300, 0]],
    under: { voices: 2, db: -8 },
  },
};

// ─── What the course of the game changes ───

const along = (points, c) => {
  let a = points[0]; if (c <= a[0]) return a[1];
  for (const b of points) { if (c <= b[0]) return b[0] === a[0] ? b[1] : a[1] + ((b[1] - a[1]) * (c - a[0])) / (b[0] - a[0]); a = b; }
  return a[1];
};
const TIME = {
  /** Mean length of a chord, of a section and of the rest after it. */
  chord: [[0, 62], [3, 52], [6, 42], [8, 52], [10, 72]],
  section: [[0, 165], [6, 235], [8, 180], [9, 140], [10, 95]],
  rest: [[0, 20], [3, 17], [6, 14], [7, 20], [8, 30], [9, 48], [10, 80]],
  /** All cycles are longer or shorter by this. */
  slower: [[0, 1.15], [6, 0.92], [8, 1.1], [10, 1.6]],
};
/** The other way to share out the same silence: about half as many, twice as long. A section and its rest, chosen by calculation so that at each place a quarter of an
 *  hour is silent for about as long as before. Two minutes is the most. */
const SELDOM = { section: [[0, 181], [2, 213], [4, 265], [6, 346], [7, 262], [8, 207], [9, 128], [10, 76]], rest: [[0, 54], [2, 47], [4, 43], [6, 37.5], [7, 46.5], [8, 56.5], [9, 79], [9.5, 99], [10, 143]], most: 100 };
/** Tones that may be there at once, all layers together. */
const MOST = [[0, 5], [3, 8], [6, 11], [7, 10], [8, 9], [9, 6], [10, 3]];
const LOUD = [[0, -3.5], [3, -2.5], [5, -1.4], [6, -0.2], [7, -1.4], [8, -2.4], [9, -3.2], [10, -3.5]];
const BRIGHT = [[0, 0.3], [3, 0.42], [6, 0.68], [7, 0.48], [8, 0.32], [9, 0.22], [10, 0.14]];
const COLD = [[0, 0], [5, 0.05], [6, 0.08], [7, 0.36], [8, 0.62], [9, 0.8], [10, 0.95]];
const FAR = [[0, 0.65], [6, 1], [10, 1.15]];
/** Nameless single tones in a minute, and how large a part of the turns of the places is heard. */
const LIGHTS = [[0, 1.3], [2, 2], [5, 3.2], [6, 2.4], [7, 1], [8, 0.3], [9, 0]];
const HEARD = [[5.4, 0.16], [6, 0.24], [7, 0.28], [8, 0.36], [9, 0.42], [10, 0.42]];
/** Between two beginnings of a melody, at least. */
const APART = [[0, 210], [6, 130], [8, 220], [9, 330], [10, 600]];
const SONG = [[0, 3.4], [6, 4.6], [7, 3.6], [8, 2.8], [9, 1.8], [10, 1]];
/** The voices of the chords. `home`: where each likes to be, `there`: how surely it sings at its turn. In the end the middle
 *  is empty: there is something low, something thin and high, and nothing between. */
const VOICES = [
  { every: 23.3, pan: -0.12, home: [[0, 50], [6, 48], [10, 48]], there: [[0, 0.95], [6, 0.95], [8, 0.85], [10, 0.6]] },
  { every: 19.1, pan: 0.28, home: [[0, 56], [6, 55], [10, 55]], there: [[0, 0.9], [4, 0.9], [6, 0.98], [8, 0.7], [9, 0.4], [10, 0]] },
  { every: 27.7, pan: -0.38, home: [[0, 62], [6, 62], [10, 62]], there: [[0, 0.6], [3, 0.72], [5, 0.85], [6, 1], [8, 0.55], [9, 0.25], [10, 0]] },
  { every: 31.3, pan: 0.45, home: [[0, 65], [6, 68], [10, 67]], there: [[0, 0.15], [3, 0.42], [5, 0.7], [6, 1], [8, 0.5], [10, 0.12]] },
  { every: 36.7, pan: -0.55, home: [[0, 67], [6, 73], [10, 74]], there: [[0, 0], [3, 0.16], [5, 0.55], [6, 0.95], [8, 0.45], [10, 0.35]] },
  { every: 41.9, pan: 0.6, home: [[0, 70], [6, 79], [10, 79]], there: [[0, 0], [3, 0], [5, 0.3], [6, 0.88], [8, 0.25], [10, 0]] },
];
/** How often a voice takes a breath between two of its tones. */
const BREATHS = [[0, 0.3], [6, 0.12], [8, 0.3], [10, 0.5]];
/** How gladly the voices come and go together, by the course: least at the high point, where it is to be full. */
const WAVES = [[0, 1], [3, 0.9], [6, 0.6], [8, 1]];
/** What a section is made of: how much of each layer, and which voices sing. `waves`: how often its voices come and go together, as one
 *  breath of 25 to 50 seconds. Two of three hand a tone or two over to the next one, the third sinks nearly into silence. Otherwise each goes
 *  its own way, and the whole only drifts. */
const SECTIONS = {
  wide: { waves: 0.8, deep: 1, air: 0.4, far: 0.7, song: 0.05, voices: [1, 1, 1, 1, 1, 1], often: [[0, 0.6], [4, 0.9], [6, 3.4], [8, 0.6], [9.5, 0]] },
  glow: { waves: 0.65, deep: 0, air: 0.8, far: 0.5, song: 0.08, voices: [0, 0.8, 1, 1, 1, 0.8], often: [[0, 0.9], [6, 1.5], [8, 0.8], [10, 0.3]] },
  depth: { waves: 0.55, deep: 1, air: 0, far: 0.4, song: 0, voices: [1, 1, 0.2, 0, 0, 0], often: [[0, 1], [6, 0.4], [8, 0.9], [10, 0.8]] },
  lights: { waves: 0.4, deep: 0.35, air: 0.7, far: 1.7, song: 0, voices: [0, 0.4, 0.5, 0.4, 0.3, 0], often: [[0, 0.5], [6, 0.8], [8, 1.1], [10, 0.9]] },
  song: { waves: 0.35, deep: 0.6, air: 0.3, far: 0.25, song: 1, voices: [0.9, 0.8, 0.4, 0.5, 0, 0], often: [[0, 0.8], [6, 0.9], [8, 0.6], [10, 0.12]] },
  breath: { waves: 0, deep: 0.15, air: 1, far: 0.5, song: 0, voices: [0.35, 0.3, 0.35, 0.3, 0.3, 0], often: [[0, 0.5], [6, 0.2], [8, 0.9], [10, 1]] },
};
/** LUFS of one tone of a layer while it stands. */
const LEVEL = { deep: -25.5, chord: -28, air: -37, far: -30, song: -28 };

const LOWEST = 34, HOUR = 3600;

// ─── Taste: how full, how warm, how much silence, how wide the room, how fast it changes. 0 to 1 each ───

const bend = (x, low, high) => (x < 0.5 ? low + (1 - low) * x * 2 : 1 + (high - 1) * (x - 0.5) * 2);
/** At 0.5 everything is exactly as it is written above. */
function flavorOf({ full = 0.5, warm = 0.5, silence = 0.5, room = 0.5, pace = 0.5 } = {}) {
  return {
    /** Tones at once, how surely a voice sings, and single tones. */
    most: bend(full, 0.45, 1.3), sure: (p) => (full <= 0.5 ? p * bend(full, 0.35, 1) : 1 - (1 - Math.min(1, p)) ** bend(full, 1, 2.6)), lights: bend(full, 0.3, 2.4), db: (0.5 - full) * 3,
    /** How much of a layer a kind of section has: fuller, and what would be left out joins in. */
    share: (w) => w + (1 - w) * Math.max(0, full - 0.5) * 1.3,
    bright: (warm - 0.5) * 0.4, cold: (0.5 - warm) * 0.9,
    rest: bend(silence, 0.1, 3.2), section: bend(silence, 1.6, 0.5), breaths: (silence - 0.5) * 0.5,
    pan: bend(room, 0.35, 1.25), far: (room - 0.5) * 0.5,
    fast: 2 ** ((pace - 0.5) * 1.9),
  };
}

/** The ground of one universe. `seed`: a text or number that belongs to it. `course`: 0 the sun, 6 the high point, 10 the
 *  last tier, 11 the end. `visit`: a number that is another one each time the player comes back: the same universe with the same
 *  ways, at another place of its music. `lost`: the places that are gone already. `taste`: see flavorOf. `seldom`: half as many silences, twice as long.
 *  `melody` false: the tones of the melody are planned as ever, so that all else stays as it is, but they are not handed out. Only with `seldom` another voice may
 *  then sing where they would have been, so that no gap comes. */
export function compose(seed, course = 0, { visit = 0, lost = [], taste = {}, seldom = false, melody = true } = {}) {
  let flavor = flavorOf(taste);
  const ways = chance(`${seed}`), rolls = {};
  /** Each part has its own chance, so that none disturbs another. */
  const roll = (part) => (rolls[part] ??= chance(`${seed}/${visit}/${part}`));

  // ─── What belongs to this universe for good ───

  const temper = Object.fromEntries(Object.keys(CHORDS).map((name) => [name, ways.between(0.7, 1.35)]));
  const paces = VOICES.map(() => ways.between(0.91, 1.1)), deepPace = 33.7 * ways.between(0.92, 1.1);
  const tides = [97.3, 61.7, 143.9].map((s) => ({ every: s * ways.between(0.9, 1.12), from: ways() }));
  /** The weather: two swells of about a quarter and three quarters of an hour. Each visit comes into another part of it. */
  const weathers = (() => { const long = chance(`${seed}/weather`); return [15.5, 40].map((m) => ({ every: 60 * m * long.between(0.88, 1.16), from: roll('weather')() })); })();
  /** The beginning of its melody, in steps on the five notes. */
  const germ = (() => { const steps = []; for (let i = 0, last = 0; i < 4; i++) { let s; do s = ways.weighted([[1, 3], [-1, 3], [2, 2.2], [-2, 2], [3, 0.7]]); while (s === -last || Math.abs(s + last) > 3); steps.push(s); last = s; } return { from: 3 + Math.floor(ways() * 4), steps }; })();
  const mirror = ways() < 0.5 ? -1 : 1;

  // ─── What has been planned ───

  /** Tones that sound, will, or have just gone. */
  let tones = [];
  /** Of these the ones nobody has fetched yet. */
  let waiting = [], releases = [];
  let chords = [], sections = [], history = [], kinds = [];
  let opens = false; // The next section is the first one after a jump.
  let done = 0, count = 0, way = { from: course, to: course, at: 0, over: 1 };
  let guest = null, silentFrom = Infinity, lastSong = -Infinity, lastTune = '', most = 0;
  const gone = new Set(), missing = new Set(), pale = new Map();

  const courseAt = (t) => way.from + (way.to - way.from) * smooth(Math.min(1, Math.max(0, (t - way.at) / way.over)));
  const now = (points, t) => along(points, courseAt(t)), slower = (t) => now(TIME.slower, t) / flavor.fast;
  /** Slow swells of the light, which never meet the same way twice. -1 to 1. */
  const tide = (n, t) => Math.sin(2 * Math.PI * (t / tides[n].every + tides[n].from));
  /** -1 to 1. High: more voices, higher, louder, brighter, with shorter rests. Low: the other way round. So an hour is not the same all through. */
  const weather = (t) => Math.max(-1, Math.min(1, 0.5 * Math.sin(2 * Math.PI * (t / weathers[0].every + weathers[0].from)) + 0.7 * Math.sin(2 * Math.PI * (t / weathers[1].every + weathers[1].from))));
  const allLost = () => missing.size === Object.keys(PLACES).length;

  function take(place) {
    const p = PLACES[place];
    if (!p || missing.has(place)) return false;
    missing.add(place); pale.delete(place);
    for (const pitch of [p.pitch, ...p.takes]) gone.add(midiOf(pitch));
    return true;
  }
  lost.forEach(take);

  // ─── The form: sections, each with a rest after it ───

  function sectionAt(t) {
    for (;;) {
      const last = sections.at(-1);
      if (last && t < last.next) return sections.findLast((s) => s.at <= t) ?? sections[0];
      const at = last ? last.next : 0, c = courseAt(at), dice = roll('form');
      // The first one of a visit is one with chords.
      const kind = dice.weighted(Object.entries(SECTIONS).map(([name, { often }]) => [name, along(often, c) * (kinds.at(-1) === name ? 0 : kinds.at(-2) === name ? 0.35 : 1) * ((!last || opens) && ['lights', 'breath'].includes(name) ? 0 : 1)]));
      opens = false;
      kinds = [...kinds.slice(-3), kind];
      const waves = dice() < SECTIONS[kind].waves * along(WAVES, c), s = { at, kind, waves, c, size: dice.between(0.6, 1.4), breath: dice() };
      s.to = at + lengthOf(s); s.next = s.to + restOf(s); sections.push(s);
    }
  }
  const lengthOf = (s) => along((seldom ? SELDOM : TIME).section, s.c) * s.size * (s.waves ? 1 : 0.65) * flavor.section;
  function restOf(s) {
    const swell = 1 - 0.35 * weather(s.to);
    return seldom ? Math.min(SELDOM.most, along(SELDOM.rest, s.c) * (0.7 + 0.6 * s.breath) * flavor.rest * swell) : along(TIME.rest, s.c) * (0.55 + (1.6 - 0.55) * s.breath) * flavor.rest * swell;
  }
  const isRest = (t) => { const s = sectionAt(t); return t >= s.to; };

  // ─── The harmony: chords that melt into one another ───

  const possible = (name) => CHORDS[name].needs.every((note) => reach(note, 43, 79).length) && reach(CHORDS[name].root, LOWEST, 59).length;
  /** The pitches of a note between two others that are not lost. */
  function reach(note, low, high) {
    const all = [];
    for (let m = NAMES.indexOf(note); m <= high; m += 12) if (m >= low && !gone.has(m)) all.push(m);
    return all;
  }
  function nextChord(before, at) {
    const c = courseAt(at), dice = roll('harmony');
    if (allLost()) return 'C';
    const [last, last2] = [before, history.at(-2)?.name], list = [];
    for (const [name, chord] of Object.entries(CHORDS)) {
      if (name === last || !possible(name) || (chord.late && !allButSmall())) continue;
      let w = along(GLADLY[name], c) * temper[name];
      if (last) {
        const was = CHORDS[last], same = chord.notes.filter((n) => was.notes.includes(n)).length;
        w *= [0.02, 0.35, 1, 1.15, 1][Math.min(4, same)] * (ENDINGS[`${was.root} ${chord.root}`] ?? 1) * (was.root === chord.root ? 0.3 : 1);
        // What has come lately does not come again: neither this step, nor these three in a row.
        for (let i = 1; i < history.length; i++) if (history[i].name === name) {
          const ago = at - history[i].at;
          if (history[i - 1].name === last) w *= ago < 900 ? 0.4 : ago < 2400 ? 0.75 : 1;
          if (i > 1 && history[i - 1].name === last && history[i - 2].name === last2) w *= ago < 2700 ? 0.05 : 0.4;
        }
        if (last2 === name) w *= 0.35;
      }
      if (w > 0) list.push([name, w]);
    }
    return list.length ? dice.weighted(list) : 'C open';
  }
  function addChord(name, at, to, notes) {
    chords.push({ name, at, to, notes: notes ?? CHORDS[name].notes, bass: CHORDS[name]?.bass ?? [], strange: notes });
    history = [...history.slice(-119), { name, at }];
  }
  function chordAt(t) {
    while (!chords.length || t >= chords.at(-1).to) {
      const last = chords.at(-1), at = last ? last.to : 0, name = nextChord(last && CHORDS[last.name] ? last.name : null, at), long = (now(TIME.chord, at) * roll('harmony').between(0.65, 1.4)) / flavor.fast;
      addChord(name, at, at + Math.max(25 / flavor.fast, Math.min(90 / flavor.fast, long)));
    }
    return chords.findLast((c) => c.at <= t) ?? chords[0];
  }
  /** The wave a time lies in: a chord, or one half of a long one. */
  function waveAt(t) {
    const c = chordAt(t), half = c.at + (c.to - c.at) * 0.52;
    return c.to - c.at < 50 / flavor.fast ? c : t < half ? { at: c.at, to: half } : { at: half, to: c.to };
  }
  /** How a wave goes, always the same for one wave. `over`: some of its tones stand on into the next one. `lift`: dB, so that not all are alike. */
  const wayOf = (wave) => { const some = (k) => { const x = Math.sin(wave.to * k + 4.1) * 43758.5453; return x - Math.floor(x); }; return { over: some(12.9898) < 0.68, lift: 6 * some(78.233) - 3.4 }; };
  /** Whether a note can live with a chord. Under the owner's pieces also what does not stand a half tone beside theirs. */
  function lives(note, chord) {
    if (chord.notes.includes(note)) return true;
    if (!chord.strange) return false;
    const n = NAMES.indexOf(note);
    return !chord.notes.some((other) => [1, 11].includes((NAMES.indexOf(other) - n + 12) % 12));
  }
  /** Until when a note that begins now fits: the first chord it cannot live with. */
  function fitsUntil(note, t, far = 120) {
    let c = chordAt(t);
    if (!lives(note, c)) return t;
    while (c.to < t + far) { const next = chordAt(c.to + 1e-6); if (!lives(note, next)) return c.to; c = next; }
    return t + far;
  }

  // ─── Together: what may stand beside what ───

  /** Seconds in which two tones are clearly there together. */
  const together = (a, b) => Math.min(clearlyTo(a), clearlyTo(b)) - Math.max(clearlyFrom(a), clearlyFrom(b));
  /** Whether two pitches may be held at once: no half tone, near or an octave apart, no tritone, a whole tone only where the
   *  ear can part them, and wide steps in the depth. */
  function friends(a, b) {
    const low = Math.min(a, b), d = Math.abs(a - b);
    if (d === 0 || d === 1 || d === 13 || d % 12 === 6) return false;
    if (d === 2) return low >= 67;
    if (low < 48) return d >= 7;
    if (low < 53) return d >= 5;
    if (low < 57) return d >= 4;
    return true;
  }
  /** Whether a pitch would hide the tone of a place that is just growing pale. */
  const hides = (midi) => { for (const [name, times] of pale) if (times < 5 && !friends(midiOf(PLACES[name].pitch), midi)) return true; return false; };
  const clashes = (e) => (pale.size > 0 && !e.pales && hides(e.midi)) || tones.find((o) => o.layer !== 'air' && !o.dropped && !friends(o.midi, e.midi) && together(o, e) > (o.midi === e.midi ? -1.5 : 0.9));
  const crowd = (t) => tones.reduce((n, o) => n + (o.at <= t && o.ends > t && levelAt(o, t) > 0.03 ? 1 : 0), 0);
  function isFull(e, spare = 0) {
    const limit = Math.floor(guest && e.at < guest.stop && e.ends > guest.start ? 3 : Math.min(14, Math.max(2, now(MOST, e.at) * flavor.most))) - spare;
    // Counted when it comes, and whenever another comes while it is there.
    for (const t of [e.at + 0.3 * e.swell, e.at + e.swell, ...tones.filter((o) => o.at > e.at && o.at < e.ends).map((o) => o.at + o.swell)]) if (levelAt(e, t) > 0.03 && crowd(t) >= limit) return true;
    return false;
  }

  /** Puts a tone into the plan. */
  function add(layer, midi, at, { swell, stand, fade, db, pan, far, rings = false, bright = 0, leads = false, ...more }) {
    // Under a piece it is fainter, and after it it comes back slowly.
    const c = courseAt(at), under = guest && !leads && at > guest.at && at < guest.stop - 8 ? guest.under.db : 0, after = guest && !leads && at >= guest.stop - 8 ? -4 * (1 - smooth(Math.min(1, Math.max(0, (at - guest.stop - 10) / 40)))) : 0;
    const limit = (x, a, b) => Math.min(b, Math.max(a, x));
    const chord = chordAt(at + swell);
    const e = {
      id: count++, layer, pitch: pitchOf(midi), midi, hz: hzOf(midi), at, swell, stand, fade, ends: at + swell + stand + fade, rings,
      // The higher, the fainter: in the owner's pieces nearly all of the strength lies below the C above the middle.
      db: LEVEL[layer] + along(LOUD, c) + under + after + 3.4 * weather(at) + db + flavor.db - 0.3 * Math.max(0, midi - 70),
      bright: limit(along(BRIGHT, c) + bright + flavor.bright + 0.1 * tide(0, at) + 0.07 * tide(1, at) + 0.13 * weather(at), 0, 1), cold: limit(along(COLD, c) + flavor.cold, 0, 1),
      pan: limit(pan * mirror * flavor.pan, -1, 1), far: limit(far * along(FAR, c) + flavor.far, 0, 1), chord: chord.name, notes: chord.notes, place: null, grain: roll('grain')(), ...more,
    };
    tones.push(e); waiting.push(e);
    return e;
  }
  const times = (swell, stand, fade, at) => ({ at, swell, stand, fade, ends: at + swell + stand + fade });

  // ─── The layers. Each has its own turns: `next` is when it is asked again ───

  /** A tone that is held, cut so that it goes with its chord or with its section. Null: there is no room for it. */
  function held(midi, at, swell, long, fade) {
    const s = sectionAt(at), note = NAMES[midi % 12], until = Math.min(fitsUntil(note, at + 0.6 * swell) + 3.5, s.to + 5, silentFrom + 4), ends = Math.min(at + long, until);
    if (ends - at < 11 / Math.max(1, flavor.fast)) return null;
    const room = ends - at, k = Math.min(1, room / (swell + fade + 1));
    return times(swell * k, Math.max(0, room - (swell + fade) * k), fade * k, at);
  }

  const layers = [];
  /** Where a layer goes on when a section is over: a little after the next one has begun, one after the other. */
  const afterRest = (t, part, spread) => sectionAt(t).next + roll(part).between(0, spread);

  VOICES.forEach((voice, v) => {
    const part = `voice${v}`, state = { next: roll(part).between(0, 2 + 4 * v), last: null, same: 0, at: -Infinity };
    layers.push({
      state,
      turn(t) {
        const dice = roll(part), every = voice.every * paces[v] * slower(t);
        if (isRest(t)) { state.next = afterRest(t, part, 26); return; }
        const s = sectionAt(t), inGuest = guest && t > guest.at && t < guest.stop - 12;
        const sings = inGuest ? (guest.voices.includes(v) ? 0.6 : 0) : flavor.sure(now(voice.there, t) * flavor.share(SECTIONS[s.kind].voices[v]) * (s.waves ? 1 : 0.8 + 0.35 * tide(2, t)) * (1 + 0.25 * weather(t)) * (1 - 0.06 * greatLost()));
        const called = seldom && state.must && !inGuest, wave = s.waves && !inGuest && !called ? waveAt(t) : null, onward = () => wave.to + (wayOf(wave).over ? dice.between(-1, 3.5) + 0.4 * v : dice.between(-3, 6) + 0.5 * v);
        if (wave && (t - wave.at) / (wave.to - wave.at) > 0.4) { state.next = onward(); return; } // Too late for this one.
        // One of them leads each wave, so that none is empty.
        const able = wave ? VOICES.map((_, i) => i).filter((i) => SECTIONS[s.kind].voices[i] >= 0.35 && now(VOICES[i].there, t) > 0.45) : [], leads = able[Math.floor(wave?.at * 7.3) % able.length] === v;
        if (dice() > sings && !leads && !state.must) { state.next = wave ? onward() : t + every * dice.between(0.4, 0.85); if (inGuest) state.next = Math.min(state.next, guest.stop - 9 + 3 * v); return; }
        const over = wave && wayOf(wave).over && (leads || dice() < 0.65) ? dice.between(12, 20) : 0, long = wave ? (wave.to - t) * dice.between(0.85, 1.05) + 2 + over : every * dice.between(0.85, 1.4), swell = wave ? dice.between(4, 8) : dice.between(5, 11) * (1 + 0.04 * courseAt(t));
        const fade = wave ? (over ? dice.between(10, 14) : Math.max(10, long * dice.between(0.45, 0.62))) : dice.between(8, 15), chord = chordAt(t + 0.6 * swell);
        const home = now(voice.home, t) + 3 * weather(t), near = t - state.at < 90 ? state.last : null, low = Math.max(43, home - 7), high = home + 8;
        const there = new Set(tones.filter((o) => o.layer !== 'air' && levelAt(o, t + swell) > 0.3).map((o) => o.midi % 12));
        let best = null;
        for (const [i, note] of chord.notes.entries()) for (const midi of reach(note, low, high)) {
          if (note === 'D' && midi < 62) continue; // The ninth only on top.
          if (note === 'Ab' && midi > 63) continue; // And the A flat below the glass, which has a G there.
          const shape = held(midi, t, swell, long, fade);
          if (!shape || clashes({ midi, ...shape }) || isFull(shape)) continue;
          const cost = (near === null ? 0.5 * Math.abs(midi - home) : 0.55 * Math.abs(midi - near) + 0.2 * Math.abs(midi - home)) + (there.has(midi % 12) ? 2.5 : 0) + (near === midi ? 1.3 * state.same : 0) - (i === 1 || i === 3 ? 1 : 0) - (over && lives(note, chordAt(wave.to + 1)) ? 2.2 : 0) - (called && lives(note, chordAt(chord.to + 1)) ? 2.2 : 0) + 1.6 * dice();
          if (!best || cost < best.cost) best = { cost, midi, shape };
        }
        if (!best) { state.next = t + dice.between(3, 7); return; }
        const { midi, shape: { swell: up, stand, fade: down } } = best, x = (t - s.at) / (s.to - s.at);
        // Its next tone comes out of the end of this one, or after a breath.
        state.next = wave ? onward() : t + up + stand + down * dice.between(0.55, 0.8) + (dice() < now(BREATHS, t) + flavor.breaths ? every * dice.between(0.15, 0.5) : 0);
        if (inGuest) state.next = Math.min(state.next, guest.stop - 9 + 3 * v);
        state.must = false; state.same = near === midi ? state.same + 1 : 0; state.last = midi; state.at = t;
        add('chord', midi, t, { swell: up, stand, fade: down, db: -0.6 * v + 1.2 + 3 * Math.sin(Math.PI * Math.min(1, Math.max(0, x))) - 2 + (wave ? tide(2, t + 8) + wayOf(wave).lift : 3 * tide(2, t + 8)) + dice.between(-1.5, 1), pan: voice.pan + 0.12 * tide(2, t), far: 0.3 + 0.07 * v, bright: 0.1 * Math.sin(Math.PI * x), voice: v });
      },
    });
  });

  {
    const state = { next: roll('deep').between(0, 8), last: null };
    layers.push({
      state,
      turn(t) {
        const dice = roll('deep'), every = deepPace * slower(t);
        if (isRest(t)) { state.next = afterRest(t, 'deep', 18); return; }
        const s = sectionAt(t), inGuest = guest && t > guest.at && t < guest.stop - 3;
        state.next = t + every * dice.between(0.82, 1.2);
        if (inGuest) state.next = Math.min(state.next, guest.stop + 3);
        const wave = s.waves ? waveAt(t) : null;
        if (wave) { state.next = wave.to + dice.between(-1, 4); if ((t - wave.at) / (wave.to - wave.at) > 0.35) return; }
        if (inGuest || dice() > flavor.sure((wave ? 0.9 : 0.85) * flavor.share(SECTIONS[s.kind].deep))) return;
        const swell = wave ? dice.between(4, 8) : dice.between(6, 12), long = wave ? (wave.to - t) * dice.between(0.8, 1) + 3 : dice.between(27, 46), goes = wave ? Math.max(12, 0.5 * long) : dice.between(10, 19), chord = chordAt(t + 0.6 * swell), list = [];
        for (const note of new Set(chord.bass)) for (const midi of reach(note, courseAt(t) > 4.5 ? LOWEST - 2 : 36, 48)) {
          const shape = held(midi, t, swell, long, goes);
          if (shape && !clashes({ midi, ...shape }) && !isFull(shape)) list.push([{ midi, shape }, (chord.bass.filter((n) => n === note).length + 0.5) * (midi === state.last ? 0.6 : 1) * (Math.abs(midi - 39) > 6 ? 0.4 : 1)]);
        }
        if (!list.length) { state.next = t + dice.between(5, 11); return; }
        const { midi, shape: { swell: up, stand, fade } } = dice.weighted(list);
        state.last = midi;
        add('deep', midi, t, { swell: up, stand, fade, db: dice.between(-2, 0.5), pan: 0, far: 0.2 });
      },
    });
  }

  {
    const state = { next: roll('air').between(5, 25) };
    layers.push({
      state,
      turn(t) {
        const dice = roll('air');
        if (isRest(t)) { state.next = afterRest(t, 'air', 40); return; }
        const s = sectionAt(t); state.next = t + dice.between(24, 52) * slower(t);
        if (dice() > SECTIONS[s.kind].air) return;
        const swell = dice.between(11, 20), notes = chordAt(t + swell).notes.filter((n) => FIVE.includes(n)), list = notes.flatMap((n) => reach(n, 70, 88));
        if (!list.length) return;
        const midi = dice.of(list), wave = s.waves ? waveAt(t + 0.6 * swell) : null, shape = held(midi, t, swell, Math.min(dice.between(28, 52), wave ? wave.to - t + 4 : Infinity), dice.between(14, 24));
        if (shape) add('air', midi, t, { swell: shape.swell, stand: shape.stand, fade: shape.fade, db: dice.between(-2, 2), pan: dice.between(-0.6, 0.6), far: 0.7 });
      },
    });
  }

  /** A single far tone, now or, if something is in its way, a little later. */
  function far(midi, t, dice, more) {
    if (gone.has(midi)) return null;
    const high = Math.max(0, (midi - 60) / 28), swell = dice.between(1.6, 4) * (1.2 - 0.4 * high), stand = dice.between(0, 1.6), fade = dice.between(8, 15) * (1.25 - 0.45 * high);
    for (let wait = 0; wait <= 8; wait += 2) {
      const at = t + wait, shape = times(swell, stand, fade, at), note = NAMES[midi % 12];
      if ((isRest(at) && !more.pales) || at + swell + stand > silentFrom || (!more.place && fitsUntil(note, at + swell) < clearlyTo(shape)) || clashes({ midi, rings: true, pales: more.pales, ...shape }) || (isFull(shape) && !more.pales)) continue;
      return add('far', midi, at, { swell, stand, fade, rings: true, far: 0.8, ...more });
    }
    return null;
  }

  {
    const state = { next: roll('lights').between(6, 30) };
    layers.push({
      state,
      turn(t) {
        const dice = roll('lights');
        if (isRest(t)) { state.next = afterRest(t, 'lights', 30); return; }
        const inGuest = guest && t > guest.at && t < guest.stop, often = now(LIGHTS, t) * flavor.lights * (1 + 0.4 * weather(t)) * SECTIONS[sectionAt(t).kind].far * (inGuest ? 0.5 : 1);
        if (often < 0.02) { state.next = t + 20; return; }
        state.next = t + Math.max(3.5, -Math.log(1 - 0.98 * dice()) * (60 / often));
        const c = courseAt(t), low = along([[0, 58], [6, 60]], c), high = along([[0, 74], [3, 80], [6, 87]], c);
        const list = chordAt(t + 2).notes.filter((n) => FIVE.includes(n)).flatMap((n) => reach(n, low, high));
        if (list.length) { const midi = dice.of(list); far(midi, t, dice, { db: dice.between(-4, 1) - (midi > 79 ? 2 : 0), pan: dice.between(-0.85, 0.85) }); }
      },
    });
  }

  /** `wish`: until this second a beginning comes as soon as there is room for it, wherever we are. Two tones more than usual may be there for it: where hardly any
   *  are allowed, one would otherwise wait for minutes. Under a piece it waits until the piece is over. */
  const song = { next: 0, wish: -Infinity };
  const LAYER_OF = {};
  for (const [name, place] of Object.entries(PLACES)) {
    LAYER_OF[name] = layers.length;
    const part = `place ${name}`, state = { next: roll(part).between(3, place.every) }, midi = midiOf(place.pitch);
    layers.push({
      state,
      turn(t) {
        const dice = roll(part), c = courseAt(t);
        if (missing.has(name)) { state.next = Infinity; return; }
        if (pale.has(name) && !(guest && t > guest.at && t < guest.stop)) {
          // It is going to be lost: it comes every 10 to 14 seconds, fainter each time, even in a rest. After the fifth time seldom.
          const times = pale.get(name), one = far(midi, t, dice, { db: 4.5 - 3 * Math.min(4, times), pan: place.pan * mirror, place: name, bright: -0.05 * times, pales: true });
          if (one) pale.set(name, times + 1);
          state.next = t + (one ? (times < 5 ? dice.between(10, 14) : place.every) : 2.5);
          return;
        }
        state.next = t + place.every * dice.between(0.93, 1.08) * slower(t) * (allButSmall() && place.small ? 0.8 : 1);
        if (isRest(t)) { state.next = afterRest(t, part, place.every * 0.7); return; }
        const heard = Math.min(1, Math.max(0, (c - place.from) / 0.6)) * along(HEARD, c) * (allButSmall() && place.small ? 1.35 : 1) * (guest && t > guest.at && t < guest.stop ? 0.4 : 1) * (0.75 + 0.25 * SECTIONS[sectionAt(t).kind].far);
        if (dice() > heard) return;
        // Its own tone, always from the same side.
        far(midi, t, dice, { db: (place.small ? -3 : 0) + dice.between(-1, 1), pan: place.pan * mirror, place: name });
      },
    });
  }
  /** With seldom silences there are none between them: where the voices would leave a gap inside a section, one of them is asked to sing. It listens a little ahead. */
  const soundsAt = (t) => tones.reduce((p, e) => p + (e.layer === 'air' || (e.layer === 'song' && !melody) ? 0 : 10 ** (e.db / 10) * levelAt(e, t) ** 2), 0);
  const watch = {
    state: { next: 0 },
    turn(t) {
      const s = sectionAt(t);
      if (t >= s.to) {
        // The last tone may have gone before its section was over.
        let end = s.to + 6; while (end > s.to - 25 && soundsAt(end) < 10 ** -4.6) end -= 0.5;
        if (!s.kept && s.next > end + SELDOM.most) moveRest(s, Math.max(t + 0.5, end + SELDOM.most));
        this.state.next = s.next + 0.5; return;
      }
      this.state.next = t + 1.5;
      if (guest && t > guest.at - 1 && t < guest.stop + 4) return;
      if (s.to - t < 7 || Math.max(soundsAt(t + 3.5), soundsAt(t + 5)) > 10 ** -4.3) return;
      const able = VOICES.map((voice, v) => [layers[v].state, now(voice.there, t) * (SECTIONS[s.kind].voices[v] + 0.05)]).filter(([state, x]) => x > 0 && !state.must).sort((a, b) => b[1] - a[1]);
      if (able.length) { able[0][0].must = true; able[0][0].next = t; }
    },
  };
  const greatLost = () => { let n = 0; for (const name of missing) if (!PLACES[name].small) n++; return n; };
  const allButSmall = () => Object.entries(PLACES).every(([name, { small }]) => small || missing.has(name));

  {
    const SCALE = []; for (let m = 60; m <= 89; m++) if (FIVE.includes(NAMES[m % 12])) SCALE.push(m);
    const state = song;
    state.next = roll('song').between(20, 60);
    layers.push({
      state,
      turn(t) {
        const dice = roll('song');
        const wished = t < state.wish;
        if (wished && guest && t < guest.stop + 20) state.wish = Math.max(state.wish, guest.stop + 60);
        if (isRest(t)) { state.next = wished ? sectionAt(t).next + 5 : afterRest(t, 'song', 45) + 12; if (wished) state.wish = state.next + 60; return; }
        state.next = t + (wished ? 1 : dice.between(9, 17));
        if ((!wished && (dice() > SECTIONS[sectionAt(t).kind].song || t - lastSong < now(APART, t))) || (guest && t > guest.at - 5 && t < guest.stop + 20) || t > silentFrom - 40 || allLost()) return;
        const c = courseAt(t), size = Math.max(1, Math.round(along(SONG, c) + dice.between(-0.9, 0.9)));
        for (let attempt = 0; attempt < (wished ? 160 : 14); attempt++) {
          const fewer = Math.max(0, Math.min(size - 2, Math.floor(attempt / 50))); let steps = germ.steps.slice(0, size - 1 - fewer);
          if (dice() < 0.35 && size > 2) steps = germ.steps.slice(1, size); // begins with its second tone
          if (dice() < 0.45 && steps.length) steps = [...steps.slice(0, -1), dice.of([1, -1, 2, -2])]; // ends elsewhere
          let place = germ.from + dice.of(attempt < 30 ? [-3, -2, -1, 0, 0, 1, 2] : [-4, -3, -2, -1, 0, 1, 2, 3, 4]) - (c < 2 ? 2 : 0), at = t;
          const tune = []; let good = true;
          for (let i = 0; i <= steps.length && good; i++) {
            const midi = SCALE[place], last = i === steps.length;
            good = midi !== undefined && !gone.has(midi);
            if (!good) break;
            const shape = times(dice.between(0.7, 1.7), dice.between(0.4, 1.4) * (last ? 2 : 1), dice.between(6.5, 10) * (last ? 1.3 : 1), at), chord = chordAt(at + 0.5), note = NAMES[midi % 12];
            // The first and the last belong to the chord, and it does not come home: the last is not the tone the chord stands on.
            if ((i === 0 || last) && !chord.notes.includes(note)) good = false;
            if (last && steps.length && CHORDS[chord.name]?.root === note) good = false;
            const e = { midi, rings: true, ...shape };
            if (good && (sectionAt(at).to < at + 5 || clashes(e) || isFull(e, wished ? -2 : 0) || tune.some((o) => !friends(o.midi, midi) && together(o, e) > 0.9))) good = false;
            tune.push(e);
            at += dice.between(3.4, 7.8); place += steps[i] ?? 0;
          }
          const name = tune.map((e) => e.midi).join(' ');
          if (!good || name === lastTune) continue;
          lastTune = name; lastSong = t; state.wish = -Infinity;
          const pan = dice.between(-0.25, 0.25);
          tune.forEach((e, i) => add('song', e.midi, e.at, { ...e, db: dice.between(-1.5, 0.5) + (i ? -0.5 * i : 0), pan, far: 0.45 }));
          return;
        }
      },
    });
  }

  // ─── Handing out ───

  function until(t) {
    if (t > done) {
      for (;;) {
        const layer = [...layers, ...(seldom && silentFrom === Infinity ? [watch] : [])].reduce((a, b) => (b.state.next < a.state.next ? b : a));
        if (layer.state.next >= Math.min(t, silentFrom)) break;
        layer.turn(layer.state.next);
      }
      done = t;
      // What is over is forgotten: nothing grows, however long it plays.
      tones = tones.filter((e) => e.ends > t - 20);
      const from = t - 120; while (chords.length > 2 && chords[1].at < from) chords.shift();
      while (sections.length > 2 && sections[1].at < from) sections.shift();
      if (guest && guest.stop < t - 60) guest = null;
      most = Math.max(most, tones.length + waiting.length + chords.length + sections.length + history.length);
    }
    const out = { tones: waiting.filter((e) => e.at < t && (melody || e.layer !== 'song')).sort((a, b) => a.at - b.at || a.id - b.id), releases };
    waiting = waiting.filter((e) => e.at >= t); releases = [];
    return out;
  }

  // ─── What comes from outside ───

  /** Ends a tone sooner, whether it sounds, has been fetched or is only planned. */
  function release(e, at, s) {
    if (e.ends <= at) return;
    if (waiting.includes(e)) { waiting = waiting.filter((o) => o !== e); tones = tones.filter((o) => o !== e); return; }
    if (e.at >= at) { e.dropped = true; e.ends = e.at; tones = tones.filter((o) => o !== e); releases.push({ id: e.id, at, seconds: s }); return; }
    if (e.ends <= at + s) return;
    // The plan counts with a tone that goes evenly from where it is.
    const is = Math.max(0.05, levelAt(e, at));
    releases.push({ id: e.id, at, seconds: s });
    if (at < e.at + e.swell) { e.swell = Math.max(0.01, (at - e.at)); e.stand = 0; } else e.stand = Math.max(0, Math.min(e.stand, at - e.at - e.swell));
    e.fade = Math.max(0.05, at + s - e.at - e.swell - e.stand); e.ends = at + s; e.wasAt = is;
  }
  /** Nothing before this time is changed: what a player has fetched already is only made shorter. */
  const from = (at) => Math.max(at ?? done, 0);
  /** The plan from here on is thrown away. */
  function replan(at) {
    chords = chords.filter((c) => c.at < at); if (chords.length) chords.at(-1).to = Math.min(chords.at(-1).to, at);
    sections = sections.filter((s) => s.at < at); if (sections.length) { const s = sections.at(-1); s.to = Math.min(s.to, at); s.next = Math.min(s.next, at); }
    history = history.filter((h) => h.at < at);
  }
  /** All layers are asked again at different times after this one. */
  const wake = (at, spread) => layers.forEach(({ state }) => { if (state.next !== Infinity) state.next = Math.max(done, at + roll('wake').between(0, spread)); });
  /** Everything goes, there is a silence, and it grows back from one tone. */
  function hush(at, s, silence) {
    for (const e of [...tones]) release(e, at, s);
    replan(at + s); guest = null;
    const back = Math.max(done, at + silence);
    sectionAt(0); // There is always one.
    const last = sections.at(-1); if (last) Object.assign(last, { next: back, kept: true });
    chords.push({ name: 'C open', at: at + s, to: back, notes: ['C', 'G', 'D'], bass: ['C'] });
    lastSong = back;
    wake(back, 30);
    return back;
  }

  /** The rest that is just now ends at another time. All that waited for its end is moved with it. */
  function moveRest(s, next) {
    const by = next - s.next; if (!by) return;
    for (const { state } of layers) if (state.next !== Infinity && state.next >= s.next) state.next = Math.max(done, state.next + by);
    s.next = next; watch.state.next = done;
  }

  return {
    until,

    /** Half as many silences, twice as long, or as ever: from now on. What sounds goes on, and only the end of this section or of this silence is another one. */
    silences(is) {
      if (is === seldom) return;
      seldom = is; watch.state.next = done;
      if (silentFrom < Infinity) return;
      sections = sections.filter((s) => s.at <= done); const s = sections.at(-1);
      if (!s || s.kept || s.size === undefined || s.next <= done || pale.size) return;
      if (done < s.to) { s.to = Math.max(done + 12, s.at + lengthOf(s)); s.next = s.to + restOf(s); } else moveRest(s, Math.max(done + 0.5, s.to + restOf(s)));
    },
    /** With the beginnings of a melody or without. With: one comes soon, so that one hears what it is. */
    melody(is) {
      melody = is; song.wish = -Infinity;
      if (!is || silentFrom < Infinity || allLost()) return;
      const s = sectionAt(done); song.wish = done + 60; song.next = isRest(done) ? s.next + 5 : done + 0.5;
      if (s.kept || guest || done >= s.to || s.to > done + 40) return;
      sections = sections.filter((o) => o.at <= s.at); s.next += done + 40 - s.to; s.to = done + 40; // It needs some room before the next silence.
    },
    /** If it is silent just now, it goes on. A silence after a loss stays. Says whether there was one. */
    goOn() {
      const s = sectionAt(done);
      if (silentFrom < Infinity || s.kept || done < s.to || guest) return false;
      moveRest(s, done + 0.3); layers.slice(0, 7).forEach(({ state }, i) => { state.next = Math.min(state.next, done + 0.3 + 2 * i); if (i < 2) state.must = true; });
      if (song.wish > -Infinity) song.next = done + 5;
      return true;
    },

    /** The game has gone on. What sounds stays, what comes is different, and within about half a minute (or `over` seconds) it is
     *  all of the new kind. 11 is the end: see end(). */
    course(value, at, over) {
      const t = from(at), was = courseAt(t);
      if (value >= 11) return this.end(t);
      way = { from: was, to: value, at: t, over: over ?? 20 + 10 * Math.min(4, Math.abs(value - was)) };
      // A new tier is a new section, without a rest before it.
      if (Math.abs(value - was) >= 0.5 && !guest) { const s = sectionAt(Math.max(t, done)); if (s.to > done + 25) { sections = sections.filter((o) => o.at <= s.at); s.to = done + 20; s.next = done + 26; } }
    },

    /** For tools, and for whoever goes far at once: another place on the course now, not in half a minute. What sounds goes within so many
     *  seconds, and a new section begins as soon as what is planned is over, with a chord that shares notes with the last one. A piece that is
     *  playing ends, too. Returns whether there was one. Null: it is over, and nothing brings it back. */
    jump(value, at, s = 7) {
      const t = from(at), next = Math.max(t, done), cut = !!guest && t < guest.stop, here = chordAt(t);
      if (silentFrom < Infinity) return null;
      way = { from: value, to: value, at: t, over: 1 };
      for (const e of [...tones]) release(e, t, s);
      guest = null; replan(t); opens = true; watch.state.next = next + 6;
      for (const w of weathers) w.from = 0.02 - next / w.every; // All places begin at the same point of the weather, so that they can be compared.
      const last = sections.at(-1); if (last) last.next = next;
      if (here.strange) { // Out of a piece: the ground begins with what lies nearest to the chord that stands there.
        const alike = (n) => CHORDS[n].notes.filter((x) => here.notes.includes(x)).length / CHORDS[n].notes.length;
        addChord(Object.keys(GLADLY).filter((n) => n !== 'C' && !CHORDS[n].late && possible(n)).sort((a, b) => alike(b) - alike(a))[0] ?? 'C', t, next + 30);
      }
      layers.forEach(({ state }, i) => { if (state.next !== Infinity) state.next = next + (i < 7 ? roll('wake').between(0, 2 + i) : roll('wake').between(4, 26)); if (i < 2) state.must = true; }); // Two voices come in any case.
      return cut;
    },
    /** From now on it is composed by this taste. What is planned stays. */
    taste(values) { flavor = flavorOf(values); },

    /** This place is going to be lost: from now on its tone comes often, and fainter each time. `is` false: it is not, after all. */
    pale(place, at, is = true) {
      if (!PLACES[place] || missing.has(place) || pale.has(place) === is || silentFrom < Infinity) return;
      const { state } = layers[LAYER_OF[place]], t = Math.max(from(at), done);
      if (is) {
        pale.set(place, 0); state.next = t + 0.5;
        // It is to be heard, and the music is to be there when it breaks off: what rubs against it goes, and there is no rest for a while.
        const own = midiOf(PLACES[place].pitch), s = sectionAt(t), resting = t >= s.to;
        for (const e of [...tones]) if (e.layer !== 'air' && !friends(e.midi, own)) release(e, t, 4);
        if (s === sections.at(-1)) {
          if (resting) { s.next = t; sectionAt(t); layers.slice(0, 7).forEach(({ state: voice }, i) => { voice.next = Math.min(voice.next, t + 1 + 2.5 * i); if (i < 2) voice.must = true; }); }
          const last = sections.at(-1); if (last.to < t + 45) { last.next += t + 45 - last.to; last.to = t + 45; }
        }
      } else { pale.delete(place); state.next = t + PLACES[place].every * 0.5; }
    },

    /** A place is lost. Its tone never comes again, in no layer, and the harmony is poorer by it. For the great ones the music breaks
     *  off (`breaks`, default) and comes back after `silence` seconds, thinner; the last five small ones leave without that.
     *  Returns the tone, for the glass to sound once, and when the ground is back. `cut`: a piece was playing and has to go, too. Null: it
     *  was lost already. */
    lose(place, at, { breaks = !PLACES[place]?.small, silence = 24 } = {}) {
      const t = from(at);
      if (!take(place)) return null;
      const p = PLACES[place];
      let back = t;
      const cut = breaks && !!guest && t < guest.stop;
      if (breaks) back = hush(t, 0.9, silence);
      else {
        for (const e of [...tones]) if (gone.has(e.midi)) release(e, t, 3);
        // Chords that are not possible any more do not come.
        const k = chords.findIndex((c) => c.at > t && CHORDS[c.name] && !possible(c.name)); if (k > 0) { const cut = chords[k].at; chords = chords.slice(0, k); history = history.filter((h) => h.at < cut); }
        if (allLost()) { back = hush(t + 1, 6, 40); }
      }
      return { pitch: p.pitch, hz: hzOf(midiOf(p.pitch)), pan: p.pan * mirror, at: t + (breaks ? 1 : 0), back, cut };
    },
    lost: () => [...missing],

    /** One of the owner's pieces comes. The ground thins, goes to the harmony of its beginning, keeps one or two high tones that can
     *  live with its chords, and takes over from its last chord. `from` and `to` are seconds of the piece; the best door near them
     *  is taken. Returns what the player has to do: from `start` (score time) on the piece plays from its second `offset`, until `stop`.
     *  `levels`: [time, 0 to 1], in between in straight lines: it comes as if from far away and goes back there. Null: there is one already. */
    piece(name, at, { from: first = 0, to: last = Infinity, lead = 9 } = {}) {
      const t = Math.max(from(at), done), piece = PIECES[name];
      if (silentFrom < Infinity || (guest && t < guest.stop)) return null;
      const nearest = (list, x) => list.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
      const offset = nearest(piece.ins, first), [end, fadeOut] = piece.outs.filter(([s]) => s > offset + 30).reduce((a, b) => (Math.abs(b[0] - Math.min(last, piece.length)) < Math.abs(a[0] - Math.min(last, piece.length)) ? b : a));
      const start = t + lead, stop = start + end - offset, theirs = piece.chords.filter((c, i) => (piece.chords[i + 1]?.at ?? piece.length) > offset + 0.5 && c.at < end - 0.5);
      guest = { name, at: t, start, stop, under: piece.under, voices: [3, 4].slice(0, piece.under.voices) };
      replan(t);
      const opening = theirs[0].notes;
      chords.push({ name: 'C open', at: t, to: start, notes: ['C', 'G'], bass: [], strange: opening });
      theirs.forEach((c, i) => chords.push({ name: `${name} ${c.notes.join(' ')}`, at: Math.max(start, start + c.at - offset), to: Math.min(stop, start + (theirs[i + 1]?.at ?? end) - offset), notes: c.notes, bass: [], strange: true }));
      // Afterwards the ground stands where the piece has ended.
      const home = theirs.at(-1).notes, after = ['Cm9', 'Cm7/G', 'Abmaj7', 'Fm9', 'C open'].filter(possible).sort((a, b) => score(b) - score(a))[0] ?? 'C';
      function score(n) { return CHORDS[n].notes.filter((x) => home.includes(x)).length / CHORDS[n].notes.length + (CHORDS[n].root === home[0] ? 1 : 0); }
      chords.at(-1).to = stop - 6; addChord(after, stop - 6, stop + 40);
      sections.push({ at: t, to: stop + roll('form').between(60, 110), next: 0, kind: 'glow' }); { const s = sections.at(-1); s.next = s.to + now((seldom ? SELDOM : TIME).rest, s.to); kinds = [...kinds.slice(-3), 'wide']; s.kind = 'wide'; }
      // What cannot live with the beginning goes while it comes, and so does the depth: the pieces have their own.
      for (const e of [...tones]) if (e.ends > start - 2 || waiting.includes(e)) { if (e.layer === 'deep' || e.layer === 'song' || !opening.includes(NAMES[e.midi % 12]) || e.midi < 60 || waiting.includes(e)) release(e, t, lead + 3); else release(e, t, lead + 7); }
      // Two tones lead across, from before it to well into it: so it grows out of something. And two lead out of it again.
      const cross = (list, at, swell, stand, fade, ok, db) => {
        const found = [];
        for (const midi of list) {
          const shape = times(swell, stand, fade, at);
          // The same tone may take over from one that has just been let go.
          if (found.length === 2 || gone.has(midi) || !ok(NAMES[midi % 12]) || found.some((o) => !friends(o, midi)) || tones.some((o) => o.layer !== 'air' && !o.dropped && !friends(o.midi, midi) && together(o, { midi, ...shape }) > (o.midi === midi && o.wasAt !== undefined ? 12 : 0.9))) continue;
          found.push(midi);
          add('chord', midi, at, { swell, stand, fade, db: db - (found.length === 2 ? 1.5 : 0), pan: found.length === 1 ? 0.25 : -0.3, far: 0.5, voice: midi < 60 ? 1 : 3, leads: true });
        }
      };
      cross([67, 60, 72, 63, 65, 55], t + 0.3, 6, lead + (name === 'space' ? 9 : 5), 13, (note) => theirs.every((c) => c.at - offset > 18 || lives(note, { notes: c.notes, strange: true })), 0.5);
      cross([60, 67, 55, 63, 72, 65], stop - 15, 9, 18, 15, (note) => CHORDS[after].notes.includes(note) && lives(note, { notes: home, strange: true }) && theirs.every((c, i) => (theirs[i + 1]?.at ?? end) - offset < stop - start - 13 || lives(note, { notes: c.notes, strange: true })), -0.8);
      wake(start + 2, 40);
      for (const { state } of layers.slice(0, 7)) if (state.next > stop) state.next = stop - 8;
      // Space has chords that are struck, and in its file it comes softly only at the very beginning. Minor has one long breath.
      const dB = (x) => 10 ** (x / 20), arc = (n, f) => Array.from({ length: n }, (_, k) => f((k + 1) / n));
      const comes = name === 'space' ? (offset === 0 ? [[start, 0], [start + 0.3, 1]] : [[start, 0], [start + 0.2, dB(-15)], ...arc(8, (u) => [start + 26 * u, dB(-15 * (1 - u))])]) : [[start, 0], ...arc(8, (u) => [start + 14 * u, Math.sin((u * Math.PI) / 2) ** 1.5])];
      const goes = !fadeOut ? [] : name === 'space' ? [[stop - 27, 1], ...arc(6, (u) => [stop - 27 + 22 * u, dB(-9 * u)]), [stop, 0]] : [[stop - fadeOut, 1], ...arc(8, (u) => [stop - fadeOut * (1 - u), Math.cos((u * Math.PI) / 2) ** 1.5])];
      return { piece: name, offset, start, stop, levels: [...comes, ...goes] };
    },

    /** All goes within so many seconds and comes back after `silence`, for the two moves of T6, which have tones of their own.
     *  Returns when it is back. */
    hush: (at, seconds = 6, silence = 30) => hush(from(at), seconds, silence),

    /** The end. All fades to the open fifth, the fifth goes, one deep C stands alone, and then there is nothing for good. Returns when
     *  the last of it is gone. */
    end(at) {
      const t = from(at);
      if (silentFrom < Infinity) return silentFrom;
      for (const e of [...tones]) release(e, t, ['C', 'G'].includes(NAMES[e.midi % 12]) ? 16 : 9);
      replan(t); guest = null;
      way = { from: Math.min(10, courseAt(t)), to: 10, at: t, over: 1 };
      const a = Math.max(t, done); chords.push({ name: 'C open', at: a, to: a + HOUR, notes: ['C', 'G'], bass: ['C'] });
      sections.push({ at: a, to: a + HOUR, next: a + HOUR, kind: 'depth' });
      if (!gone.has(55)) add('chord', 55, a + 5, { swell: 8, stand: 5, fade: 22, db: 2, pan: 0, far: 0.4, voice: 0 });
      const one = add('deep', 48, a + 21, { swell: 13, stand: 22, fade: 48, db: 3, pan: 0, far: 0.35, last: true });
      silentFrom = 0; layers.length = 1; layers[0].state.next = Infinity;
      return (silentFrom = one.ends);
    },

    /** For a tap at this time: the five notes of the glass, the best first. `fit` 1: it stands in the chord or beside nothing.
     *  Below 0.5: for a moment it rubs softly with a held tone, and its neighbour in the list would be better. */
    fits(at) {
      const chord = chordAt(at);
      return FIVE.map((note) => ({ note, ...best(note) })).sort((a, b) => b.fit - a.fit);
      function best(note) {
        const own = [3, 4, 5].map((octave) => fit(`${note}${octave}`, at));
        return { fit: Math.round((own.reduce((a, b) => a + b, 0) / own.length + (chord.notes.includes(note) ? 0.1 : 0)) * 100) / 110, inChord: chord.notes.includes(note) };
      }
    },
    fit: (pitch, at) => fit(pitch, at),

    /** What stands at this time, for a page that shows it. */
    look(t) {
      const chord = chordAt(t), section = sectionAt(t);
      return { course: courseAt(t), chord: chord.name, notes: chord.notes, chordEnds: chord.to, section: guest && t < guest.stop && t > guest.at ? `under ${guest.name}` : section.kind, resting: t >= section.to || t >= silentFrom, back: section.next, tuneSoon: melody && done < song.wish, mirror, over: t >= silentFrom, sounding: tones.filter((e) => levelAt(e, t) > 0) };
    },
    /** For tests: how much it remembers at most, and the germ of its melody. */
    inside: () => ({ most, germ, chords: [...chords], sections: [...sections] }),
  };

  function fit(pitch, at) {
    const midi = midiOf(pitch); let f = 1;
    for (const e of tones) { const l = levelAt(e, at + 0.3); if (l < 0.15 || e.layer === 'air') continue; const d = Math.abs(e.midi - midi); if (d === 1) f -= 0.8 * l; else if (d === 13 || d === 6) f -= 0.4 * l; else if (d === 2 && midi < 67) f -= 0.25 * l; }
    return Math.max(0, f);
  }
}
