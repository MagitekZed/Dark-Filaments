// store/persistence.ts — the persistence lifecycle (scaffold plan §7 G3 / §4.6 / §12.5).
//
// MAIN-THREAD ONLY. This is the SINGLE module in game/ that touches
// localStorage (§12.5 ownership rule). The Worker never reads or writes
// localStorage — it only PRODUCES a SavePayloadV5 (SAVE) and CONSUMES one
// (INIT.state). persistence.ts is the bridge.
//
// How saving works:
//
//   When     The worker sends a save after every purchase and tier-up. This file asks
//            for one every 10 s, when the page is hidden, and when it closes. So no
//            way of leaving loses more than a few taps. And as soon as the first flight
//            in T5 or a move of T6 counts as a try (scene/moves/owed.ts).
//   Time     Not kept here. While the page lives, the worker counts every second once
//            by the wall clock, also after the browser froze it. While it does not,
//            the save's own date says how long the universe was alone (decideBoot).
//   Two tabs Only the tab being played writes. A tab that is hidden, or that sees
//            another one save while the player is not in it, steps aside. Back in
//            front it takes up again, from the other tab's save if there is one.
//   Versions A save written by a newer version of the game is left alone, and nothing is
//            written over it. Any other save that cannot be read is cleared at the start.
//   Another  A save code, or starting over, puts another universe in the place of this one
//   universe (replaceUniverse). This one is put aside under a key of its own, for one step
//            back, and the page opens again on the other, as on any visit.
//   Clearing The browser is asked to keep all this, once something in it is owned.
//
// The pure decision logic (decideBoot) is factored out so it is unit-testable in
// Node without a real localStorage; this file needs a browser. The save as a text to
// copy is saveCode.ts.

import { DEFAULT_PARAMS } from '../engine';
import type { SavePayloadV5 } from '../engine';
import {
  readLocalSave,
  writeLocalSave,
  clearLocalSave,
  serializeState,
} from '../engine/save';
import { freshEngineState } from '../workers/engineCore';
import {
  startEngine,
  onSave,
  sendInit,
  sendRequestSave,
  sendSetTickHz,
} from '../workers/engineClient';
import { useFlight } from '../scene/flight/flightState';
import { useMove } from '../scene/moves/moveState';
import { storeApi } from './index';
import {
  DEFAULT_CORE_HZ,
  DEFAULT_SNAPSHOT_HZ,
  BACKGROUND_SNAPSHOT_HZ,
} from '../workers/protocol';
// The PURE boot decision lives in bootDecision.ts (no DOM / worker / localStorage)
// so it is Node-testable in isolation; persistence.ts (this file) owns the impure
// lifecycle around it.
import { decideBoot, firstView, untouched, NEWER_SAVE, type BootDecision } from './bootDecision';
import { SOUND, type AudioSlice, type MusicKind, type Volumes } from './audioSlice';
import type { LessMovement } from './uiSlice';

const AUTOSAVE_INTERVAL_MS = 10_000;
/** The universe put aside, and what was chosen for less movement and for the sound. */
const ASIDE_KEY = 'dark-filaments:save:aside';
const LESS_MOVEMENT_KEY = 'dark-filaments:less-movement';
const SOUND_KEY = 'dark-filaments:sound';

// ---------------------------------------------------------------------------
// Impure lifecycle — main thread; the only localStorage I/O in game/.
// ---------------------------------------------------------------------------

let booted = false;
/** This is the tab being played: the one that writes. */
let playing = true;
/** The date of the save this tab last wrote or started from. */
let ownSave: number | undefined;
/** The browser did not take the last save: its storage is full, or closed to the game. */
let refused = false;
/** Another universe has taken this one's place: it is not written any more. */
let replaced = false;
/** Who waits for the present universe (presentSave). */
const waiting: Array<(save: SavePayloadV5) => void> = [];

// boot — the entry point. Idempotent (guards against StrictMode double-mount).
// Spawns the worker, starts it from the stored save (or a fresh universe) and binds
// the lifecycle. Returns the decision, which says what the player sees first.
export function boot(): BootDecision {
  if (booted) {
    return { mode: 'fresh', state: null, offlineSec: 0, reason: 'already-booted' };
  }
  booted = true;

  storeApi.setState({ lessMovement: readLessMovement(), ...readSound() });
  startEngine();
  onSave(handleSave);

  const decision = startFrom(readLocalSave());
  // Treated as another tab's: this one has no say over it.
  if (decision.reason === NEWER_SAVE) playing = false;
  // Cleared, or it would pass for another tab's too.
  else if (decision.mode === 'fresh') clearLocalSave();

  bindLifecycle();
  return decision;
}

