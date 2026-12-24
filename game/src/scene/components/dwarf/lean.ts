// dwarf/lean.ts — the old stars lean toward the finger, and swing back. PURE.
//
// Nothing but gravity holds these stars, so a tug on them shows as it would in a real
// swarm: the near ones come over, overshoot their places on the way back, and settle,
// each in its own time, because no two are on the same orbit. All of it happens in the
// vertex shader; leanOf() is the same for the few things here that are not points.

import { Vector3, Vector4, type Object3D, type Vector2 } from 'three';
import { slotFor } from '../../feedback/touch';
import type { PointsPatch } from '../pointsPatch';
import { press, spot, stepSpot, stirs, type Spot } from './bound';

interface Lean extends Spot {
  /** Where the stars lean to, and where the finger is by now. */
  at: Vector3;
  aim: Vector3;
  /** Stars this far from there are pulled the most, more or less. */
  reach: number;
}

const LEANS = 8;
/** Quick, middling and slow stars: seconds for one swing there and back. */
const SWINGS = [1.25, 1.6, 2.1];
/** Taps closer together than this share of their reach are one place. */
const SAME_PLACE = 0.55;
/** How far a star goes, as a share of its distance to the finger. The cloud keeps its shape. */
const FAR = 0.22;
/** How far it strays to the side of that, for a star on a slow orbit. */
const ASIDE = 0.7;
/** The pull reaches this many times farther along the line of sight than across it. */
const DEEP = 2;

const leans = Array.from({ length: LEANS }, (): Lean => ({ ...spot(SWINGS.length), at: new Vector3(), aim: new Vector3(), reach: 1 }));

/** Per lean. uLeanAt: where, and w its reach. uLeanHow: the three swings, and w its light.
 *  Shared by reference with every material that leans. */
export const LEANS_NOW = {
  uLeanAt: { value: leans.map(() => new Vector4()) },
  uLeanHow: { value: leans.map(() => new Vector4()) },
};

/** Tugs on the stars around a place, in the scene's own units. */
export function leanTo(at: Vector3, reach: number): void {
  const { slot, fresh } = slotFor(leans, (i) => leans[i].aim.distanceTo(at), SAME_PLACE * reach, stirs), lean = leans[slot];
  lean.aim.copy(at);
  if (fresh) {
    lean.at.copy(at);
    lean.reach = reach;
  }
  press(lean);
}

/** @param moves 1, or less to keep everything nearer its place */
export function stepLeans(dt: number, moves: number): void {
  const swings = leans.map((l) => {
    stepSpot(l, SWINGS, dt);
    return l.swings.map(({ x }) => x / (1 + 0.35 * Math.abs(x)));
  });
  // However many there are, together they pull no harder than one.
  const share = (moves * FAR) / Math.max(1, swings.reduce((sum, s) => sum + Math.max(...s.map(Math.abs)), 0));
  leans.forEach((l, i) => {
    l.at.lerp(l.aim, 1 - Math.exp(-dt * 7));
    LEANS_NOW.uLeanAt.value[i].set(l.at.x, l.at.y, l.at.z, l.reach);
    const [a, b, c] = swings[i], how = LEANS_NOW.uLeanHow.value[i].set(share * a, share * b, share * c, l.light.value);
    if (how.dot(how) < 1e-7) how.setScalar(0);
  });
}

const num = (x: number) => x.toFixed(4);
const OWN = [7.31, 3.17, 5.73];

