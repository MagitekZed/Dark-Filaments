// trial/lens.ts — the camera of the trial. CameraSway (scene/cameraRig.tsx) moves it; here it is rolled on a wide window,
// and over the open list of a phone its lens moves the picture up into the free part, as the game does (stage/room.ts,
// which knows only the places of the tiers there are).

import { MathUtils, PerspectiveCamera, type Vector3 } from 'three';
import { LENS, type Room } from '../scene/stage/room';
import { smootherstep } from '../scene/transitions/nestedMove';
import type { Framing } from './scene';

const SECONDS = 0.7;
/** The buttons lie across the top, the label above the list. */
const UNDER_BUTTONS = 52, OVER_LIST = 20;
/** The web is laid out as far as an upright phone and a window of 16 to 9 see it. A wider one shows no more at its sides but less
 *  above and below, and one that is nearly square comes a little closer, or the mist would have an end there. */
const WIDEST = 16 / 9, CLOSER = 0.24;
const zoomFor = (aspect: number) => Math.max(1 + CLOSER * MathUtils.smoothstep(aspect, 0.5, 0.72) * (1 - MathUtils.smoothstep(aspect, 0.95, 1.2)), aspect / WIDEST);

/** As in cameraRig.tsx. */
const wideness = (aspect: number) => MathUtils.smoothstep(aspect, 0.5, 1.5);

/** Which way is up for the eye. */
export function upFor(roll: number, aspect: number, out: Vector3): Vector3 {
  const turned = roll * wideness(aspect) * MathUtils.DEG2RAD;
  return out.set(-Math.sin(turned), Math.cos(turned), 0);
}

export class Lens extends PerspectiveCamera {
  private room?: Room;
  private size = { width: 1, height: 1 };
  private open = 0;
  private bottom = 0;

  /** `bottom`: so many points of the window the list takes. */
  step(dt: number, width: number, height: number, bottom: number, down: Framing['down'], still: boolean): void {
    if (bottom) this.bottom = bottom;
    const by = still ? 1 : Math.min(dt, 0.05) / SECONDS;
    this.open = MathUtils.clamp(this.open + (bottom ? by : -by), 0, 1);
    this.zoom = zoomFor(width / Math.max(1, height));
    const [from, to] = down.map((share) => 0.5 + (share - 0.5) * this.zoom);
    const start = UNDER_BUTTONS, end = height - this.bottom - OVER_LIST, e = smootherstep(this.open), scale = Math.min(1, (end - start) / ((to - from) * height));
    this.size = { width, height };
    this.room = { scale: 1 + (scale - 1) * e, x: ((width * (1 - scale)) / 2) * e, y: ((start + end - scale * (from + to) * height) / 2) * e };
  }

  /** The compositor asks for this in every frame, after it has taken away any view of its own. */
  override updateProjectionMatrix(): void {
    // Not there yet while the camera is being made.
    if (this.room) {
      const { room: { scale, x, y }, size: { width, height } } = this;
      this.view = scale === 1 && !x && !y ? null : { enabled: true, fullWidth: width, fullHeight: height, offsetX: -x / scale, offsetY: -y / scale, width: width / scale, height: height / scale };
      LENS.value[0] = scale;
    }
    super.updateProjectionMatrix();
  }
}