/** The tier boot() will start in. */
export function tierOfSave(): number {
  const stored = readLocalSave();
  return decideBoot(stored && JSON.stringify(stored)).state?.currentTier ?? 1;
}

// startFrom — the universe goes on from this save, with the time it was alone.
function startFrom(stored: SavePayloadV5 | null): BootDecision {
  const decision = decideBoot(stored && JSON.stringify(stored));
  ownSave = decision.mode === 'restore' ? stored?.savedAt : undefined;
  storeApi.getState().setNarrator(decision.mode === 'restore' ? stored?.narrator : undefined);
  sendInit({
    type: 'INIT',
    state: decision.state,
    params: { ...DEFAULT_PARAMS, ...storeApi.getState().paramPatch },
    offlineSec: decision.offlineSec,
  });
  return decision;
}

// otherTabsSave — what is stored, if this tab neither wrote it nor started from it.
function otherTabsSave(): SavePayloadV5 | null {
  const stored = readLocalSave();
  return stored && stored.savedAt !== ownSave ? stored : null;
}

// handleSave — the ONLY place a SavePayloadV5 reaches localStorage. The worker built
// the payload from the authoritative state; what the narrator remembers is added here.
function handleSave(fromWorker: SavePayloadV5): void {
  const payload = { ...fromWorker, narrator: storeApi.getState().narrator };
  for (const give of waiting.splice(0)) give(payload);
  if (replaced) return;
  // A universe that has not been begun is not kept.
  if (storeApi.getState().appView === 'title') return;
  // Asked for before this tab stepped aside; the other tab has played on since.
  if (!playing && otherTabsSave()) return;
  refused = !writeLocalSave(payload);
  if (refused) return;
  ownSave = payload.savedAt;
  if (Object.values(payload.game.levels).some((level) => level > 0)) askToKeep();
}

// Once a visit. Most browsers answer by themselves. Firefox would put a question to the
// player, and does not clear saved games as readily, so it is not asked.
let askedToKeep = false;
function askToKeep(): void {
  if (askedToKeep || /Firefox\//.test(navigator.userAgent)) return;
  askedToKeep = true;
  navigator.storage?.persist?.().catch(() => undefined);
}

function requestSave(): void {
  if (playing) sendRequestSave();
}

// The player has come to this tab.
function takeUp(): void {
  if (playing) return;
  const other = otherTabsSave();
  playing = !other || decideBoot(JSON.stringify(other)).mode === 'restore';
  if (other && playing) {
    const appView = firstView(startFrom(other));
    // What is open in Settings speaks of the universe that was here.
    storeApi.setState({ appView, activeModal: null, ...(appView === 'title' && { menuOpen: false }) });
    // A save asked for earlier may still arrive and be written; this one follows it.
    sendRequestSave();
  }
  setSnapshotHz(DEFAULT_SNAPSHOT_HZ);
}

function setSnapshotHz(hz: number): void {
  sendSetTickHz(DEFAULT_CORE_HZ * storeApi.getState().liveSpeed, hz);
}

function bindLifecycle(): void {
  setInterval(requestSave, AUTOSAVE_INTERVAL_MS);
  window.addEventListener('beforeunload', requestSave);
  const onceTried = (now: { tried: boolean }, before: { tried: boolean }) => { if (now.tried && !before.tried) requestSave(); };
  useMove.subscribe(onceTried);
  useFlight.subscribe(onceTried);

  // Opened in the background: another tab may be the one being played.
  if (document.visibilityState === 'hidden') playing = false;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      takeUp();
      return;
    }
    requestSave();
    if (devHoldsClock()) return;
    playing = false;
    setSnapshotHz(BACKGROUND_SNAPSHOT_HZ);
  });

  // Two windows side by side are both visible: the one with the focus is played.
  window.addEventListener('focus', takeUp);
  window.addEventListener('storage', () => {
    if (!document.hasFocus()) playing = false;
  });
}

// A dev tool is running the clock (auto-click, auto-buy, live speed, pause). The
// universe is then left as it is while the tab is hidden, saves included, and nothing
// is reset on return. Always false in the shipped game, where nothing sets these.
export function devHoldsClock(): boolean {
  const s = storeApi.getState();
  return s.liveSpeed !== 1 || !!s.paramPatch.autoclickerOn || !!s.paramPatch.autoBuyOn || !!s.snapshot?.paused;
}

