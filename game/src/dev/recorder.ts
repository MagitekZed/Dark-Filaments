// dev/recorder.ts — listens to the game and keeps the record of how this universe is played (playRecord.ts), in this
// browser, so that it outlives the page. It changes nothing in the game. Runs from DevRoute, also while the panel is
// closed. Dev-only.

import { DEFAULT_PARAMS, type EngineSnapshot, type EngineState } from '../engine';
import { pace } from '../scene/components/flow';
import { RECOMMENDED, tapWishes } from '../scene/feedback/tapWishes';
import { useFlight } from '../scene/flight/flightState';
import { LASTS } from '../scene/moves/moveState';
import { ARRIVE, CROSS } from '../scene/moves/ways';
import { useSharpness } from '../scene/stage/drawing';
import { prefersReducedMotion } from '../scene/stage/reducedMotion';
import { storeApi } from '../store';
import { devHoldsClock, presentSave } from '../store/persistence';
import { made } from './autoTap';
import { begin, follow, goOn, weigh, writeOut, type PlayRecord, type Present } from './playRecord';

const KEPT = 'dev-play-record', KEPT_BEFORE = 'dev-play-record:before';
/** Every so many ms it is written down, and the save is asked what taps have brought. */
const EVERY = 10_000;
/** Which version of the game this is; the trial build is told (.github/workflows/pages.yml). */
const BUILD = (import.meta.env.VITE_BUILD as string | undefined)?.slice(0, 7) ?? 'local';

/** Another one with every change to what is kept. What is there from before is then passed over. */
const FORMAT = 1;

/** All that the text is written from. */
interface Kept {
  format: number;
  record: PlayRecord;
  /** As of the last save that was asked for. */
  game: EngineState;
  present: Omit<Present, 'copiedAt'>;
}

let record: PlayRecord | null = null;
let game: EngineState | null = null;
/** Asked which universe this is and how it stands, and not answered yet. */
let asking: Promise<void> | null = null;
/** Another tab is played: that one writes. */
let aside = false;
/** What this tab has written last. */
let mine: string | null = null;
/** As of the last snapshot. */
let last = { at: 0, taps: 0, auto: 0 };

/** A fault in here must not reach the game: not the others who listen to the store, not Restart, not the panel. */
function safely<T>(what: () => T): T | null {
  try {
    return what();
  } catch (e) {
    console.error('[recorder]', e);
    return null;
  }
}

const text = ({ record, game, present }: Kept): string => writeOut(record, game, { ...present, copiedAt: new Date() });

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
/** Only what a text can be written from. */
function read(key: string): Kept | null {
  try {
    const kept = JSON.parse(stored(key) ?? 'null') as Kept | null;
    return kept?.format === FORMAT && text(kept) ? kept : null;
  } catch {
    return null;
  }
}
function write(key: string, kept: Kept): void {
  try {
    const all = JSON.stringify(kept);
    localStorage.setItem(key, all);
    if (key === KEPT) mine = all;
  } catch {
    // Then it lasts until the page closes.
  }
}

function present(): Kept['present'] {
  const { snapshot, narrator, plainTaps } = storeApi.getState(), { mass, mps, mpc, aps, hand, consolidation, consolidationThreshold } = snapshot!;
  const settings: string[] = [];
  for (const tier of [5, 6] as const) {
    const other = Object.entries(tapWishes[tier]).filter(([of, wish]) => wish !== RECOMMENDED[of as keyof typeof RECOMMENDED]);
    if (other.length) settings.push(`Taps T${tier} ${other.map(([of, wish]) => (wish === true ? of : `${of} ${Math.round(+wish * 100)} %`)).join(' ')}`);
    const now = pace[`t${tier}`];
    if (now !== 1) settings.push(`Motion T${tier} ${Math.round(now * 100)} %`);
  }
  if (plainTaps) settings.push('Taps T1 to T4 old');
  const { seconds } = useFlight.getState(), usual = useFlight.getInitialState().seconds;
  if (seconds.in !== usual.in || seconds.there !== usual.there || seconds.out !== usual.out) settings.push(`Flight ${seconds.in} ${seconds.there} ${seconds.out}`);
  if (LASTS.arrival !== ARRIVE.seconds || LASTS.crossing !== CROSS.seconds) settings.push(`Moves ${LASTS.arrival} ${LASTS.crossing}`);
  const finger = window.matchMedia('(pointer: coarse)').matches ? 'finger' : 'mouse';
  return {
    snapshot: { mass, mps, mpc, aps, hand, consolidation, consolidationThreshold }, settings, waiting: narrator.due.map(({ of, level }) => (level > 1 ? `${of} ${level}` : of)),
    device: `Window ${window.innerWidth} x ${window.innerHeight}, ${+window.devicePixelRatio.toFixed(2)} px to a point, ${finger}${prefersReducedMotion() ? ', less movement' : ''}. ${navigator.userAgent}`,
  };
}

