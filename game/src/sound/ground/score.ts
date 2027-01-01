// sound/ground/score.ts — the ground, the music that composes itself: which tone comes when. PURE: no sound, no clock, no window,
// and all chance comes from the seed (chance.ts).
//
//   const score = compose(seed, course, { visit });
//   score.jump(course, 0, 1);                       // a visit begins: two tones at once
//   const { tones, releases } = score.until(8);     // all that begins before second 8, each once; ask again with a later time
//   score.course(4.2, 7.5);                         // the game has gone on
//   score.piece('space', 7.5, PASSAGES.T3);         // a great moment (moments.ts): a passage out of a finished piece, a second from now
//
// Times are seconds of the score. They begin at 0 and only go on. The same calls at the same times give the same music, however
// often until() is asked. What the tones sound like is decided elsewhere; the score says how loud each is, so that the balance is here.
//
//   Harmony  Chords of C minor that melt into one another (harmony.ts). What sounds like an ending is rare, and a step that came lately
//            hardly comes again.
//   Form     Sections of one to five minutes, each of one kind (ways.ts), and after each a real silence.
//   Layers   deep, chord, air, far, song. Each has turns of its own: `next` is when it is asked again. A tone only comes if it rubs
//            against nothing that is there (friends), and if there is room for it (isFull).
//   Course   Everything follows the course of the game, slowly.
//
// The owner chose this music on the listening page (experiments/ground, whose score.md tells more). Tone for tone it is the page's
// score.js, but for the passages and how far it swells: src/test/engine/ground_parity.test.ts compares the two. What it promises: ground_score.test.ts, and
// around a passage ground_passages.test.ts.

import { chance, type Dice } from './chance';
import { CHORDS, CHORD_NAMES, ENDINGS, isChord, PIECES, PLACES, PLACE_NAMES, type ChordName, type PieceName, type PlaceName } from './harmony';
import { BUILT_IN } from './loudness';
import { FIVE, hzOf, midiOf, NOTES, noteOf, pitchOf, type Note } from './pitches';
import {
  along, APART, BREATHS, BRIGHT, COLD, FAR, flavorOf, HEARD, LEVEL, LIGHTS, LIGHTS_FROM, LIGHTS_TO, LOUD, MOST, OWNERS_TASTE, SECTIONS, SECTION_KINDS,
  SLOWER, SONG, TIME, VOICES, WAVES, type Layer, type Points, type SectionKind, type Taste,
} from './ways';

export { OWNERS_TASTE };
export type { Layer, PieceName, PlaceName, Taste };

/** A tone comes within `swell` seconds, stands, and goes within `fade`. */
interface Shape { at: number; swell: number; stand: number; fade: number; ends: number }
export interface Tone extends Shape {
  id: number;
  layer: Layer;
  /** 'Eb4', 63, 311.1 */
  pitch: string;
  midi: number;
  hz: number;
  /** It falls at once and then ever more slowly, like something struck. */
  rings: boolean;
  /** LUFS while it stands, with its echo. */
  db: number;
  /** 0 to 1: how many overtones; from warm and alive to thin and bare. */
  bright: number;
  cold: number;
  /** -1 to 1, and 0 beside us to 1 only echo. */
  pan: number;
  far: number;
  /** The harmony it stands in. */
  chord: string;
  notes: readonly Note[];
  /** 0 to 1: its own chance. */
  grain: number;
  /** Whose tone it is, and whether that place is going to be lost. */
  place: PlaceName | null;
  pales?: true;
  /** Which voice of the chords sings it, from 0, the lowest. */
  voice?: number;
  /** The very last one. */
  last?: true;
}
/** This tone, already handed out, goes sooner. It may even be one that has not begun: then it never sounds. */
export interface Release { id: number; at: number; seconds: number }
/** What to do with a finished piece: from `start` on it plays from its second `offset`, until `stop`. `levels`: [time, 0 to 1], in between in
 *  straight lines (sound/ground/passage.ts plays it). */
export interface Passage { piece: PieceName; offset: number; start: number; stop: number; levels: Array<[at: number, level: number]> }
/** What to do when a place is lost: its tone sounds once by itself at `at`, and `back` is when the ground is there again. `cut`: a piece was playing
 *  and has to go, too. */
export interface Loss { pitch: string; hz: number; pan: number; at: number; back: number; cut: boolean }

// ─── How a tone comes and goes ───

type Heard = Shape & { rings?: boolean };
const smooth = (u: number) => u * u * (3 - 2 * u);
/** 0 to 1: how much of a tone is there at a time. The instruments follow this, and the score counts on it. What is held goes as softly as it
 *  came; what rings falls. */
export function levelAt(e: Heard, t: number): number {
  if (t <= e.at || t >= e.ends) return 0;
  if (t < e.at + e.swell) return smooth((t - e.at) / e.swell);
  const u = (t - e.at - e.swell - e.stand) / e.fade;
  return u <= 0 ? 1 : e.rings ? (1 - u) ** 3 : 1 - smooth(u);
}
/** So much of a tone is clearly there. From when, and until when. */
const CLEAR = 0.2;
const clearlyFrom = (e: Heard) => e.at + e.swell * 0.29;
const clearlyTo = (e: Heard) => e.at + e.swell + e.stand + e.fade * (e.rings ? 1 - Math.cbrt(CLEAR) : 0.71);
/** Seconds in which two tones are clearly there together. */
const together = (a: Heard, b: Heard) => Math.min(clearlyTo(a), clearlyTo(b)) - Math.max(clearlyFrom(a), clearlyFrom(b));
const shape = (swell: number, stand: number, fade: number, at: number): Shape => ({ at, swell, stand, fade, ends: at + swell + stand + fade });

/** Whether two pitches may be held at once: no half tone, near or an octave apart, no tritone, a whole tone only where the ear can part
 *  them, and wide steps in the depth. */
export function friends(a: number, b: number): boolean {
  const low = Math.min(a, b), d = Math.abs(a - b);
  if (d === 0 || d === 1 || d === 13 || d % 12 === 6) return false;
  if (d === 2) return low >= 67;
  if (low < 48) return d >= 7;
  if (low < 53) return d >= 5;
  if (low < 57) return d >= 4;
  return true;
}

const limit = (x: number, from: number, to: number) => Math.min(to, Math.max(from, x));

/** The lowest tone there is, but for one or two under it at the high point. The end lasts for good, so an hour is as good as that. */
const LOWEST = 34, HOUR = 3600;
/** Seconds in which a piece goes when another one comes. */
const GIVES_WAY = 5;
/** The layers in their order: the voices of the chords, then the deep one. These begin first. */
const FIRST = VOICES.length + 1;