// resetUniverse — DEV-only fresh-start. Clears the save and re-INITs the live
// worker with a fresh T1 universe, the same INIT path boot uses — so the reset goes
// through the real engine, no rule-breaking shortcut. The worker's INIT swaps
// rt.state for a fresh one, restarts timers, and posts an immediate snapshot, so the
// store/scene reflect T1 at once. Dev settings go back to their defaults with it.
export function resetUniverse(): void {
  clearLocalSave();
  storeApi.getState().setNarrator();
  sendInit({ type: 'INIT', state: null, params: DEFAULT_PARAMS, offlineSec: 0 });
}

/** The universe as it is now, in play or not. */
export function presentSave(): Promise<SavePayloadV5> {
  return new Promise((give) => {
    waiting.push(give);
    sendRequestSave();
  });
}

/** Saves, and says whether the page could open again now without a loss: all of this universe is in the browser, or
 *  nothing has happened in it yet. */
export async function isKept(): Promise<boolean> {
  const { savedAt, game } = await presentSave();
  return untouched(game) || (!refused && savedAt === ownSave);
}

/** Whether this universe goes on only until the page closes. As of the last save asked for. */
export const saveRefused = (): boolean => refused;

/** The universe that was put aside last, if this game can read it. */
export function universeAside(): SavePayloadV5 | null {
  const aside = readLocalSave(ASIDE_KEY);
  return aside && decideBoot(JSON.stringify(aside)).state ? aside : null;
}

export const newUniverse = (): SavePayloadV5 => serializeState(freshEngineState());

// replaceUniverse — `next` takes the place of the universe last saved here, which is put
// aside. A universe nobody has touched is not worth that: then what was aside stays there,
// unless it is what comes back. The dev panel can say that this one is not worth it
// either (`putAside`). After 'done' the page has to be opened again.
//   'newer'   a newer version's save is here, and is not touched
//   'blocked' this browser keeps nothing
export function replaceUniverse(next: SavePayloadV5, putAside = true): 'done' | 'newer' | 'blocked' {
  if (replaced) return 'done'; // once: what is here now is already the other one
  const present = readLocalSave();
  const { state, reason } = decideBoot(present && JSON.stringify(present));
  if (reason === NEWER_SAVE) return 'newer';
  if (!writeLocalSave(next)) return 'blocked';
  if (putAside && present && state && !untouched(state)) {
    if (!writeLocalSave(present, ASIDE_KEY)) {
      writeLocalSave(present);
      return 'blocked';
    }
  } else if (universeAside()?.savedAt === next.savedAt) {
    clearLocalSave(ASIDE_KEY);
  }
  replaced = true;
  return 'done';
}

// Belongs to the device, so it is in no save.
function readLessMovement(): LessMovement {
  try {
    const chosen = localStorage.getItem(LESS_MOVEMENT_KEY);
    return chosen === 'on' || chosen === 'off' ? chosen : 'device';
  } catch {
    return 'device';
  }
}

export function chooseLessMovement(lessMovement: LessMovement): void {
  storeApi.setState({ lessMovement });
  try {
    localStorage.setItem(LESS_MOVEMENT_KEY, lessMovement);
  } catch {
    // Not kept, but it holds for this visit.
  }
}

// The volumes belong to the device as well, and so does the kind of music.
function readSound(): AudioSlice {
  const sound = { ...SOUND };
  try {
    const chosen = JSON.parse(localStorage.getItem(SOUND_KEY) ?? '{}') as Partial<Record<keyof AudioSlice, unknown>> | null;
    for (const key of ['musicVolume', 'tapVolume'] as const) {
      const volume = chosen?.[key];
      if (typeof volume === 'number' && volume >= 0 && volume <= 1) sound[key] = volume;
    }
    if (chosen?.musicKind === 'pieces') sound.musicKind = 'pieces';
  } catch {
    // As at first.
  }
  return sound;
}

function chooseSound(choice: Partial<AudioSlice>): void {
  storeApi.setState(choice);
  const { musicVolume, tapVolume, musicKind } = storeApi.getState();
  try {
    localStorage.setItem(SOUND_KEY, JSON.stringify({ musicVolume, tapVolume, musicKind }));
  } catch {
    // Not kept, but it holds for this visit.
  }
}
export const chooseVolume = (which: keyof Volumes, volume: number): void => chooseSound({ [which]: volume });
export const chooseMusicKind = (musicKind: MusicKind): void => chooseSound({ musicKind });
