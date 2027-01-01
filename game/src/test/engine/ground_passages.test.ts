// What the ground does when a passage out of one of the owner's finished pieces comes (piece() in sound/ground/score.ts), at each of the
// great moments of T1 to T6 (moments.ts), in many universes and at many places of its music. Without a sound: by the plan of the score, and
// by how loud the pieces were measured to be. The player of the passages: ground_passage.test.ts.

import { describe, expect, it } from 'vitest';
import { PIECES } from '../../sound/ground/harmony';
import { dBAt } from '../../sound/ground/loudness';
import { PASSAGES, type Moment } from '../../sound/ground/moments';
import { NOTES, noteOf } from '../../sound/ground/pitches';
import { compose, friends, levelAt, type Passage, type Release, type Tone } from '../../sound/ground/score';

/** Where the ground stands before and after each, and the doors. `before` null: there is none, the passage is the first thing of a score. `ends`:
 *  how loud the piece is in the last twenty seconds before that door, second by second (LUFS, momentary; at the full volume). */
const MOMENTS: Array<{ moment: Moment; before: number | null; course: number; doors: [number, number]; ends: number[] }> = [
  { moment: 'T1', before: null, course: 0, doors: [0, 77.3], ends: [-21, -14, -16, -19, -22, -25, -30, -35, -39, -40, -14, -13, -17, -23, -27, -30, -33, -37, -39, -41] },
  { moment: 'T2', before: 0.8, course: 1, doors: [77.3, 158.4], ends: [-14, -15, -21, -25, -29, -32, -37, -40, -43, -46, -19, -13, -17, -22, -30, -34, -39, -42, -43, -46] },
  { moment: 'T3', before: 1.8, course: 2, doors: [158.5, 237.6], ends: [-51, -15, -15, -21, -29, -34, -39, -41, -47, -46, -49, -15, -16, -21, -30, -37, -42, -45, -45, -49] },
  { moment: 'T4', before: 2.8, course: 3, doors: [237.7, 299.5], ends: [-25, -32, -37, -42, -46, -49, -53, -19, -21, -27, -38, -45, -51, -55, -61, -68, -43, -45, -56, -75] },
  { moment: 'T5', before: 3.8, course: 4, doors: [77.3, 237.6], ends: [-51, -15, -15, -21, -29, -34, -39, -41, -47, -46, -49, -15, -16, -21, -30, -37, -42, -45, -45, -49] },
  { moment: 'T6', before: null, course: 5.5, doors: [0, 88], ends: [-19, -19, -19, -20, -20, -21, -21, -20, -21, -21, -21, -21, -18, -18, -19, -19, -19, -19, -19, -19] },
  { moment: 'Andromeda', before: null, course: 6, doors: [89.7, 299.9], ends: [-20, -18, -19, -18, -19, -21, -20, -23, -24, -27, -28, -26, -29, -30, -34, -37, -40, -46, -56, -76] },
];
const VISITS = 40;
/** So far ahead the score is asked (stage.ts), and how often. */
const AHEAD = 8, EVERY = 0.4;
/** LUFS. Below this nothing is to be heard. Clearly there: a fifth of its strength. */
const HEARD = -46, CLEAR = 0.2;

