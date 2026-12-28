// galaxy/part.ts — what the parts of T5 that are bought have in common: one file for each,
// one interface, one set of shared uniforms. They are put together in parts.ts and driven by
// home.ts.
//
// All of them follow these rules:
//   - Everything is built once, from fixed seeds. A purchase only moves a number.
//   - A part that is not there is still drawn, off the screen: that costs no pixels, and its
//     shader is ready when it is bought.
//   - Light is only ever added, never painted over. No depth test: ORDER decides.
//   - `outside` goes to 0 while the view flies to the center, and everything here with it.

import * as THREE from 'three';
import { noiseTexture } from '../arm/armTextures';
import type { Shown, T5Part } from './t5Look';
import { WAVE_GLSL, WAVES } from './tapShaders';

export interface PartFrame {
  /** Seconds since the last frame. Slower while the view is near the center. */
  dt: number;
  look: Record<T5Part, Shown>;
  /** Less movement is set: what is new fades in where it is, and nothing travels. */
  still: boolean;
}

/** What a tap can touch of a part, and light up. */
export interface Touchable {
  /** Balls, in the part's own frame. `light`: which of `lit` they light up. */
  spots(): ReadonlyArray<{ at: THREE.Vector3; reach: number; light: number }>;
  /** 0..1 each. Written by tap.ts, read by the part's shader. */
  lit: THREE.IUniform<number[]>;
}

export interface Part {
  object: THREE.Object3D;
  /** 'sky' stands still, 'axis' is tilted like the disc, 'disc' turns with it, too. */
  goesWith: 'sky' | 'axis' | 'disc';
  update(frame: PartFrame): void;
  touch?: Touchable;
  /** If something moves in it: how far it is round, 0..1. Nothing else decides where it is. */
  round?: { value: number };
  dispose(): void;
}

/** What is drawn after what. The disc itself is 1 to 7.2 (createGalaxy.ts). */
export const ORDER = {
  bent: 0.2, corona: 0.3, lobeBelow: 0.4, farSatellites: 0.45, haloBelow: 0.5, gas: 0.6,
  rotationBelow: 3.5, rotationAbove: 6.6, fountain: 6.7, lobeAbove: 6.8, haloAbove: 6.9, nearSatellites: 8, tap: 9,
} as const;

export function sharedUniforms() {
  return {
    /** Half the height of the drawing buffer, and device pixels to one of the page's. */
    uHalfH: { value: 1 }, uDensity: { value: 1 },
    uOutside: { value: 1 },
    uNoise: { value: noiseTexture() as THREE.Texture },
    /** Per wave: where in the disc it began (x, z), how far it has got, how bright it is.
     *  In the frame of the turning disc. Written by tap.ts, as is the shape of their fronts. */
    uWave: { value: Array.from({ length: WAVES }, () => new THREE.Vector4(0, 0, 0, 0)) },
    uWaveFront: { value: new THREE.Vector3(1, 1, 0) },
    /** All of them together are nowhere brighter than this. In T6, seen from far away, it is more. */
    uWaveMost: { value: 1 },
    /** The disc's turn, for parts that do not turn with it. */
    uTurn: { value: 0 },
    /** How far all is round that goes at the one pace (flow.ts), 0 to 1. */
    uFlow: { value: 0 },
  };
}
export type Shared = ReturnType<typeof sharedUniforms>;

/** For a vertex shader. */
export const SHARED = /* glsl */ `
uniform float uHalfH, uDensity, uOutside, uTurn, uFlow;
#define NOWHERE vec4(2.0, 2.0, 2.0, 1.0)
// waveAt(place in the disc's own frame): the light of the waves there
${WAVE_GLSL}
/** The same place seen from the frame that does not turn. */
vec3 inDisc(vec3 p) {
  float c = cos(uTurn), s = sin(uTurn);
  return vec3(c * p.x - s * p.z, p.y, s * p.x + c * p.z);
}
/** Of a piece that comes with this level (comesWith in t5Look.ts): how far it is there, and
 *  whether it is still new. What is new has more light than it will keep; of many bought in a
 *  hurry each has less. */
uniform vec2 uShown;
float comes(float level) { return smoothstep(level - 1.0, level, uShown.x); }
float isNew(float level) { return comes(level) * (1.0 - smoothstep(level - 1.0, level, uShown.y)) / (1.0 + 0.2 * max(0.0, uShown.x - uShown.y - 1.0)); }
/** One small piece more is easily missed. So with each new level all that were there before
 *  brighten, by so much, for some seconds. */
float stirred(float much) { return 1.0 + much * smoothstep(0.05, 0.6, uShown.x - uShown.y) * min(uShown.y, 1.0); }
/** Moves a corner of a ribbon off its middle line: a is where it is on the line, b a place a
 *  little farther along, both in clip space; side in device pixels. */
vec4 beside(vec4 a, vec4 b, float side) {
  vec2 px = vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0) * uHalfH;
  vec2 way = (b.xy / b.w - a.xy / a.w) * px;
  way /= max(length(way), 1e-4);
  a.xy += vec2(-way.y, way.x) * side / px * a.w;
  return a;
}
/** Device pixels to one unit, at this depth. */
float unitAt(float depth) { return projectionMatrix[1][1] * uHalfH / max(depth, 0.1); }
`;

export const shownUniform = () => ({ value: new THREE.Vector2() });
export const setShown = (u: THREE.IUniform<THREE.Vector2>, { now, settled }: Shown) => void u.value.set(now, settled);

/** Adds its light to what is behind it. */
export function light(vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, side: THREE.Side = THREE.DoubleSide): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, side,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}

/** `count` ribbons of so many pieces. position.x runs along each, 0 to 1, position.y across,
 *  -1 to 1. What each one is comes in instanced attributes. */
export function ribbons(count: number, pieces: number, attributes: Record<string, { size: number; values: number[] }>): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), corners: number[] = [], index: number[] = [];
  for (let i = 0; i <= pieces; i++) {
    corners.push(i / pieces, -1, 0, i / pieces, 1, 0);
    if (i < pieces) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 2, 2 * i + 1, 2 * i + 3);
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners), 3));
  g.setIndex(index);
  for (const [name, { size, values }] of Object.entries(attributes)) g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values), size));
  g.instanceCount = count;
  return g;
}

/** Points with these attributes. */
export function dots(attributes: Record<string, { size: number; values: number[] }>): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  for (const [name, { size, values }] of Object.entries(attributes)) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(values), size));
  return g;
}

/** Collects what has to be thrown away with a part, and puts its meshes into one group. */
export class Workshop {
  readonly group = new THREE.Group();
  private readonly made = new Set<{ dispose(): void }>();
  constructor(name: string) {
    this.group.name = name;
  }
  add<T extends THREE.Mesh | THREE.Points>(object: T, order: number): T {
    object.renderOrder = order;
    object.frustumCulled = false; // places are worked out in the shaders
    this.made.add(object.geometry).add(object.material as THREE.Material);
    this.group.add(object);
    return object;
  }
  dispose = (): void => {
    for (const thing of this.made) thing.dispose();
  };
}

export const linear = (hex: string, bright = 1): [number, number, number] => {
  const c = new THREE.Color(hex);
  return [c.r * bright, c.g * bright, c.b * bright];
};
