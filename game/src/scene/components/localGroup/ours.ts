// localGroup/ours.ts — our galaxy in T6: the very one T5 shows, as the player left it there, with its
// hot halo and its bent light, only seen from far away. (What T4 built is in it, too.)
//
// T5 always looks at it from above. Here the eye may be below the disc as well, and then what lies on
// this side of the dust is drawn last.

import * as THREE from 'three';
import { GALAXY_VIEW_TILT } from '../../sceneParams';
import { HomeGalaxy, homeOfT5, type HomeFrame } from '../galaxy/home';
import { ORDER } from '../galaxy/part';

/** The order of what lies above the disc or below it, once the eye is below. By name for the disc's own
 *  things (createGalaxy.ts), by its order for the parts around it. */
const FROM_BELOW: Record<string, number> = {
  'bulge-and-bar-below': 5, 'bulge-and-bar-above': 2, 'old-stars-below': 5.1, 'old-stars-above': 2.1, 'arm-stars-below': 6, 'arm-stars-above': 3,
};
const PARTS_FROM_BELOW = new Map<number, number>([
  [ORDER.lobeBelow, ORDER.lobeAbove], [ORDER.lobeAbove, ORDER.lobeBelow], [ORDER.haloBelow, ORDER.haloAbove], [ORDER.haloAbove, ORDER.haloBelow],
  [ORDER.rotationBelow, ORDER.rotationAbove], [ORDER.rotationAbove, ORDER.rotationBelow], [ORDER.fountain, 0.55],
]);

export class Ours {
  private readonly home = new HomeGalaxy();
  readonly group = this.home.group;
  /** Turns with the disc: the frame of its taps. */
  readonly body = this.home.body;
  /** What the light of a tap in it is told by. */
  readonly tapped = this.home.parts.light.uniforms;
  readonly axis = new THREE.Vector3(0, 1, 0).applyEuler(new THREE.Euler(...GALAXY_VIEW_TILT));
  private readonly turns: Array<{ object: THREE.Object3D; above: number; below: number }> = [];

  constructor() {
    this.group.traverse((object) => {
      if ((object as THREE.Group).isGroup) return;
      const above = object.renderOrder;
      this.turns.push({ object, above, below: FROM_BELOW[object.name] ?? PARTS_FROM_BELOW.get(above) ?? above });
    });
  }

  /** As long as T5 is on stage as well, everything is as it is there this very moment: the turn of the
   *  disc, each star around its center, the light of the last tap. So the view goes from the one into
   *  the other without anything being seen to change. Afterwards it goes on by itself. */
  step(frame: Omit<HomeFrame, 'seconds' | 'outside'>): void {
    this.home.turn(frame.dt);
    this.home.update({ ...frame, seconds: frame.dt, outside: 1 }, homeOfT5.now);
  }

  /** How much there is of its small galaxies as T5 draws them. */
  showSatellites(k: number): void {
    this.home.parts.showSatellites(k);
  }

  face(above: boolean): void {
    for (const turn of this.turns) turn.object.renderOrder = above ? turn.above : turn.below;
  }
}