/** A tone as the score knows it. */
interface Planned extends Tone {
  /** It was let go before it began. */
  dropped?: true;
}
interface Standing {
  /** One of harmony.ts, or a chord of a piece. */
  name: string;
  at: number;
  to: number;
  notes: readonly Note[];
  bass: readonly Note[];
  /** It belongs to a piece. */
  strange?: true;
}
interface Part {
  at: number;
  to: number;
  /** When its silence is over. */
  next: number;
  kind: SectionKind;
  waves: boolean;
  /** Its silence was asked for, and nothing shortens it. */
  kept?: true;
}
/** `must`: at its next turn it sings in any case. */
interface Turns { next: number; must?: boolean }
interface LayerOf { state: Turns; turn(t: number): void }

export interface Options {
  /** Another number each time the player comes back: the same universe with the same ways, at another place of its music. */
  visit?: number;
  /** The places that are gone already. */
  lost?: readonly PlaceName[];
  taste?: Partial<Taste>;
  /** For tools that compare places on the course by ear: every jump begins at the same point of the weather. In the game it goes on. */
  sameWeather?: boolean;
  /** So many dB up and down the weather moves the loudness. On the page it was 3.4, and every jump began in the same fair weather. */
  swells?: number;
}

export type Score = ReturnType<typeof compose>;

