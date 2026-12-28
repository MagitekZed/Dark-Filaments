// localGroup/shared.ts — the uniforms that more than one thing in T6 is told by.

import { HALF } from '../../stage/drawing';
import { noiseTexture } from '../arm/armTextures';
import { val } from './paint';
import { betweenUniforms, smallUniforms } from './tapLight';
import { veilUniforms } from './veil';

export const sharedUniforms = () => ({
  uNoise: val(noiseTexture()),
  /** 1 with less movement set: what is new comes up where it is, and nothing grows or spreads. */
  uStill: val(0),
  /** How far everything that flows is round (flow.ts), 0 to 1. */
  uRound: val(0),
  uHalf: HALF,
  ...veilUniforms(), ...betweenUniforms(), ...smallUniforms(),
});
export type Shared = ReturnType<typeof sharedUniforms>;
