// scene/stage/room.ts — while the upgrade menu is open, the picture moves into the part of
// the window the menu leaves free, and a little back if it has to. So it does during a
// tier-up, if the menu is opened then: the narrator's lines count on it (whereabouts.ts).
//
// Only the lens is told (setViewOffset), never the place the camera stands, so nothing in
// the scene turns or shifts against anything else. Taps are read through the same lens and
// land where the finger is, on the way as well.

import { ShaderLib, type IUniform, type PerspectiveCamera, type Vector3 } from 'three';
import { storeApi } from '../../store';
import type { MenuCover } from '../../store/uiSlice';
import { smootherstep } from '../transitions/nestedMove';
import { prefersReducedMotion } from './reducedMotion';

/** What has to stay in view, as shares of the window: across it beside a menu at the right,
 *  up and down above one at the bottom. It holds wherever the camera is as it circles or
 *  sways, and in every window shape. */
interface Subject {
  across: readonly [number, number];
  down: readonly [number, number];
  /** The picture keeps its upper left corner, beyond which lies what must not be seen,
   *  and gets no smaller than this, or the center comes under the readouts. */
  cornered?: number;
}

const SUBJECT: Record<number, Subject> = {
  // The planets' paths, and above them some sky for the narrator's lines.
  1: { across: [0, 1], down: [0.28, 0.74] },
  2: { across: [0, 1], down: [0.14, 0.9] },
  3: { across: [0, 1], down: [0.14, 0.94] },
  4: { across: [0, 0.82], down: [0, 0.9], cornered: 0.8 },
  5: { across: [0.2, 0.8], down: [0.38, 0.74] },
};
const ANY: Subject = { across: [0.1, 0.9], down: [0.25, 0.75] };

const SECONDS = 0.7;
/** The readouts lie across the top of a narrow window, the Upgrades label above the menu:
 *  so far the picture may come under them. */
const UNDER_READOUTS_PX = 84, OVER_MENU_PX = 20;

// three gives a star point its size by distance alone, whatever the lens. In a smaller
// picture the stars would stay as large, and their light run together. So every point
// material is told the scale of the picture. (An array, because three copies it by reference.)
export const LENS = (ShaderLib.points.uniforms.uLens ??= { value: new Float32Array([1]) }) as IUniform<Float32Array>;
if (!ShaderLib.points.vertexShader.includes('uLens')) {
  ShaderLib.points.vertexShader = ShaderLib.points.vertexShader
    .replace('uniform float scale;', 'uniform float scale;\nuniform float uLens[ 1 ];')
    .replace('gl_PointSize *= ( scale', 'gl_PointSize *= uLens[ 0 ] * ( scale');
}

/** A point p of the full picture is drawn at `scale` * p + (x, y), in pixels. */
export interface Room {
  scale: number;
  x: number;
  y: number;
}

/** The subject fits into the free part and stands in its middle. The way the menu takes
 *  nothing, the picture stays centered where it was. */
export function roomFor(tier: number, width: number, height: number, { right, bottom }: MenuCover, out: Room = { scale: 1, x: 0, y: 0 }): Room {
  const { across, down, cornered } = SUBJECT[tier] ?? ANY;
  const from = right ? across[0] * width : down[0] * height, to = right ? across[1] * width : down[1] * height;
  const start = right ? 0 : UNDER_READOUTS_PX, end = right ? width - right : height - bottom - OVER_MENU_PX;
  const scale = (out.scale = Math.min(1, Math.max(cornered ?? 0, (end - start) / (to - from))));
  const middle = (start + end - scale * (from + to)) / 2;
  out.x = cornered ? 0 : right ? middle : (width * (1 - scale)) / 2;
  out.y = cornered ? 0 : right ? (height * (1 - scale)) / 2 : middle;
  return out;
}

/** The lens of the live camera, from one frame to the next. */
export class RoomForMenu {
  private open = 0;
  private readonly room: Room = { scale: 1, x: 0, y: 0 };
  private readonly next: Room = { scale: 1, x: 0, y: 0 };

  /** During a tier-up the room goes over from this tier's to that of the `next`: `share` of
   *  the way, 0 to 1. */
  step(dt: number, tier: number, width: number, height: number, next = tier, share = 0): void {
    const cover = storeApi.getState().menuCover, wanted = cover.right + cover.bottom > 0;
    if (wanted) {
      const room = roomFor(tier, width, height, cover, this.room), to = roomFor(next, width, height, cover, this.next);
      room.scale += (to.scale - room.scale) * share;
      room.x += (to.x - room.x) * share;
      room.y += (to.y - room.y) * share;
    }
    const step = prefersReducedMotion() ? 1 : Math.min(dt, 0.05) / SECONDS;
    this.open = Math.min(1, Math.max(0, this.open + (wanted ? step : -step)));
  }

  apply(camera: PerspectiveCamera, width: number, height: number): void {
    LENS.value[0] = 1;
    if (this.open === 0) {
      camera.view = null;
      return;
    }
    const e = smootherstep(this.open), scale = 1 + (this.room.scale - 1) * e;
    LENS.value[0] = scale;
    camera.setViewOffset(width, height, (-this.room.x * e) / scale, (-this.room.y * e) / scale, width / scale, height / scale);
  }
}

/** Turns a point projected by a camera, -1..1 across the window and up it, into the same
 *  for the part of the window no menu covers. */
export function acrossFreePart(p: Vector3, width: number, height: number): Vector3 {
  const { right, bottom } = storeApi.getState().menuCover;
  p.x = (p.x + 1) / (1 - right / width) - 1;
  p.y = 1 - (1 - p.y) / (1 - bottom / height);
  return p;
}