interface Sung { tone: Tone; let: Release | null }
/** A score that is asked as the game asks it. */
function asked(seed: string, course: number, visit: number) {
  const score = compose(seed, course, { visit }), sung = new Map<number, Sung>();
  let t = 0;
  const ask = () => {
    const { tones, releases } = score.until(t + AHEAD);
    for (const tone of tones) sung.set(tone.id, { tone, let: null });
    for (const one of releases) {
      const it = sung.get(one.id)!;
      if (one.at + one.seconds < it.tone.ends) it.let = one;
    }
  };
  return {
    score, ask, get now() { return t; },
    pass(seconds: number) { for (const to = t + seconds; t < to; t += EVERY) ask(); },
    /** Those that came. */
    all: () => [...sung.values()].filter(({ tone, let: gone }) => !gone || gone.at > tone.at),
  };
}
/** How much of it is there. One that goes sooner goes as voice.ts lets it. */
const shareOf = ({ tone, let: gone }: Sung, t: number) => levelAt(tone, t) * (gone && t > gone.at ? Math.max(0, 1 - (t - gone.at) / gone.seconds) ** 2 : 1);
/** LUFS at a place on the course. */
const loudness = (all: readonly Sung[], t: number, course = 6) => dBAt(course) + 10 * Math.log10(all.reduce((sum, one) => sum + (one.tone.layer === 'air' ? 0 : 10 ** (one.tone.db / 10) * shareOf(one, t) ** 2), 1e-12));
function levelOf({ levels, stop }: Passage, t: number): number {
  const i = levels.findIndex(([at]) => at > t);
  if (t >= stop || i === 0) return 0;
  if (i < 0) return levels.at(-1)![1];
  const [[a, from], [b, to]] = [levels[i - 1], levels[i]];
  return from + ((to - from) * (t - a)) / (b - a);
}
/** The notes of the piece that stand at a second of it. */
const chordAt = ({ piece }: Passage, second: number) => PIECES[piece].chords.findLast(({ at }) => at <= second)!.notes;
const rubs = (midi: number, notes: readonly string[]) => !notes.includes(noteOf(midi)) && notes.some((other) => [1, 11].includes((NOTES.indexOf(other as never) - midi % 12 + 12) % 12));

type Case = (typeof MOMENTS)[number];
/** The n-th universe comes to this moment, at some place of its music, and goes on for so many seconds after the passage. */
function come({ moment, before, course }: Case, n: number, after = 60) {
  const it = asked(`u${n % 11}`, before ?? course, 1000 + 977 * n);
  if (before !== null) {
    it.score.jump(before, 0, 1);
    it.pass(20 + ((n * 37.7) % 400));
    it.score.course(course, it.now, 8);
  }
  const at = it.now, was = it.all(), passage = it.score.piece(PASSAGES[moment].piece, at, { ...PASSAGES[moment], lead: before === null ? 0 : 1 })!;
  it.ask();
  // A purchase in the middle of it moves the ground on, as ever.
  it.pass(30);
  it.score.course(course + 0.2, it.now);
  it.pass(passage.stop + after - it.now);
  return { ...it, at, was, passage, sung: it.all() };
}
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
/** LUFS of what sounds between two seconds, over many visits. */
const mean = (visits: ReadonlyArray<{ sung: readonly Sung[]; from: number; to: number }>) => {
  const all = visits.flatMap(({ sung, from, to }) => Array.from({ length: Math.floor((to - from) / 2) }, (_, k) => 10 ** (loudness(sung, from + 2 * k) / 10)));
  return 10 * Math.log10(sum(all) / all.length);
};

