// The ground in the game (sound/ground/score.ts) is tone for tone the one the owner heard and chose on the listening page
// (experiments/ground/page/sound/score.js). Both get the same seed, course, visit, taste and calls, and are asked at the same times.
//
// Three things differ, and are wanted:
//   Weather   On the page every jump sets it back to the same point, so that places can be compared. In the game each visit has its own.
//             `sameWeather` is the page's way.
//   Swells    On the page that weather makes a tone up to 3.4 dB louder or softer, in the game 1.4 (loudness.ts). Here both have the page's.
//   Passages  How one out of the owner's finished pieces comes and goes (piece()). On the page it grew out of the ground for half a minute,
//             in the middle of the music. In the game it comes at the great moments: at once, with an arrival or as the first thing of
//             all, one can give way to the next, and the ground rubs against none of its chords. So nothing here plays a piece, and of
//             the table of the pieces only the doors may differ. All that is said of passages: ground_passages.test.ts. As long as none
//             is there, everything is the page's, tone for tone.

import { describe, expect, it } from 'vitest';
import * as path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { FIVE, hzOf, midiOf, pitchOf } from '../../sound/ground/pitches';
import { PIECES, PLACE_NAMES, PLACES } from '../../sound/ground/harmony';
import { compose, levelAt, OWNERS_TASTE, type PlaceName, type Release, type Score, type Taste, type Tone } from '../../sound/ground/score';

/** What both can do. */
type Both = Omit<Score, 'inside' | 'piece'>;
interface Page {
  compose(seed: string, course: number, options: { visit?: number; lost?: readonly string[]; taste?: Partial<Taste> }): Both;
  levelAt: typeof levelAt;
  PLACES: Record<string, { pitch: string; from: number; every: number; pan: number; takes: string[]; small?: boolean }>;
  PIECES: typeof PIECES;
}
const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../experiments/ground/page/sound/score.js');
const page = (await import(/* @vite-ignore */ pathToFileURL(FILE).href)) as Page;

/** Something done to the score at a second. What it returns is compared, too. */
type Call = readonly [at: number, name: string, act: (score: Both, t: number) => unknown];
interface Case { seed: string; course: number; visit: number; taste?: Partial<Taste>; lost?: readonly PlaceName[]; jumps?: boolean; calls?: readonly Call[]; seconds?: number }

/** Plays one of the two from the beginning, and writes down all it hands out. */
function played(score: Both, { course, jumps = true, calls = [], seconds = 900 }: Case) {
  const heard: Array<{ tones: Tone[]; releases: Release[] }> = [], said: unknown[] = [];
  if (jumps) said.push(score.jump(course, 0, 1));
  let next = 0;
  // Half a second at a time, as the game asks. The calls come where the score has been asked up to two and a half seconds ahead.
  for (let t = 0; t <= seconds; t += 0.5) {
    for (; next < calls.length && calls[next][0] <= t; next++) said.push([calls[next][1], structuredClone(calls[next][2](score, t)) ?? null]);
    heard.push(structuredClone(score.until(t + 2.5)));
    if (t % 60 === 0) {
      // Only what both show: the page also says whether a melody was asked for.
      const { course: c, chord, notes, chordEnds, section, resting, back, mirror, over, sounding } = score.look(t);
      said.push(structuredClone({ c, chord, notes, chordEnds, section, resting, back, mirror, over, sounding: sounding.map((e) => e.id) }), score.fits(t), score.fit('Eb4', t));
    }
  }
  said.push(score.lost());
  return { heard, said };
}
function same(it: Case): Tone[] {
  const { seed, course, visit, lost, taste = OWNERS_TASTE } = it;
  const ours = played(compose(seed, course, { visit, lost, taste, sameWeather: true, swells: 3.4 }), it), theirs = played(page.compose(seed, course, { visit, lost, taste }), it);
  expect(ours.heard).toEqual(theirs.heard);
  expect(ours.said).toEqual(theirs.said);
  return ours.heard.flatMap(({ tones }) => tones);
}

const SEEDS = ['Dark Filaments', '1767052800000', 'u3'];
const MIDDLE: Partial<Taste> = {};

