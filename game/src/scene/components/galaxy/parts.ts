// galaxy/parts.ts — all parts of T5 that are bought, built and driven together. Each is in a
// file of its own; what they have in common is in part.ts.

import type { PerspectiveCamera } from 'three';
import type { PullEvent } from '../../feedback/pullEvents';
import { onward, pace } from '../flow';
import { createCoronalHalo } from './coronalHalo';
import { createDarkMatterHalo } from './darkMatterHalo';
import { createFermiBubbles } from './fermiBubbles';
import { createFountain } from './fountain';
import { createOuterGas } from './outerGas';
import { sharedUniforms, type Part } from './part';
import { createRotation } from './rotation';
import { createSatellites } from './satellites';
import { createStellarHalo } from './stellarHalo';
import { createTap, type Tap, type TapFrame } from './tap';

export interface PartsFrame extends TapFrame {
  bufferHeight: number;
  pixelRatio: number;
  /** 1 at T5's own place, 0 near the center (flight/flightState.ts). */
  outside: number;
}

export function createParts() {
  const shared = sharedUniforms(), uSatellites = { value: 1 };
  let satellites = 1;
  const all: readonly Part[] = [
    ...[createRotation, createFountain, createOuterGas, createStellarHalo, createFermiBubbles, createCoronalHalo].map((create) => create(shared)),
    createSatellites({ ...shared, uOutside: uSatellites }), createDarkMatterHalo(shared),
  ];
  const tap = createTap(shared, all);
  return {
    /** What to hang where. */
    those: (goesWith: Part['goesWith']) => [...all.filter((p) => p.goesWith === goesWith).map((p) => p.object), ...(goesWith === 'disc' ? [tap.mesh] : [])],
    /** What the disc itself answers taps with (createGalaxy.ts). */
    light: tap.light,
    touch: (e: PullEvent, eye: PerspectiveCamera, width: number, height: number) => tap.touch(e, eye, width, height),
    update(frame: PartsFrame): void {
      shared.uHalfH.value = frame.bufferHeight / 2;
      shared.uDensity.value = frame.pixelRatio;
      shared.uOutside.value = frame.outside;
      uSatellites.value = frame.outside * satellites;
      shared.uTurn.value = frame.turn;
      if (!frame.still) shared.uFlow.value = onward(shared.uFlow.value, frame.dt * pace.t5);
      tap.update(frame);
      for (const part of all) part.update(frame);
    },
    all, tap, flow: shared.uFlow,
    /** How much there is of the small galaxies as T5 draws them. In T6 they have other places. */
    showSatellites(k: number): void {
      satellites = k;
      uSatellites.value = shared.uOutside.value * k;
    },
    /** Everything is where it is with those others, and as bright, this very moment. */
    follow(others: GalaxyParts): void {
      all.forEach(({ round }, i) => {
        if (round) round.value = others.all[i].round!.value;
      });
      shared.uFlow.value = others.flow.value;
      tap.follow(others.tap);
    },
    dispose() {
      for (const p of [...all, tap]) p.dispose();
    },
  };
}
export interface GalaxyParts {
  all: readonly Part[];
  tap: Tap;
  /** How far all is round that goes at the one pace. */
  flow: { value: number };
}
