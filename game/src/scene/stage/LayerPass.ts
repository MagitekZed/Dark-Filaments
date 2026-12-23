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

const eye = new THREE.Vector3();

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

// Draw a layer from its rig's pose, displaced for this frame only. The rig owns
// the camera: it is put back exactly as it was, so the rig, tap raycasts and
// anything else reading the camera never see the displacement.
function drawView(renderer: THREE.WebGLRenderer, view: View, target: THREE.WebGLRenderTarget): void {
  const { scene, camera, focus, distance, shiftX, shiftY } = view;
  const moved = distance !== 1 || shiftX !== 0 || shiftY !== 0;
  const sky = moved ? scene.getObjectByName(SKY_NAME) : undefined;
  const { far } = camera;

  if (moved) {
    eye.copy(camera.position);
    camera.position.sub(focus).multiplyScalar(distance).add(focus);
    sky?.position.subVectors(camera.position, eye);
    // Room for a scene seen from many times its own distance.
    camera.far = far * Math.max(1, distance);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] -= shiftX;
    camera.projectionMatrix.elements[9] -= shiftY;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);

  if (moved) {
    camera.position.copy(eye);
    sky?.position.set(0, 0, 0);
    camera.far = far;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
}
