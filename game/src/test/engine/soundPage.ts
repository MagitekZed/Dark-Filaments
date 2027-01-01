// A page made up for the tests of sound/play.ts: it can be hidden and shown, its audio clock is turned by hand (audioClock.ts),
// and its net can be cut. The glass and the calculation of the ground are only noted; the tests put them in their place with
// vi.mock, and have them from here.

import { vi } from 'vitest';
import type { EngineSnapshot } from '../../engine';
import type { Moment } from '../../sound/ground/moments';
import { BEGINS } from '../../sound/ground/passage';
import { levelAt, type Tone } from '../../sound/ground/score';
import type { Piece } from '../../sound/music';
import type { MusicKind } from '../../store/audioSlice';
import { Clock, Gain, type Node } from './audioClock';

/** What the page calls. The file itself is built for a browser, and the types here have none. */
interface Play {
  getReady(): void;
  tapped(then?: EngineSnapshot | null): void;
  letMusicBeHeard(): void;
  goSilent(seconds: number): void;
  soundAgain(seconds: number): void;
  says(): { kind: MusicKind; without: boolean; doing: string; course: number | null; passage: { moment: Moment; doing: string } | null; breaks: number; counted: boolean };
}
const PLAY = '../../sound/play';

export class Context extends Clock {
  state = 'suspended';
  readonly sampleRate: number;
  constructor(sampleRate = page.loudspeaker) {
    super();
    this.sampleRate = sampleRate;
  }
  /** It says that it runs and stands still, until it has been suspended. */
  lies = false;
  onstatechange: (() => void) | null = null;
  resume() { return this.turn('running'); }
  suspend() {
    this.lies = false;
    return this.turn('suspended');
  }
  close() { return this.turn('closed'); }
  private async turn(state: string) {
    if (state === this.state) return;
    this.state = state;
    this.onstatechange?.();
  }
}

export const page = {
  /** How many numbers a second the loudspeaker takes. */
  loudspeaker: 48000,
  /** Every context the game has made, and the last of them. */
  made: [] as Context[],
  ctx: null as unknown as Context,
  play: null as unknown as Play,
  game: null as unknown as typeof import('../../store'),
  moves: null as unknown as typeof import('../../scene/moves/moveState'),
  flight: null as unknown as typeof import('../../scene/flight/flightState'),
  online: true,
  /** The pieces that were fetched. */
  fetched: 0,
  /** What the net did for the passages, in turn: 'T3' when one was asked for, 'not T3' when it was called off. */
  passages: [] as string[],
  /** And decoded. */
  decoded: [] as string[],
  /** Whether the next one comes: when this is done, or not at all. */
  passageComes: async (_moment: Moment): Promise<void> => {},
};

let shown: { visibilityState: string; changed: () => void };
export function show(visibilityState: 'hidden' | 'visible'): void {
  shown.visibilityState = visibilityState;
  shown.changed();
}
/** A universe that has gathered something, at the beginning of this tier. */
export const universe = (currentTier: number, more: Partial<EngineSnapshot> = {}): Partial<EngineSnapshot> =>
  ({ currentTier, consolidation: 0, consolidationThreshold: 1, consolidationReady: false, levels: {}, affordable: [], mass: 5, recentTierUp: null, sessionStart: 1_790_000_000_000, tickCount: 7200, ...more });
/** The engine speaks. */
export const now = (snapshot: Partial<EngineSnapshot>) => page.game.storeApi.setState({ snapshot: snapshot as EngineSnapshot });

/** So many seconds pass, for the page and for its context. */
export async function pass(seconds: number): Promise<void> {
  for (let left = seconds; left > 1e-6; left -= 0.05) {
    if (page.ctx?.state === 'running' && !page.ctx.lies) await page.ctx.run(0.05);
    await vi.advanceTimersByTimeAsync(50);
  }
}

