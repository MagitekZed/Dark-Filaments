// What sounds at which second of the two moves of T6 (sound/cues.ts), against what is seen then (scene/moves).
import { describe, expect, it } from 'vitest';
import { timesOf } from '../../scene/moves/moveTimes';
import type { MoveName } from '../../scene/moves/moveState';
import { cuesOf, due, JUMP, type Cue } from '../../sound/cues';
import { bodyOf, hzOf, shineOf } from '../../sound/tones';

const BOTH: MoveName[] = ['arrival', 'crossing'];
const ALL = BOTH.flatMap((move) => [false, true].map((still) => ({ move, still, cues: cuesOf(move, still) })));
const noteOf = ({ pitch }: Cue) => pitch.slice(0, -1);
/** When it is there, and when hardly anything of it is left. */
const full = ({ at, up }: Cue) => at + up;
const gone = ({ at, up, down }: Cue) => at + up + 2.6 * down;
const at = (cues: readonly Cue[], from: number, to: number) => cues.filter((cue) => cue.at >= from && cue.at < to);
/** Plays a move frame by frame and says how many begin in each. */
const play = (move: MoveName, still: boolean, from: number, to: number, step: number) => {
  const heard: Cue[] = []; let most = 0;
  for (let i = 0; from + i * step < to; i++) { const now = due(move, still, from + i * step, from + (i + 1) * step); most = Math.max(most, now.length); heard.push(...now); }
  return { heard, most };
};

describe('the glasses of the moves', () => {
  it('swell slowly, one after another, with air between them, and never come from one side alone', () => {
    for (const { cues, still } of ALL) {
      cues.forEach((cue, i) => {
        expect(cue.up).toBeGreaterThanOrEqual(1.5);
        expect(cue.up).toBeLessThanOrEqual(3);
        expect(cue.down).toBeGreaterThanOrEqual(0.6);
        expect(Math.abs(cue.pan)).toBeLessThanOrEqual(0.7);
        if (i) expect(cue.at - cues[i - 1].at).toBeGreaterThanOrEqual(still ? 1 : 1.9);
      });
      // Never more than four that can still be heard well.
      for (const { at } of cues) expect(cues.filter((c) => c.at <= at && at < c.at + c.up + 1.2 * c.down).length).toBeLessThanOrEqual(4);
    }
  });

  it('all sound once, whatever the pace', () => {
    for (const { move, still, cues } of ALL) for (const step of [1 / 60, 1 / 20, 0.3, 1]) {
      const { heard, most } = play(move, still, 0, 50, step);
      expect(heard).toEqual([...cues]);
      expect(most).toBeLessThanOrEqual(1);
    }
  });

  it('do not all come at once after a jump', () => {
    for (const { move, still, cues } of ALL) for (let from = 0; from < 46; from += 0.7) for (const wide of [JUMP + 0.1, 5, 20, 46]) {
      const heard = due(move, still, from, from + wide);
      expect(heard.length).toBeLessThanOrEqual(1);
      for (const cue of heard) expect(full(cue)).toBeGreaterThan(from + wide);
      expect(cues).toEqual(expect.arrayContaining([...heard]));
    }
  });

  it('are silent while nothing goes on', () => {
    for (const { move, still, cues } of ALL) for (const cue of cues) expect(due(move, still, cue.at, cue.at)).toEqual([]);
  });
});

