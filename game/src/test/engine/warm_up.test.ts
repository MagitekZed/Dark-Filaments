// A scene is not seen before all its shaders are there, and nothing waits for them but the picture
// (scene/stage/warmUp.ts). Without a graphics card.
import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import type { LayerHandle } from '../../scene/stage/layerHandle';
import { WarmUp } from '../../scene/stage/warmUp';

afterEach(() => void vi.useRealTimers());

const layer = { scene: new THREE.Scene(), camera: new THREE.PerspectiveCamera() } as unknown as LayerHandle, into = {} as THREE.WebGLRenderTarget;
/** What three.js knows of each material: its program, which is ready or not, or nothing any more. */
function card(...programs: Array<{ ready: boolean } | null>) {
  const known = new Map(programs.map((program) => [{}, program && { isReady: () => program.ready }]));
  return {
    getRenderTarget: () => null, setRenderTarget: () => {}, compile: (scene: THREE.Scene) => new Set(scene === layer.scene ? known.keys() : []),
    properties: { get: (material: object) => ({ currentProgram: known.get(material) ?? undefined }) },
  } as unknown as THREE.WebGLRenderer;
}

it('waits for the last shader, draws unseen twice, and is ready', () => {
  const first = { ready: true }, last = { ready: false }, warmUp = new WarmUp(card(first, last), into, layer, new THREE.Scene());
  for (let i = 0; i < 50; i++) expect(warmUp.next()).toBe('wait');
  last.ready = true;
  expect([1, 2, 3, 4].map(() => warmUp.next())).toEqual(['draw unseen', 'draw unseen', 'ready', 'ready']);
});

it('does not wait for a material that is gone', () => {
  expect(new WarmUp(card(null, { ready: true }), into, layer).next()).toBe('draw unseen');
});

it('does not wait for ever for a driver that never answers', () => {
  vi.useFakeTimers();
  const warmUp = new WarmUp(card({ ready: false }), into, layer);
  vi.advanceTimersByTime(9000);
  expect(warmUp.next()).toBe('wait');
  vi.advanceTimersByTime(1100);
  expect(warmUp.next()).toBe('draw unseen');
});