/** The page opens anew, in this universe. Nobody has tapped yet. */
export async function openPage(musicKind: MusicKind, snapshot: Partial<EngineSnapshot>): Promise<void> {
  vi.useFakeTimers();
  Object.assign(page, { made: [], ctx: null, online: true, fetched: 0, passages: [], decoded: [], passageComes: async () => {} });
  Object.assign(ground, { kits: [], wanted: 0, comes: async () => {} });
  shown = { visibilityState: 'visible', changed: () => {} };
  vi.stubGlobal('document', Object.assign(shown, { addEventListener: (_: string, changed: () => void) => (shown.changed = changed) }));
  vi.stubGlobal('window', globalThis);
  vi.stubGlobal('requestAnimationFrame', (frame: () => void) => setTimeout(frame, 16));
  vi.stubGlobal('AudioContext', function (options?: { sampleRate: number }) {
    page.made.push((page.ctx = new Context(options?.sampleRate)));
    return page.ctx;
  });
  vi.stubGlobal('OfflineAudioContext', class {
    decodeAudioData = async (piece: string) => {
      if (piece in BEGINS) page.decoded.push(piece);
      return { piece };
    };
  });
  vi.stubGlobal('fetch', async (url: string, { signal }: { signal?: AbortSignal } = {}) => {
    const moment = /passages\/(\w+)\.mp3/.exec(url)?.[1] as Moment | undefined;
    if (moment) {
      page.passages.push(moment);
      const calledOff = new Promise((_, no) => signal?.addEventListener('abort', () => {
        page.passages.push(`not ${moment}`);
        no(new Error('called off'));
      }));
      await Promise.race([page.passageComes(moment), calledOff]);
      if (!page.online) throw new Error('offline');
      return { ok: true, arrayBuffer: async () => moment };
    }
    page.fetched++;
    if (!page.online) throw new Error('offline');
    return { ok: true, arrayBuffer: async () => (url.includes('minor') ? 'minor' : 'space') };
  });
  vi.resetModules();
  vi.clearAllMocks();
  page.game = await import('../../store');
  page.moves = await import('../../scene/moves/moveState');
  page.flight = await import('../../scene/flight/flightState');
  // As in the game: the narrator hears sooner than the sound that a move begins or ends, and what it says or leaves unsaid changes the store.
  page.moves.useMove.subscribe(() => page.game.storeApi.setState({}));
  page.play = (await import(/* @vite-ignore */ PLAY)) as Play;
  page.game.storeApi.setState({ musicKind, snapshot: snapshot as EngineSnapshot });
  page.play.getReady();
}
export function closePage(): void {
  vi.useRealTimers();
  vi.unstubAllGlobals();
}

/** Of what goes in at a node, so much comes out at the loudspeaker. 0: it does not get there. */
export function throughTo(node: Node | null): number {
  let left = 2; // The ceiling gives back twice what goes in (play.ts).
  for (; node && node !== page.ctx.destination; node = node.into) if (node instanceof Gain) left *= node.gain.value;
  return node && page.ctx.state === 'running' ? left : 0;
}

/** The passages and the pieces that one hears now: how loud at the loudspeaker, and at which second of the piece. */
export function files(): Array<{ piece: Piece | Moment; loud: number; second: number }> {
  return page.ctx.files().map(({ source, piece, second }) => ({ piece, loud: throughTo(source.into), second: second + (piece in BEGINS ? BEGINS[piece as Moment] : 0) })).filter(({ loud }) => loud > 1e-3);
}
/** So many passages and pieces are kept in memory as sound, by those who play. */
export const kept = (): number => page.ctx.sources.filter((source) => source.buffer).length;

// ─── The calculation of the ground ───

const AHEAD = 8;
interface Sung { tone: Tone; at: number; ends: number; gone: { at: number; seconds: number } | null }
interface MadeUpKit { sung: Sung[]; out: Node; ended: boolean; /** How often its Worker was told something. */ asked: number; dies: () => void; breaks: number; /** Seconds of sound that lie ready. */ ready: number }
export const ground = {
  /** Those that came, in turn. */
  kits: [] as MadeUpKit[],
  /** How often one was wanted. */
  wanted: 0,
  /** What the net does with the next ones: they are here when this is. */
  comes: async (): Promise<void> => {},
};
/** In the place of sound/ground/stage.ts. */
export const madeUpStage = {
  AHEAD,
  async ready(ctx: Clock, { signal, broken }: { signal: AbortSignal; broken: () => void }) {
    ground.wanted++;
    await Promise.race([ground.comes(), new Promise((_, no) => signal.addEventListener('abort', () => no(new Error('called off'))))]);
    const kit: MadeUpKit = { sung: [], out: null as unknown as Node, ended: false, asked: 0, dies: broken, breaks: 0, ready: AHEAD - 0.5 };
    ground.kits.push(kit);
    return {
      makeRoom(_: Clock, out: Node) {
        kit.out = out;
        return { echo: { gain: { value: 1 } }, delay: 0.1, get breaks() { return kit.breaks; }, get ready() { return kit.ready; }, tick: () => void kit.asked++ };
      },
      play(_: Clock, __: unknown, tone: Tone) {
        const one: Sung = { tone, at: tone.at, ends: tone.ends, gone: null };
        kit.sung.push(one);
        return {
          get ends() { return one.ends; },
          fade(at: number, seconds: number) {
            const from = at <= one.at ? at : Math.max(at, ctx.currentTime + 0.1);
            if (from + seconds >= one.ends) return;
            one.gone = { at: from, seconds };
            one.ends = from <= one.at ? from : from + seconds;
          },
        };
      },
      end: () => void (kit.ended = true),
    };
  },
};
/** How loud the ground is at the loudspeaker now, LUFS by its plan. The breaths do not count: one hardly hears them. */
export function loudness(kits = ground.kits): number {
  const t = page.ctx.currentTime;
  let sum = 1e-12;
  for (const { sung, out, ended } of kits) {
    if (ended) continue;
    const through = throughTo(out);
    for (const { tone, ends, gone } of sung) if (tone.layer !== 'air' && t < ends) sum += (through * 10 ** (tone.db / 20) * levelAt(tone, t) * (gone && t > gone.at ? (1 - (t - gone.at) / gone.seconds) ** 2 : 1)) ** 2;
  }
  return 10 * Math.log10(sum);
}
