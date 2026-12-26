// scene/stage/room.ts — over the low list of upgrades on a phone the picture moves up into
// the part of the window the list leaves free, and a little back if it has to. So it does
// during a tier-up, if the menu is opened then: the narrator's lines count on it
// (whereabouts.ts). The column of a wide window lies over the picture, which stays as it is.
//
// Only the lens is told (setViewOffset), never the place the camera stands, so nothing in
// the scene turns or shifts against anything else. Taps are read through the same lens and
// land where the finger is, on the way as well.

import { MathUtils, ShaderLib, type IUniform, type PerspectiveCamera, type Vector3 } from 'three';
import { storeApi } from '../../store';
import { smootherstep } from '../transitions/nestedMove';
import { prefersReducedMotion } from './reducedMotion';

/** What has to stay in view above the list. It holds wherever the camera is as it circles or
 *  sways, and in every window shape. */
interface Subject {
  /** From and to, as shares of the window's height. */
  down: readonly [number, number];
  /** To there on phones that are less tall (9 : 16) and on tablets, if that is farther down. */
  squat?: number;
  /** The picture keeps its upper left corner, beyond which lies what must not be seen,
   *  and gets no smaller than this, or the center comes under the readouts. */
  cornered?: number;
}

const SUBJECT: Record<number, Subject> = {
  // The planets' paths, and above them some sky for the narrator's lines.
  1: { down: [0.28, 0.74] },
  2: { down: [0.14, 0.9] },
  3: { down: [0.14, 0.94] },
  4: { down: [0, 0.9], cornered: 0.8 },
  5: { down: [0.38, 0.74] },
  // Andromeda and ours in the first view, all three in the last.
  6: { down: [0.03, 0.86], squat: 0.94 },
};
const ANY: Subject = { down: [0.25, 0.75] };

/** Width to height of a long phone, and of one that is less tall. */
const LONG = 0.45, SQUAT = 0.5625;

const SECONDS = 0.7;
/** The readouts lie across the top of a narrow window, the Upgrades label above the menu:
 *  so far the picture may come under them. */
const UNDER_READOUTS_PX = 84, OVER_MENU_PX = 20;

// three gives a star point its size by distance alone, whatever the lens. In a smaller
// picture the stars would stay as large, and their light run together. So every point
// material is told the scale of the picture. (An array, because three copies it by reference.)
//
// And how sharp it is drawn (sharpness.ts), 1 for the full size. No point is drawn smaller than a
// pixel: one that would have to be dims instead by as much.
export const LENS = (ShaderLib.points.uniforms.uLens ??= { value: new Float32Array([1, 1]) }) as IUniform<Float32Array>;
if (!ShaderLib.points.vertexShader.includes('uLens')) {
  ShaderLib.points.vertexShader = ShaderLib.points.vertexShader
    .replace('uniform float scale;', 'uniform float scale;\nuniform float uLens[ 2 ];\nvarying float vLess;')
    .replace('gl_PointSize *= ( scale', 'gl_PointSize *= uLens[ 0 ] * ( scale')
    .replace('#include <logdepthbuf_vertex>', /* glsl */ `
      vLess = max( gl_PointSize, 1.0 ) * uLens[ 1 ];
      gl_PointSize = max( gl_PointSize * uLens[ 1 ], 1.0 );
      vLess *= vLess / ( gl_PointSize * gl_PointSize );
      #include <logdepthbuf_vertex>`);
  ShaderLib.points.fragmentShader = ShaderLib.points.fragmentShader
    .replace('uniform float opacity;', 'uniform float opacity;\nvarying float vLess;')
    .replace('vec4( diffuse, opacity )', 'vec4( diffuse, opacity * vLess )');
}

/** A point p of the full picture is drawn at `scale` * p + (x, y), in pixels. */
export interface Room {
  scale: number;
  x: number;
  y: number;
}

/** Over a list that takes `bottom` pixels the subject fits into the free part and stands in
 *  its middle. From side to side the picture stays centered. */
export function roomFor(tier: number, width: number, height: number, bottom: number, out: Room = { scale: 1, x: 0, y: 0 }): Room {
  const { down, squat = down[1], cornered } = SUBJECT[tier] ?? ANY;
  const from = down[0] * height, to = MathUtils.mapLinear(MathUtils.clamp(width / height, LONG, SQUAT), LONG, SQUAT, down[1], squat) * height, start = UNDER_READOUTS_PX, end = height - bottom - OVER_MENU_PX;
  const scale = (out.scale = Math.min(1, Math.max(cornered ?? 0, (end - start) / (to - from))));
  out.x = cornered ? 0 : (width * (1 - scale)) / 2;
  out.y = cornered ? 0 : (start + end - scale * (from + to)) / 2;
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
    const { bottom } = storeApi.getState().menuCover, wanted = bottom > 0;
    if (wanted) {
      const room = roomFor(tier, width, height, bottom, this.room), to = roomFor(next, width, height, bottom, this.next);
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