/** The ground of one universe. `seed` belongs to it for good. `course`: 0 the sun, 6 the high point, 10 the last tier, 11 the end. */
export function compose(seed: string, course = 0, { visit = 0, lost = [], taste: tastes = OWNERS_TASTE, sameWeather = false, swells = BUILT_IN.swells }: Options = {}) {
  let flavor = flavorOf(tastes);
  const ways = chance(seed), rolls: Record<string, Dice> = {};
  /** Each part has its own chance, so that none disturbs another. */
  const roll = (part: string): Dice => (rolls[part] ??= chance(`${seed}/${visit}/${part}`));

  // ─── What belongs to this universe for good. In this order, for each takes the next number of its chance ───

  const temper = Object.fromEntries(CHORD_NAMES.map((name) => [name, ways.between(0.7, 1.35)])) as Record<ChordName, number>;
  const paces = VOICES.map(() => ways.between(0.91, 1.1)), deepPace = 33.7 * ways.between(0.92, 1.1);
  const tides = [97.3, 61.7, 143.9].map((seconds) => ({ every: seconds * ways.between(0.9, 1.12), from: ways() }));
  /** The weather: two swells of about a quarter and three quarters of an hour. How long they are belongs to the universe. Each visit comes into
   *  another part of them. */
  const weathers = ((long) => [15.5, 40].map((minutes) => ({ every: 60 * minutes * long.between(0.88, 1.16), from: roll('weather')() })))(chance(`${seed}/weather`));
  /** The beginning of its melody, in steps on the five notes. */
  const germ = (() => {
    const steps: number[] = [];
    for (let i = 0, last = 0; i < 4; i++) {
      let step: number;
      do step = ways.weighted([[1, 3], [-1, 3], [2, 2.2], [-2, 2], [3, 0.7]]);
      while (step === -last || Math.abs(step + last) > 3);
      steps.push(step);
      last = step;
    }
    return { from: 3 + Math.floor(ways() * 4), steps };
  })();
  const mirror = ways() < 0.5 ? -1 : 1;

  // ─── What has been planned ───

  /** Tones that sound, will, or have just gone, and of these the ones nobody has fetched yet. */
  let tones: Planned[] = [], waiting: Planned[] = [], releases: Release[] = [];
  let chords: Standing[] = [], sections: Part[] = [];
  let history: Array<{ name: ChordName; at: number }> = [], kinds: SectionKind[] = [];
  /** The next section is the first one after a jump. */
  let opens = false;
  let done = 0, count = 0, most = 0;
  let way = { from: course, to: course, at: 0, over: 1 };
  let guest: { name: PieceName; at: number; start: number; stop: number; under: { voices: number; db: number }; voices: number[] } | null = null;
  let silentFrom = Infinity, lastSong = -Infinity, lastTune = '';
  const gone = new Set<number>(), missing = new Set<PlaceName>(), paling = new Map<PlaceName, number>();

  const courseAt = (t: number) => way.from + (way.to - way.from) * smooth(limit((t - way.at) / way.over, 0, 1));
  const now = (points: Points, t: number) => along(points, courseAt(t)), slower = (t: number) => now(SLOWER, t) / flavor.fast;
  /** Slow swells of the light, which never meet the same way twice. -1 to 1. */
  const tide = (n: number, t: number) => Math.sin(2 * Math.PI * (t / tides[n].every + tides[n].from));
  /** -1 to 1. High: more voices, higher, louder, brighter, with shorter silences. Low: the other way round. So an hour is not the same all through. */
  const weather = (t: number) => limit(0.5 * Math.sin(2 * Math.PI * (t / weathers[0].every + weathers[0].from)) + 0.7 * Math.sin(2 * Math.PI * (t / weathers[1].every + weathers[1].from)), -1, 1);

  const allLost = () => missing.size === PLACE_NAMES.length;
  const greatLost = () => [...missing].filter((name) => !PLACES[name].small).length;
  const allButSmall = () => PLACE_NAMES.every((name) => PLACES[name].small || missing.has(name));
  function take(place: PlaceName): boolean {
    if (missing.has(place)) return false;
    missing.add(place);
    paling.delete(place);
    for (const pitch of [PLACES[place].pitch, ...PLACES[place].takes]) gone.add(midiOf(pitch));
    return true;
  }
  lost.forEach(take);

  /** A piece is playing or coming, `before` seconds more or less at its end. */
  const underGuest = (t: number, before = 0) => !!guest && t > guest.at && t < guest.stop - before;

  // ─── The form: sections, each with a silence after it ───

  function sectionAt(t: number): Part {
    for (;;) {
      const last = sections.at(-1);
      if (last && t < last.next) return sections.findLast((s) => s.at <= t) ?? sections[0];
      const at = last ? last.next : 0, c = courseAt(at), dice = roll('form'), first = !last || opens;
      // The first one of a visit is one with chords. The last one does not come again, and the one before it seldom.
      const kind = dice.weighted(SECTION_KINDS.map((name) => [name, along(SECTIONS[name].often, c) * (kinds.at(-1) === name ? 0 : kinds.at(-2) === name ? 0.35 : 1) * (first && (name === 'lights' || name === 'breath') ? 0 : 1)] as const));
      opens = false;
      kinds = [...kinds.slice(-3), kind];
      const waves = dice() < SECTIONS[kind].waves * along(WAVES, c), size = dice.between(0.6, 1.4), breath = dice();
      const to = at + along(TIME.section, c) * size * (waves ? 1 : 0.65) * flavor.section;
      sections.push({ at, to, next: to + along(TIME.rest, c) * (0.55 + (1.6 - 0.55) * breath) * flavor.rest * (1 - 0.35 * weather(to)), kind, waves });
    }
  }
  const isRest = (t: number) => t >= sectionAt(t).to;

  // ─── The harmony: chords that melt into one another ───

  /** The pitches of a note between two others that are not lost. */
  function reach(note: Note, low: number, high: number): number[] {
    const all: number[] = [];
    for (let m = NOTES.indexOf(note); m <= high; m += 12) if (m >= low && !gone.has(m)) all.push(m);
    return all;
  }
  const possible = (name: ChordName) => CHORDS[name].needs.every((note) => reach(note, 43, 79).length) && reach(CHORDS[name].root, LOWEST, 59).length > 0;
  function nextChord(last: ChordName | null, at: number): ChordName {
    const c = courseAt(at), dice = roll('harmony');
    if (allLost()) return 'C';
    const last2 = history.at(-2)?.name, list: Array<[ChordName, number]> = [];
    for (const name of CHORD_NAMES) {
      const chord = CHORDS[name];
      if (name === last || !possible(name) || (chord.late && !allButSmall())) continue;
      let w = along(chord.gladly, c) * temper[name];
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
  function addChord(name: ChordName, at: number, to: number): void {
    chords.push({ name, at, to, notes: CHORDS[name].notes, bass: CHORDS[name].bass });
    history = [...history.slice(-119), { name, at }];
  }
  function chordAt(t: number): Standing {
    while (!chords.length || t >= chords.at(-1)!.to) {
      const last = chords.at(-1), at = last ? last.to : 0, name = nextChord(last && isChord(last.name) ? last.name : null, at);
      const long = (now(TIME.chord, at) * roll('harmony').between(0.65, 1.4)) / flavor.fast;
      addChord(name, at, at + Math.max(25 / flavor.fast, Math.min(90 / flavor.fast, long)));
    }
    return chords.findLast((c) => c.at <= t) ?? chords[0];
  }
  interface Wave { at: number; to: number }
  /** The wave a time lies in: a chord, or one half of a long one. */
  function waveAt(t: number): Wave {
    const c = chordAt(t), half = c.at + (c.to - c.at) * 0.52;
    return c.to - c.at < 50 / flavor.fast ? c : t < half ? { at: c.at, to: half } : { at: half, to: c.to };
  }
  /** How a wave goes, always the same for one wave. `over`: some of its tones stand on into the next one. `lift`: dB, so that not all are alike. */
  function wayOf(wave: Wave): { over: boolean; lift: number } {
    const some = (k: number) => {
      const x = Math.sin(wave.to * k + 4.1) * 43758.5453;
      return x - Math.floor(x);
    };
    return { over: some(12.9898) < 0.68, lift: 6 * some(78.233) - 3.4 };
  }
  /** Whether a note can live with a chord. With one of a piece also what does not stand a half tone beside its notes. */
  function lives(note: Note, chord: Pick<Standing, 'notes' | 'strange'>): boolean {
    // Where a piece has both D and E flat, its own voices part them. The ground would only put the one beside the other.
    if (chord.strange && ['D', 'Eb'].includes(note) && chord.notes.includes('D') && chord.notes.includes('Eb')) return false;
    if (chord.notes.includes(note)) return true;
    if (!chord.strange) return false;
    const n = NOTES.indexOf(note);
    return !chord.notes.some((other) => [1, 11].includes((NOTES.indexOf(other) - n + 12) % 12));
  }
  /** Until when a note that begins now fits: the first chord it cannot live with. */
  function fitsUntil(note: Note, t: number, far = 120): number {
    let c = chordAt(t);
    if (!lives(note, c)) return t;
    while (c.to < t + far) {
      const next = chordAt(c.to + 1e-6);
      if (!lives(note, next)) return c.to;
      c = next;
    }
    return t + far;
  }

  // ─── Together: what may stand beside what ───

  type Wish = Heard & { midi: number; pales?: true };
  /** Whether a pitch would hide the tone of a place that is just growing pale. */
  const hides = (midi: number) => [...paling].some(([name, times]) => times < 5 && !friends(midiOf(PLACES[name].pitch), midi));
  const clashes = (e: Wish) => (!e.pales && hides(e.midi))
    || tones.some((o) => o.layer !== 'air' && !o.dropped && !friends(o.midi, e.midi) && together(o, e) > (o.midi === e.midi ? -1.5 : 0.9));
  const crowd = (t: number) => tones.filter((o) => o.at <= t && o.ends > t && levelAt(o, t) > 0.03).length;
  function isFull(e: Heard): boolean {
    const room = Math.floor(guest && e.at < guest.stop && e.ends > guest.start ? 3 : limit(now(MOST, e.at) * flavor.most, 2, 14));
    // Counted when it comes, and whenever another comes while it is there.
    const times = [e.at + 0.3 * e.swell, e.at + e.swell, ...tones.filter((o) => o.at > e.at && o.at < e.ends).map((o) => o.at + o.swell)];
    return times.some((t) => levelAt(e, t) > 0.03 && crowd(t) >= room);
  }

  type Look = Pick<Tone, 'db' | 'pan' | 'far'> & Partial<Pick<Tone, 'rings' | 'bright' | 'place' | 'pales' | 'voice' | 'last'>>;
  /** Puts a tone into the plan. `leads`: across the border of a piece, so it is as loud as ever. */
  function add(layer: Layer, midi: number, { at, swell, stand, fade }: Shape, { db, pan, far, rings = false, bright = 0, ...more }: Look, leads = false): Planned {
    const c = courseAt(at);
    // Under a piece it is fainter, and after it it comes back slowly.
    const under = guest && !leads && at > guest.at && at < guest.stop - 8 ? guest.under.db : 0;
    const after = guest && !leads && at >= guest.stop - 8 ? -4 * (1 - smooth(limit((at - guest.stop - 10) / 40, 0, 1))) : 0;
    const chord = chordAt(at + swell);
    const e: Planned = {
      id: count++, layer, pitch: pitchOf(midi), midi, hz: hzOf(midi), at, swell, stand, fade, ends: at + swell + stand + fade, rings,
      // The higher, the fainter: in the owner's pieces nearly all of the strength lies below the C above the middle.
      db: LEVEL[layer] + along(LOUD, c) + under + after + swells * weather(at) + db + flavor.db - 0.3 * Math.max(0, midi - 70),
      bright: limit(along(BRIGHT, c) + bright + flavor.bright + 0.1 * tide(0, at) + 0.07 * tide(1, at) + 0.13 * weather(at), 0, 1),
      cold: limit(along(COLD, c) + flavor.cold, 0, 1),
      pan: limit(pan * mirror * flavor.pan, -1, 1), far: limit(far * along(FAR, c) + flavor.far, 0, 1),
      chord: chord.name, notes: chord.notes, place: null, grain: roll('grain')(), ...more,
    };
    tones.push(e);
    waiting.push(e);
    return e;
  }

  // ─── The layers ───

  /** A tone that is held, cut so that it goes with its chord or with its section. Null: there is no room for it. The chords of the ground melt into
   *  one another. Those of a piece are struck, so under one it fits as soon as one hears it, and is gone with its chord. */
  function held(midi: number, at: number, swell: number, long: number, fade: number): Shape | null {
    const s = sectionAt(at), fits = fitsUntil(noteOf(midi), underGuest(at) ? at : at + 0.6 * swell);
    const until = Math.min(fits + (underGuest(fits) ? 1 : 3.5), s.to + 5, silentFrom + 4), ends = Math.min(at + long, until);
    if (ends - at < 11 / Math.max(1, flavor.fast)) return null;
    const room = ends - at, k = Math.min(1, room / (swell + fade + 1));
    return shape(swell * k, Math.max(0, room - (swell + fade) * k), fade * k, at);
  }

  const layers: LayerOf[] = [];
  /** Where a layer goes on when a section is over: a little after the next one has begun, one after the other. */
  const afterRest = (t: number, part: string, spread: number) => sectionAt(t).next + roll(part).between(0, spread);

  VOICES.forEach((voice, v) => {
    const part = `voice${v}`;
    const state: Turns & { last: number | null; same: number; at: number } = { next: roll(part).between(0, 2 + 4 * v), last: null, same: 0, at: -Infinity };
    layers.push({
      state,
      turn(t) {
        const dice = roll(part), every = voice.every * paces[v] * slower(t);
        if (isRest(t)) {
          state.next = afterRest(t, part, 26);
          return;
        }
        const s = sectionAt(t), { voices } = SECTIONS[s.kind], inGuest = underGuest(t, 12);
        const sings = inGuest ? (guest!.voices.includes(v) ? 0.6 : 0)
          : flavor.sure(now(voice.there, t) * flavor.share(voices[v]) * (s.waves ? 1 : 0.8 + 0.35 * tide(2, t)) * (1 + 0.25 * weather(t)) * (1 - 0.06 * greatLost()));
        const wave = s.waves && !inGuest ? waveAt(t) : null;
        const onward = (w: Wave) => w.to + (wayOf(w).over ? dice.between(-1, 3.5) + 0.4 * v : dice.between(-3, 6) + 0.5 * v);
        if (wave && (t - wave.at) / (wave.to - wave.at) > 0.4) { // Too late for this one.
          state.next = onward(wave);
          return;
        }
        // One of them leads each wave, so that none is empty.
        const able = wave ? VOICES.map((_, i) => i).filter((i) => voices[i] >= 0.35 && now(VOICES[i].there, t) > 0.45) : [];
        const leads = !!wave && able[Math.floor(wave.at * 7.3) % able.length] === v;
        /** Before a piece ends the voices come back, one after the other. */
        const inTime = (next: number) => (inGuest ? Math.min(next, guest!.stop - 9 + 3 * v) : next);
        if (dice() > sings && !leads && !state.must) {
          state.next = inTime(wave ? onward(wave) : t + every * dice.between(0.4, 0.85));
          return;
        }
        const over = wave && wayOf(wave).over && (leads || dice() < 0.65) ? dice.between(12, 20) : 0;
        const long = wave ? (wave.to - t) * dice.between(0.85, 1.05) + 2 + over : every * dice.between(0.85, 1.4);
        const swell = wave ? dice.between(4, 8) : dice.between(5, 11) * (1 + 0.04 * courseAt(t));
        const fade = wave ? (over ? dice.between(10, 14) : Math.max(10, long * dice.between(0.45, 0.62))) : dice.between(8, 15);
        const chord = chordAt(t + 0.6 * swell), home = now(voice.home, t) + 3 * weather(t), near = t - state.at < 90 ? state.last : null;
        const there = new Set(tones.filter((o) => o.layer !== 'air' && levelAt(o, t + swell) > 0.3).map((o) => o.midi % 12));
        let best: { cost: number; midi: number; is: Shape } | null = null;
        for (const [i, note] of chord.notes.entries()) for (const midi of reach(note, Math.max(43, home - 7), home + 8)) {
          if (note === 'D' && midi < 62) continue; // The ninth only on top.
          if (note === 'Ab' && midi > 63) continue; // And the A flat below the glass, which has a G there.
          const is = held(midi, t, swell, long, fade);
          if (!is || clashes({ midi, ...is }) || isFull(is)) continue;
          // Small steps, near its home, what nobody else has, not the same again; and what can stand on into the next wave.
          const cost = (near === null ? 0.5 * Math.abs(midi - home) : 0.55 * Math.abs(midi - near) + 0.2 * Math.abs(midi - home)) + (there.has(midi % 12) ? 2.5 : 0)
            + (near === midi ? 1.3 * state.same : 0) - (i === 1 || i === 3 ? 1 : 0) - (over && wave && lives(note, chordAt(wave.to + 1)) ? 2.2 : 0) + 1.6 * dice();
          if (!best || cost < best.cost) best = { cost, midi, is };
        }
        if (!best) {
          state.next = t + dice.between(3, 7);
          return;
        }
        const { midi, is } = best, x = (t - s.at) / (s.to - s.at), arch = Math.sin(Math.PI * limit(x, 0, 1));
        // Its next tone comes out of the end of this one, or after a breath.
        state.next = inTime(wave ? onward(wave)
          : t + is.swell + is.stand + is.fade * dice.between(0.55, 0.8) + (dice() < now(BREATHS, t) + flavor.breaths ? every * dice.between(0.15, 0.5) : 0));
        Object.assign(state, { must: false, same: near === midi ? state.same + 1 : 0, last: midi, at: t });
        add('chord', midi, is, {
          db: -0.6 * v + 1.2 + 3 * arch - 2 + (wave ? tide(2, t + 8) + wayOf(wave).lift : 3 * tide(2, t + 8)) + dice.between(-1.5, 1),
          pan: voice.pan + 0.12 * tide(2, t), far: 0.3 + 0.07 * v, bright: 0.1 * Math.sin(Math.PI * x), voice: v,
        });
      },
    });
  });

  {
    const state: Turns & { last: number | null } = { next: roll('deep').between(0, 8), last: null };
    layers.push({
      state,
      turn(t) {
        const dice = roll('deep'), every = deepPace * slower(t);
        if (isRest(t)) {
          state.next = afterRest(t, 'deep', 18);
          return;
        }
        const s = sectionAt(t), inGuest = underGuest(t, 3);
        state.next = t + every * dice.between(0.82, 1.2);
        if (inGuest) state.next = Math.min(state.next, guest!.stop + 3);
        const wave = s.waves ? waveAt(t) : null;
        if (wave) {
          state.next = wave.to + dice.between(-1, 4);
          if ((t - wave.at) / (wave.to - wave.at) > 0.35) return;
        }
        if (inGuest || dice() > flavor.sure((wave ? 0.9 : 0.85) * flavor.share(SECTIONS[s.kind].deep))) return;
        const swell = wave ? dice.between(4, 8) : dice.between(6, 12), long = wave ? (wave.to - t) * dice.between(0.8, 1) + 3 : dice.between(27, 46);
        const fade = wave ? Math.max(12, 0.5 * long) : dice.between(10, 19), { bass } = chordAt(t + 0.6 * swell);
        const list: Array<[{ midi: number; is: Shape }, number]> = [];
        for (const note of new Set(bass)) for (const midi of reach(note, courseAt(t) > 4.5 ? LOWEST - 2 : 36, 48)) {
          const is = held(midi, t, swell, long, fade);
          if (is && !clashes({ midi, ...is }) && !isFull(is)) list.push([{ midi, is }, (bass.filter((n) => n === note).length + 0.5) * (midi === state.last ? 0.6 : 1) * (Math.abs(midi - 39) > 6 ? 0.4 : 1)]);
        }
        if (!list.length) {
          state.next = t + dice.between(5, 11);
          return;
        }
        const { midi, is } = dice.weighted(list);
        state.last = midi;
        add('deep', midi, is, { db: dice.between(-2, 0.5), pan: 0, far: 0.2 });
      },
    });
  }

  {
    const state: Turns = { next: roll('air').between(5, 25) };
    layers.push({
      state,
      turn(t) {
        const dice = roll('air');
        if (isRest(t)) {
          state.next = afterRest(t, 'air', 40);
          return;
        }
        const s = sectionAt(t);
        state.next = t + dice.between(24, 52) * slower(t);
        if (dice() > SECTIONS[s.kind].air) return;
        const swell = dice.between(11, 20), list = chordAt(t + swell).notes.filter((n) => FIVE.includes(n)).flatMap((n) => reach(n, 70, 88));
        if (!list.length) return;
        const midi = dice.of(list), wave = s.waves ? waveAt(t + 0.6 * swell) : null;
        const is = held(midi, t, swell, Math.min(dice.between(28, 52), wave ? wave.to - t + 4 : Infinity), dice.between(14, 24));
        if (is) add('air', midi, is, { db: dice.between(-2, 2), pan: dice.between(-0.6, 0.6), far: 0.7 });
      },
    });
  }

  /** A single far tone, now or, if something is in its way, a little later. */
  function far(midi: number, t: number, dice: Dice, more: Omit<Look, 'far'>): Planned | null {
    if (gone.has(midi)) return null;
    const { pales } = more, high = Math.max(0, (midi - 60) / 28);
    const swell = dice.between(1.6, 4) * (1.2 - 0.4 * high), stand = dice.between(0, 1.6), fade = dice.between(8, 15) * (1.25 - 0.45 * high);
    for (let wait = 0; wait <= 8; wait += 2) {
      const at = t + wait, is = shape(swell, stand, fade, at);
      // The tone of a place comes whatever chord stands. But not against one of a piece, which does not make room for it.
      const under = underGuest(at);
      if ((isRest(at) && !pales) || at + swell + stand > silentFrom || ((!more.place || under) && fitsUntil(noteOf(midi), under ? at : at + swell) < clearlyTo(is))) continue;
      if (clashes({ midi, rings: true, pales, ...is }) || (isFull(is) && !pales)) continue;
      return add('far', midi, is, { rings: true, far: 0.8, ...more });
    }
    return null;
  }

  {
    const state: Turns = { next: roll('lights').between(6, 30) };
    layers.push({
      state,
      turn(t) {
        const dice = roll('lights');
        if (isRest(t)) {
          state.next = afterRest(t, 'lights', 30);
          return;
        }
        const often = now(LIGHTS, t) * flavor.lights * (1 + 0.4 * weather(t)) * SECTIONS[sectionAt(t).kind].far * (underGuest(t) ? 0.5 : 1);
        if (often < 0.02) {
          state.next = t + 20;
          return;
        }
        state.next = t + Math.max(3.5, -Math.log(1 - 0.98 * dice()) * (60 / often));
        const c = courseAt(t), list = chordAt(t + 2).notes.filter((n) => FIVE.includes(n)).flatMap((n) => reach(n, along(LIGHTS_FROM, c), along(LIGHTS_TO, c)));
        if (!list.length) return;
        const midi = dice.of(list);
        far(midi, t, dice, { db: dice.between(-4, 1) - (midi > 79 ? 2 : 0), pan: dice.between(-0.85, 0.85) });
      },
    });
  }

  const turnsOf = {} as Record<PlaceName, Turns>;
  for (const name of PLACE_NAMES) {
    const place = PLACES[name], part = `place ${name}`, midi = midiOf(place.pitch), state: Turns = { next: roll(part).between(3, place.every) };
    turnsOf[name] = state;
    layers.push({
      state,
      turn(t) {
        const dice = roll(part), c = courseAt(t), times = paling.get(name);
        if (missing.has(name)) {
          state.next = Infinity;
          return;
        }
        if (times !== undefined && !underGuest(t)) {
          // It is going to be lost: it comes every 10 to 14 seconds, fainter each time, even in a silence. After the fifth time seldom.
          const one = far(midi, t, dice, { db: 4.5 - 3 * Math.min(4, times), pan: place.pan * mirror, place: name, bright: -0.05 * times, pales: true });
          if (one) paling.set(name, times + 1);
          state.next = t + (one ? (times < 5 ? dice.between(10, 14) : place.every) : 2.5);
          return;
        }
        state.next = t + place.every * dice.between(0.93, 1.08) * slower(t) * (allButSmall() && place.small ? 0.8 : 1);
        if (isRest(t)) {
          state.next = afterRest(t, part, place.every * 0.7);
          return;
        }
        const heard = limit((c - place.from) / 0.6, 0, 1) * along(HEARD, c) * (allButSmall() && place.small ? 1.35 : 1) * (underGuest(t) ? 0.4 : 1) * (0.75 + 0.25 * SECTIONS[sectionAt(t).kind].far);
        if (dice() > heard) return;
        // Its own tone, always from the same side.
        far(midi, t, dice, { db: (place.small ? -3 : 0) + dice.between(-1, 1), pan: place.pan * mirror, place: name });
      },
    });
  }

  {
    const SCALE = Array.from({ length: 30 }, (_, i) => 60 + i).filter((m) => FIVE.includes(noteOf(m)));
    const state: Turns = { next: roll('song').between(20, 60) };
    layers.push({
      state,
      turn(t) {
        const dice = roll('song');
        if (isRest(t)) {
          state.next = afterRest(t, 'song', 45) + 12;
          return;
        }
        state.next = t + dice.between(9, 17);
        if (dice() > SECTIONS[sectionAt(t).kind].song || t - lastSong < now(APART, t) || (guest && t > guest.at - 5 && t < guest.stop + 20) || t > silentFrom - 40 || allLost()) return;
        const c = courseAt(t), size = Math.max(1, Math.round(along(SONG, c) + dice.between(-0.9, 0.9)));
        for (let attempt = 0; attempt < 14; attempt++) {
          let steps = germ.steps.slice(0, size - 1);
          if (dice() < 0.35 && size > 2) steps = germ.steps.slice(1, size); // Begins with its second tone.
          if (dice() < 0.45 && steps.length) steps = [...steps.slice(0, -1), dice.of([1, -1, 2, -2])]; // Ends elsewhere.
          const tune = tuneOf(steps, germ.from + dice.of([-3, -2, -1, 0, 0, 1, 2]) - (c < 2 ? 2 : 0), t, dice), name = tune?.map((e) => e.midi).join(' ');
          if (!tune || !name || name === lastTune) continue;
          lastTune = name;
          lastSong = t;
          const pan = dice.between(-0.25, 0.25);
          tune.forEach((e, i) => add('song', e.midi, e, { rings: true, db: dice.between(-1.5, 0.5) + (i ? -0.5 * i : 0), pan, far: 0.45 }));
          return;
        }
      },
    });
    /** The tones of one beginning, from a place on the scale. Null: it does not fit here. */
    function tuneOf(steps: readonly number[], from: number, t: number, dice: Dice): Array<Heard & { midi: number }> | null {
      const tune: Array<Heard & { midi: number }> = [];
      for (let i = 0, place = from, at = t; i <= steps.length; i++) {
        const midi: number | undefined = SCALE[place], last = i === steps.length;
        if (midi === undefined || gone.has(midi)) return null;
        const e = { midi, rings: true, ...shape(dice.between(0.7, 1.7), dice.between(0.4, 1.4) * (last ? 2 : 1), dice.between(6.5, 10) * (last ? 1.3 : 1), at) };
        const chord = chordAt(at + 0.5), note = noteOf(midi);
        // The first and the last belong to the chord, and it does not come home: the last is not the tone the chord stands on.
        let good = !((i === 0 || last) && !chord.notes.includes(note)) && !(last && steps.length && isChord(chord.name) && CHORDS[chord.name].root === note);
        if (good && (sectionAt(at).to < at + 5 || clashes(e) || isFull(e) || tune.some((o) => !friends(o.midi, midi) && together(o, e) > 0.9))) good = false;
        tune.push(e);
        at += dice.between(3.4, 7.8);
        place += steps[i] ?? 0;
        if (!good) return null;
      }
      return tune;
    }
  }

  // ─── Handing out ───

  function until(t: number): { tones: Tone[]; releases: Release[] } {
    if (t > done) {
      for (;;) {
        const { state, turn } = layers.reduce((a, b) => (b.state.next < a.state.next ? b : a));
        if (state.next >= Math.min(t, silentFrom)) break;
        turn(state.next);
      }
      done = t;
      // What is over is forgotten: nothing grows, however long it plays.
      const old = t - 120;
      tones = tones.filter((e) => e.ends > t - 20);
      while (chords.length > 2 && chords[1].at < old) chords.shift();
      while (sections.length > 2 && sections[1].at < old) sections.shift();
      if (guest && guest.stop < t - 60) guest = null;
      most = Math.max(most, tones.length + waiting.length + chords.length + sections.length + history.length);
    }
    // Copies: the plan goes on changing its own.
    const out = { tones: waiting.filter((e) => e.at < t).sort((a, b) => a.at - b.at || a.id - b.id).map((e) => ({ ...e })), releases };
    waiting = waiting.filter((e) => e.at >= t);
    releases = [];
    return out;
  }

  // ─── What comes from outside ───

  /** Ends a tone sooner, whether it sounds, has been fetched or is only planned. */
  function release(e: Planned, at: number, seconds: number): void {
    if (e.ends <= at) return;
    if (waiting.includes(e)) {
      waiting = waiting.filter((o) => o !== e);
      tones = tones.filter((o) => o !== e);
      return;
    }
    if (e.at >= at) {
      e.dropped = true;
      e.ends = e.at;
      tones = tones.filter((o) => o !== e);
      releases.push({ id: e.id, at, seconds });
      return;
    }
    if (e.ends <= at + seconds) return;
    releases.push({ id: e.id, at, seconds });
    // The plan counts with a tone that goes evenly from where it is.
    if (at < e.at + e.swell) {
      e.swell = Math.max(0.01, at - e.at);
      e.stand = 0;
    } else e.stand = Math.max(0, Math.min(e.stand, at - e.at - e.swell));
    e.fade = Math.max(0.05, at + seconds - e.at - e.swell - e.stand);
    e.ends = at + seconds;
  }
  /** Nothing before this time is changed: what has been fetched already is only made shorter. */
  const from = (at?: number) => Math.max(at ?? done, 0);
  /** The plan from here on is thrown away. */
  function replan(at: number): void {
    chords = chords.filter((c) => c.at < at);
    const chord = chords.at(-1);
    if (chord) chord.to = Math.min(chord.to, at);
    sections = sections.filter((s) => s.at < at);
    const section = sections.at(-1);
    if (section) Object.assign(section, { to: Math.min(section.to, at), next: Math.min(section.next, at) });
    history = history.filter((h) => h.at < at);
  }
  /** All layers are asked again at different times after this one. */
  const wake = (at: number, spread: number) => layers.forEach(({ state }) => {
    if (state.next !== Infinity) state.next = Math.max(done, at + roll('wake').between(0, spread));
  });
  /** Two voices come in any case. */
  const atLeastTwo = () => layers.slice(0, 2).forEach(({ state }) => (state.must = true));
  /** Everything goes, there is a silence, and it grows back from one tone. */
  function goQuiet(at: number, seconds: number, silence: number): number {
    for (const e of [...tones]) release(e, at, seconds);
    replan(at + seconds);
    guest = null;
    const back = Math.max(done, at + silence);
    sectionAt(0); // There is always one.
    Object.assign(sections.at(-1)!, { next: back, kept: true });
    chords.push({ name: 'C open', at: at + seconds, to: back, notes: CHORDS['C open'].notes, bass: ['C'] });
    lastSong = back;
    wake(back, 30);
    return back;
  }

  /** If it is silent just now, it goes on. A silence after a loss stays. Says whether there was one. */
  function goOn(): boolean {
    const s = sectionAt(done);
    if (silentFrom < Infinity || s.kept || done < s.to || guest) return false;
    // All that waited for the end of the silence is moved with it.
    const { next } = s;
    s.next = done + 0.3;
    if (s.next !== next) for (const { state } of layers) if (state.next !== Infinity && state.next >= next) state.next = Math.max(done, state.next + (s.next - next));
    layers.slice(0, FIRST).forEach(({ state }, i) => (state.next = Math.min(state.next, done + 0.3 + 2 * i)));
    atLeastTwo();
    return true;
  }

  /** The game has gone on. What sounds stays, what comes is different, and within about half a minute (or `over` seconds) it is all of the new kind. */
  function goTo(value: number, at?: number, over?: number): void {
    const t = from(at), was = courseAt(t), step = Math.abs(value - was);
    way = { from: was, to: value, at: t, over: over ?? 20 + 10 * Math.min(4, step) };
    // A long way is a new section, without a silence before it.
    if (step < 0.5 || guest) return;
    const s = sectionAt(Math.max(t, done));
    if (s.to <= done + 25) return;
    sections = sections.filter((o) => o.at <= s.at);
    Object.assign(s, { to: done + 20, next: done + 26 });
  }

  /** The beginning of a visit, just after compose(), and another place on the course at once. What sounds goes within so many seconds, and a new
   *  section begins as soon as what is planned is over, with a chord that shares notes with the last one. A piece that is playing ends, too. Returns
   *  whether there was one. Null: it is over, and nothing brings it back. */
  function jump(value: number, at?: number, seconds = 7): boolean | null {
    const t = from(at), next = Math.max(t, done), cut = !!guest && t < guest.stop, here = chordAt(t);
    if (silentFrom < Infinity) return null;
    way = { from: value, to: value, at: t, over: 1 };
    for (const e of [...tones]) release(e, t, seconds);
    guest = null;
    replan(t);
    opens = true;
    if (sameWeather) for (const w of weathers) w.from = 0.02 - next / w.every;
    const last = sections.at(-1);
    if (last) last.next = next;
    if (here.strange) { // Out of a piece: the ground begins with what lies nearest to the chord that stands there.
      const alike = (n: ChordName) => CHORDS[n].notes.filter((x) => here.notes.includes(x)).length / CHORDS[n].notes.length;
      addChord(CHORD_NAMES.filter((n) => n !== 'C' && !CHORDS[n].late && possible(n)).sort((a, b) => alike(b) - alike(a))[0] ?? 'C', t, next + 30);
    }
    layers.forEach(({ state }, i) => {
      if (state.next !== Infinity) state.next = next + (i < FIRST ? roll('wake').between(0, 2 + i) : roll('wake').between(4, 26));
    });
    atLeastTwo();
    return cut;
  }

  /** This place is going to be lost: from now on its tone comes often, and fainter each time. `is` false: it is not, after all. */
  function pale(place: PlaceName, at?: number, is = true): void {
    if (missing.has(place) || paling.has(place) === is || silentFrom < Infinity) return;
    const state = turnsOf[place], t = Math.max(from(at), done);
    if (!is) {
      paling.delete(place);
      state.next = t + PLACES[place].every * 0.5;
      return;
    }
    paling.set(place, 0);
    state.next = t + 0.5;
    // It is to be heard, and the music is to be there when it breaks off: what rubs against it goes, and there is no silence for a while.
    const own = midiOf(PLACES[place].pitch), s = sectionAt(t);
    for (const e of [...tones]) if (e.layer !== 'air' && !friends(e.midi, own)) release(e, t, 4);
    if (s !== sections.at(-1)) return;
    if (t >= s.to) {
      s.next = t;
      sectionAt(t);
      layers.slice(0, FIRST).forEach((voice, i) => (voice.state.next = Math.min(voice.state.next, t + 1 + 2.5 * i)));
      atLeastTwo();
    }
    const last = sections.at(-1)!;
    if (last.to < t + 45) Object.assign(last, { next: last.next + (t + 45 - last.to), to: t + 45 });
  }

  /** A place is lost. Its tone never comes again, in no layer, and the harmony is poorer by it. For the great ones the music breaks off and comes back
   *  after `silence` seconds, thinner; the last five small ones leave without that. Null: it was lost already. */
  function lose(place: PlaceName, at?: number, { breaks = !PLACES[place].small, silence = 24 } = {}): Loss | null {
    const t = from(at);
    if (!take(place)) return null;
    const { pitch, pan } = PLACES[place], cut = breaks && !!guest && t < guest.stop;
    let back = t;
    if (breaks) back = goQuiet(t, 0.9, silence);
    else {
      for (const e of [...tones]) if (gone.has(e.midi)) release(e, t, 3);
      // Chords that are not possible any more do not come.
      const k = chords.findIndex((c) => c.at > t && isChord(c.name) && !possible(c.name));
      if (k > 0) {
        const end = chords[k].at;
        chords = chords.slice(0, k);
        history = history.filter((h) => h.at < end);
      }
      if (allLost()) back = goQuiet(t + 1, 6, 40);
    }
    return { pitch, hz: hzOf(midiOf(pitch)), pan: pan * mirror, at: t + (breaks ? 1 : 0), back, cut };
  }

  /** A passage out of one of the owner's pieces comes, `lead` seconds from now. The ground thins for it, keeps to its harmony, and takes over from
   *  its last chord. If one is playing, that one goes first, within GIVES_WAY. `from` and `to` are seconds of the piece; the best door near them is
   *  taken. It may also be the first thing of a score, instead of jump(). What was fetched before is changed as well, so whoever calls this has to
   *  ask until() again at once. Null: it is all over. */
  function piece(name: PieceName, at?: number, { from: first = 0, to: until = Infinity, lead = 1 } = {}): Passage | null {
    const t = from(at), { length, chords: all, ins, outs, under } = PIECES[name];
    if (silentFrom < Infinity) return null;
    const nearest = (doors: typeof ins, goal: number) => doors.reduce((a, b) => (Math.abs(b[0] - goal) < Math.abs(a[0] - goal) ? b : a));
    const [offset, comes] = nearest(ins, first), [end, goes] = nearest(outs.filter(([s]) => s > offset + 30), Math.min(until, length));
    const start = t + (guest && t > guest.start && t < guest.stop ? Math.max(lead, GIVES_WAY) : lead), stop = start + end - offset;
    const theirs = all.filter((c, i) => (all[i + 1]?.at ?? length) > offset + 0.5 && c.at < end - 0.5);
    guest = { name, at: t, start, stop, under, voices: [3, 4].slice(0, under.voices) };
    replan(t);
    const home = theirs.at(-1)!.notes, livesWith = (note: Note, notes: readonly Note[]) => lives(note, { notes, strange: true });
    if (start > t) chords.push({ name: 'C open', at: t, to: start, notes: ['C', 'G'], bass: [], strange: true });
    theirs.forEach((c, i) => chords.push({ name: `${name} ${c.notes.join(' ')}`, at: Math.max(start, start + c.at - offset), to: Math.min(stop, start + (theirs[i + 1]?.at ?? end) - offset), notes: c.notes, bass: [], strange: true }));
    // Afterwards the ground stands where the piece has ended.
    const fits = (n: ChordName) => CHORDS[n].notes.filter((x) => home.includes(x)).length / CHORDS[n].notes.length + (CHORDS[n].root === home[0] ? 1 : 0);
    const after = (['Cm9', 'Cm7/G', 'Abmaj7', 'Fm9', 'C open'] as const).filter(possible).sort((a, b) => fits(b) - fits(a))[0] ?? 'C';
    chords.at(-1)!.to = stop - 6;
    addChord(after, stop - 6, stop + 40);
    const to = stop + roll('form').between(60, 110);
    sections.push({ at: t, to, next: to + now(TIME.rest, to), kind: 'wide', waves: false });
    kinds = [...kinds.slice(-3), 'wide'];
    // What has not begun yet never does. What cannot live with its first chord goes as that is struck, the depth soon after, for the pieces have
    // their own, and the rest before the second chord.
    for (const e of [...tones]) release(e, t, start - t + (!livesWith(noteOf(e.midi), theirs[0].notes) ? 0.5 : e.midi < 60 ? 2 : 6));
    // Two tones lead out of it again, from its last chord into what comes.
    const is = shape(9, 18, 15, stop - 15), out: number[] = [];
    for (const midi of [60, 67, 55, 63, 72, 65]) {
      const note = noteOf(midi);
      if (out.length === 2 || gone.has(midi) || !CHORDS[after].notes.includes(note) || !livesWith(note, home) || out.some((o) => !friends(o, midi))
        || theirs.some((c, i) => (theirs[i + 1]?.at ?? end) > end - 13 && !livesWith(note, c.notes))) continue;
      out.push(midi);
      add('chord', midi, is, { db: out.length === 2 ? -2.3 : -0.8, pan: out.length === 1 ? 0.25 : -0.3, far: 0.5, voice: midi < 60 ? 1 : 3 }, true);
    }
    wake(start + 2, 40);
    for (const { state } of layers.slice(0, FIRST)) if (state.next > stop) state.next = stop - 8;

    // Evenly for the ear, not for the numbers.
    const levels: Passage['levels'] = [[start, 0]], bow = (u: number) => Math.sin((u * Math.PI) / 2) ** 1.5, EIGHTHS = [1, 2, 3, 4, 5, 6, 7, 8].map((k) => k / 8);
    levels.push(...(comes < 1 ? [1] : EIGHTHS).map((u): [number, number] => [start + comes * u, bow(u)]));
    if (goes) levels.push([stop - goes, 1], ...EIGHTHS.map((u): [number, number] => [stop - goes * (1 - u), bow(1 - u)]));
    return { piece: name, offset, start, stop, levels };
  }

  /** The end. All fades to the open fifth, the fifth goes, one deep C stands alone, and then there is nothing for good. Returns when the last of it is gone. */
  function finish(at?: number): number {
    const t = from(at);
    if (silentFrom < Infinity) return silentFrom;
    for (const e of [...tones]) release(e, t, ['C', 'G'].includes(noteOf(e.midi)) ? 16 : 9);
    replan(t);
    guest = null;
    way = { from: Math.min(10, courseAt(t)), to: 10, at: t, over: 1 };
    const a = Math.max(t, done);
    chords.push({ name: 'C open', at: a, to: a + HOUR, notes: ['C', 'G'], bass: ['C'] });
    sections.push({ at: a, to: a + HOUR, next: a + HOUR, kind: 'depth', waves: false });
    if (!gone.has(55)) add('chord', 55, shape(8, 5, 22, a + 5), { db: 2, pan: 0, far: 0.4, voice: 0 });
    silentFrom = add('deep', 48, shape(13, 22, 48, a + 21), { db: 3, pan: 0, far: 0.35, last: true }).ends;
    layers.length = 1;
    layers[0].state.next = Infinity;
    return silentFrom;
  }

  /** How cleanly a pitch stands beside what is held just then. 1: it rubs against nothing. Below 0.5: for a moment it rubs softly. */
  function fit(pitch: string, at: number): number {
    const midi = midiOf(pitch);
    let f = 1;
    for (const e of tones) {
      const level = levelAt(e, at + 0.3), d = Math.abs(e.midi - midi);
      if (level < 0.15 || e.layer === 'air') continue;
      if (d === 1) f -= 0.8 * level;
      else if (d === 13 || d === 6) f -= 0.4 * level;
      else if (d === 2 && midi < 67) f -= 0.25 * level;
    }
    return Math.max(0, f);
  }

  return {
    until, goOn, jump, pale, lose, piece, fit,
    /** Where the game is now, up to 10. 11 is the end: then it returns when all is over. */
    course: (value: number, at?: number, over?: number): number | void => (value >= 11 ? finish(at) : goTo(value, at, over)),
    /** All goes within so many seconds and comes back after `silence`, for moments that have tones of their own. Returns when it is back. */
    hush: (at?: number, seconds = 6, silence = 30): number => goQuiet(from(at), seconds, silence),
    /** From now on it is composed by this taste. What is planned stays. */
    taste(values: Partial<Taste>): void {
      flavor = flavorOf(values);
    },
    /** From now on the weather moves the loudness by so many dB. What is planned stays as loud as it is. */
    swell(dB: number): void {
      swells = dB;
    },
    lost: (): PlaceName[] => [...missing],
    /** For a tap at this time: the five notes of the glass, the best first. */
    fits(at: number): Array<{ note: Note; fit: number; inChord: boolean }> {
      const { notes } = chordAt(at);
      return FIVE.map((note) => {
        const inChord = notes.includes(note), own = [3, 4, 5].map((octave) => fit(`${note}${octave}`, at));
        return { note, fit: Math.round((own.reduce((a, b) => a + b, 0) / own.length + (inChord ? 0.1 : 0)) * 100) / 110, inChord };
      }).sort((a, b) => b.fit - a.fit);
    },
    /** What stands at this time, for the dev panel and for tests. */
    look(t: number) {
      const chord = chordAt(t), section = sectionAt(t);
      return {
        course: courseAt(t), chord: chord.name, notes: chord.notes, chordEnds: chord.to, section: underGuest(t) ? `under ${guest!.name}` : section.kind,
        resting: t >= section.to || t >= silentFrom, back: section.next, mirror, over: t >= silentFrom, sounding: tones.filter((e) => levelAt(e, t) > 0).map((e): Tone => ({ ...e })),
      };
    },
    /** For tests: how much it remembers at most, the beginning of its melody, and the weather at a time. */
    inside: () => ({ most, germ, weather }),
  };
}
