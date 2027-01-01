// sound/play.ts — the sound of the game: when it may sound, how loud, and what the music and the taps hear of
// the game. start.ts loads it and passes on every tap. The music: ground/ground.ts, or the finished pieces of music.ts.
// The tones of taps and moves: glass.ts.
//
//   ground, or piece ──┐
//   tones of a move ───┴─ music volume ─┐
//   tones of the taps ─── tap volume ───┴─ all ─ ceiling ─ loudspeaker
//
//   Which    The ground, which composes itself. The finished pieces come instead, by the rules they always had and without a
//            word, if its tones do not come or its Worker dies; or if the dev panel says so. Whenever the player comes back to
//            the page the ground is tried again, and what plays goes on until it is there.
//   Moments  At the first touch of a universe, at an arrival and after a move of T6 a passage out of the finished pieces comes, beside the
//            ground: ground/moments.ts says when, ground/ground.ts how. None while the music is off or today's pieces are chosen.
//   Nothing sounds before the first tap: until then the AudioContext is there and does not run, and no music is
//            fetched. The glasses are made ahead, for that takes a phone longer than a frame.
//   Hidden   `all` goes in 0.3 seconds, then the context is suspended and all of it stands still. Back in view it
//            goes on where it was, and comes up from silence, a moment later (SETTLES). Two tabs: the hidden one is silent.
//   Zero     A volume at zero makes no work: no music is kept, fetched or calculated, no tones are made. With both at zero
//            the context is suspended, or not even made.
//   iPhone   The silent switch counts, and other music goes on. The context can say 'running' and stand still
//            after a call; then it is suspended and resumed once by itself, and again at every tap.
//   Moves    In the two moves of T6 the tones stand in for the music, whichever it is. They hang on the time of the move
//            itself, which stands still in Settings and runs as fast as the dev panel says.
//   Flight   On the way in to the black hole of T5 the ground sinks, before it one glass is rubbed, and the ground comes back with the view.
//
// No fault in here reaches the game: whoever calls in is answered in any case, and hears nothing at worst.

import type { EngineSnapshot } from '../engine';
import { listen, type Answer, type Heard } from '../scene/feedback/heard';
import { useFlight, type FlightState } from '../scene/flight/flightState';
import { onTheWay, overAt, useMove, type MoveName } from '../scene/moves/moveState';
import { storeApi } from '../store';
import type { MusicKind } from '../store/audioSlice';
import { AT_THE_HOLE } from './cues';
import { createGlass, type Glass } from './glass';
import { Ground, type Universe } from './ground/ground';
import { momentAfter, momentOf, wantedSoon, type Moment } from './ground/moments';
import { alarm, AT_ONCE, gainOf, Music, pieceOf, Slope, turnOf, type Around, type Files, type Piece } from './music';
import minor from './music/weightless-minor.mp3?url';
import space from './music/weightless-space.mp3?url';

/** Seconds in which all of it goes when the page is hidden, and comes up when it is back. */
const LEAVES = 0.3, RETURNS = 2;
/** Seconds of silence before it comes up. Around a stop Chrome 159 lets its clock run on for a moment without playing anything. The bit of
 *  the ground that is sounding then lags a little, and where the next one begins, within this time, the wave jumps. */
const SETTLES = 0.6;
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
/** Seconds in which one kind of music goes when it gives way to the other, and after which the other begins. A piece that comes because
 *  the ground has died waits until that has gone. */
const GOES = 5, BEGINS = 1.5;
/** Seconds in which the ground comes back if a flight to the black hole is over all at once. */
const FLIGHT_OVER = 2;
/** If the music is turned off in a passage and on again, the passage goes on where it would be by then, unless less than this is left of it. */
const WORTH_IT = 15;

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
  /** Only while it is the music, and that can be heard. */
  ground: Ground | null;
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

/** Below three quarters of what a loudspeaker can do it changes nothing. What would go above it is rounded off, and never cut
 *  off, which would crackle. */
