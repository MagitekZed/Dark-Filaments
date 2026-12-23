// store/engineSlice.ts — snapshot hydration + optimistic click reflection (§4.5).
//
// engineClient calls applySnapshot on every SNAPSHOT message. For zero-latency tap
// feel the slice also counts the taps it has sent; the snapshot says how many of
// those its mass already includes, and selectMass adds the rest. So a tap shows at
// once, no snapshot takes it back, and spending shows as soon as the worker has
// spent (§12.2). BUY is never guessed at here: it waits for the snapshot.
//
// This slice imports only TYPES from the engine barrel (EngineSnapshot) —
// type-only, so engine purity holds. It never imports engine runtime.

import type { StateCreator } from 'zustand';
import type { EngineSnapshot } from '../engine';

export interface EngineSlice {
  snapshot: EngineSnapshot | null;
  // Latest seq we have hydrated. Stale snapshots (lower seq) are dropped so an
  // out-of-order message never rolls the display back.
  lastSeq: number;
  /** Taps sent to the worker since the page opened. */
  tapsSent: number;
  // Discrete events surfaced for UI/scene (set by engineClient routing).
  lastTransition: { fromTier: number; toTier: number } | null;
  lastRejection: { upgrade: string; reason: string } | null;

  applySnapshot(s: EngineSnapshot): void;
  reflectClick(count: number): void;
  setTransition(t: { fromTier: number; toTier: number }): void;
  setRejection(r: { upgrade: string; reason: string }): void;
  clearRejection(): void;
}

export const createEngineSlice: StateCreator<EngineSlice, [], [], EngineSlice> = (set, get) => ({
  snapshot: null,
  lastSeq: -1,
  tapsSent: 0,
  lastTransition: null,
  lastRejection: null,

  applySnapshot(s) {
    // Drop stale snapshots (seq monotonic). A snapshot that predates one we
    // already applied is discarded.
    if (s.seq <= get().lastSeq) return;
    set({ snapshot: s, lastSeq: s.seq });
  },

  reflectClick(count) {
    set({ tapsSent: get().tapsSent + count });
  },

  setTransition(t) {
    set({ lastTransition: t });
  },

  setRejection(r) {
    set({ lastRejection: r });
  },

  clearRejection() {
    set({ lastRejection: null });
  },
});
