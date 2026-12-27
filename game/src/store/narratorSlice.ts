// store/narratorSlice.ts — what the narrator still has to say, and what it has said in quiet
// minutes. It belongs to the universe and is saved with it (persistence.ts). Who speaks when
// is ui/narrator.ts.

import type { StateCreator } from 'zustand';
import type { NarratorMemory } from '../engine';

export interface NarratorSlice {
  narrator: NarratorMemory;
  /** What the line on the screen speaks of, or '' if there is none or no card waits for it. Not saved. */
  speaking: string;
  /** Without a memory: a new universe, or a save from before there was one. What is not as
   *  this version writes it is left out. */
  setNarrator(memory?: NarratorMemory): void;
}

const listed = <T>(all: readonly T[] | undefined, fits: (one: T) => boolean): T[] => (Array.isArray(all) ? all.filter(fits) : []);

export const createNarratorSlice: StateCreator<NarratorSlice, [], [], NarratorSlice> = (set) => ({
  narrator: { due: [], quiet: [] },
  speaking: '',

  setNarrator(memory) {
    const due = listed(memory?.due, (line) => typeof line?.of === 'string' && [line.level, line.begun ?? 0, line.tries ?? 0].every((n) => typeof n === 'number'));
    set({ narrator: { due, quiet: listed(memory?.quiet, (number) => /^\d+\.\d+$/.test(number)) } });
  },
});
