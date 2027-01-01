// sound/ground/stage.ts — the page's side of the ground's sound: it tells the Worker what the score wants and plays what
// comes back. The page calculates nothing itself.
//
//   const kit = await ready(ctx, { signal, broken });      // fetches the loops, makes the Worker
//   const stage = kit.makeRoom(ctx, out);                  // once
//   const voice = kit.play(ctx, stage, tone);              // times of the tone: seconds of ctx
//   voice.fade(ctx.currentTime, 1.5);
//   stage.tick(ctx.currentTime + AHEAD);                   // twice a second or more: all is known up to there
//
//   Ahead    Finished sound is planned AHEAD seconds before it is heard, in pieces of half a second. So long the page may
//            stand still, less a second or so. It hangs on the audio clock alone: if that stands still, tick() names no later
//            second, nothing more is calculated, and all goes on where it was.
//   Changes  A tone goes sooner, or an answer comes: the Worker calculates all from there on again (25 to 50 ms on a desktop
//            at the high point) and it comes in one go. That is a new TAKE. At one moment the old one goes and the new one
//            comes, within SEAM, evenly. Both are the same sound until the change, so one hears nothing of it. For this a
//            change is put off until the new take will be there: 0.1 seconds, on a slow phone as long as the last ones
//            took. If it comes later than that all the same, it is the softness of the seam that keeps it from clicking.
//   Breaks   Each take sinks by itself where its sound ends, and that end is moved on with every piece. So if the page
//            sleeps longer than there is sound, it sinks instead of breaking off, and comes back softly. `breaks` counts it.
//   Memory   Sound that is ready: 6 MB at 48,000 numbers a second, twice that for a moment when a take is replaced. The
//            loops are kept by the Worker alone, about 9 MB, and 3 MB for what was in the room before each piece.
//   Failing  Too few loops or no Worker: ready() rejects. If the Worker dies later, `broken` is called, once. What is ready
//            is still heard, then it sinks.
//
// Tested with a clock turned by hand: src/test/engine/ground_stage.test.ts.

import type { FromWorker, News, Sound, ToWorker } from './calculate';
import type { Tone } from './score';
import { fetchTones } from './tones';

/** Seconds. So far ahead the score has to be known. */
export const AHEAD = 8;
/** Seconds. Nothing can be planned for sooner than this: the sound goes on while the page thinks. */
const SOON = 0.02;
/** Seconds in which one take gives way to the next, one that is not continued sinks, and one comes back after a break. */
const SEAM = 0.02, SINKS = 0.12, RETURNS = 0.3;
/** Seconds that a change is put off, at least and at most, and against what the last ones took. */
const LEAST = 0.1, MOST = 0.4, ROOM = 1.25;
/** The Worker is dead if it has said nothing for so many seconds of the audio clock, although it was told so many times. */
const SILENT = 5, TOLD = 4;

export interface Voice {
  /** The second at which nothing of it is left. */
  readonly ends: number;
  /** Goes sooner, from any point. Before its beginning: never sounds. Never makes it longer. */
  fade(at: number, seconds: number): void;
}
export interface Stage {
  /** What is heard directly, and the echo of it. Both lead to `out`; whoever wants something in between plugs them elsewhere. */
  readonly dry: GainNode;
  readonly echo: GainNode;
  /** All that begins before second `t` has been handed to play(). It is calculated up to there. */
  tick(t: number): void;
  /** How often sound came too late since the beginning, and one could hear it. */
  readonly breaks: number;
  /** Seconds of sound that lie ready. */
  readonly ready: number;
  /** Seconds until a change is heard. */
  readonly delay: number;
  /** All that was handed over until now is calculated and planned. For tests, and for rendering without a loudspeaker. */
  settled(): Promise<void>;
}
export interface Kit {
  /** Once for each kit. */
  makeRoom(ctx: BaseAudioContext, out: AudioNode): Stage;
  /** One that should begin sooner than anything can be heard begins then. */
  play(ctx: BaseAudioContext, stage: Stage, tone: Tone): Voice;
  /** For good: the Worker ends, what sounds goes at once, and nothing is kept. */
  end(): void;
}
export interface Wishes {
  /** Calls it off while it is being made ready. */
  signal?: AbortSignal;
  /** The Worker has died after ready(). Told once. */
  broken?: () => void;
}

/** Sound that goes on without a seam. All its times are numbers of the audio clock, not seconds. */
interface Take {
  /** Of what is heard directly, and of the echo. */
  gains: GainNode[];
  sources: Map<AudioBufferSourceNode, number>;
  /** It begins to come, is all there, begins to go, and has no more sound. */
  from: number;
  there: number;
  goes: number;
  ends: number;
  /** There is something to be heard in its last piece. */
  sounds: boolean;
}

