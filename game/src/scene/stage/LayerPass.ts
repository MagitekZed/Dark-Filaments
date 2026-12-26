// scene/stage/LayerPass.ts — the first pass of the shared render chain: draws the
// live layer(s) into the buffer bloom reads from.
//
// At rest that is one scene. During a tier-up the two scenes are added together. A
// scene's sky and contents can be drawn apart, each with its own weight: the contents of
// both stay whole while only the difference between the two skies is blended.
//
// Each is drawn into a buffer with several samples to a pixel, or the planets would have
// stairs for edges. It is the only such buffer: everything after works on the result. Where
// there is only light it has one sample, which is a third less work.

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
  void main() {
    // One wrong pixel must not reach bloom, which would spread it over half the picture.
    // The limits turn one that is not a number into black (isnan() does not survive every
    // shader compiler), and hold one that is far too bright near the brightest real light,
    // which stays under 25.
    vec3 light = min(max(texture2D(tDiffuse, vUv).rgb, 0.0), 40.0);
    gl_FragColor = vec4(light * uWeight, 1.0);
  }
`;
const COPY_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }
`;

const BLACK = new THREE.Color(0x000000);

const EDGE_SAMPLES = 4;

export class LayerPass extends Pass {
  readonly draws: Draw[] = [];
  /** Where a scene is drawn before it is added to the picture. */
  readonly target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: EDGE_SAMPLES, resolveDepthBuffer: false });

  readonly add = new THREE.ShaderMaterial({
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

  /** Whether anything with an edge is about to be drawn. */
  set edges(any: boolean) {
    const samples = any ? EDGE_SAMPLES : 0;
    if (this.target.samples === samples) return;
    this.target.samples = samples;
    this.target.depthBuffer = any; // light hides nothing
    this.target.dispose(); // three makes it anew with the next picture
  }

  override setSize(width: number, height: number): void {
    this.target.setSize(width, height);
  }

  override render(renderer: THREE.WebGLRenderer, _writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    if (this.draws.length === 0) return;
    const autoClear = renderer.autoClear;
    renderer.autoClear = false;

    renderer.getClearColor(this.clearColor);
    const clearAlpha = renderer.getClearAlpha();
    renderer.setClearColor(BLACK, 1);
    renderer.setRenderTarget(readBuffer);
    renderer.clear();
    renderer.setClearColor(this.clearColor, clearAlpha);
    for (const draw of this.draws) {
      drawPart(renderer, draw, this.target);
      if (draw.weight <= 0) continue; // drawn only to warm it up
      this.add.uniforms.tDiffuse.value = this.target.texture;
      this.add.uniforms.uWeight.value = draw.weight;
      renderer.setRenderTarget(readBuffer);
      this.quad.render(renderer);
    }
    renderer.autoClear = autoClear;
  }

  override dispose(): void {
    this.target.dispose();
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
