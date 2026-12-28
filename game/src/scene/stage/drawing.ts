// scene/stage/drawing.ts — the size the scenes are drawn at. On a slow phone that is less than
// the canvas has (sharpness.ts), so whoever counts in pixels asks here and not the canvas.
//
// The canvas itself never changes with it. The scenes are drawn into smaller buffers, and the last
// pass spreads them over it: a canvas that gets another size is empty for a moment, and bloom would
// reach farther.

import { create } from 'zustand';
import type { Kept } from './sharpness';

/** In pixels, and how many of them stand for one point of the window. `share`: of the full width. */
export const drawing = { width: 1, height: 1, ratio: 1, share: 1 };
/** Half its width and height for the shaders that have to know where in a pixel something lies. Whole pixels: what is
 *  over the graphics card cuts off. */
export const HALF = { value: [0.5, 0.5] };

/** For the dev panel, which can also set a step. */
interface SharpnessState {
  step: number;
  /** The last one there is on this screen. */
  last: number;
  /** What a frame took of late, in milliseconds. */
  took: number;
  forced: number | null;
}
export const useSharpness = create<SharpnessState>(() => ({ step: 0, last: 0, took: 0, forced: null }));

/** True while the next tier is built between the frames of this one. */
export const building = { now: false };

/** True from the start of a visit until its picture has come up out of the black, and again when a scene
 *  is put on stage without a tier-up, or that of a tier-up is still being built. The narrator waits for it. */
export const comingUp = { now: false };

const KEPT = 'dark-filaments:sharpness';

/** What was found out stays for as long as the tab does. It says something about the device, not
 *  about the universe, so it is not in the save. */
export function keepSharpness({ step, pace }: Kept): void {
  try {
    sessionStorage.setItem(KEPT, JSON.stringify({ step, pace }));
  } catch {
    // Without it, it is found out again.
  }
}
export function keptSharpness(): Kept | undefined {
  try {
    const { step, pace } = JSON.parse(sessionStorage.getItem(KEPT)!) as Kept;
    return step >= 0 && pace >= 0 ? { step: Math.floor(step), pace } : undefined;
  } catch {
    return undefined;
  }
}
