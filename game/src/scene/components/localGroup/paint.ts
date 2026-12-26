// localGroup/paint.ts — what everything in T6 is made with: materials that only add light or only
// take it away, quads that stand many times in one place each, and slow work cut into steps.

import * as THREE from 'three';

export type Uniforms = Record<string, THREE.IUniform>;
export const val = <T>(value: T): { value: T } => ({ value });
export const rgb = (hex: string, bright = 1): THREE.Vector3 => {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b).multiplyScalar(bright);
};
/** 0 to 1, soft at both ends. */
export const eased = (k: number): number => k * k * (3 - 2 * k);

interface Kind {
  /** It multiplies what is behind it down, and never paints over it. */
  dust?: boolean;
  defines?: Record<string, number>;
  side?: THREE.Side;
}
/** Adds its light to what is behind it. No depth test: the order alone decides (createGroup.ts). */
export function paint(vertexShader: string, fragmentShader: string, uniforms: Uniforms, { dust, defines = {}, side = THREE.DoubleSide }: Kind = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, defines, side,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: dust ? THREE.ZeroFactor : THREE.OneFactor, blendDst: dust ? THREE.OneMinusSrcColorFactor : THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}

/** Puts a mesh or points into a group, to be drawn at that turn in it. Places are worked out in
 *  the shaders, so three.js cannot know when one is out of the window. */
export function put<T extends THREE.Mesh | THREE.Points>(into: THREE.Object3D, object: T, order = 0): T {
  object.renderOrder = order;
  object.frustumCulled = false;
  into.add(object);
  return object;
}

/** One quad for each of `all`, one across, with what `attributes` say of it. */
export function quads<T>(all: readonly T[], attributes: Record<string, (one: T, index: number) => number | readonly number[]>): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1);
  g.setIndex(plane.index);
  g.setAttribute('position', plane.getAttribute('position'));
  for (const [name, of] of Object.entries(attributes)) {
    const values = all.map(of), size = typeof values[0] === 'number' ? 1 : (values[0] as readonly number[]).length;
    g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(values.flat()), size));
  }
  g.instanceCount = all.length;
  return g;
}

/** Throws away every geometry and material in there. */
export function disposeOf(root: THREE.Object3D): void {
  const made = new Set<{ dispose(): void }>();
  root.traverse((o) => {
    const { geometry, material } = o as THREE.Mesh;
    if (geometry) made.add(geometry).add(material as THREE.Material);
  });
  for (const thing of made) thing.dispose();
}

// ── slow work ───────────────────────────────────────────────────────────────

/** Something that takes long to make. It is made once per session, since it is the same in every
 *  universe: in small steps in idle moments, or what is missing of it as soon as it is needed. */
export interface Slowly<T> {
  /** One step more. False if there was nothing left to do. */
  step(): boolean;
  get(): T;
}
export function inOneStep<T>(make: () => T): Slowly<T> {
  let made: { it: T } | null = null;
  const step = () => {
    if (made) return false;
    made = { it: make() };
    return true;
  };
  return {
    step,
    get() {
      step();
      return made!.it;
    },
  };
}
export function slowly<T>(making: () => Generator<void, T>): Slowly<T> {
  let work: Generator<void, T> | null = null, made: { it: T } | null = null;
  const step = () => {
    if (made) return false;
    const { done, value } = (work ??= making()).next();
    if (done) [made, work] = [{ it: value as T }, null];
    return true;
  };
  return {
    step,
    get() {
      while (!made) step();
      return made.it;
    },
  };
}
