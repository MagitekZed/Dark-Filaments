// store/narratorSlice.ts — what the narrator still has to say, and what it has said in quiet
// minutes. It belongs to the universe and is saved with it (persistence.ts). Who speaks when
// is ui/narrator.ts.

import type { StateCreator } from 'zustand';
import type { NarratorMemory } from '../engine';

export interface NarratorSlice {
  narrator: NarratorMemory;
  /** Without a memory: a new universe, or a save from before there was one. */
  setNarrator(memory?: NarratorMemory): void;
}

export const createNarratorSlice: StateCreator<NarratorSlice, [], [], NarratorSlice> = (set) => ({
  narrator: { due: [], quiet: [] },

  setNarrator(memory) {
    set({ narrator: { due: memory?.due ?? [], quiet: memory?.quiet ?? [] } });
  },
});