describe('the arrival', () => {
  const cues = cuesOf('arrival', false), { line, goes, again, rests } = timesOf('arrival', false);

  it('is one deep C in the black, also if it begins there again', () => {
    expect(at(cues, 6, 16).map(({ pitch }) => pitch)).toEqual(['C3']);
    expect(play('arrival', false, again, 16, 1 / 60).heard.map(({ pitch }) => pitch)).toEqual(['C3']);
    // It is there with the first words, and nothing of our galaxy's C is left but its end.
    expect(full(at(cues, again, 16)[0])).toBeLessThan(line[0] + 2);
    expect(Math.max(...at(cues, 0, again).map(gone))).toBeLessThan(again + 2);
  });

  it('has Andromeda join a little deeper as its rim comes in, and these two alone until the line goes', () => {
    const second = at(cues, 11, 34)[0];
    expect(noteOf(second)).toBe('F');
    expect(second.at).toBeGreaterThanOrEqual(16);
    expect(second.at).toBeLessThanOrEqual(17.6);
    expect(hzOf(second.pitch)).toBeLessThan(hzOf('C3'));
    expect(new Set(at(cues, again, goes!.at).map(({ pitch }) => pitch))).toEqual(new Set(['C3', 'F2']));
    // One of them is always there while the line stands.
    for (let t = line[0] + 2; t < goes!.at; t += 0.25) expect(cues.some((cue) => cue.at + cue.up * 0.5 <= t && t < cue.at + cue.up + 1.6 * cue.down), `at ${t}`).toBe(true);
  });

  it('then opens upward, and ends with the E flat the music of T6 begins with', () => {
    const opens = at(cues, goes!.at, 99);
    expect(opens.length).toBeGreaterThanOrEqual(5);
    expect(hzOf(opens.at(-1)!.pitch)).toBeGreaterThan(hzOf(opens[0].pitch));
    expect(opens.at(-1)!.pitch).toBe('Eb5');
    expect(full(opens.at(-1)!)).toBeGreaterThan(rests);
    expect(full(opens.at(-1)!)).toBeLessThan(rests + 1.5);
    expect(cues.filter((cue) => noteOf(cue) === 'Eb')).toHaveLength(1);
  });
});

describe('the crossing', () => {
  const cues = cuesOf('crossing', false), { line } = timesOf('crossing', false);

  it('narrows to one thin high tone when the disc is a line', () => {
    const narrows = at(cues, 0, 13);
    for (let i = 1; i < narrows.length; i++) expect(hzOf(narrows[i].pitch)).toBeGreaterThan(hzOf(narrows[i - 1].pitch));
    const thin = narrows.at(-1)!;
    expect(thin.bare).toBe(true);
    expect(full(thin)).toBeGreaterThan(14);
    expect(full(thin)).toBeLessThan(14.65);
    // The next has only just begun.
    expect(14.65 - at(cues, 13, 99)[0].at).toBeLessThan(at(cues, 13, 99)[0].up / 3);
  });

  it('brings home its C, and then the E flat that was in no tone before', () => {
    const opens = at(cues, 13, 99), third = cues.findIndex((cue) => noteOf(cue) === 'Eb');
    expect(opens.slice(0, 2).map(noteOf)).toEqual(['C', 'Eb']);
    const isEFlat = (hz: number) => ((Math.round(12 * Math.log2(hz / 440)) % 12) + 12) % 12 === 6;
    for (const { pitch } of cues.slice(0, third)) {
      expect(isEFlat(shineOf(pitch))).toBe(false);
      bodyOf(pitch).forEach((loud, i) => expect(loud > 0 && isEFlat(hzOf(pitch) * (i + 1))).toBe(false));
    }
  });

  it('is quiet when the line comes', () => {
    expect(at(cues, line[0] - 1, 99)).toEqual([]);
    for (const cue of cues) expect(full(cue)).toBeLessThan(23);
  });
});

describe('with less movement', () => {
  it('the deep C is there in the first black, also if it begins there again, and only the two stand under the line', () => {
    const { line, goes, again, rests } = timesOf('arrival', true), cues = cuesOf('arrival', true);
    expect(play('arrival', true, again, line[0], 1 / 60).heard.map(({ pitch }) => pitch)).toEqual(['C3']);
    expect(new Set(at(cues, 0, goes!.at).map(({ pitch }) => pitch))).toEqual(new Set(['C3', 'F2']));
    expect(cues.at(-1)!.pitch).toBe('Eb5');
    expect(cues.at(-1)!.at).toBeLessThan(rests);
  });
  it('nothing new comes once the line of the crossing has begun', () => {
    expect(at(cuesOf('crossing', true), timesOf('crossing', true).line[0], 99)).toEqual([]);
  });
});