function keep(): void {
  if (record && game && !aside && !asking) write(KEPT, { format: FORMAT, record, game, present: present() });
}

const putAside = (kept: Kept | null): void => { if (kept?.record.bought.length) write(KEPT_BEFORE, kept); };
/** Before Restart: up to its last moment. */
export function endRecord(): void {
  safely(() => {
    keep();
    putAside(read(KEPT));
    record = null;
  });
}

/** Which universe is this, and how does it stand? The record goes on if it is the one it is of, also if another was tried
 *  in between. Otherwise it is put aside, for whoever started over before they had copied it, and another begins. */
function ask(): Promise<void> {
  // What is asked for is also saved. A hidden page that no dev tool drives would put its save over that of the one played.
  if (aside || (document.visibilityState === 'hidden' && !devHoldsClock())) return Promise.resolve();
  return (asking ??= answer());
}
async function answer(): Promise<void> {
  const now = (await presentSave()).game;
  [game, asking] = [now, null];
  if (record?.born === now.sessionStart && now.tickCount >= record.tick) weigh(record, now);
  else {
    const kept = read(KEPT), old = [record, kept?.record, read(KEPT_BEFORE)?.record].find((r) => r?.born === now.sessionStart);
    if (kept?.record.born !== now.sessionStart) putAside(kept);
    record = old ? goOn(old, now, BUILD) : begin(now, BUILD);
    last = { at: Date.now(), taps: storeApi.getState().tapsSent, auto: made.auto };
  }
  keep();
}

function onSnapshot(snapshot: EngineSnapshot): void {
  if (aside) return;
  if (!record) return void ask();
  const { appView, liveSpeed, paramPatch, jumping, tapsSent } = storeApi.getState(), { took, step } = useSharpness.getState();
  const now = Date.now(), before = record.tier, hidden = document.visibilityState === 'hidden';
  const same = follow(record, snapshot, {
    played: appView === 'game' && (!hidden || devHoldsClock()), hidden,
    realSec: (now - last.at) / 1000, speed: liveSpeed, autoClick: !!paramPatch.autoclickerOn, autoBuy: !!paramPatch.autoBuyOn,
    jumping: !!jumping, taps: tapsSent - last.taps, autoTaps: made.auto - last.auto, worth: paramPatch.baseMpc ?? DEFAULT_PARAMS.baseMpc, frameMs: took, step,
  });
  last = { at: now, taps: tapsSent, auto: made.auto };
  if (!same || record.leap || record.tier !== before) void ask();
}

/** The player has come to this tab. If another one has written, the record goes on from that. A tab that slept is told so
 *  too late, so it looks for itself. */
function takeUp(): void {
  aside = false;
  if (stored(KEPT) !== mine) record = null;
}

/** @returns what stops it again */
export function startRecording(): () => void {
  const stops = [storeApi.subscribe(({ snapshot, jumping }, old) => {
    safely(() => {
      // How it stood before a jump: this is asked before the jump is sent.
      if (jumping && !old.jumping) void ask();
      if (snapshot && snapshot !== old.snapshot) onSnapshot(snapshot);
    });
  })];
  const id = window.setInterval(() => { if (record) void ask(); }, EVERY);
  const listen = (to: Window | Document, type: string, then: (e: Event) => void) => {
    to.addEventListener(type, then);
    stops.push(() => to.removeEventListener(type, then));
  };
  const leave = () => { if (stored(KEPT) === mine) keep(); };
  listen(window, 'pagehide', leave);
  // Two tabs: as with the save, the one in front goes on, from what the other has written.
  listen(document, 'visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); else takeUp(); });
  listen(window, 'focus', takeUp);
  listen(window, 'storage', (e) => { if ((e as StorageEvent).key === KEPT && !document.hasFocus()) aside = true; });
  const { snapshot } = storeApi.getState();
  if (snapshot) safely(() => onSnapshot(snapshot));
  return () => { window.clearInterval(id); stops.forEach((stop) => stop()); };
}

// ── for the panel ───────────────────────────────────────────────────────────

/** Right now, or null before a universe is there. */
export const thisRun = (): string | null =>
  safely(() => (record && game && storeApi.getState().snapshot ? text({ format: FORMAT, record, game, present: present() }) : null));
/** The one that was played here before this one. */
export function runBefore(): string | null {
  const kept = read(KEPT_BEFORE);
  return kept && kept.record.born !== record?.born ? text(kept) : null;
}
/** Up to date for thisRun(), which has to answer at once: some browsers let a page copy only right inside the tap. */
export const lookUp = (): Promise<void> => (storeApi.getState().snapshot ? ask() : Promise.resolve());