describe.each(MOMENTS)('$moment', (one) => {
  const visits = Array.from({ length: VISITS }, (_, n) => come(one, n)), { moment, before, course, doors, ends } = one;

  it('begins at its door, a second after it is asked for, and is soon at its full strength', () => {
    for (const { passage, at } of visits) {
      const { offset, start, stop, levels } = passage;
      expect([offset, start, stop - start]).toEqual([doors[0], at + (before === null ? 0 : 1), expect.closeTo(doors[1] - doors[0], 6)]);
      expect(levels[0]).toEqual([start, 0]);
      const comes = moment === 'Andromeda' ? 5 : 0.03;
      expect(levelOf(passage, start + comes)).toBeCloseTo(1, 6);
      expect(levelOf(passage, stop - 15)).toBe(1);
      // It ends by itself, or goes in 10 to 15 seconds. Never does a level jump.
      expect(levels.at(-1)).toEqual(moment === 'T4' || moment === 'Andromeda' ? [start + comes, 1] : [stop, 0]);
      levels.forEach(([t, level], i) => {
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
        if (i) expect(t).toBeGreaterThan(levels[i - 1][0]);
      });
    }
  });

  it('the ground gives way: nothing new comes, what rubs against the first chord goes with its strike, and the rest before the second', () => {
    for (const { sung, was, passage, at } of visits) {
      for (const { tone } of was) {
        const later = sung.find((o) => o.tone.id === tone.id);
        if (tone.at >= at) expect(later).toBeUndefined();
        else if (later) {
          const gone = Math.min(tone.ends, later.let ? later.let.at + later.let.seconds : Infinity);
          expect(gone).toBeLessThanOrEqual(passage.start + (rubs(tone.midi, chordAt(passage, passage.offset + 0.5)) ? 0.5 : 6) + 1e-9);
        }
      }
      expect(sung.filter(({ tone }) => tone.at >= at && tone.at < passage.start + 2)).toHaveLength(0);
    }
  });

  it('no tone of the ground rubs against a chord of the passage, nor against another tone', () => {
    for (const { sung, passage } of visits) {
      const { start, stop, offset } = passage, held = sung.filter(({ tone }) => tone.at > start && tone.at < stop + 30);
      for (const it of held) {
        let seconds = 0;
        for (let t = Math.max(it.tone.at, start); t < Math.min(it.tone.ends, stop); t += 0.1) if (shareOf(it, t) > CLEAR && rubs(it.tone.midi, chordAt(passage, offset + t - start))) seconds += 0.1;
        expect(seconds, `${it.tone.layer} ${it.tone.pitch} at ${offset + it.tone.at - start}`).toBeLessThan(0.35);
        for (const other of held) {
          if (other.tone.id <= it.tone.id || it.tone.layer === 'air' || other.tone.layer === 'air' || it.tone.midi === other.tone.midi || friends(it.tone.midi, other.tone.midi)) continue;
          let both = 0;
          for (let t = Math.max(it.tone.at, other.tone.at); t < Math.min(it.tone.ends, other.tone.ends); t += 0.1) if (shareOf(it, t) > CLEAR && shareOf(other, t) > CLEAR) both += 0.1;
          expect(both).toBeLessThan(1.05);
        }
      }
    }
  });

  it('stays thin under it: three tones at once at most, and fainter than the passage', () => {
    for (const { sung, passage: { start, stop } } of visits) for (let t = start + 7; t < stop - 15; t += 1) {
      expect(sung.filter((it) => it.tone.layer !== 'air' && shareOf(it, t) > CLEAR).length).toBeLessThanOrEqual(3);
      expect(loudness(sung, t, course)).toBeLessThan(-26);
    }
  });

  it('takes over from the last chord: there is no hole of three seconds between the two', () => {
    for (const { sung, passage } of visits) {
      const { stop } = passage;
      let empty = 0;
      for (let t = stop - 20; t < stop + 20; t += 0.25) {
        const its = t < stop ? ends[Math.floor(t - stop + 20 + 1e-9)] + 20 * Math.log10(levelOf(passage, t) + 1e-6) : -Infinity;
        empty = Math.max(its, loudness(sung, t, course)) < HEARD ? empty + 0.25 : 0;
        expect(empty, `at ${t - stop} from its end`).toBeLessThanOrEqual(3);
      }
      // It is there before the passage has gone.
      expect(loudness(sung, stop - 1, course)).toBeGreaterThan(-37);
    }
  });

  it('where the passage has both D and E flat, the ground brings neither, for it would only put the one beside the other', () => {
    const both = ({ notes }: { notes: readonly string[] }) => notes.includes('D') && notes.includes('Eb');
    for (const { sung, passage: { start, stop, offset, piece } } of visits) for (const { tone } of sung) {
      // Where a tone begins to be heard. The last chord before the end is the ground's own again.
      const at = tone.at + 0.3 * tone.swell;
      if (tone.at <= start || at >= stop - 6 || !both(PIECES[piece].chords.findLast((c) => c.at <= offset + at - start)!)) continue;
      expect(['D', 'Eb'], `${tone.layer} at ${offset + at - start}`).not.toContain(noteOf(tone.midi));
    }
  });

  it('has as few single high tones under it as any thin place of the ground', () => {
    const lights = visits.map(({ sung, passage: { start, stop } }) => sung.filter(({ tone }) => tone.layer === 'far' && tone.at > start && tone.at < stop).length / ((stop - start) / 60));
    expect(sum(lights) / lights.length).toBeLessThan(1.6);
  });

  it('is itself again: as loud as ever from the end of the passage on, and after two minutes as if nothing had been', () => {
    const long = Array.from({ length: VISITS }, (_, n) => ({ n, ...come(one, n, 300) }));
    const without = Array.from({ length: VISITS }, (_, n) => {
      const it = asked(`u${n % 11}`, course + 0.2, 1000 + 977 * n);
      it.score.jump(course + 0.2, 0, 1);
      it.pass(500);
      return { sung: it.all(), from: 100, to: 490 };
    });
    const usual = mean(without), after = (from: number, to: number) => mean(long.map(({ sung, passage: { stop } }) => ({ sung, from: stop + from, to: stop + to }))) - usual;
    expect(Math.abs(after(0, 20))).toBeLessThan(2.5);
    expect(Math.abs(after(20, 60))).toBeLessThan(2.5);
    expect(Math.abs(after(120, 290))).toBeLessThan(1.5);
  });
});