describe('the ground of the game and the one of the listening page', () => {
  it('have the same tables', () => {
    expect(PLACE_NAMES).toEqual(Object.keys(page.PLACES));
    for (const name of PLACE_NAMES) expect(PLACES[name]).toEqual(page.PLACES[name]);
    // All but the doors of the pieces, and how long each takes to come and to go.
    const measured = (pieces: typeof PIECES) => Object.entries(pieces).map(([name, { length, chords, under }]) => ({ name, length, chords, under }));
    expect(measured(PIECES)).toEqual(measured(page.PIECES));
  });

  it.each([0, 0.32, 0.8, 1, 1.8, 2, 2.8, 3, 3.8, 4, 4.9, 5.5, 5.9, 6, 6.1, 6.6, 7.3, 8, 8.5, 9, 9.4, 10])('give the same tones at %s, for each universe and visit', (course) => {
    SEEDS.forEach((seed, i) => {
      for (const visit of [0, 12345 + i]) expect(same({ seed, course, visit }).length).toBeGreaterThan(course > 9 ? 10 : 60);
    });
    // And with the sliders in the middle, and without the jump at the beginning.
    same({ seed: 'u5', course, visit: 7, taste: MIDDLE });
    same({ seed: 'u6', course, visit: 8, jumps: false });
  });

  it('go the whole way up together', () => {
    const steps = [0.32, 0.8, 1, 1.19, 1.48, 1.8, 2, 2.8, 3, 3.3, 3.8, 4, 4.09, 4.17, 4.9, 5.5, 5.61, 5.9, 6];
    for (const seed of SEEDS) same({ seed, course: 0, visit: 3, seconds: 2400, calls: steps.map((to, i): Call => [40 + 117.3 * i, `course ${to}`, (score, t) => score.course(to, t, i % 3 ? undefined : 6)]) });
  });

  it('are still the same after four hours', () => {
    for (const seed of SEEDS) same({ seed, course: 5.9, visit: 6, seconds: 4 * 3600 });
  });

  it('jump, grow quiet, go on and change their taste together', () => {
    const calls: Call[] = [
      [31, 'taste', (s) => s.taste({ full: 0.2, warm: 0.9, silence: 0.8, room: 0.1, pace: 0.9 })],
      [90, 'jump', (s, t) => s.jump(4, t, 8)],
      [200, 'hush', (s, t) => s.hush(t, 6, 40)],
      [215, 'go on', (s) => s.goOn()],
      [300, 'taste', (s) => s.taste(OWNERS_TASTE)],
      [301, 'jump', (s, t) => s.jump(5.9, t)],
      ...Array.from({ length: 60 }, (_, i): Call => [320 + 9 * i, 'go on', (s) => s.goOn()]),
      [900, 'hush', (s, t) => s.hush(t)],
      [1000, 'jump', (s, t) => s.jump(1.8, t, 3)],
    ];
    for (const seed of SEEDS) for (const course of [0, 3, 6, 8.5]) same({ seed, course, visit: 2, calls, seconds: 1300 });
  });

  it('lose the places together, up to the end', () => {
    const calls: Call[] = PLACE_NAMES.flatMap((name, i): Call[] => [
      [60 + 150 * i, `pale ${name}`, (s, t) => s.pale(name, t)],
      ...(i % 3 === 1 ? [[75 + 150 * i, 'spared', (s, t) => s.pale(name, t, false)] satisfies Call] : []),
      [100 + 150 * i, `lose ${name}`, (s, t) => s.lose(name, t, i % 2 ? { silence: 44 } : undefined)],
      [101 + 150 * i, 'again', (s, t) => s.lose(name, t)],
    ]);
    calls.push([1800, 'the end', (s, t) => s.course(11, t)], [1900, 'after it', (s, t) => s.jump(3, t)]);
    for (const seed of SEEDS) for (const course of [6, 8, 9.5]) same({ seed, course, visit: 4, calls, seconds: 2100 });
    // Some are gone from the start.
    same({ seed: 'u1', course: 9, visit: 5, lost: ['Shapley', 'Coma'], calls: [[90, 'lose', (s, t) => s.lose('Virgo', t)]] });
  });

  it('know the same names, heights and shapes', () => {
    for (let midi = 24; midi < 100; midi++) expect(midiOf(pitchOf(midi))).toBe(midi);
    expect([hzOf(69), midiOf('C4'), FIVE]).toEqual([440, 60, ['C', 'Eb', 'F', 'G', 'Bb']]);
    const e = { at: 10, swell: 4, stand: 3, fade: 8, ends: 25 };
    for (const rings of [false, true]) for (let t = 8; t < 27; t += 0.25) expect(levelAt({ ...e, rings }, t)).toBe(page.levelAt({ ...e, rings }, t));
  });
});
