// store/audioSlice.ts — how loud the music and the taps are, as chosen in Settings, and which music it is. Heard in
// sound/play.ts, kept on this device by store/persistence.ts (chooseVolume, chooseMusicKind).

import type { StateCreator } from 'zustand';

/** From 0, off, to 1. */
export interface Volumes {
  musicVolume: number;
  tapVolume: number;
}
/** Until the player has chosen. */
export const VOLUMES: Volumes = { musicVolume: 0.6, tapVolume: 0.6 };

/** The ground, which composes itself (sound/ground), or the finished pieces, as it was until 2026-12-30. Only the dev panel
 *  changes it, to compare the two. */
export type MusicKind = 'ground' | 'pieces';

export type AudioSlice = Volumes & { musicKind: MusicKind };
/** Until anything has been chosen. */
export const SOUND: AudioSlice = { ...VOLUMES, musicKind: 'ground' };

export const createAudioSlice: StateCreator<AudioSlice, [], [], AudioSlice> = () => ({ ...SOUND });
