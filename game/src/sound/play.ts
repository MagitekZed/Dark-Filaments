// sound/play.ts — the sound of the game: when it may sound, how loud, and what the music and the taps hear of
// the game. start.ts loads it and passes on every tap. The music: music.ts. The tones of taps and moves: glass.ts.
//
//   piece ─ its fade ─┐
//   tones of a move ──┴─ music volume ─┐
//   tones of the taps ── tap volume ───┴─ all ─ loudspeaker
//
//   Nothing sounds before the first tap: until then the AudioContext is there and does not run, and no music is
//            fetched. The glasses are made ahead, for that takes a phone longer than a frame.
//   Hidden   `all` goes in 0.3 seconds, then the context is suspended and all of it stands still. Back in view it
//            goes on where it was, and comes up from silence. Two tabs: the hidden one is silent.
//   Zero     A volume at zero makes no work: no music is kept or fetched, no tones are made. With both at zero the
//            context is suspended, or not even made.
//   iPhone   The silent switch counts, and other music goes on. The context can say 'running' and stand still
//            after a call; then it is suspended and resumed once by itself, and again at every tap.
//   Moves    In the two moves of T6 the tones stand in for the music. They hang on the time of the move itself,
//            which stands still in Settings and runs as fast as the dev panel says.
//
// No fault in here reaches the game: whoever calls in is answered in any case, and hears nothing at worst.

import { listen, type Answer, type Heard } from '../scene/feedback/heard';
import { onTheWay, overAt, useMove, type MoveName } from '../scene/moves/moveState';
import { storeApi } from '../store';
import { createGlass, type Glass } from './glass';
import { alarm, AT_ONCE, gainOf, Music, pieceOf, Slope, turnOf, type Around, type Files, type Piece } from './music';
import minor from './music/weightless-minor.mp3?url';
import space from './music/weightless-space.mp3?url';

/** Seconds in which all of it goes when the page is hidden, and comes up when it is back. */
const LEAVES = 0.3, RETURNS = 2;
/** Seconds in which the tones of a move go that was cut off. */
const CUT_OFF = 1.5;
/** ms after which the audio clock must have moved, and for how long a context that stood still is left suspended. */
const MOVES_WITHIN = 500, PAUSE = 250;
/** ms a tap waits for the context to run. Later it would be heard as an echo. */
const TAP_WAITS = 400;
/** The files hold no more, and it halves the memory. */
const SAMPLE_RATE = 24000;
/** Numbers a second that the tones are calculated at, at most. Some loudspeakers are run at 192,000: nobody hears it, and
 *  the glass takes ten times the work there. */
const FASTEST = 48000;

const URLS: Record<Piece, string> = { space, minor };
const files: Files = {
  async fetch(piece, signal) {
    const answer = await fetch(URLS[piece], { signal });
    if (!answer.ok) throw new Error(answer.statusText);
    return answer.arrayBuffer();
  },
  decode: (bytes) => new OfflineAudioContext(2, 1, SAMPLE_RATE).decodeAudioData(bytes),
};

/** What it takes to sound. */
interface Live {
  ctx: AudioContext;
  all: Slope;
  musicVolume: Slope;
  tapVolume: Slope;
  music: Music;
  glass: Glass;
}
let live: Live | null = null;
/** The first tap has been. */
let awake = false;
/** As the context last said. Not what it says while it is being suspended. */
let runs = false;
/** The page is about to open again. */
let leaving = false;

function safely(what: () => void): void {
  try {
    what();
  } catch (e) {
    if (import.meta.env.DEV) console.error('[sound]', e);
  }
}

// ─── Whether it may sound ───

const loud = (): boolean => storeApi.getState().musicVolume + storeApi.getState().tapVolume > 0;
const wanted = (): boolean => awake && !leaving && document.visibilityState === 'visible' && loud();

/** A context runs as fast as the loudspeaker it finds. Only then does one know how fast that is. */
function newContext(): AudioContext {
  const ctx = new AudioContext();
  if (ctx.sampleRate <= FASTEST) return ctx;
  ctx.close().catch(() => undefined);
  return new AudioContext({ sampleRate: FASTEST });
}

