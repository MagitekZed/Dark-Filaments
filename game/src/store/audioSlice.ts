// store/audioSlice.ts — how loud the music and the taps are, as chosen in Settings. Heard in
// sound/play.ts, kept on this device by store/persistence.ts (chooseVolume).

import type { StateCreator } from 'zustand';

/** From 0, off, to 1. */
export interface Volumes {
  musicVolume: number;
  tapVolume: number;
}
/** Until the player has chosen. */
export const VOLUMES: Volumes = { musicVolume: 0.6, tapVolume: 0.6 };

export type AudioSlice = Volumes;

export const createAudioSlice: StateCreator<AudioSlice, [], [], AudioSlice> = () => ({ ...VOLUMES });
