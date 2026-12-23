// scene/stage/LayerPass.ts — the first pass of the shared render chain: draws the
// live layer(s) into the buffer bloom reads from.
//
// At rest that is one scene drawn once, exactly what three's RenderPass does.
// During a tier-up the two scenes are added together. A scene's sky and contents can
// be drawn apart, each with its own weight: the contents of both stay whole while
// only the difference between the two skies is blended.

import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { SKY_NAME } from './SkyBackdrop';
import { NESTED_NAME } from './nested';

/** 'contents' is all but the sky; it splits into 'nested' (what the previous tier has
 *  become) and 'around' (the rest) when those need weights of their own. */
export type Part = 'all' | 'sky' | 'contents' | 'nested' | 'around';

export interface Draw {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  part: Part;
  weight: number;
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

const BLACK = new THREE.Color(0x000000);

export class LayerPass extends Pass {
  readonly draws: Draw[] = [];

  private readonly add = new THREE.ShaderMaterial({
    uniforms: { tDiffuse: { value: null }, uWeight: { value: 1 } },
    vertexShader: COPY_VERT,
    fragmentShader: COPY_FRAG,
    depthTest: false,
    depthWrite: false,
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    blendSrcAlpha: THREE.OneFactor,
    blendDstAlpha: THREE.ZeroFactor,
    toneMapped: false,
  });
  private readonly quad = new FullScreenQuad(this.add);
  private readonly clearColor = new THREE.Color();

  constructor() {
    super();
    this.needsSwap = false; // result goes in readBuffer, like RenderPass
  }

  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    if (this.draws.length === 0) return;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;

    const [first] = this.draws;
    if (this.draws.length === 1 && first.weight === 1) {
      drawPart(renderer, first, readBuffer);
    } else {
      renderer.getClearColor(this.clearColor);
      const clearAlpha = renderer.getClearAlpha();
      renderer.setClearColor(BLACK, 1);
      renderer.setRenderTarget(readBuffer);
      renderer.clear();
      renderer.setClearColor(this.clearColor, clearAlpha);
      // writeBuffer is idle until the next pass, so no extra buffer is needed.
      for (const draw of this.draws) {
        drawPart(renderer, draw, writeBuffer);
        if (draw.weight <= 0) continue; // drawn only to warm it up
        this.add.uniforms.tDiffuse.value = writeBuffer.texture;
        this.add.uniforms.uWeight.value = draw.weight;
        renderer.setRenderTarget(readBuffer);
        this.quad.render(renderer);
      }
    }
    renderer.autoClear = autoClear;
  }

  override dispose(): void {
    this.add.dispose();
    this.quad.dispose();
  }
}

function belongs(child: THREE.Object3D, part: Part): boolean {
  if (child.name === SKY_NAME) return part === 'sky';
  if (part === 'nested' || part === 'around') return (child.name === NESTED_NAME) === (part === 'nested');
  return part === 'contents';
}

const hidden: THREE.Object3D[] = [];

function drawPart(renderer: THREE.WebGLRenderer, draw: Draw, target: THREE.WebGLRenderTarget): void {
  const { scene, camera, part } = draw;
  if (part !== 'all') {
    for (const child of scene.children) {
      if (child.visible && !belongs(child, part)) {
        child.visible = false;
        hidden.push(child);
      }
    }
  }
  renderer.setRenderTarget(target);
  renderer.clear();
  renderer.render(scene, camera);
  for (const child of hidden) child.visible = true;
  hidden.length = 0;
}
