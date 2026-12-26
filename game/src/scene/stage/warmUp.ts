// scene/stage/warmUp.ts — gets a new tier's scene ready before it is seen. Its shaders are
// compiled off the main thread, then it is drawn unseen for a couple of frames to upload its
// buffers. Otherwise the first visit to a tier opens with a freeze.

import type * as THREE from 'three';
import type { LayerHandle } from './layerHandle';

const UNSEEN_FRAMES = 2;
const COMPILE_TIMEOUT_MS = 3000;

export class WarmUp {
  private compiled = false;
  private frames = 0;

  /** `into`: the buffer the scene will be drawn into. Shader variants depend on it. */
  constructor(gl: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, { scene, camera }: LayerHandle) {
    const bound = gl.getRenderTarget(), ready = () => { this.compiled = true; };
    gl.setRenderTarget(into);
    const compiling = gl.compileAsync(scene, camera);
    gl.setRenderTarget(bound);
    compiling.then(ready, ready);
    setTimeout(ready, COMPILE_TIMEOUT_MS);
  }

  /** Asked once in every frame: what to do with the scene in this one. */
  next(): 'wait' | 'draw unseen' | 'ready' {
    if (!this.compiled) return 'wait';
    if (this.frames >= UNSEEN_FRAMES) return 'ready';
    this.frames++;
    return 'draw unseen';
  }
}
