// arm/armTextures.ts — the two small textures the arm's gas and dust are cut
// from. Made once per session in JS (no image assets), seeded so the arm has the
// same clouds every time.

import * as THREE from 'three';

/** Small fast seeded generator, 0..1. */
export function seeded(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Approximately normal, clamped to 3 sigma. */
export function gaussian(rand: () => number): number {
  const a = Math.max(rand(), 1e-6);
  return Math.max(-3, Math.min(3, Math.sqrt(-2 * Math.log(a)) * Math.cos(2 * Math.PI * rand())));
}

// Smooth tiling value noise with `cells` cells per side, added into `out`.
function addNoise(out: Float32Array, size: number, cells: number, gain: number, ridged: boolean, rand: () => number): void {
  const lattice = Float32Array.from({ length: cells * cells }, rand);
  const step = cells / size;
  for (let y = 0; y < size; y++) {
    const fy0 = y * step, j = Math.floor(fy0);
    let fy = fy0 - j; fy = fy * fy * (3 - 2 * fy);
    const row0 = (j % cells) * cells, row1 = ((j + 1) % cells) * cells;
    for (let x = 0; x < size; x++) {
      const fx0 = x * step, i = Math.floor(fx0);
      let fx = fx0 - i; fx = fx * fx * (3 - 2 * fx);
      const i0 = i % cells, i1 = (i + 1) % cells;
      const a = lattice[row0 + i0], b = lattice[row0 + i1], c = lattice[row1 + i0], d = lattice[row1 + i1];
      let v = (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
      if (ridged) v = 1 - Math.abs(v * 2 - 1);
      out[y * size + x] += v * gain;
    }
  }
}

function finish(data: Uint8Array, size: number, wrap: THREE.Wrapping): THREE.DataTexture {
  const t = new THREE.DataTexture(data, size, size);
  t.wrapS = t.wrapT = wrap;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

let noise: THREE.DataTexture | null = null;

/** Tiling noise: soft clouds in R and B, ridged filaments in G and A. */
export function noiseTexture(): THREE.DataTexture {
  if (noise) return noise;
  const size = 256;
  const data = new Uint8Array(size * size * 4);
  for (let ch = 0; ch < 4; ch++) {
    const ridged = ch % 2 === 1;
    const rand = seeded(101 + ch * 17);
    const f = new Float32Array(size * size);
    let gain = 0.5, total = 0;
    for (const cells of [4, 8, 16, 32, 64]) {
      addNoise(f, size, cells, gain, ridged, rand);
      total += gain;
      gain *= 0.55;
    }
    const floor = ridged ? 0.35 : 0.2;
    for (let i = 0; i < f.length; i++) {
      data[i * 4 + ch] = Math.round(255 * Math.max(0, Math.min(1, (f[i] / total - floor) / 0.6)));
    }
  }
  noise = finish(data, size, THREE.RepeatWrapping);
  noise.anisotropy = 4;
  return noise;
}

let puffs: THREE.DataTexture | null = null;

/** Four lumpy soft-edged puffs in a 2x2 sheet. */
export function puffTexture(): THREE.DataTexture {
  if (puffs) return puffs;
  const size = 256, half = size / 2;
  const data = new Uint8Array(size * size * 4);
  for (let k = 0; k < 4; k++) {
    const rand = seeded(211 + k * 13);
    const f = new Float32Array(half * half);
    let gain = 0.5;
    for (const cells of [4, 8, 16, 32]) {
      addNoise(f, half, cells, gain, false, rand);
      gain *= 0.5;
    }
    for (let y = 0; y < half; y++) {
      for (let x = 0; x < half; x++) {
        const dx = (x / half) * 2 - 1, dy = (y / half) * 2 - 1;
        let edge = Math.max(0, 1 - Math.hypot(dx, dy));
        edge = edge * edge * (3 - 2 * edge);
        const v = Math.round(255 * edge * Math.max(0, Math.min(1, (f[y * half + x] - 0.28) * 2.4)));
        data.fill(v, ((y + (k >> 1) * half) * size + x + (k & 1) * half) * 4, ((y + (k >> 1) * half) * size + x + (k & 1) * half) * 4 + 4);
      }
    }
  }
  puffs = finish(data, size, THREE.ClampToEdgeWrapping);
  return puffs;
}
