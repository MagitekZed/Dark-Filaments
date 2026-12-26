// scene/stage/warmUp.ts — gets a scene ready before it is seen: a new tier's, and the first one of a
// visit. Its shaders are compiled off the main thread, then it is drawn unseen for a couple of frames
// to upload its buffers. Otherwise the page stands still until all that is done.

import type * as THREE from 'three';
import type { LayerHandle } from './layerHandle';

const UNSEEN_FRAMES = 2;
/** A driver that never says it is ready must not keep the picture back for ever. */
const LONGEST_MS = 10_000;

export class WarmUp {
  private readonly compiling: Set<THREE.Material>;
  private readonly began = performance.now();
  private frames = 0;
  private readonly gl: THREE.WebGLRenderer;

  /** `into`: the buffer the scene will be drawn into. Shader variants depend on it. `more`: what else
   *  is drawn into such a buffer for the first time. */
  constructor(gl: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, { scene, camera }: LayerHandle, more?: THREE.Scene) {
    const bound = gl.getRenderTarget();
    this.gl = gl;
    gl.setRenderTarget(into);
    // What closes the frame first: the driver takes one after the other.
    this.compiling = new Set(more && gl.compile(more, camera));
    for (const material of gl.compile(scene, camera)) this.compiling.add(material);
    gl.setRenderTarget(bound);
  }

  /** Asked once in every frame: what to do with the scene in this one. */
  next(): 'wait' | 'draw unseen' | 'ready' {
    if (this.frames >= UNSEEN_FRAMES) return 'ready';
    if (performance.now() - this.began < LONGEST_MS && !this.compiled()) return 'wait';
    this.frames++;
    return 'draw unseen';
  }

  /** (compileAsync() of three asks the same, but never answers if a material is thrown away meanwhile.) */
  private compiled(): boolean {
    for (const material of this.compiling) {
      const { currentProgram } = this.gl.properties.get(material) as { currentProgram?: { isReady(): boolean } };
      if (currentProgram && !currentProgram.isReady()) return false;
      this.compiling.delete(material);
    }
    return true;
  }
}