/** For the vertex shader of whatever leans, with LEANS_NOW among its uniforms. */
export const LEANING = /* glsl */ `
uniform vec4 uLeanAt[${LEANS}], uLeanHow[${LEANS}];
// Of a star as the camera sees it: how far it leans, and in w the light on it.
vec4 leaning(vec3 star, vec3 place) {
  float own = fract(dot(place, vec3(${OWN.map(num).join(', ')})));
  vec4 all = vec4(0.0);
  for (int i = 0; i < ${LEANS}; i++) {
    vec4 how = uLeanHow[i];
    if (dot(how, how) == 0.0) continue;
    vec3 to = (viewMatrix * vec4(uLeanAt[i].xyz, 1.0)).xyz;
    vec3 sight = normalize(to);
    to -= star;
    float deep = dot(to, sight), reach = uLeanAt[i].w;
    vec3 across = to - sight * deep;
    float near = exp(-(dot(across, across) + deep * deep / ${num(DEEP * DEEP)}) / (reach * reach));
    float swing = own < 0.5 ? mix(how.x, how.y, own * 2.0) : mix(how.y, how.z, own * 2.0 - 1.0);
    all.xyz += (across * swing + cross(sight, across) * (how.x - how.z) * (own - 0.5) * ${num(ASIDE)}) * near;
    all.w += near * how.w;
  }
  return all;
}
`;

const to = new Vector3(), sight = new Vector3(), side = new Vector3();

/** The same for one star in the scene's own units, seen from `eye`. */
export function leanOf(star: Vector3, place: Vector3, eye: Vector3, out: Vector3): Vector3 {
  const { uLeanAt, uLeanHow } = LEANS_NOW, phase = place.x * OWN[0] + place.y * OWN[1] + place.z * OWN[2], own = phase - Math.floor(phase);
  out.set(0, 0, 0);
  uLeanHow.value.forEach((how, i) => {
    if (how.dot(how) === 0) return;
    const { x, y, z, w: reach } = uLeanAt.value[i];
    to.set(x, y, z);
    sight.copy(to).sub(eye).normalize();
    to.sub(star);
    const deep = to.dot(sight), across = to.addScaledVector(sight, -deep);
    const near = Math.exp(-(across.lengthSq() + (deep / DEEP) ** 2) / reach ** 2);
    const swing = own < 0.5 ? how.x + (how.y - how.x) * own * 2 : how.y + (how.z - how.y) * (own * 2 - 1);
    out.addScaledVector(side.crossVectors(sight, across), (how.x - how.z) * (own - 0.5) * ASIDE * near).addScaledVector(across, swing * near);
  });
  return out;
}

const star = new Vector3(), moved = new Vector3();

/** Keeps something that is not a point with the star it belongs to. `rest`: that star's
 *  place in the parent of `thing`. */
export function leanAlong(thing: Object3D, rest: Vector3, eye: Vector3, share = 1): void {
  if (LEANS_NOW.uLeanHow.value.every((how) => how.w === 0)) {
    thing.position.copy(rest);
    return;
  }
  const { parent } = thing;
  if (!parent) return;
  parent.localToWorld(star.copy(rest));
  star.addScaledVector(leanOf(star, rest, eye, moved), share);
  thing.position.copy(parent.worldToLocal(star));
}

// ── materials ───────────────────────────────────────────────────────────────

/** Points that lean, and light up as they do: the faint ones most, so that where many are
 *  close together they stay stars.
 *  @param light x: how much brighter the nearest get. y: 0..1, how much less of that there is
 *  around the origin, where they are crowded and bright already  @param share of it all, 0..1 */
export const leaningPoints = (light: { value: Vector2 }, share = { value: 1 }): PointsPatch => ({
  onBeforeCompile(shader) {
    Object.assign(shader.uniforms, LEANS_NOW, { uLeans: share, uLeanLight: light });
    shader.vertexShader = `${LEANING}uniform float uLeans;\nuniform vec2 uLeanLight;\n${shader.vertexShader}`
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 lean = leaning(mvPosition.xyz, position) * uLeans;
        lean.w = min(lean.w, 1.0) * (1.0 - uLeanLight.y * exp(-dot(position, position) / 64.0));
        mvPosition.xyz += lean.xyz;
        gl_Position = projectionMatrix * mvPosition;
        vColor.rgb *= 1.0 + uLeanLight.x * lean.w / (1.0 + dot(vColor.rgb, vColor.rgb));`)
      .replace('gl_PointSize = size;', 'gl_PointSize = size * (1.0 + 0.3 * lean.w);');
  },
  customProgramCacheKey: () => 'leaning',
});
