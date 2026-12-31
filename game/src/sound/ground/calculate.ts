// sound/ground/calculate.ts — turns the tones of the score into finished sound, half a second at a time. PURE: it runs in a
// Worker (worker.ts) beside the picture, and in the tests without one. What becomes of the sound: stage.ts.
//
//   tones (voice.ts) ─┬───────────── direct ── twice, twice ── to the page
//                     └─ room.ts ──── echo ─── twice, twice ── to the page
//
//   Slowly, then finer    The ground has next to nothing in it above 4500 Hz. So all of it is calculated at about 12,000
//            numbers a second, a quarter of what a loudspeaker wants, and only at the end the numbers in between are put in.
//   As far as is known    News of the score come with the second up to which all is known. So far it is calculated, and
//            no farther: where the audio clock stands still, nothing more is known, and it rests.
//   Again    Something changes: a tone goes sooner, or one comes that nobody expected. Then everything from there on is
//            calculated again, and handed over in one go, because an old piece beside a new one would be a step in the
//            wave. For this the Worker keeps, for each piece that has not been heard yet, what was in the room and in the
//            tones before it: about 180 kB each. The sound itself it hands over and does not keep.
//            News that come in the meantime wait, and are then done together. If they broke it off, whoever changes
//            something again and again would never hear anything of it.

import { madeOf, type Loop } from './made';
import { BLOCK, createRoom, type Inside } from './room';
import type { Tone } from './score';
import { createVoice, ringOf, type Voice } from './voice';

/** Numbers in one piece: half a second. */
const PIECE = 96 * BLOCK;
/** Numbers a second that are calculated at least. */
const LEAST = 10500;
/** Seconds. If the page has slept for longer, the echo of before has died away. */
const LONG_AGO = 3;

/** A loop as the page hands it over: its numbers from seam to seam. */
export interface RawLoop extends Omit<Loop, 'ring'> {
  /** Its place in the table, however late it comes. */
  place: number;
  numbers: Float32Array;
  rate: number;
}
/** What is new in the score. Times are seconds of the audio clock. */
export interface News {
  /** Counts up. The Worker says which one it has done all that follows from. */
  n: number;
  now: number;
  /** All that begins before this second is known. */
  known: number;
  tones: Array<{ id: number; tone: Tone }>;
  /** A tone goes sooner. At its beginning or before: it never sounds. */
  fades: Array<{ id: number; at: number; seconds: number }>;
}
/** What is heard directly, and the echo: the left ear, then the right one. null: nothing sounds. */
export type Piece = [direct: Float32Array | null, echo: Float32Array | null];
/** Finished sound, piece after piece without a gap. */
export interface Sound {
  /** The number of the audio clock at which the first piece begins, and how many numbers each has. */
  at: number;
  size: number;
  pieces: Piece[];
  /** It takes the place of all that was there from here on. false: it goes on where the last one ended. */
  instead: boolean;
}
export type ToWorker = { rate: number } | { loop: RawLoop } | { news: News };
export type FromWorker = { sound: Sound } | { done: number };

// From 12,000 numbers to 24,000, and from there to 48,000: the number between two others, from the four or two on each side
// of it. Up to 3500 Hz nothing is lost, and the mirror image that a loudspeaker would get, above 8000 Hz, is 60 dB and more
// below for all that is loud.
const [A, B, C, D] = [1225 / 2048, -245 / 2048, 49 / 2048, -5 / 2048], TAIL = 8;
/** Twice as many numbers: `x` into `y`. `tail`: the end of what was before. `z`: a place to work in. */
function finer(x: Float32Array, y: Float32Array, z: Float32Array, tail: Float32Array, first: boolean): void {
  const n = x.length;
  z.set(tail);
  z.set(x, TAIL);
  tail.set(z.subarray(n));
  if (first) for (let i = 0, j = 0; i < n; i++, j += 2) {
    const m = z[i + 4];
    y[j] = m;
    y[j + 1] = A * (m + z[i + 5]) + B * (z[i + 3] + z[i + 6]) + C * (z[i + 2] + z[i + 7]) + D * (z[i + 1] + z[i + 8]);
  } else for (let i = 0, j = 0; i < n; i++, j += 2) {
    const m = z[i + 2];
    y[j] = m;
    y[j + 1] = 0.5625 * (m + z[i + 3]) - 0.0625 * (z[i + 1] + z[i + 4]);
  }
}

/** What there was before a piece, so that it can be calculated again. */
interface Before { k: number; room: Inside; tails: Float32Array; voices: Array<[Voice, Float64Array]> }

