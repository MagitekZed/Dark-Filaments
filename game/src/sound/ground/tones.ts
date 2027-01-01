// sound/ground/tones.ts — the loops that the ground is made of, and how they come. They were won from the owner's two
// pieces (experiments/ground/make), 2.3 MB in all.
//
//   They come one after the other, so that the sound of the taps never waits for them. The ground begins with the first
//   eight. Chosen by calculation: with these, 96 of 100 tones that the score asks for in the first ten seconds of a visit,
//   T1 to T6, lie within three half tones of a loop. A tone whose own two are not there yet takes the nearest that are.
//   The others follow in the order in which they help most, a breath first, for nothing else can stand in for one.
//
//   A file that does not come goes to the end of the row, and after a rest the next one is asked for. If that happens three
//   times in a row and there are not even eight, it is given up. With eight it never is: a line may be back after hours.

import type { RawLoop } from './calculate';

interface Tone { name: string; midi: number; piece: 'space' | 'minor'; /** Seconds from seam to seam. */ loop: number; breath: boolean }
const tone = (name: string, midi: number, piece: Tone['piece'], loop: number, breath = false): Tone => ({ name, midi, piece, loop, breath });
/** In the order of the trial's table: of two that are equally near a tone takes the first, however they came. */
const TONES = [
  tone('C3-space', 48, 'space', 17), tone('G3-space', 55, 'space', 16), tone('C4-minor', 60, 'minor', 19), tone('Eb4-space', 63, 'space', 14),
  tone('G4-space', 67, 'space', 15), tone('C5-minor', 72, 'minor', 17), tone('Ab1', 32, 'minor', 19), tone('C2', 36, 'minor', 23),
  tone('Eb2', 39, 'minor', 17), tone('G2', 43, 'minor', 21), tone('Bb2', 46, 'space', 16), tone('C3', 48, 'minor', 20), tone('Eb3', 51, 'space', 17),
  tone('G3', 55, 'minor', 19), tone('Bb3', 58, 'space', 14), tone('C4', 60, 'space', 16), tone('Eb4', 63, 'minor', 17), tone('G4', 67, 'minor', 19),
  tone('Bb4', 70, 'minor', 14), tone('C5', 72, 'space', 15), tone('D5', 74, 'space', 13), tone('F5', 77, 'minor', 16), tone('Bb5', 82, 'minor', 13),
  tone('Eb6', 87, 'minor', 14), tone('C6', 84, 'minor', 17), tone('breath-C5', 72, 'minor', 19, true), tone('breath-F5', 77, 'minor', 14, true),
];
/** In this order they are fetched. */
const COME = [
  'G3', 'Eb4', 'Eb2', 'F5', 'C3', 'Bb4', 'C2', 'C4-minor',
  'breath-C5', 'Bb5', 'G4', 'Eb3', 'D5', 'G2', 'G3-space', 'Eb6', 'C3-space', 'C5-minor', 'Bb3', 'C6', 'breath-F5', 'G4-space', 'Eb4-space', 'Bb2', 'Ab1', 'C5', 'C4',
];
/** With so many of them the ground can begin. */
const ENOUGH = 8;
/** Seconds of rest after the first, second ... time in a row that a file did not come, the last one again and again. Before there
 *  are enough of them it is given up sooner, so that the music of before can come instead. */
const RESTS = [1, 3, 10, 30, 90, 300], RESTS_BEFORE = 2;
/** Seconds after which a file counts as one that did not come, for a line can hang without failing. The largest needs 4 kB a second. */
const PATIENCE = 30;
/** In each file so many seconds stand before the loop, for no browser begins at quite the same number. */
const BEFORE = 0.25;
/** The files hold nothing above 5000 Hz, and the deep ones nothing above 2500: at these rates they need no more memory than
 *  they are worth. */
const rateOf = ({ midi, breath }: Tone) => (!breath && midi < 60 ? 8000 : 12000);

const URLS = import.meta.glob<string>('./tones/*.mp3', { query: '?url', import: 'default', eager: true });

async function get(name: string, signal: AbortSignal): Promise<RawLoop> {
  const place = TONES.findIndex((one) => one.name === name), one = TONES[place], answer = await fetch(URLS[`./tones/${name}.mp3`], { signal });
  if (!answer.ok) throw new Error(answer.statusText);
  const rate = rateOf(one), from = BEFORE * rate, { midi, breath, piece, loop } = one;
  const sound = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await answer.arrayBuffer());
  return { place, midi, breath, piece, rate, numbers: sound.getChannelData(0).slice(from, from + loop * rate) };
}
async function inTime(name: string, signal: AbortSignal): Promise<RawLoop> {
  const mine = new AbortController(), callOff = () => mine.abort(), timer = setTimeout(callOff, 1000 * PATIENCE);
  signal.addEventListener('abort', callOff);
  try {
    return await get(name, mine.signal);
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', callOff);
  }
}
const rest = (seconds: number, signal: AbortSignal) => new Promise<void>((over) => {
  const timer = setTimeout(over, 1000 * seconds);
  signal.addEventListener('abort', () => { clearTimeout(timer); over(); }, { once: true });
});

/** Fetches them all, one after the other, and hands each on. Resolves when there are enough to begin with, and goes on by
 *  itself. Rejects if too few come, or if it is called off before. */
export function fetchTones(hand: (loop: RawLoop) => void, signal: AbortSignal): Promise<void> {
  return new Promise((enough, tooFew) => {
    void (async () => {
      const row = [...COME];
      let there = 0, failures = 0;
      while (row.length && !signal.aborted) {
        const one = row.shift()!;
        try {
          const loop = await inTime(one, signal);
          if (signal.aborted) break;
          hand(loop);
          failures = 0;
          if (++there === ENOUGH) enough();
        } catch (e) {
          row.push(one);
          if (there < ENOUGH && failures === RESTS_BEFORE) return tooFew(e);
          await rest(RESTS[Math.min(failures++, RESTS.length - 1)], signal);
        }
      }
      tooFew(new Error('called off')); // Says nothing if there were enough.
    })();
  });
}
