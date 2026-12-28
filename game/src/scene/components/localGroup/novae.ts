// localGroup/novae.ts — Classical Novae: single stars in Andromeda that flare and fade. Each level lets
// one more of them burn at a time. Their places come from fixed seeds, the same for every player, one
// after the other. Which of them burns at a moment depends on when its level was bought: a new one
// flares at once. They are old stars, and go round with those around them.

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { seeded } from '../seeded';
import { EDGE } from './discPoints';
import { CARDS } from './groupLook';
import { paint, put, val } from './paint';
import { GONE_ROUND, type OldWay } from './turning';

const SLOTS = CARDS['Classical Novae'];
/** Seconds from one flare to the next in the same slot, and how far apart the slots are. */
const EVERY = 19, APART = 7.3;
const { smoothstep } = THREE.MathUtils;
/** Up in about a second and a half, then slowly down, as real ones do over weeks. */
export const flare = (t: number): number => (t < 0 ? 0 : smoothstep(t, 0, 1.6) * Math.exp(-Math.max(0, t - 2.6) / 5.2) * (1 - smoothstep(t, 13, 18)));

/** Most of them stand in the bulge and the inner disc, the brightest middle left out: there one could not
 *  see them. */
function spot(slot: number, round: number): [number, number, number] {
  const rand = seeded(4001 + slot * 131 + round * 17);
  rand();
  const far = EDGE * (0.13 + 0.27 * rand() ** 0.8), a = 6.28318 * rand(), up = (rand() - 0.5) * 0.3;
  return [far * Math.cos(a), up, far * Math.sin(a)];
}
const VERTEX = G.VS_POINT.replace('void main() { put(position, uGain); }', `${GONE_ROUND}\nvoid main() { put(goneRound(position), uGain); }`);
const HOT = new THREE.Color('#fff2dc'), LATE = new THREE.Color('#ff9a78');
/** Each is a small hard light in a wide soft one: how bright, how wide. */
const LIGHTS = [[2.3, 0.125], [0.24, 0.46]] as const;

export interface Novae {
  /** The one of this slot flares at once: it has just been bought. */
  begin(slot: number, clock: number): void;
  /** @param levels may be a fraction: the newest one is then still coming in */
  at(clock: number, levels: number): void;
  sized(half: number): void;
}
/** @param into Andromeda's own frame  @param way that of its old stars */
export function createNovae(into: THREE.Group, way: OldWay): Novae {
  const many = SLOTS * LIGHTS.length, uHalfH = val(1), g = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(many * 3), 3), color = new THREE.BufferAttribute(new Float32Array(many * 3), 3), size = new THREE.BufferAttribute(new Float32Array(many), 1);
  for (const [name, attribute] of [['position', at], ['aCol', color], ['aSize', size]] as const) g.setAttribute(name, attribute.setUsage(THREE.DynamicDrawUsage));
  const points = put(into, new THREE.Points(g, paint(VERTEX, G.FS_GLOW, { uHalfH, uGain: val(1), uMinPx: val(2), ...way })), 7), c = new THREE.Color();
  /** So many seconds each is ahead of the clock. */
  const ahead = Array.from({ length: SLOTS }, (_, i) => i * APART);
  return {
    begin(slot, clock) {
      ahead[slot] = EVERY * Math.ceil(clock / EVERY) - clock;
    },
    sized(half) {
      uHalfH.value = half;
    },
    at(clock, levels) {
      points.visible = levels > 0;
      for (let i = 0; i < SLOTS; i++) {
        const t = clock + ahead[i], round = Math.floor(t / EVERY), since = t - round * EVERY, k = Math.min(1, Math.max(0, levels - i)) * flare(since);
        c.copy(HOT).lerp(LATE, Math.min(1, since / 9) ** 1.5);
        LIGHTS.forEach(([bright, wide], j) => {
          const n = i * LIGHTS.length + j;
          at.setXYZ(n, ...spot(i, round));
          color.setXYZ(n, c.r * k * bright, c.g * k * bright, c.b * k * bright);
          size.setX(n, k > 0.002 ? wide * (0.6 + 0.4 * k) : 0);
        });
      }
      at.needsUpdate = color.needsUpdate = size.needsUpdate = true;
    },
  };
}
