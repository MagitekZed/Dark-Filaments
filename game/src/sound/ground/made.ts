// sound/ground/made.ts — what a tone of the score is made of. PURE.
//
// Every tone is won from the owner's two pieces and lies in tones/ as a loop of 13 to 23 seconds without a seam. A tone of
// the score takes the two loops nearest to its height, mostly one from each piece, each from another place, the second
// fainter and a little to the side. The loops are of different length, so the two never meet the same way again, and a
// tone that is held long goes over from one to the other. A soft filter opens as the tone comes, drifts, and closes as it
// goes.

import type { Room } from './room';
import type { Tone } from './score';
import type { Line, Made, Ring } from './voice';

/** A loop, and what it is a tone of. */
export interface Loop {
  ring: Ring;
  midi: number;
  /** A breath with hardly a tone in it. */
  breath: boolean;
  piece: 'space' | 'minor';
}

/** Loudness: the strength at which a tone of a layer is as loud as the score asks. The loops all lie at -20 LUFS. */
const PEAK: Record<Tone['layer'], number> = { deep: 4.7, chord: 4.15, far: 4.6, song: 4.15, air: 3.4 };
/** The second loop against the first, and how far off it may be tuned, in cents. */
const SECOND = 0.4, APART = [1, 2.8];
/** The tone in a breath, against the breath. */
const IN_BREATH = 1.1;
/** Half tones. So much farther off a loop may lie that is from the piece one would rather have. */
const RATHER = 1.6;
/** The breath itself lies no higher than F5, an octave under a high tone: higher up it would hiss. */
const HIGHEST_BREATH = 77;
/** dB, the edge of the filter. */
const EDGE = -5;

/** Numbers from 0 to 1, always the same for one start value. */
function dice(seed: number): () => number {
  let s = Math.floor(seed * 2147483645) + 1;
  return () => (s = (s * 48271) % 2147483647) / 2147483647;
}

const smooth = (x: number) => x * x * (3 - 2 * x);
/** How far a tone is there at a second, 0 to 1, by the shape the score reckons with (levelAt in score.ts; a test compares
 *  the two, so that the Worker need not carry the score). */
export function shapeOf(e: Pick<Tone, 'at' | 'swell' | 'stand' | 'fade' | 'ends' | 'rings'>, t: number): number {
  if (t <= e.at || t >= e.ends) return 0;
  if (t < e.at + e.swell) return smooth((t - e.at) / e.swell);
  const u = (t - e.at - e.swell - e.stand) / e.fade;
  return u <= 0 ? 1 : e.rings ? (1 - u) ** 3 : 1 - smooth(u);
}
/** The same as a line, `loud` while the tone stands. It bends at enough places that straight lines between them do. */
function coming(e: Tone, loud: number): Line {
  const times = [e.at];
  for (let k = 1; k <= 10; k++) times.push(e.at + (e.swell * k) / 10);
  if (e.stand > 0) times.push(e.at + e.swell + e.stand);
  for (let k = 1; k <= 12; k++) times.push(e.ends - e.fade * (1 - k / 12));
  return times.map((t) => [t, loud * shapeOf(e, t)]);
}

const nearest = (list: readonly Loop[], midi: number, costs: (loop: Loop) => number) => list.reduce((a, b) => (Math.abs(b.midi - midi) + costs(b) < Math.abs(a.midi - midi) + costs(a) ? b : a));

/** null: the loops it needs are not here yet, not even others that would do. */
export function madeOf(e: Tone, loops: readonly Loop[], room: Room): Made | null {
  // What is held begins with a loop from the pads of Minor; what rings, and all that is cold, with one from the clear chords
  // of Space. A breath has a faint tone in it.
  const air = e.layer === 'air', likes = e.rings || air || e.cold > 0.5 ? 'space' : 'minor', notes = loops.filter((loop) => !loop.breath), breaths = loops.filter((loop) => loop.breath);
  if (notes.length < 2 || (air && !breaths.length)) return null;
  const roll = dice(e.grain);
  const first = air ? breaths[Math.floor(roll() * breaths.length)] : nearest(notes, e.midi, (loop) => (loop.piece === likes ? 0 : RATHER));
  const second = nearest(notes.filter((loop) => loop !== first), e.midi, (loop) => (loop.piece === (air ? 'minor' : first.piece) ? RATHER : 0));
  const share = air ? IN_BREATH : SECOND * (1 - 0.6 * e.cold), apart = () => (roll() < 0.5 ? -1 : 1) * (APART[0] + (APART[1] - APART[0]) * roll());
  const exact = 2 ** ((e.midi - second.midi) / 12), off = exact * 2 ** (apart() / 1200), where = roll();

  // The deep tones are open to 600 Hz at least: a small loudspeaker gives nothing below 400 Hz, and would lose them altogether.
  const full = Math.max(e.layer === 'deep' ? 600 : 240, Math.min(2600, e.hz * (1.3 + 5 * e.bright * (1 - 0.4 * e.cold))));
  const stands = e.at + e.swell, goes = stands + e.stand;
  /** Held longer than its loop lasts: in the middle the second one takes over, so that nothing comes round. */
  const long = !air && e.stand + 0.5 * (e.swell + e.fade) > first.ring.size / first.ring.rate + 4;
  // While the tone stands three things drift: how far the filter is open, the share of the second loop, and how far apart
  // the two are tuned, for at an even distance they would beat evenly, and that is a pulse. What is struck loses its light
  // first, as the chords of Space do.
  const open: Array<[number, number]> = [[e.at, (e.rings ? 1.1 : 0.55) * full], [stands, full]], tune: Array<[number, number]> = [[stands, off]];
  let lead: Line = 1, blend: Array<[number, number]> = [[stands, share]];
  for (let t = stands + 4 + 4 * roll(); t < goes - 3; t += 4 + 5 * roll()) {
    open.push([t, full * 2 ** (1.1 * roll() - 0.65)]);
    tune.push([t, exact * 2 ** (apart() / 1200)]);
    if (!air && !long) blend.push([t, share * (0.5 + roll())]);
  }
  const begins = roll();
  if (long) {
    const a = stands + 0.3 * e.stand, b = stands + 0.7 * e.stand;
    lead = [[a, 1], [b, share]];
    blend = [[a, share], [b, 1]];
  }
  if (e.rings) {
    const [from, was] = open.at(-1)!, to = stands + 0.6 * e.fade;
    for (let k = 1; k <= 10; k++) open.push([from + ((to - from) * k) / 10, was * ((0.45 * full) / was) ** (k / 10)]);
  } else open.push([e.ends, 0.5 * full]);
  const pan = (roll() < 0.5 ? -1 : 1) * (long ? 0.4 : 0.5 + 0.4 * roll()), height = air && e.midi > HIGHEST_BREATH ? e.midi - 12 : e.midi;

  return {
    from: e.at, to: e.ends, level: coming(e, PEAK[e.layer] * 10 ** (e.db / 20)), pan: e.pan, open, edge: EDGE,
    ...room.send({ hz: e.hz, pan: e.pan, far: e.far, breath: air }),
    parts: [{ ring: first.ring, pitch: 2 ** ((height - first.midi) / 12), level: lead, at: begins }, { ring: second.ring, pitch: tune, level: blend, pan, at: where }],
  };
}
