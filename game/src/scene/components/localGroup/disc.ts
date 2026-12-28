// localGroup/disc.ts — draws any galaxy with a disc from its numbers and its points (discPoints.ts). The
// look of it: discShaders.ts.

import * as THREE from 'three';
import { flatRound } from '../flatRound';
import * as G from '../galaxy/galaxyShaders';
import { cotOf, EDGE, shiftOf, type DiscPoints, type DiscSpec, type Pink } from './discPoints';
import { BLOBS, FS_CORE, FS_DUST, FS_LIGHT, FS_LINE, FS_THREAD, FS_VEIL, VS_CORE, VS_DOT, VS_UPRIGHT } from './discShaders';
import { paint, put, rgb, val } from './paint';
import type { Shared } from './shared';
import { discTap, type DiscTap } from './tapLight';
import { oldWay, type OldWay } from './turning';

/** A galaxy as it is drawn, in its own frame: EDGE units from its middle to where its light ends. */
export interface Drawn {
  group: THREE.Group;
  /** Its light as a whole. `wide`: 0 on a tall window, 1 on a wide one. */
  gain(k: number, wide: number): void;
  /** 0: pale, as a short photograph shows it. 1: all of it. */
  open(k: number): void;
  /** On which side of the disc the eye is, and how far from its plane: 0 on its edge, 1 straight above. */
  face(above: boolean, lean: number): void;
  /** Half the height of the drawing buffer, times how much larger its frame is than the scene's. */
  sized(half: number): void;
  tap: DiscTap;
  /** What a finger may find in it. */
  pinks: readonly Pink[];
  /** The Clouds: where the brightest pink region is. */
  heart?: { x: number; z: number };
  spec?: DiscSpec;
}

/** What is drawn after what, with the eye above the disc; and with it below, where that differs. */
const TURN = {
  veil: [0.2, 0.2], light: [1, 1], coreBehind: [2, 2], bulgeBelow: [2.1, 5.1], oldBelow: [3, 6], line: [3.4, 3.4], dust: [4, 4],
  coreBefore: [5, 5], bulgeAbove: [5.1, 2.1], oldAbove: [6, 3], young: [6, 6], glows: [6.1, 6.1], clouds: [6.2, 6.2], thread: [6.4, 6.4],
} as const;
/** So much of its old and young stars a galaxy shows before it is opened: a pale galaxy, not a smudge. */
const EARLY_STARS = 0.35;