function createStage(ctx: BaseAudioContext, out: AudioNode, tell: (news: News) => void) {
  const { sampleRate } = ctx, gain = (value: number, to: AudioNode) => {
    const node = ctx.createGain();
    node.gain.value = value;
    node.connect(to);
    return node;
  };
  const outs = [gain(1, out), gain(1, out)], seam = Math.round(SEAM * sampleRate), sinks = Math.round(SINKS * sampleRate), returns = Math.round(RETURNS * sampleRate);
  /** The first number that can still be planned for. */
  const soonest = () => Math.ceil((ctx.currentTime + SOON + ((ctx as AudioContext).baseLatency || 0)) * sampleRate);

  // ─── What is played ───

  /** The last one is what sounds, or will. Those before it are going. */
  const takes: Take[] = [];
  let breaks = 0;

  /** If nothing of it sounds any more and it is not the last one, it is over. */
  function clear(take: Take): void {
    if (take.sources.size || take === takes.at(-1)) return;
    for (const node of take.gains) node.disconnect();
    if (takes.includes(take)) takes.splice(takes.indexOf(take), 1);
  }
  function silence(take: Take, from: number): void {
    for (const [source, begins] of take.sources) {
      if (begins < from) source.stop(from / sampleRate);
      else {
        source.onended = null;
        source.stop();
        source.disconnect();
        take.sources.delete(source);
      }
    }
  }
  /** It has no more sound from number `ends` on, and sinks before. */
  function sink(take: Take, ends: number): void {
    const { gains, goes, there } = take;
    take.ends = ends;
    take.goes = Math.max(there + 1, ends - sinks);
    for (const { gain: g } of gains) {
      if (goes < Infinity) g.cancelScheduledValues(goes / sampleRate);
      g.setValueAtTime(1, take.goes / sampleRate);
      g.linearRampToValueAtTime(0, Math.max(ends, take.goes + 1) / sampleRate);
    }
  }
  /** Plans its next pieces, from number `at` on. What lies before `from` is not heard. */
  function put(take: Take, { at, size, pieces }: Sound, from: number): void {
    pieces.forEach((piece, k) => {
      const begins = Math.max(at + k * size, from), skip = begins - (at + k * size);
      if (skip >= size) return;
      take.sounds = piece.some((x) => x !== null);
      piece.forEach((x, i) => {
        if (!x) return;
        const buffer = ctx.createBuffer(2, size - skip, sampleRate), source = ctx.createBufferSource();
        for (const ear of [0, 1]) buffer.getChannelData(ear).set(x.subarray(ear * size + skip, (ear + 1) * size));
        source.buffer = buffer;
        source.connect(take.gains[i]);
        source.onended = () => {
          source.disconnect();
          take.sources.delete(source);
          clear(take);
        };
        source.start(begins / sampleRate);
        take.sources.set(source, begins);
      });
    });
    sink(take, at + size * pieces.length);
  }
  /** At number `at` something can be heard already: it did not begin there. */
  function isUnderWay({ at, size, pieces }: Sound, from: number): boolean {
    const i = from - at, piece = pieces[Math.floor(i / size)];
    return piece.some((x) => !!x && (x[i % size] !== 0 || x[size + (i % size)] !== 0));
  }

  function arrived(sound: Sound): void {
    const { at, size, pieces, instead } = sound, first = soonest(), last = takes.at(-1);
    if (!instead && last?.ends === at && first < last.goes) return put(last, sound, at);

    const end = at + size * pieces.length;
    let from = Math.max(at, first);
    if (end - from < 3 * seam + sinks) {
      // All of it is too late. What comes behind it does not go on from what sounds now.
      if (last) last.ends = NaN;
      return;
    }
    // Those that would only have come after it never sound.
    while (takes.length && takes.at(-1)!.from >= from) {
      const never = takes.pop()!;
      silence(never, 0);
      clear(never);
    }
    const old = takes.at(-1), goesOver = !!old && old.goes >= from;
    if (goesOver) from = Math.max(from, old.there + 1);
    else if (old && (old.sounds || isUnderWay(sound, from))) breaks++;
    const comes = old && !goesOver ? Math.min(returns, end - from - sinks) : seam;
    const take: Take = { gains: outs.map((to) => gain(0, to)), sources: new Map(), from, there: from + comes, goes: Infinity, ends: 0, sounds: false };
    for (const { gain: g } of take.gains) {
      g.setValueAtTime(0, from / sampleRate);
      g.linearRampToValueAtTime(1, take.there / sampleRate);
    }
    takes.push(take);
    put(take, sound, from);
    if (!old) return;
    if (goesOver) {
      for (const { gain: g } of old.gains) {
        g.cancelScheduledValues(from / sampleRate);
        g.setValueAtTime(1, from / sampleRate);
        g.linearRampToValueAtTime(0, (from + seam) / sampleRate);
      }
      old.goes = from;
      silence(old, from + seam);
    }
    clear(old);
  }

  // ─── What is told ───

  let news: News = { n: 0, now: 0, known: 0, tones: [], fades: [] }, waiting = false;
  let count = 0;
  /** Who waits until all has been done for which news. */
  let waiters: Array<{ n: number; go: () => void }> = [];
  /** When the oldest change was told that has not been heard of yet, and how long one took lately. */
  let changedAt: number | null = null, took = 0;
  const delay = () => Math.min(MOST, Math.max(LEAST, ROOM * took + SOON));

  /** All that is said in one breath goes to the Worker together: it would calculate the same again for each. */
  function say(): void {
    if (waiting) return;
    waiting = true;
    queueMicrotask(() => {
      waiting = false;
      news.n++;
      news.now = ctx.currentTime;
      if (news.tones.length + news.fades.length) changedAt ??= news.now;
      tell(news);
      news = { ...news, tones: [], fades: [] };
    });
  }

  const stage: Stage = {
    dry: outs[0], echo: outs[1],
    tick(t) {
      news.known = t;
      say();
    },
    get breaks() { return breaks; },
    get ready() { return Math.max(0, (takes.at(-1)?.ends || 0) / sampleRate - ctx.currentTime); },
    get delay() { return delay(); },
    settled: () => new Promise((go) => {
      say();
      waiters.push({ n: news.n + 1, go });
    }),
  };
  return {
    stage,
    play(tone: Tone): Voice {
      const id = count++, late = Math.max(0, ctx.currentTime + delay() - tone.at), begins = tone.at + late;
      let ends = tone.ends + late;
      news.tones.push({ id, tone: late ? { ...tone, at: begins, ends } : tone });
      say();
      return {
        get ends() { return ends; },
        fade(at, seconds) {
          const from = at <= begins ? at : Math.max(at, ctx.currentTime + delay()), over = from <= begins ? from : from + Math.max(SEAM, seconds);
          if (over >= ends) return;
          ends = over;
          news.fades.push({ id, at: from, seconds: Math.max(SEAM, seconds) });
          say();
        },
      };
    },
    /** From the Worker. */
    hear(message: FromWorker): void {
      if ('sound' in message) {
        if (message.sound.instead && changedAt !== null) {
          // Not the very first one: then the Worker itself is only beginning.
          if (takes.length) took = Math.min(MOST, Math.max(ctx.currentTime - changedAt, 0.8 * took));
          changedAt = null;
        }
        return arrived(message.sound);
      }
      if (message.done === news.n) changedAt = null;
      waiters = waiters.filter(({ n, go }) => n > message.done || void go());
    },
    end(): void {
      const from = soonest();
      for (const take of takes.splice(0)) {
        if (ctx.state === 'running') {
          for (const { gain: g } of take.gains) {
            // From wherever it is: what is planned for it may be anything.
            g.cancelScheduledValues(0);
            g.setTargetAtTime(0, 0, SEAM / 5);
          }
          silence(take, from + seam);
        } else silence(take, 0);
        clear(take);
      }
    },
  };
}