/** `full`: numbers a second of the audio clock. */
export function createCalculation(full: number) {
  let twice = 0;
  while (full / 2 ** (twice + 1) >= LEAST) twice++;
  const times = 2 ** twice, rate = full / times, size = PIECE * times, room = createRoom(rate);
  const row = (n: number) => new Float32Array(n), rows = () => [row(PIECE), row(PIECE)];
  /** What is calculated: heard directly, left and right; at the doors of the room; and what comes out of it. */
  const direct = rows(), doors = [...rows(), ...rows()], echo = rows();
  /** For each ear of both, and each time the numbers are doubled. */
  const tails = row(4 * twice * TAIL), before = Array.from({ length: twice }, (_, j) => row(TAIL + PIECE * 2 ** j)), between = Array.from({ length: twice }, (_, j) => row(PIECE * 2 ** (j + 1)));

  /** With holes for those that are not here yet. */
  const loops: Loop[] = [], voices = new Map<number, Voice>();
  /** For each piece from the one that sounds now to the last one made. */
  const kept: Before[] = [], spare: Before[] = [];
  /** Seconds up to which all is known. And the next piece that has never been made. */
  let known = 0, next = 0;
  /** From this piece on all has to be calculated again. */
  let todo = Infinity;
  /** The next piece does not go on from the last one. */
  let anew = true;
  const secondOf = (k: number) => (k * PIECE) / rate, pieceOf = (t: number) => Math.floor((t * rate) / PIECE);

  // ─── One piece ───

  function finish(pair: Float32Array[], side: number, sounds: boolean): Float32Array | null {
    const old = tails.subarray(side * TAIL * twice, (side + 2) * TAIL * twice);
    if (!sounds && old.every((v) => v === 0)) return null;
    const both = row(2 * size);
    pair.forEach((x, ear) => {
      const last = both.subarray(ear * size, (ear + 1) * size);
      if (!twice) last.set(x);
      for (let j = 0, from = x; j < twice; j++) {
        const y = j === twice - 1 ? last : between[j], tail = (ear * twice + j) * TAIL;
        finer(from, y, before[j], old.subarray(tail, tail + TAIL), j === 0);
        from = y;
      }
    });
    return both;
  }
  /** From what is in the room now. */
  function calculate(k: number): Piece {
    const first = k * PIECE, mine = [...voices.values()].filter((v) => v.from < first + PIECE && v.to > first);
    let sounds = false, echoes = false;
    for (const x of [...direct, ...doors]) x.fill(0);
    for (let at = 0; at < PIECE; at += BLOCK) {
      for (const v of mine) if (v.from < first + at + BLOCK && v.to > first + at) {
        v.run(first + at, direct[0], direct[1], doors, at);
        sounds = true;
      }
      echoes = room.run(doors, echo[0], echo[1], at) || echoes;
    }
    return [finish(direct, 0, sounds), finish(echo, 2, echoes)];
  }

  /** `into`: one that is not needed any more. */
  function keep(k: number, into?: Before): Before {
    const ends = into?.tails ?? row(tails.length);
    ends.set(tails);
    return { k, room: room.keep(into?.room), tails: ends, voices: [...voices.values()].map((v) => [v, v.state.slice()]) };
  }
  function goBack(is: Before): void {
    room.back(is.room);
    tails.set(is.tails);
    for (const v of voices.values()) v.reset();
    for (const [v, state] of is.voices) v.state.set(state);
  }

  // ─── What is new ───

  function tell({ now, known: to, tones, fades }: News): void {
    known = to;
    while (kept.length && secondOf(kept[0].k + 1) <= now) spare.push(kept.shift()!);
    spare.length = Math.min(spare.length, 2);
    /** Something is different from second `t` on. What sounds now is the first that can still be calculated again. */
    const changed = (t: number) => {
      const k = Math.max(Math.min(todo, pieceOf(t)), kept[0]?.k ?? next);
      todo = k < next ? k : Infinity;
    };
    if (todo < Infinity) changed(Infinity);
    // It begins, or the page has slept so long that nothing is ready any more: what is over is not made up for.
    const here = pieceOf(now);
    if (next < here) {
      if (secondOf(here - next) > LONG_AGO) {
        room.empty();
        tails.fill(0);
      }
      next = here;
      todo = Infinity;
      anew = true;
    }
    for (const { id, tone } of tones) {
      const made = madeOf(tone, loops, room);
      if (!made) continue;
      voices.set(id, createVoice(rate, made));
      changed(tone.at);
    }
    for (const { id, at, seconds } of fades) {
      const voice = voices.get(id);
      if (!voice) continue;
      if (Math.ceil(at * rate) <= voice.from) voices.delete(id);
      else voice.fade(at, seconds);
      changed(Math.max(at, voice.from / rate));
    }
    const oldest = (kept[0]?.k ?? next) * PIECE;
    for (const [id, voice] of voices) if (voice.to < oldest) voices.delete(id);
  }

  return {
    /** Its numbers may be thrown away afterwards. */
    learn({ place, numbers, rate: its, ...loop }: RawLoop): void { loops[place] = { ...loop, ring: ringOf(numbers, its) }; },
    tell,
    get busy(): boolean { return todo < Infinity || secondOf(next + 1) <= known; },
    /** Calculates all that has changed, or else one piece more. null: there is nothing to do. */
    work(): Sound | null {
      if (todo < Infinity) {
        const from = todo - kept[0].k, pieces: Piece[] = [], at = todo * size;
        todo = Infinity;
        goBack(kept[from]);
        for (let i = from; i < kept.length; i++) {
          kept[i] = keep(kept[i].k, kept[i]);
          pieces.push(calculate(kept[i].k));
        }
        return { at, size, pieces, instead: true };
      }
      if (secondOf(next + 1) > known) return null;
      kept.push(keep(next, spare.pop()));
      const sound = { at: next * size, size, pieces: [calculate(next)], instead: anew };
      anew = false;
      next++;
      return sound;
    },
  };
}
export type Calculation = ReturnType<typeof createCalculation>;

/** The Worker's side of the conversation. `post`: hands a message over, and gives these numbers away with it. `soon`:
 *  goes on after whatever has come in meanwhile. */
export function attend(post: (message: FromWorker, away: ArrayBufferLike[]) => void, soon: (what: () => void) => void): (message: ToWorker) => void {
  let it: Calculation | null = null, told = 0, going = false;
  function go(): void {
    const sound = it!.work();
    if (sound) post({ sound }, sound.pieces.flat().flatMap((x) => (x ? [x.buffer] : [])));
    going = it!.busy;
    if (going) soon(go);
    else post({ done: told }, []);
  }
  // Between two pieces it looks whether there is news, and before it begins, whether there is more.
  return (message) => {
    if ('rate' in message) it = createCalculation(message.rate);
    else if ('loop' in message) it!.learn(message.loop);
    else {
      it!.tell(message.news);
      told = message.news.n;
      if (!going) soon(go);
      going = true;
    }
  };
}
