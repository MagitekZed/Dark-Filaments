// scene/transitions/nestings.ts — where each tier sits inside the next.

import type { Nesting } from './nestedMove';
import { ARM_HOME, ARM_IN_GALAXY } from '../components/arm/armMath';
import { NEIGHBOURHOOD_CENTER, STAR_SWELL, SUN_IN_NEIGHBOURHOOD } from '../sceneParams';

const NESTINGS: Record<string, Nesting> = {
  // The solar system among the neighbouring stars.
  '1->2': {
    focusOut: [0, 0, 0], home: SUN_IN_NEIGHBOURHOOD.position, scale: SUN_IN_NEIGHBOURHOOD.scale,
    sameThing: true, starSwell: STAR_SWELL, release: [0.45, 0.8], seconds: 9,
  },
  // The stellar neighbourhood among the old stars of the dwarf. Off to one side on
  // purpose: we are among its stars, not the middle of it. At this size the
  // dwarf's stars are spread through what was the neighbourhood's night sky.
  '2->3': { focusOut: NEIGHBOURHOOD_CENTER, home: [5.6, -4, -2.1], scale: 0.14, seconds: 9 },
  // The dwarf, just above the arm.
  '3->4': { focusOut: [0, 0, 0], home: ARM_HOME, scale: 0.13, seconds: 9 },
  // The arm is one of the galaxy's two: T5 draws them from the same spiral, so it
  // comes to rest on itself and turns with the disc. Its light goes slowly, since
  // the arm underneath is the same arm, but is gone while the camera still moves.
  '4->5': { focusOut: [0, 0, 0], home: [0, 0, 0], scale: ARM_IN_GALAXY.scale, onBody: ARM_IN_GALAXY.angle, release: [0.25, 0.66], seconds: 9 },
};

const DEFAULT_NESTING: Nesting = { focusOut: [0, 0, 0], home: [0, 0, 0], scale: 0.1, seconds: 8 };

export function nestingFor(fromTier: number, toTier: number): Nesting {
  return NESTINGS[`${fromTier}->${toTier}`] ?? DEFAULT_NESTING;
}
