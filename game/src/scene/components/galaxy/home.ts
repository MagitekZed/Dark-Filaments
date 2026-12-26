// galaxy/home.ts — our galaxy as the player has made it: the disc (createGalaxy.ts), the parts
// around it (parts.ts), how much there is of each, and how far everything has turned. T5 shows it
// from close by (components/Galaxy.tsx), T6 from far away, among the others (localGroup/ours.ts).
//
// Bar Structure draws the round bulge out into a bar; the nuclear ring lights once the bar is
// there to feed it. The Active Nucleus of T4 goes on shining until Sagittarius A* is bought. Then
// it goes quiet, and what is left is stars circling nothing.

import * as THREE from 'three';
import { GALAXY_SPIN_RATE, GALAXY_VIEW_TILT } from '../../sceneParams';
import { BODY_NAME } from '../../stage/nested';
import { smootherstep } from '../../transitions/nestedMove';
import { ARM_IN_GALAXY } from '../arm/armMath';
import { createGalaxy, type GalaxyLook } from './createGalaxy';
import { createParts } from './parts';
import { T5Shown } from './t5Look';

// Turned so that T4's camera, riding on arm 0, comes out on the side of the disc
// T5 is seen from. The disc looks the same from any other angle.
const START_SPIN = Math.PI - ARM_IN_GALAXY.angle - 0.2;

// Seconds for each to arrive once bought.
const ARRIVE = { bar: 9, ring: 4, sgrA: 9, sgrAFlownTo: 1.6 };
const RING_AT = 0.9;
// How far into that of Sagittarius A* the center is quiet, and from where on the stars show.
const QUIET_AT = 0.7, STARS_FROM = 0.4;

export interface HomeFrame {
  levels: Record<string, number>;
  /** Seconds since the last frame, and the same if time goes slower near the center. */
  seconds: number;
  dt: number;
  sceneClock: number;
  still: boolean;
  bufferHeight: number;
  pixelRatio: number;
  outside: number;
  /** The view goes to the center: what it goes to is there, owned or not. */
  flying?: boolean;
  /** Sagittarius A* comes as if just bought, though a save brought it along. */
  sgrAAgain?: boolean;
}

export class HomeGalaxy {
  readonly group = new THREE.Group();
  readonly parts = createParts();
  readonly disc = createGalaxy(this.parts.light);
  /** Turns with the disc. */
  readonly body = new THREE.Group();
  private readonly shown = new T5Shown();
  private here: { bar: number; ring: number; sgrA: number } | null = null;

  constructor() {
    const { group, parts, body } = this, axis = new THREE.Group();
    body.name = BODY_NAME;
    body.rotation.y = START_SPIN;
    body.add(this.disc.group, ...parts.those('disc'));
    // Tilted, so we view it three-quarters from above.
    axis.rotation.set(...GALAXY_VIEW_TILT);
    axis.add(...parts.those('axis'), body);
    group.add(...parts.those('sky'), axis);
  }

  turn(dt: number): void {
    this.body.rotation.y += dt * GALAXY_SPIN_RATE;
  }

  /** @param like if given, all of it is just as with that other one */
  update(frame: HomeFrame, like?: HomeGalaxy | null): void {
    const { levels, dt, sceneClock, flying, bufferHeight } = frame, { parts, shown } = this;
    shown.step(levels, dt);
    const bar = levels['Bar Structure'] ? 1 : 0, sgrA = levels['Sagittarius A*'] || flying ? 1 : 0;
    // Restored from a save, they are simply there.
    const here = (this.here ??= { bar, ring: bar, sgrA: frame.sgrAAgain ? 0 : sgrA });
    here.bar = Math.min(bar, here.bar + dt / ARRIVE.bar);
    here.ring = Math.min(bar, here.ring + (here.bar >= RING_AT ? dt / ARRIVE.ring : 0));
    // Flown to without being owned (the dev panel can), it goes again.
    here.sgrA = sgrA ? Math.min(1, here.sgrA + dt / (flying ? ARRIVE.sgrAFlownTo : ARRIVE.sgrA)) : Math.max(0, here.sgrA - dt / ARRIVE.sgrA);
    if (like) {
      Object.assign(here, like.here);
      shown.follow(like.shown);
      this.body.rotation.y = like.body.rotation.y;
    }
    const disc: GalaxyLook = {
      globular: levels['Globular Cluster'] ? 1 : 0,
      sgrB2: levels['Sagittarius B2'] ? 1 : 0,
      // It begins at once, or one would not see what the purchase did.
      bar: 1 - (1 - here.bar) ** 2, ring: smootherstep(here.ring), sgrA: smootherstep((here.sgrA - STARS_FROM) / (1 - STARS_FROM)),
      nucleus: levels['Active Nucleus'] ? 1 - smootherstep(here.sgrA / QUIET_AT) : 0,
    };
    parts.update({ ...frame, look: shown.look, disc, turn: this.body.rotation.y });
    if (like) {
      parts.follow(like.parts);
      this.disc.circled.value = like.disc.circled.value - dt;
    }
    this.disc.update({ dt, sceneClock, look: disc, bufferHeight });
  }

  dispose(): void {
    this.disc.dispose();
    this.parts.dispose();
  }
}

/** The one T5 shows, for as long as T5 is on stage. Then ours in T6 is just like it, so that the
 *  view can go from the one scene over into the other without anything being seen to change. */
export const homeOfT5: { now: HomeGalaxy | null } = { now: null };