/** It did not work once. Tried at every tap, it would leave a context behind each time. */
let hopeless = false;
function open(): Live | null {
  if (hopeless) return null;
  hopeless = true;
  // Safari and Firefox know it, Chrome does not.
  const { audioSession } = navigator as { audioSession?: { type: string } };
  if (audioSession) audioSession.type = 'ambient';
  const ctx = newContext(), { musicVolume, tapVolume } = storeApi.getState();
  const all = new Slope(ctx, 0, ctx.destination), forMusic = new Slope(ctx, gainOf(musicVolume), all.node), forTaps = new Slope(ctx, gainOf(tapVolume), all.node);
  ctx.onstatechange = () => safely(noticed);
  const glass = createGlass(ctx, forTaps.node, forMusic.node), music = new Music(ctx, forMusic.node, files);
  hopeless = false;
  return { ctx, all, musicVolume: forMusic, tapVolume: forTaps, music, glass };
}

/** Fades in from silence the next time it runs: it was hidden, or a call came in between. */
let away = false;
let leftAt = 0;
/** What the audio clock said, and since when it has said so. */
let seen = { clock: 0, at: 0 };
let healed = false, shaking = false;
let check = 0;
let callOff: (() => void) | null = null;

const look = () => (seen = { clock: live!.ctx.currentTime, at: performance.now() });
/** It says that it runs, and does not. */
const standsStill = () => live!.ctx.state === 'running' && live!.ctx.currentTime === seen.clock && performance.now() - seen.at >= MOVES_WITHIN;

// Neither is ever waited for: without a tap an iPhone never answers, and does not refuse either.
const resume = () => void live!.ctx.resume().then(() => safely(noticed), () => undefined);
function suspend(): void {
  runs = false;
  live!.ctx.suspend().catch(() => undefined);
}

/** The context has begun to run, or has stopped. */
function noticed(): void {
  const { ctx, all, glass } = live!, running = ctx.state === 'running';
  if ((ctx.state as string) === 'interrupted') away = true;
  if (running === runs) return;
  runs = running;
  if (!running) return;
  if (!wanted()) return suspend();
  all.to(1, away ? RETURNS : AT_ONCE, 0);
  away = false;
  checkSoon();
  if (late && performance.now() - late.at < TAP_WAITS) glass.tap(late.thing);
  late = null;
}

function checkSoon(): void {
  look();
  window.clearTimeout(check);
  check = window.setTimeout(() => safely(() => {
    if (!healed && wanted() && standsStill()) shake();
  }), MOVES_WITHIN);
}
/** What has helped others where a context stood still. The pause belongs to it, so no tap cuts it short. */
function shake(): void {
  look();
  healed = away = shaking = true;
  suspend();
  window.setTimeout(() => {
    shaking = false;
    if (wanted()) resume();
  }, PAUSE);
}

let attended = false;
/** The first tap, the page was hidden or is back, the volumes have changed: it sounds, or goes silent. */
function attend(): void {
  const now = wanted();
  if (!live || now === attended) return;
  attended = now;
  const { ctx, all } = live;
  callOff?.();
  callOff = null;
  if (now) {
    // Hidden for less than it takes to go: from where it is. After that it was silent.
    if (runs) all.to(1, away ? RETURNS : AT_ONCE, performance.now() - leftAt < LEAVES * 1000 ? undefined : 0);
    healed = false;
    checkSoon();
    resume();
    live.music.again();
    return;
  }
  away = document.visibilityState === 'hidden';
  leftAt = performance.now();
  all.to(0, LEAVES);
  callOff = alarm(ctx, ctx.currentTime + LEAVES, () => safely(suspend));
}

/** Before the first tap, while the page has nothing else to do. */
export function getReady(): void {
  safely(() => {
    if (loud()) live ??= open();
    // Where the browser lets this site sound by itself. If it says so only later: noticed().
    if (live?.ctx.state === 'running') suspend();
  });
}

