// galaxy/parts.ts — all parts of T5 that are bought, built and driven together. Each is in a
// file of its own; what they have in common is in part.ts.

import type { PerspectiveCamera } from 'three';
import type { PullEvent } from '../../feedback/pullEvents';
import { createCoronalHalo } from './coronalHalo';
import { createDarkMatterHalo } from './darkMatterHalo';
import { createFermiBubbles } from './fermiBubbles';
import { createFountain } from './fountain';
import { createOuterGas } from './outerGas';
import { sharedUniforms, type Part } from './part';
import { createRotation } from './rotation';
import { createSatellites } from './satellites';
import { createStellarHalo } from './stellarHalo';
import { createTap, type TapFrame } from './tap';

export interface PartsFrame extends TapFrame {
  bufferHeight: number;
  pixelRatio: number;
  /** 1 at T5's own place, 0 near the center (flight/flightState.ts). */
  outside: number;
}

export function createParts() {
  const shared = sharedUniforms();
  const all: readonly Part[] = [createRotation, createFountain, createOuterGas, createStellarHalo, createFermiBubbles, createCoronalHalo, createSatellites, createDarkMatterHalo].map((create) => create(shared));
  const tap = createTap(shared, all);
  return {
    /** What to hang where. */
    those: (goesWith: Part['goesWith']) => all.filter((p) => p.goesWith === goesWith).map((p) => p.object),
    /** What the disc itself answers taps with (createGalaxy.ts). */
    light: tap.light,
    touch: (e: PullEvent, eye: PerspectiveCamera, width: number, height: number) => tap.touch(e, eye, width, height),
    update(frame: PartsFrame): void {
      shared.uHalfH.value = frame.bufferHeight / 2;
      shared.uDensity.value = frame.pixelRatio;
      shared.uOutside.value = frame.outside;
      shared.uTurn.value = frame.turn;
      tap.update(frame);
      for (const part of all) part.update(frame);
    },
    dispose: () => all.forEach((p) => p.dispose()),
  };
}