function ceiling(ctx: AudioContext): AudioNode {
  const half = ctx.createGain(), shaper = ctx.createWaveShaper(), curve = new Float32Array(4097), FREE = 0.75, ROUND = 0.2;
  for (let i = 0; i < curve.length; i++) {
    const x = (i - 2048) / 1024, over = Math.abs(x) - FREE;
    curve[i] = over <= 0 ? x : Math.sign(x) * (FREE + ROUND * Math.tanh(over / ROUND));
  }
  half.gain.value = 0.5; // The curve reaches from -2 to 2, but it is asked from -1 to 1.
  shaper.curve = curve;
  half.connect(shaper).connect(ctx.destination);
  return half;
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
  const all = new Slope(ctx, 0, ceiling(ctx)), forMusic = new Slope(ctx, gainOf(musicVolume), all.node), forTaps = new Slope(ctx, gainOf(tapVolume), all.node);
  ctx.onstatechange = () => safely(noticed);
  const glass = createGlass(ctx, forTaps.node, forMusic.node), music = new Music(ctx, forMusic.node, files);
  hopeless = false;
  return { ctx, all, musicVolume: forMusic, tapVolume: forTaps, music, ground: null, glass };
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
  all.to(1, away ? RETURNS : AT_ONCE, 0, away ? ctx.currentTime + SETTLES : 0);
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
    tryAgain();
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

/** A tap or a key, inside of which the browser lets sound begin. `then`: how the universe was at the first of them, if that came before this
 *  file was here. By now some mass may have been gathered in it. */
export function tapped(then: EngineSnapshot | null = null): void {
  safely(() => {
    awake = true;
    if (!loud()) watched = null;
    if (!wanted() || shaking) return;
    live ??= open();
    if (!live) return;
    if (!attended) {
      attend();
      conduct(then);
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
/** The universe as the music last saw it. null: it has not yet, or the dev panel only shows a tier. */
let known: EngineSnapshot | null = null;
/** A move of T6 came to its end and nobody had touched anything yet: it was only watched, and its passage comes with the first touch. */
let watched: MoveName | null = null;
/** The music was turned off in this passage, or while it was on its way. `door` and `ends`: when it began, and when it would be over, by
 *  performance.now(). `door` null: nothing of it has been heard yet. */
let brokenOff: { moment: Moment; door: number | null; ends: number; universe: EngineSnapshot } | null = null;

/** This move has not come to its end: less movement was chosen on the way, or another universe is there. */
const isCut = (move: MoveName): boolean => onTheWay.t < overAt(move);

/** Whether a great moment has come, for whoever hears the ground. `now`: the universe, unless the dev panel shows another tier. `then`: at the
 *  first touch. */
function momentNow(before: Around, now: EngineSnapshot | null, then: EngineSnapshot | null): Moment | null {
  const { piece, move } = around;
  if (piece !== 'ground' || !now || move) return null;
  if (before.move) return momentAfter(before.move, !!around.cut);
  if (before.loud && before.piece) return momentOf(known ?? now, now);
  return watched ? momentAfter(watched, false) : momentOf(null, now, then);
}
/** Which passage the music was turned off in, if it is still worth going on. */
function brokenOffNow(now: EngineSnapshot | null): typeof brokenOff {
  const { universe, ends } = brokenOff ?? {};
  return universe && now?.sessionStart === universe.sessionStart && now.currentTier === universe.currentTier && performance.now() < ends! - WORTH_IT * 1000 ? brokenOff : null;
}
/** The ground could not be had, and the pieces play. If there is one all the same, it is being tried again. */
let without = false;
/** Seconds after which the one kind of music begins when the other gives way to it. */
let changes = 0;
/** The tier, the move, the volume or the kind of music may have changed: the music is told what follows from it. `then`: see tapped(). */
function conduct(then: EngineSnapshot | null = null): void {
  if (!live || !awake) return;
  if (without && live.ground?.isHere) {
    without = false;
    changes = BEGINS;
  }
  const { snapshot, forcedTier, musicVolume, musicKind } = storeApi.getState(), before = around;
  const piece = snapshot && (musicKind === 'ground' && !without ? 'ground' : pieceOf(forcedTier ?? snapshot.currentTier));
  const { move } = useMove.getState();
  // Whether it was cut off is asked here: the narrator hears of its end sooner than this file, and changes the store.
  around = { piece, move, cut: !!before.move && !move && isCut(before.move), loud: musicVolume > 0 };
  const turn = turnOf(before, around), real = forcedTier ? null : snapshot, moment = momentNow(before, real, then);
  known = real;
  if (piece) watched = null;
  // The dev panel can show a tier that this universe is not in: then it is at its beginning.
  const universe: Universe | null = snapshot && forcedTier ? { ...snapshot, currentTier: forcedTier, consolidation: 0, levels: {} } : snapshot;
  if (turn === 'off') {
    const on = live.ground?.passage, msTo = (second: number) => performance.now() + 1000 * (second - live!.ctx.currentTime);
    brokenOff = on && real ? { moment: on.moment, door: on.from === null ? null : msTo(on.from), ends: msTo(on.ends), universe: real } : null;
    live.music.off();
    endGround(AT_ONCE);
    return;
  }
  if (!turn) {
    if (piece !== 'ground' || !live.ground) return;
    live.ground.follow(universe!, moment);
    // Not before the first tones are here: over a slow line the ground would begin some seconds later for it.
    const { passages, isHere } = live.ground;
    if (real && isHere) passages.want(wantedSoon(real, move, passages.ahead));
    return;
  }
  const other = before.loud && !!before.piece && (before.piece === 'ground') !== (piece === 'ground'), after = other && turn.begin !== null ? changes : turn.begin;
  if (piece === 'ground') {
    if (other) {
      live.music.fadeOut(GOES);
      live.music.off();
    }
    live.ground ??= newGround();
    const goesOn = before.loud ? null : brokenOffNow(real);
    brokenOff = null;
    if (goesOn) live.ground.begin(universe!, after, goesOn.moment, goesOn.door && live.ctx.currentTime + (goesOn.door - performance.now()) / 1000);
    else live.ground.begin(universe!, after, moment);
  } else {
    endGround(GOES);
    live.music.begin(piece!, after);
  }
}
function newGround(): Ground {
  const ground = new Ground(live!.ctx, live!.musicVolume.node, lost);
  if (isIn(useFlight.getState().stage)) ground.dip(true, 0);
  return ground;
}
function endGround(seconds: number): void {
  brokenBefore += live!.ground?.says().breaks ?? 0;
  live!.ground?.end(seconds);
  live!.ground = null;
}
/** Its tones have not come, or its Worker has died. Then it has sounded, and the rest of it goes before a piece comes. */
const lost = (sounded: boolean) => safely(() => {
  endGround(GOES);
  without = true; // Or it was already, and the ground was only being tried again: then nothing else changes.
  changes = sounded ? GOES + BEGINS : 0;
  conduct();
});
/** The player is back, and perhaps the line is, too. As soon as the ground is here, conduct() lets it begin: the engine speaks four
 *  times a second. */
function tryAgain(): void {
  const { snapshot } = storeApi.getState();
  if (!without || live!.ground || !around.loud || !snapshot) return;
  live!.ground = newGround();
  live!.ground.begin(snapshot, null);
}

/** The player has let go of the slider of the music. Nobody can judge how loud silence is, so in a rest it goes on, or a
 *  piece begins. In a move the silence is meant. */
export function letMusicBeHeard(): void {
  safely(() => {
    if (!live || !around.loud || !around.piece || around.move) return;
    if (around.piece === 'ground') live.ground!.beHeard();
    else if (live.music.silent) live.music.begin(around.piece, 0);
  });
}

/** For the dev panel: what the music is and does just now. `course`: ground/course.ts. */
export interface Says {
  kind: MusicKind;
  /** The ground was wanted, and could not be had. */
  without: boolean;
  doing: 'off' | ReturnType<Ground['says']>['doing'] | Music['doing'];
  course: number | null;
  /** The passage that sounds, comes, goes, or lies ready for its moment. */
  passage: ReturnType<Ground['says']>['passage'];
  /** How often sound came too late since the page opened, as far as the ground and the browser have noticed. Chrome counts every ten
   *  milliseconds for which the loudspeaker had to wait, so it is not how often one hears it. */
  breaks: number;
  /** The browser does count. Only Chrome does. */
  counted: boolean;
}
let brokenBefore = 0;
export function says(): Says {
  const { musicKind } = storeApi.getState(), ground = without ? null : live?.ground?.says(), sounds = !!live && attended && around.loud;
  const { playbackStats } = (live?.ctx ?? {}) as { playbackStats?: { underrunEvents?: number } };
  return {
    kind: musicKind === 'ground' && !without ? 'ground' : 'pieces', without: without && musicKind === 'ground',
    doing: !sounds ? 'off' : ground ? ground.doing : around.move ? 'waits' : live!.music.doing,
    course: ground?.course ?? null, passage: (sounds && ground?.passage) || null,
    breaks: brokenBefore + (ground?.breaks ?? 0) + (playbackStats?.underrunEvents ?? 0), counted: !live || !!playbackStats,
  };
}

storeApi.subscribe((now, was) => safely(() => {
  if (now.musicKind !== was.musicKind) {
    changes = BEGINS;
    if (without) endGround(AT_ONCE);
    without = false; // Whoever asks for the ground by hand has it tried once more.
  }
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
    if (isCut(was.move)) live?.glass.hush(CUT_OFF);
    if (!awake) watched = isCut(was.move) ? null : was.move;
  }
  if (now.move) setOut(onTheWay.t);
  conduct();
}));
// One that began before this file was here, nobody knows at which second.
if (useMove.getState().move) setOut(0);

// ─── The flight to the black hole ───

/** On the way in, or before it. */
const isIn = (stage: FlightState['stage']) => stage === 'in' || stage === 'there';
useFlight.subscribe(({ stage, lasts }, was) => safely(() => {
  if (stage === was.stage || !live?.ground) return;
  live.ground.dip(isIn(stage), stage ? lasts : FLIGHT_OVER);
  if (stage === 'there' && runs && !without) live.glass.rub(AT_THE_HOLE);
}));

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
