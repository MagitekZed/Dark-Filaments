// scene/stage/LayerPass.ts — the first pass of the shared render chain: draws one
// layer, or two layers added together, into the buffer bloom reads from.
//
// With one layer this is what three's RenderPass does, so a tier at rest looks
// exactly as it did when it was the only thing in the canvas.

import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { SKY_NAME } from './SkyBackdrop';

export interface View {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  weight: number;
  /** Camera distance from `focus` is multiplied by `distance` for this frame. */
  focus: THREE.Vector3;
  distance: number;
  /** Slide of the whole picture, in NDC. */
  shiftX: number;
  shiftY: number;
}

const COPY_FRAG = /* glsl */ `
  uniform sampler2D tDiffuse;
  uniform float uWeight;
  varying vec2 vUv;
  void main() { gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb * uWeight, 1.0); }
`;
const COPY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

export class LayerPass extends Pass {
  /** The one layer at rest, or the outgoing layer of a tier-up. */
  a: View | null = null;
  /** The incoming layer of a tier-up. */
  b: View | null = null;

  // Adds the outgoing picture over the incoming one in place:
  //   result = outgoing * uWeight + incoming * blendAlpha
  // (WebGL rejects constant-color and constant-alpha factors used together, so
  // the outgoing weight goes through the shader),
  // so a tier-up needs no buffers beyond the two the composer already has, and at
  // weights 0 and 1 the incoming picture is left untouched, bit for bit.
  private readonly mix = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uWeight: { value: 0 } },
    vertexShader: COPY_VERT,
    fragmentShader: COPY_FRAG,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.ConstantAlphaFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.ZeroFactor,
    toneMapped: false,
  });
  private readonly quad = new FullScreenQuad(this.mix);

  constructor() {
    super();
    this.needsSwap = false; // result goes in readBuffer, like RenderPass
  }

  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    if (!this.a) return;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;

    if (!this.b) {
      drawView(renderer, this.a, readBuffer);
    } else {
      drawView(renderer, this.b, readBuffer);
      // writeBuffer is idle until the next pass.
      if (this.a.weight > 0) drawView(renderer, this.a, writeBuffer);
      this.mix.uniforms.tDiffuse.value = writeBuffer.texture;
      this.mix.uniforms.uWeight.value = this.a.weight;
      this.mix.blendAlpha = this.b.weight;
      renderer.setRenderTarget(readBuffer);
      this.quad.render(renderer);
    }
    renderer.autoClear = autoClear;
  }

  override dispose(): void {
    this.mix.dispose();
    this.quad.dispose();
  }
}

/** Where a view's layer is drawn from: its rig's pose, moved away from (or toward)
 *  the focus and slid across the screen. */
export function displacedCamera(view: View, out: THREE.PerspectiveCamera): THREE.PerspectiveCamera {
  const { camera, focus, distance, shiftX, shiftY } = view;
  out.position.copy(camera.position).sub(focus).multiplyScalar(distance).add(focus);
  out.quaternion.copy(camera.quaternion);
  out.fov = camera.fov;
  out.aspect = camera.aspect;
  out.near = camera.near;
  // Room for a scene seen from many times its own distance.
  out.far = camera.far * Math.max(1, distance);
  out.updateProjectionMatrix();
  out.projectionMatrix.elements[8] -= shiftX;
  out.projectionMatrix.elements[9] -= shiftY;
  out.projectionMatrixInverse.copy(out.projectionMatrix).invert();
  out.updateMatrixWorld();
  return out;
}

const scratch = new THREE.PerspectiveCamera();

// The rig's own camera is never touched, so the rig and everything that follows
// it carry on undisturbed; the layer is drawn through a displaced copy.
function drawView(renderer: THREE.WebGLRenderer, view: View, target: THREE.WebGLRenderTarget): void {
  const { scene, camera } = view;
  const moved = view.distance !== 1 || view.shiftX !== 0 || view.shiftY !== 0;
  const eye = moved ? displacedCamera(view, scratch) : camera;
  const sky = moved ? scene.getObjectByName(SKY_NAME) : undefined;
  sky?.position.subVectors(eye.position, camera.position);

  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, eye);

  sky?.position.set(0, 0, 0);
}