/** @param way that of its old stars */
export function createDisc(s: DiscSpec, { old, bulge, young, clouds, glows, pinks }: DiscPoints, shared: Shared, way: OldWay): Drawn {
  const group = new THREE.Group(), tap = discTap(), { uNoise, uStill, uHalf } = shared, withArms = oldWay(shared.uRound);
  const uOpen = val(1), uVeil = val(0), uClosed = val(0), uHalfH = val(1), uGain = val(1), uMost = val(1e3);
  const turns: Array<[THREE.Object3D, readonly [number, number]]> = [];
  const add = (object: THREE.Mesh | THREE.Points, turn: readonly [number, number]) => {
    put(group, object, turn[0]);
    turns.push([object, turn]);
    return object;
  };
  group.name = s.name;

  // ── the disc: its light, its dust, and what it hides ──
  // As far out as each reaches in its shader.
  const lit = flatRound(1.12 * EDGE), dusty = flatRound(EDGE), { arms, floc, stars } = s;
  const shape = {
    uNoise, uStill, uOpen, uShift: val(new THREE.Vector2(...shiftOf(s))), uLoose: val(s.loose), uCalm: val(s.calm ?? 0.08),
    uRing: val([0, 1, 2].map((i) => {
      const ring = s.rings[i];
      return ring ? new THREE.Vector4(ring.at, ring.wide, ring.light, ring.even) : new THREE.Vector4(9, 0.1, 0, 1);
    })),
    uArm: val(new THREE.Vector4(arms.many, cotOf(s), arms.phase, arms.narrow)),
    uArmTo: val(new THREE.Vector4(arms.from, arms.to, arms.light, arms.stray)),
    uFloc: val(new THREE.Vector4(floc.light, floc.cot, floc.turns, floc.from)),
    ...tap,
  };
  const uInner = val(rgb(s.inner)), uYoung = val(rgb(s.young));
  add(new THREE.Mesh(lit, paint(G.VS_PLANE, FS_LIGHT, {
    ...shape, uGain, uInner, uYoung, uOuter: val(rgb(s.outer)), uSplit: val(new THREE.Vector2(...s.split)), uLop: val(new THREE.Vector2(...s.lop)),
    uDisc: val(new THREE.Vector4(s.fall, s.ragged, s.disc, 0)), uStreaks: val(s.streaks ?? 1), uYield: val(s.yields ?? 0), uYieldTo: val(s.yieldsTo ?? 20), uKeep: val(s.keeps ?? 0),
  })), TURN.light);
  add(new THREE.Mesh(dusty, paint(G.VS_PLANE, FS_DUST, { ...shape, uDust: val(new THREE.Vector3(s.dust.arm, s.dust.ring, s.dust.web)) }, { dust: true })), TURN.dust);
  const upright: THREE.Object3D[] = [];
  if (s.veil) {
    add(new THREE.Mesh(dusty, paint(G.VS_PLANE, FS_VEIL, { uVeil }, { dust: true })), TURN.veil);
    const standing = new THREE.PlaneGeometry(1, 1);
    upright.push(
      add(new THREE.Mesh(standing, paint(VS_UPRIGHT, FS_LINE, { uNoise, uClosed, uGain, uInner, uYoung })), TURN.line),
      add(new THREE.Mesh(standing, paint(VS_UPRIGHT, FS_THREAD, { uNoise, uClosed }, { dust: true })), TURN.thread),
    );
  }

  // ── the middle, one half on each side of the dust ──
  const each = <T>(of: (b: DiscSpec['blobs'][number]) => T) => val(Array.from({ length: BLOBS }, (_, i) => of(s.blobs[i] ?? { size: [1, 1, 1], light: 0, color: '#000' })));
  const blobs = { uSize: each((b) => new THREE.Vector3(...b.size)), uCol: each((b) => rgb(b.color, b.light)), uTurn: each((b) => new THREE.Vector2(Math.cos(b.turn ?? 0), Math.sin(b.turn ?? 0))) };
  const far = Math.max(...s.blobs.map((b) => Math.max(b.size[0], b.size[2]) * 3.2)), high = Math.max(...s.blobs.map((b) => b.size[1] * 3.4));
  const box = new THREE.BoxGeometry(2 * far, 2 * high, 2 * far);
  // Drawn from inside it, too.
  for (const side of [0, 1]) {
    add(new THREE.Mesh(box, paint(VS_CORE, FS_CORE, { ...blobs, uBlobs: val(s.blobs.length), uGain, uOpen, uMost, uTapHow: tap.uTapHow }, { defines: { SIDE: side }, side: THREE.BackSide })), side ? TURN.coreBefore : TURN.coreBehind);
  }

  // ── the grain ──
  const grains: Array<{ gain: THREE.IUniform<number>; light: number; early: number }> = [];
  const points = (g: THREE.BufferGeometry, turn: readonly [number, number], light: number, early: number, fragment = G.FS_STAR, goes = withArms) => {
    const gain = val(light);
    grains.push({ gain, light, early });
    add(new THREE.Points(g, paint(VS_DOT, fragment, { uHalf, uHalfH, uGain: gain, uMinPx: val(2), uCot: val(cotOf(s)), ...tap, ...goes })), turn);
  };
  const { bright } = stars;
  points(old[0], TURN.oldBelow, 0.42 * bright, EARLY_STARS, G.FS_STAR, way);
  points(old[1], TURN.oldAbove, 0.42 * bright, EARLY_STARS, G.FS_STAR, way);
  points(bulge[0], TURN.bulgeBelow, 0.34 * bright, EARLY_STARS);
  points(bulge[1], TURN.bulgeAbove, 0.34 * bright, EARLY_STARS);
  points(young, TURN.young, 0.33 * bright, EARLY_STARS);
  points(glows, TURN.glows, 0.54 * bright, 0, G.FS_GLOW);
  points(clouds, TURN.clouds, 0.28 * bright, 0);

  // Nearly closed, all its single lights fall on one line and would add up to white.
  let all = 1, crowded = 1;
  const light = () => {
    uGain.value = all;
    uVeil.value = (s.veil ?? 0) * Math.min(1, all) * uOpen.value;
    for (const { gain, light: full, early } of grains) gain.value = full * all * (early + (1 - early) * uOpen.value ** 2) * crowded;
  };
  light();
  return {
    group, tap, pinks, spec: s,
    gain(k, wide) {
      all = k;
      if (s.most) uMost.value = THREE.MathUtils.lerp(...s.most, wide);
      light();
    },
    open(k) {
      uOpen.value = k;
      light();
    },
    face(above, lean) {
      for (const [object, turn] of turns) object.renderOrder = turn[above ? 0 : 1];
      crowded = 0.3 + 0.7 * THREE.MathUtils.smoothstep(lean, 0, 0.3);
      uClosed.value = (1 - THREE.MathUtils.smoothstep(lean, 0.015, 0.1)) * uOpen.value;
      for (const object of upright) object.visible = uClosed.value > 0.003;
      light();
    },
    sized(half) {
      uHalfH.value = half;
    },
  };
}