export async function ready(ctx: BaseAudioContext, { signal, broken }: Wishes = {}): Promise<Kit> {
  const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }), loading = new AbortController();
  const tell = (message: ToWorker, away: ArrayBufferLike[] = []) => worker.postMessage(message, away as ArrayBuffer[]);
  const callOff = () => loading.abort();
  signal?.addEventListener('abort', callOff);
  if (signal?.aborted) callOff();

  let made: ReturnType<typeof createStage> | null = null, over = false;
  /** How often it was told something since it last spoke, and when that was for the first time. */
  let told = 0, since = 0;
  function stop(): void {
    over = true;
    callOff();
    worker.terminate();
  }
  try {
    await new Promise<void>((go, no) => {
      worker.onerror = no;
      tell({ rate: ctx.sampleRate });
      fetchTones((loop) => tell({ loop }, [loop.numbers.buffer]), loading.signal).then(go, no);
    });
  } catch (e) {
    stop();
    throw e;
  } finally {
    signal?.removeEventListener('abort', callOff);
  }
  const dies = () => {
    if (over) return;
    stop();
    broken?.();
  };
  worker.onerror = dies;

  return {
    makeRoom(ctx, out) {
      const { stage, hear } = (made = createStage(ctx, out, (news) => {
        if (over) return;
        // A phone that needs the memory may end a Worker and tell nobody.
        if (!told++) since = news.now;
        else if (told > TOLD && news.now - since > SILENT) return dies();
        tell({ news });
      }));
      worker.onmessage = ({ data }: MessageEvent<FromWorker>) => {
        told = 0;
        hear(data);
      };
      return stage;
    },
    play: (_ctx, _stage, tone) => made!.play(tone),
    end() {
      stop();
      made?.end();
    },
  };
}