describe('a passage', () => {
  it('has a door for each moment, and the same calls give the same music', () => {
    const { moment, before, course } = MOMENTS[1], music = () => JSON.stringify(come({ moment, before, course } as Case, 3).sung);
    expect(music()).toBe(music());
  });

  it('gives way to the next one within five seconds, and never are there two', () => {
    for (let n = 0; n < 30; n++) {
      const it = come(MOMENTS[1], n, -60), { passage: first } = it, at = it.now;
      it.score.course(2, at, 8);
      const second = it.score.piece('space', at, PASSAGES.T3)!;
      expect(at).toBeLessThan(first.stop);
      expect([second.start, second.offset]).toEqual([at + 5, 158.5]);
      it.ask();
      it.pass(second.stop + 60 - at);
      for (const { tone } of it.all()) if (tone.at > second.start && tone.at < second.stop && tone.layer !== 'air') expect(rubs(tone.midi, chordAt(second, second.offset + tone.at + 0.3 * tone.swell - second.start))).toBe(false);
      // Whatever led out of the first one has gone with it.
      for (const it2 of it.all()) if (it2.tone.at < at) expect(it2.let ? it2.let.at + it2.let.seconds : it2.tone.ends).toBeLessThanOrEqual(second.start + 6 + 1e-9);
    }
    // One that was only about to begin needs no time to go. Nor does one that is just over.
    const it = asked('u', 1, 1);
    it.score.jump(1, 0, 1);
    it.pass(30);
    it.score.piece('space', it.now, { ...PASSAGES.T2, lead: 4 });
    const { start, stop } = it.score.piece('space', it.now, PASSAGES.T3)!;
    expect(start).toBe(it.now + 1);
    it.pass(stop + 1 - it.now);
    expect(it.score.piece('space', it.now, PASSAGES.T4)!.start).toBe(it.now + 1);
  });

  it('is cut by a jump and by a great loss, and there is none after the end', () => {
    for (const act of [(it: ReturnType<typeof come>) => it.score.jump(3, it.now, 5), (it: ReturnType<typeof come>) => it.score.lose('Virgo', it.now)?.cut]) {
      for (let n = 0; n < 10; n++) {
        const it = come(MOMENTS[2], n, -40);
        expect(act(it)).toBe(true);
        it.ask();
        const at = it.now;
        it.pass(120);
        // The ground is there again, as a ground: nothing of the piece's harmony is left.
        expect(it.all().filter(({ tone }) => tone.at > at).length).toBeGreaterThan(5);
        expect(it.score.look(it.now).section).not.toMatch(/under/);
        expect(it.all().filter(({ tone }) => tone.at > at + 8).every(({ tone }) => !/space|minor/.test(tone.chord))).toBe(true);
      }
    }
    const it = asked('u', 10, 1);
    it.score.course(11, 0);
    expect(it.score.piece('space', 5)).toBeNull();
  });
});
