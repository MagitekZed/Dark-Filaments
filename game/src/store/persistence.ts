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
//            way of leaving loses more than a few taps.
//   Time     Not kept here. While the page lives, the worker counts every second once
//            by the wall clock, also after the browser froze it. While it does not,
//            the save's own date says how long the universe was alone (decideBoot).
//   Two tabs Only the tab being played writes. A tab that is hidden, or that sees
//            another one save while the player is not in it, steps aside. Back in
//            front it takes up again, from the other tab's save if there is one.
//   Versions A save written by a newer version of the game is left alone, and nothing is
//            written over it. Any other save that cannot be read is cleared at the start.
//
// The pure decision logic (decideBoot) is factored out so it is unit-testable in
// Node without a real localStorage; this file needs a browser.

import { DEFAULT_PARAMS } from '../engine';
import type { SavePayloadV5 } from '../engine';
import {
  readLocalSave,
  writeLocalSave,
  clearLocalSave,
} from '../engine/save';
import {
  startEngine,
  onSave,
  sendInit,
  sendRequestSave,
  sendSetTickHz,
} from '../workers/engineClient';
import { storeApi } from './index';
import {
  DEFAULT_CORE_HZ,
  DEFAULT_SNAPSHOT_HZ,
  BACKGROUND_SNAPSHOT_HZ,
} from '../workers/protocol';
// The PURE boot decision lives in bootDecision.ts (no DOM / worker / localStorage)
// so it is Node-testable in isolation; persistence.ts (this file) owns the impure
// lifecycle around it.
import { decideBoot, NEWER_SAVE, type BootDecision } from './bootDecision';

const AUTOSAVE_INTERVAL_MS = 10_000;

// ---------------------------------------------------------------------------
// Impure lifecycle — main thread; the only localStorage I/O in game/.
// ---------------------------------------------------------------------------

let booted = false;
/** This is the tab being played: the one that writes. */
let playing = true;
/** The date of the save this tab last wrote or started from. */
let ownSave: number | undefined;

// boot — the entry point. Idempotent (guards against StrictMode double-mount).
// Spawns the worker, starts it from the stored save (or a fresh universe) and binds
// the lifecycle. Returns the decision, which says what the player sees first.
export function boot(): BootDecision {
  if (booted) {
    return { mode: 'fresh', state: null, offlineSec: 0, reason: 'already-booted' };
  }
  booted = true;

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
  // A universe that has not been begun is not kept.
  if (storeApi.getState().appView === 'title') return;
  // Asked for before this tab stepped aside; the other tab has played on since.
  if (!playing && otherTabsSave()) return;
  if (writeLocalSave(payload)) ownSave = payload.savedAt;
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
    startFrom(other);
    storeApi.getState().setAppView('game');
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
function devHoldsClock(): boolean {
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