/** A tap or a key, inside of which the browser lets sound begin. */
export function tapped(): void {
  safely(() => {
    awake = true;
    if (!wanted() || shaking) return;
    live ??= open();
    if (!live) return;
    if (!attended) {
      attend();
      conduct();
    } else if (live.ctx.state !== 'running') resume();
    else if (standsStill()) shake();
    else if (live.ctx.currentTime !== seen.clock) look();
  });
}

/** All that sounds goes in so many seconds, and nothing comes any more. */
export function goSilent(seconds: number): void {
  leaving = true;
  safely(() => live?.all.to(0, seconds));
}
/** It comes back in as many. */
export function soundAgain(seconds: number): void {
  leaving = false;
  safely(() => (attended && wanted() ? live?.all.to(1, seconds) : attend()));
}

// ─── The music ───

let around: Around = { piece: null, move: null, loud: false };
let cut = false;
/** The tier, the move or the volume may have changed: the music is told what follows from it. */
function conduct(): void {
  if (!live || !awake) return;
  const { snapshot, forcedTier, musicVolume } = storeApi.getState(), before = around;
  around = { piece: snapshot && pieceOf(forcedTier ?? snapshot.currentTier), move: useMove.getState().move, cut, loud: musicVolume > 0 };
  const turn = turnOf(before, around);
  if (turn === 'off') live.music.off();
  else if (turn) live.music.begin(around.piece!, turn.begin);
}

/** The player has let go of the slider of the music. Nobody can judge how loud silence is, so a piece that rests
 *  begins. In a move the silence is meant. */
export function letMusicBeHeard(): void {
  safely(() => {
    if (live && around.loud && around.piece && !around.move && live.music.silent) live.music.begin(around.piece, 0);
  });
}

storeApi.subscribe((now, was) => safely(() => {
  if (now.musicVolume !== was.musicVolume || now.tapVolume !== was.tapVolume) {
    if (!live) return tapped(); // All was off, and the player has just moved one of them.
    live.musicVolume.to(gainOf(now.musicVolume), AT_ONCE);
    live.tapVolume.to(gainOf(now.tapVolume), AT_ONCE);
    attend();
  }
  conduct();
}));

// ─── The moves ───

/** The second of the move up to which its tones have been heard. It stands while nothing can sound, for the first tap may
 *  come late in a move: what then still fits, cues.ts knows. It goes back with the move: after a pause the still picture
 *  of the arrival waits for all of its line once more (ui/narrator.ts), and its tones with it. */
let heardTo = 0;
let following = false;
function carry(move: MoveName): void {
  const { t, still } = onTheWay, from = (heardTo = Math.min(heardTo, t));
  if (!live || !runs || !storeApi.getState().musicVolume) return;
  heardTo = t;
  live.glass.goOn(move, still, from, t);
}
function follow(): void {
  const { move } = useMove.getState();
  following = !!move;
  if (!move) return;
  safely(() => carry(move));
  requestAnimationFrame(follow);
}
function setOut(from: number): void {
  heardTo = from;
  if (!following) follow();
}

useMove.subscribe((now, was) => safely(() => {
  if (now.move === was.move) return;
  if (was.move) {
    carry(was.move);
    // Less movement was chosen on the way, or another universe is there.
    cut = onTheWay.t < overAt(was.move);
    if (cut) live?.glass.hush(CUT_OFF);
  }
  if (now.move) setOut(onTheWay.t);
  conduct();
}));
// One that began before this file was here, nobody knows at which second.
if (useMove.getState().move) setOut(0);

// ─── The taps ───

/** The last one that came before the context ran: the first of all, mostly. */
let late: { thing: Heard; at: number } | null = null;

listen({
  touched: (thing: Heard) => safely(() => {
    if (!storeApi.getState().tapVolume) return;
    if (live && runs) live.glass.tap(thing);
    else late = { thing, at: performance.now() };
  }),
  answered: (all: readonly Answer[]) => safely(() => {
    if (live && runs && storeApi.getState().tapVolume) live.glass.answers(all);
  }),
});

document.addEventListener('visibilitychange', () => safely(attend));
