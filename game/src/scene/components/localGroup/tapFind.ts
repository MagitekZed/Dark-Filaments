// localGroup/tapFind.ts — what a tap in T6 touches: a galaxy, however small on the screen, a place in
// one of the three great discs, a stream, a cloud of gas, or the dark between them. PURE.
//
// Unit-tested in src/test/engine/t6_group.test.ts.

import * as THREE from 'three';
import { UnderFinger } from '../../feedback/touch';
import type { Drawn } from './disc';
import { EDGE } from './discPoints';
import type { Card, Levels } from './groupLook';
import type { Host } from './places';
import { dustAt } from './tapDust';

/** A galaxy with a frame of its own, in which it is a disc in y = 0. */
export interface Large {
  name: string;
  at: THREE.Vector3;
  frame: THREE.Object3D;
  /** Units of the scene to one of its frame. */
  scale: number;
  /** One of the three great spirals: it lights where it is touched, not as a whole. */
  great: boolean;
  /** Not for ours, which T5 draws. */
  drawn?: Drawn;
}
interface SmallThing {
  name: string;
  at: THREE.Vector3;
  size: number;
}
export interface TapWorld {
  large: readonly Large[];
  small: ReadonlyArray<SmallThing & { host: Host; /** Shines by itself, not with all the others (uTapSmall). */ touched?(k: number): void }>;
  /** What lies along a line, or in one place: streams, and clouds of hydrogen. There from level `nth` + 1
   *  of its card on. */
  strands: ReadonlyArray<{ name: string; path: readonly THREE.Vector3[]; wide: readonly [number, number]; card: Card; nth: number; gas?: boolean }>;
  /** Large galaxies far behind that are not ours: they brighten, and nothing answers them. */
  strangers: ReadonlyArray<SmallThing & { touched(k: number): void }>;
}
/** Through which the scene is seen: a window of that size in CSS pixels. */
export interface Lens {
  camera: THREE.PerspectiveCamera;
  width: number;
  height: number;
}

/** In a great disc: its golden middle, its gold disc of old stars, its dust, its ring, anywhere else. */
type InDisc = 'middle' | 'star' | 'dust' | 'ring' | 'arm';
export interface Touched {
  what: 'small' | 'cloud' | 'ours' | 'pink' | InDisc | 'stranger' | 'hydrogen' | 'stream' | 'gas';
  /** Which of the large ones, the small ones or the strangers; -1 for what is none of them. */
  who: number;
  at: THREE.Vector3;
  /** In a large one, in its own frame. */
  x: number;
  z: number;
}

/** Of Andromeda's radius: where its middle ends, its gold disc, and its ring. */
const MIDDLE = 0.13, GOLD = 0.345, DUSTY = 0.95;
export const RING = [0.365, 0.52] as const;
/** Smaller pink regions than this cannot be touched by themselves: on a phone there would be nothing
 *  else. */
const PINK = 0.68;
/** Of a disc's radius, how far out it is there to be touched, and how far out it hides what is behind. */
const OUT = 0.93, HIDES = 0.72;
/** Of ours: how far out a tap beside it is still in it. */
const OURS = { reach: 4.2, edge: 5.5 };

/** Where a ray meets the disc of a galaxy, in its own frame. */
function inDisc({ frame }: Large, ray: THREE.Ray): THREE.Vector3 | null {
  frame.updateWorldMatrix(true, false);
  const r = ray.clone().applyMatrix4(frame.matrixWorld.clone().invert()), far = -r.origin.y / r.direction.y;
  return far > 0 && Number.isFinite(far) ? r.at(far, new THREE.Vector3()) : null;
}
export const toScene = ({ frame }: Large, x: number, z: number): THREE.Vector3 => new THREE.Vector3(x, 0, z).applyMatrix4(frame.matrixWorld);

