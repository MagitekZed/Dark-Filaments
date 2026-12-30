// trial/scene.ts — what the shell of the trial and its picture say to each other. Nothing else goes between them.
//
// The shell has the story (story.ts), the taps, the camera, the lines, the sound and the page. The picture has all
// that is seen in the scene except the light under the finger and the motes: mist, threads, knots, us.
//
// THE SPACE. As a phone held upright sees it: x to the right, y up, the eye far out on +z. We are near and low on the
// left, Shapley far and high on the right. On a wide window the eye is rolled, so that the same space lies on its
// side: we at the left edge, Shapley right of the middle, clear of the column of cards. So a picture is composed once.

import type { Object3D, PerspectiveCamera, Vector3 } from 'three';
import type { UnderFinger } from '../scene/feedback/touch';
import type { SwayFraming } from '../scene/sceneParams';
import type { Group } from './story';

/** Where these two are, in units of the scene. The camera is made for them. */
export const WE = [-3.6, -8, 5] as const, SHAPLEY = [4, 11, -7] as const;

export interface Framing extends SwayFraming {
  /** By how many degrees the picture is turned clockwise on a wide window. */
  roll: number;
  /** From the top of Shapley to the foot of us on an upright phone, as shares of the height: this has to stay in view
   *  above the open list. */
  down: readonly [number, number];
}
/** Made for these two places. A picture may change some of it. */
export const FRAMING: Framing = {
  tall: { position: [0, 0, 40], target: [0, 0, 0], fov: 44 },
  wide: { position: [2.76, 3.29, 36], target: [2.76, 3.29, 0], fov: 36 },
  azimuth: { degrees: 7, seconds: 150 },
  elevation: { degrees: 3, seconds: 107 },
  roll: 50,
  down: [0.12, 0.84],
};

/** What a tap has touched. */
export interface Touched {
  what: 'knot' | 'thread' | 'void' | 'group';
  /** 'Shapley Supercluster', 'Coma Cluster', 'us', … The same thing always has the same one: its tone hangs on it (tones.ts). */
  name: string;
  /** Where, in the scene. */
  at: Vector3;
  /** Where its motes go from there. In a thread along it to the next knot, which is the last place, or if it is dark toward
   *  Shapley, where they do not arrive; in a void only one place, the nearest on a thread, or none if that is far; for the others nothing. */
  way: readonly Vector3[];
  /** In a void, and only while taps take some of its mist: where that goes, all around. */
  goals?: readonly Goal[];
  /** It has gone out: Shapley once most of it has, and the thread as far as the dark has come. */
  dark?: boolean;
  /** What its motes would go to is going out, or has gone: they do not arrive there. */
  lost?: boolean;
}
/** The nearest place on a thread or in a knot in one eighth of all directions, also where nothing is seen of it yet. */
export interface Goal {
  at: Vector3;
  /** Which eighth, counted from the right side upward. */
  eighth: number;
  shines: boolean;
}
export const EIGHTHS = 8;
/** A tap of the last seconds, for a picture that lets the touched thing shine. */
export interface Tap extends Touched {
  /** Seconds since. */
  age: number;
  /** So much of the light a tap gives, if it is not all of it: a group that nobody caught has arrived there. */
  much?: number;
}

/** All a picture is told, in every frame. The object is always the same one: read it, do not keep it. */
export interface Show {
  /** Seconds since the last frame, at most 0.1, and since the page began. In a still picture (?at=) both stand. */
  dt: number;
  time: number;
  /** 0 to 6: so much has been drawn out of the voids. Already smooth: from 2 to 3 it takes about five seconds, and those
   *  are the third purchase (words.ts). 0 is the mist of the beginning, at 6 the voids are black. */
  pull: number;
  /** 1 while matter streams along the threads, 0 once it has come to rest. The knots go on swarming. */
  streams: number;
  /** 0 to 1: the thread has paled, and a gap has opened near each of its ends. It stays 1 from then on. */
  warning: number;
  /** Seconds since the snap began, or -1. */
  snap: number;
  /** 1, and evenly down to 0 while Shapley goes out. That it goes light by light, and in which order, is the picture's. */
  shapley: number;
  /** 0 to 1: how far the dark has come along the thread, from Shapley to the next knot before us. It goes evenly; that it
   *  comes light by light and unevenly is the picture's. */
  dark: number;
  /** 0 to 1: how much of what is farther from us than Shapley has gone, the farthest first. All of it has before Shapley begins to go. */
  far: number;
  /** 0 to 1: how far Shapley has drawn away from us, and with it what hangs on it. Always 0 with less movement. */
  away: number;
  /** From the panel, 1 is 100 percent: how much mist there is at the beginning, how bright the thread is. */
  mist: number;
  thread: number;
  /** From the panel: the share of the mist a first tap takes. */
  tap: number;
  /** The group that is falling in. */
  group: Group | null;
  /** The last light, 1 and less. 0: it is not its time, and all the rest is seen. */
  ember: number;
  /** Less movement: nothing streams or swarms. All the rest is as it is. */
  less: boolean;
  /** The newest first, none older than TAPS.seconds. */
  taps: readonly Tap[];
  /** The camera of this frame. Its lens moves up over the open list of a phone. */
  eye: PerspectiveCamera;
  /** Of the window, in points. The size of the drawing in pixels: `drawing` in scene/stage/drawing.ts. */
  width: number;
  height: number;
}
export const TAPS = { most: 8, seconds: 6 };
/** Whether matter still streams so much that some of it goes when a void is tapped. After that only a small light stands there. */
export const flows = (streams: number): boolean => streams >= 0.5;

/** On the screen, in points. */
export interface Circle {
  x: number;
  y: number;
  r: number;
}
/** What the lines keep clear of. */
export interface Where {
  /** Also once it has gone out: the second line stands beside its place. */
  shapley: Circle;
  we: Circle;
  /** Along the thread between them, close enough together that no line fits through, and only as far as it still shines. */
  thread: readonly Circle[];
  /** Bright things around the voids: a line keeps off them if there is room elsewhere. */
  around: readonly Circle[];
}

export interface Picture {
  /** Put into the scene as it is. Only light: the scene is drawn without a depth buffer and with one sample to a pixel
   *  (onlyLight in scene/sceneParams.ts), so everything is added. */
  readonly root: Object3D;
  update(show: Show): void;
  touch(under: UnderFinger<never>, show: Show): Touched;
  /** A tap into a void takes some of its mist, `reach` points around it. How much there still was to take, 0 to 1. */
  thin(under: UnderFinger<never>, reach: number, show: Show): number;
  /** All the mist that taps have taken is there again. */
  mend(): void;
  /** What a group has fallen into, as if it had been tapped. */
  arrived(group: Group): Touched;
  /** Where a finger rests: on something, or in a void; and whether that was a thread and the dark has gone by there. */
  restsOn(under: UnderFinger<never>, show: Show): { thing: boolean; dark: boolean };
  /** `under` only for its see(): a place in the scene as it is on the screen. */
  where(under: UnderFinger<never>, show: Show): Where;
  dispose(): void;
}
