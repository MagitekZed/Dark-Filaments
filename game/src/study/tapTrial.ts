// study/tapTrial.ts — only for trying the tap: stand-ins for the four large galaxies of the
// Council of Giants until their real pictures are joined in, and a finger on the page.

import * as THREE from 'three';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { additive } from './disc';
import { placeOf } from './places';
import type { Tapping, TapWorld } from './tapping';

/** Galactic longitude and latitude, distance in kpc, half its size in the picture in units. */
const GIANTS: ReadonlyArray<readonly [string, number, number, number, number, string]> = [
  ['NGC 4945', 305.27, 13.34, 3700, 5, '#e8d0b0'], ['Centaurus A', 309.52, 19.42, 3700, 6, '#ffdcae'], ['Circinus', 311.33, -3.81, 4200, 4, '#f0c8a0'], ['Messier 83', 314.58, 31.97, 4900, 5.5, '#c8d4ff'],
];
export function createStrangers(scene: THREE.Scene, unit: number, bufferHeight: number): TapWorld['strangers'] {
  return GIANTS.map(([name, l, b, d, size, color]) => {
    const at = placeOf(l, b, d).divideScalar(unit), g = new THREE.BufferGeometry(), c = new THREE.Color(color), gain = { value: 1 };
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at.toArray()), 3)); g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(c.multiplyScalar(0.2).toArray()), 3)); g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array([2 * size]), 1));
    const o = new THREE.Points(g, additive(G.VS_POINT, G.FS_GLOW, { uHalfH: { value: bufferHeight / 2 }, uGain: gain, uMinPx: { value: 2 } })); o.frustumCulled = false; o.renderOrder = 2; scene.add(o);
    return { name, at, size, light: (k: number) => { gain.value = 1 + 2.4 * k; } };
  });
}

/** The page itself can be touched: time runs, and every finger that comes down is a tap. */
export function play(canvas: HTMLCanvasElement, tapping: Tapping, draw: (dt: number) => void): void {
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { const r = canvas.getBoundingClientRect(); tapping.touch(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'touch'); });
  let last = performance.now();
  const go = (now: number) => { draw(Math.min(0.1, (now - last) / 1000)); last = now; requestAnimationFrame(go); };
  requestAnimationFrame(go);
}
