// study/novae.ts — single stars in Andromeda that flare and fade. Each level lets one more of
// them burn at a time. Where and when is fixed by the scene's clock alone, so a film can be made
// frame by frame and every player sees the same ones.

import * as THREE from 'three';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { seeded } from '../scene/components/seeded';
import { additive, EDGE } from './disc';

const val = <T>(value: T) => ({ value });
export const SLOTS = 6;
/** Seconds from one flare to the next in the same slot, and how far apart the slots are. */
const EVERY = 19, APART = 7.3;
/** Up in about a second and a half, then slowly down, as real ones do over weeks. */
export const flare = (t: number) => (t < 0 ? 0 : THREE.MathUtils.smoothstep(t, 0, 1.6) * Math.exp(-Math.max(0, t - 2.6) / 5.2) * (1 - THREE.MathUtils.smoothstep(t, 13, 18)));

export function createNovae() {
  const at = new Float32Array(SLOTS * 2 * 3), col = new Float32Array(SLOTS * 2 * 3), size = new Float32Array(SLOTS * 2), halfH = val(1), g = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(at, 3), color = new THREE.BufferAttribute(col, 3), sizes = new THREE.BufferAttribute(size, 1);
  g.setAttribute('position', pos); g.setAttribute('aCol', color); g.setAttribute('aSize', sizes);
  const points = new THREE.Points(g, additive(G.VS_POINT, G.FS_GLOW, { uHalfH: halfH, uGain: val(1), uMinPx: val(2) }));
  points.frustumCulled = false; points.renderOrder = 7; points.userData.order = 7;
  const hot = new THREE.Color('#fff2dc'), late = new THREE.Color('#ff9a78'), c = new THREE.Color();
  /** Most of them stand in the bulge and the inner disc, the brightest middle left out: there one could not see them. */
  const spot = (slot: number, turn: number) => { const r = seeded(4001 + slot * 131 + turn * 17); r(); const far = EDGE * (0.13 + 0.27 * r() ** 0.8), a = 6.28318 * r(), up = (r() - 0.5) * 0.3; return [far * Math.cos(a), up, far * Math.sin(a)] as const; };
  /** So many seconds each is ahead of the clock. */
  const ahead = Array.from({ length: SLOTS }, (_, i) => i * APART);
  return {
    points, count: SLOTS * 2,
    /** The one that comes with a new level flares at once. */
    begin(i: number, clock: number) { if (i < SLOTS) ahead[i] = EVERY * Math.ceil(clock / EVERY) - clock; }, setHeight: (h: number) => { halfH.value = h; },
    /** \`levels\` may be a fraction: the newest one is then still coming in. */
    at(clock: number, levels: number, scale = 1) {
      points.visible = levels > 0;
      for (let i = 0; i < SLOTS; i++) {
        const own = Math.min(1, Math.max(0, levels - i)), t = clock + ahead[i], turn = Math.floor(t / EVERY), k = own * flare(t - turn * EVERY), p = spot(i, turn), age = Math.min(1, (t - turn * EVERY) / 9);
        c.copy(hot).lerp(late, age ** 1.5);
        for (const [j, bright, wide] of [[0, 2.3, 0.125], [1, 0.24, 0.46]] as const) { const n = i * 2 + j; at.set(p, n * 3); col.set([c.r * k * bright, c.g * k * bright, c.b * k * bright], n * 3); size[n] = k > 0.002 ? wide * scale * (0.6 + 0.4 * k) : 0; }
      }
      pos.needsUpdate = color.needsUpdate = sizes.needsUpdate = true;
    },
  };
}
