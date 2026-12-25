// galaxy/tap.ts — what a tap in T5 touches, and how that answers.
//
// STILL EMPTY: a tap is heard here and nothing answers yet. What it has to work with:
//   - `shared.uWave`: waves of light that run through the disc from where it was touched. The
//     streaks, the fountain, the outer gas and the halo's stars already light up as one passes
//     (waveAt in part.ts); the disc itself does not yet.
//   - `parts`: those with a `touch` say where they are and have a light of their own.
// The view goes to the center by itself after a single tap there (flight/index.tsx).

import type { PerspectiveCamera } from 'three';
import type { PullEvent } from '../../feedback/pullEvents';
import type { Part, PartFrame, Shared } from './part';

export interface Tap {
  /** @param eye the camera T5 is drawn with at that moment */
  touch(tap: PullEvent, eye: PerspectiveCamera, width: number, height: number): void;
  update(frame: PartFrame): void;
}

export function createTap(shared: Shared, parts: readonly Part[]): Tap {
  void shared;
  void parts;
  return { touch() {}, update() {} };
}