export function whatIsTouched(world: TapWorld, { camera, width, height }: Lens, x: number, y: number, finger: boolean, levels: Levels): Touched {
  const under = new UnderFinger<Touched>(camera, width, height, x, y, finger), { ray } = under, owned = (card: string) => (levels[card] ?? 0) > 0;
  // The great discs under the finger, the nearest first.
  const discs = world.large.flatMap((one, who) => {
    const hit = one.great ? inDisc(one, ray) : null, r = hit ? Math.hypot(hit.x, hit.z) / EDGE : Infinity;
    return hit && r < OUT ? [{ one, who, hit, r, depth: under.see(toScene(one, hit.x, hit.z)).depth }] : [];
  }).sort((a, b) => a.depth - b.depth);
  const front = discs.at(0);
  const hidden = (at: THREE.Vector3) => !!front && front.r < HIDES && front.depth < under.see(at).depth;

  // One galaxy each.
  world.large.forEach((one, who) => {
    const { at, great, drawn, scale } = one;
    if (!great) {
      if (!hidden(at)) under.consider({ what: 'cloud', who, at, x: drawn?.heart?.x ?? 0, z: drawn?.heart?.z ?? 0 }, under.see(at), 0.5 * scale * EDGE);
    } else if (!drawn) {
      if (hidden(at)) return;
      const hit = inDisc(one, ray), r = hit ? Math.hypot(hit.x, hit.z) : 0, k = r > OURS.edge ? OURS.edge / r : 1;
      under.consider({ what: 'ours', who, at, x: hit ? hit.x * k : 0, z: hit ? hit.z * k : 0 }, under.see(at), OURS.reach);
    } else if (one.name === 'triangulum' && owned('Triangulum')) {
      for (const pink of drawn.pinks) {
        if (pink.size <= PINK || (pink.card && !owned(pink.card))) continue;
        const place = toScene(one, pink.x, pink.z), seen = under.see(place);
        if (seen.away < 0.16 * pink.size * scale * seen.unit + 0.6 * under.slack) under.consider({ what: 'pink', who, at: place, x: pink.x, z: pink.z }, seen, 0.2 * pink.size * scale);
      }
    }
  });
  world.small.forEach(({ at, size }, who) => {
    if (!hidden(at)) under.consider({ what: 'small', who, at, x: 0, z: 0 }, under.see(at), Math.min(1.5, 1.8 * size));
  });
  world.strangers.forEach(({ at, size }, who) => {
    if (!hidden(at)) under.consider({ what: 'stranger', who, at, x: 0, z: 0 }, under.see(at), size);
  });
  const best = under.best();
  if (best) return best;

  if (front) {
    const { one, who, hit, r } = front;
    return { what: placeIn(one, hit, r), who, at: toScene(one, hit.x, hit.z), x: hit.x, z: hit.z };
  }

  // A stream: the nearest piece of it on the screen.
  let least = under.slack, stream: Touched | null = null;
  for (const { path, wide, card, nth, gas } of world.strands) {
    if ((levels[card] ?? 0) <= nth) continue;
    path.forEach((at, i) => {
      const seen = under.see(at), missed = seen.away - 1.1 * THREE.MathUtils.lerp(...wide, i / path.length) * seen.unit;
      if (missed < least) [least, stream] = [missed, { what: gas ? 'hydrogen' : 'stream', who: -1, at, x: 0, z: 0 }];
    });
  }
  if (stream) return stream;

  // The dark, with its gas: where the finger's line of sight passes nearest to a large galaxy.
  let nearest = Infinity;
  const place = new THREE.Vector3(), p = new THREE.Vector3();
  for (const { at, scale } of world.large) {
    const away = ray.closestPointToPoint(at, p).distanceTo(at) / (scale * EDGE);
    if (away < nearest) {
      nearest = away;
      place.copy(p);
    }
  }
  return { what: 'gas', who: -1, at: place, x: 0, z: 0 };
}

/** The name the sound knows it by: a galaxy's own, wherever in it one taps. What lies between them is only what
 *  it is. */
export function nameOf({ what, who }: Touched, { large, small, strangers }: TapWorld): string {
  switch (what) {
    case 'small': return small[who].name;
    case 'stranger': return strangers[who].name;
    case 'cloud': case 'ours': case 'pink': case 'middle': case 'star': case 'dust': case 'ring': case 'arm': return large[who].name;
    case 'hydrogen': case 'stream': case 'gas': return what;
  }
}

function placeIn({ name, drawn }: Large, { x, z }: THREE.Vector3, r: number): InDisc | 'ours' {
  if (!drawn) return 'ours';
  if (name !== 'andromeda') return r < 0.1 ? 'middle' : 'arm';
  if (r < MIDDLE) return 'middle';
  if (dustAt(drawn.spec!, x, z) > DUSTY) return 'dust';
  if (r < GOLD) return 'star';
  return r > RING[0] && r < RING[1] ? 'ring' : 'arm';
}
