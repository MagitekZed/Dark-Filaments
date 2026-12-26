// study/disc.ts — any galaxy with a disc, made the way T5's is: one lit quad, the same quad
// again as dust, the middle as soft 3D blobs, and points for the grain. What T5 has by hand
// (two arms that meet a bar) is here a handful of numbers, so that one shader draws them all.
//
// Own frame as in T5: the disc in y = 0, turning about +y toward decreasing angle, arms winding
// outward toward increasing angle. EDGE units from the middle to where its light ends.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import { EXTINCTION, SPIRAL_NOISE } from '../scene/components/arm/armShaders';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { gaussian, seeded } from '../scene/components/seeded';
import { discTap, TAP_DISC, type DiscTap } from './tapLight';
import { VEIL } from './veil';

export const EDGE = 7;
const BLOBS = 6;
/** So much of its single stars a galaxy shows before it is opened: a pale galaxy, not a smudge. */
const EARLY_STARS = 0.35;

export interface Blob { at?: [number, number, number]; size: [number, number, number]; turn?: number; light: number; color: string }
export interface Spot { x: number; z: number; size: number; kind: 'pink' | 'blue' }
export interface DiscSpec {
  name: string; seed: number;
  /** How fast its light falls outward, in edge radii, and how frayed the rim is. */
  fall: number; ragged: number;
  inner: string; outer: string; young: string; split: [number, number];
  disc: number;
  arms: { many: number; pitch: number; phase: number; narrow: number; from: number; to: number; light: number; stray: number };
  floc: { light: number; cot: number; turns: number; from: number };
  /** 0: its patches are drawn out the way it turns. 1: they lie anyhow, as in the Clouds. */
  loose: number;
  rings: Array<{ at: number; wide: number; light: number; even: number }>;
  dust: { arm: number; ring: number; web: number };
  lop: [much: number, angle: number];
  blobs: Blob[];
  /** Points: old, young, blue clouds, pink regions. */
  stars: { old: number; young: number; clouds: number; pink: number; bright: number; warm: number; pinkSize?: number; bulge?: number };
  named?: Spot[];
  /** Within this radius it is smooth: no lanes, no streaks. A real bulge has no grooves. */
  calm?: number;
  /** How strongly its light is drawn out the way it turns, 1 as in the study. */
  streaks?: number;
  /** Above this much light a color only deepens slowly and never runs to white. */
  most?: number;
  /** How much of the disc's light gives way under the bulge. */
  yields?: number;
  /** How far out it gives way: smaller is farther. */
  yieldsTo?: number;
  /** How firmly the brightest parts of the disc are held back from white. */
  keeps?: number;
  /** How much it hides of what stands behind it, 0 to 1 (veil.ts). */
  veil?: number;
}

// ── tap: begin (tapLight.ts) ──
const VS_DOT = G.VS_POINT.replace('void main() { put(position, uGain); }', `${TAP_DISC}
uniform float uCot;
void main() {
  put(position, uGain);
  if (uTapOn <= 0.0) return;
  vec4 place = tapPlaces(position.xz, uCot);
  float pink = step(vC.g, 0.45 * vC.r);
  vC *= max(0.0, 1.0 + uTapHow.z * (tapFront(position.xz, tapBent(position.xz, uCot) + 0.9 * sin(position.x * 2.3 + 1.7 * sin(position.z * 1.9)))) + 0.8 * uTapAll + 1.1 * place.x + 2.4 * place.y * (1.0 - 0.6 * pink) + 4.0 * place.z * pink);
  gl_PointSize *= 1.0 + 0.4 * min(1.0, place.y + 1.5 * place.z * pink);
}`);
// ── tap: end ──

const FS_LIGHT = /* glsl */ `
// Young light takes the place of the old warm light under it, or gold and blue would add up to violet.
#define WHOLE(c, y) (mix(c, (c) * vec3(0.55, 0.8, 1.0), min(1.0, (y) * 0.9)) + uYoung * (y) * 0.85)
#define EDGE ${EDGE.toFixed(1)}
varying vec2 vX;
uniform sampler2D uNoise;
uniform vec4 uDisc, uArm, uArmTo, uFloc, uRing[3];
uniform vec3 uInner, uOuter, uYoung;
uniform vec2 uSplit, uShift, uLop;
uniform float uGain, uLoose, uCalm, uStreaks, uOpen, uYield, uYieldTo, uKeep, uEarly;
${SPIRAL_NOISE}
${TAP_DISC}
void main() {
  float r = length(vX) / EDGE;
  if (r > 1.12) discard;
  float a = atan(vX.y, vX.x), L = log(max(r, 0.004));
  vec4 cloud = texture2D(uNoise, vX * 0.21 + uShift), small = texture2D(uNoise, vX * 0.72 + uShift.yx);
  vec4 streak = spiralNoise(L, a, uFloc.y, uFloc.z, 1.1, uShift), fine = spiralNoise(L, a, uFloc.y * 0.92, uFloc.z * 2.0 + 1.0, 3.4, uShift + 0.3);
  streak = mix(streak, texture2D(uNoise, vX * 0.33 + uShift + 0.17), uLoose);
  fine = mix(fine, texture2D(uNoise, vX * 1.15 + uShift + 0.41), uLoose);
  float rr = r * (1.0 - uLop.x * cos(a - uLop.y));
  rr += uDisc.y * (1.0 - cloud.b - streak.b) * smoothstep(0.15, 0.8, r);
  float disc = exp(-max(rr, 0.0) / uDisc.x) * (1.0 - smoothstep(0.5, 0.97, rr + 0.07 * (small.r - 0.5))) * (1.0 - smoothstep(0.85, 1.1, r));
  float still = smoothstep(uCalm, uCalm + 0.2, r);
  float mottle = 1.0 + 0.35 * (cloud.r - 0.5) * mix(0.35, 1.0, still) + still * uStreaks * (1.0 - 0.75 * smoothstep(0.55, 0.85, r)) * (0.7 * (streak.r - 0.5) + 0.45 * (fine.b - 0.5));
  vec3 tint = mix(uInner, uOuter, smoothstep(uSplit.x, uSplit.y, r));
  vec3 c = tint * mottle * uDisc.z;
  // ── arms ──
  float grain = small.r * 0.5 + fine.r * 0.5, reach = smoothstep(uArmTo.x, uArmTo.x + 0.12, r) * (1.0 - smoothstep(uArmTo.y - 0.3, uArmTo.y, r));
  float ph = uArm.x * (a - uArm.y * L - uArm.z) + uArmTo.w * ((cloud.r - 0.5) * 2.6 + 0.6 * sin(L * 5.0 + uShift.x * 40.0));
  float old = exp(uArm.w * 0.3 * (cos(ph + 0.1) - 1.0)), young = exp(uArm.w * (cos(ph + 0.35 + (small.b - 0.5) * 0.9) - 1.0));
  c += mix(tint, vec3(0.75), 0.4) * old * reach * uArmTo.z * 0.45;
  float y = young * reach * uArmTo.z * (0.25 + 1.7 * smoothstep(0.32, 0.88, grain));
  // ── rings ──
  for (int i = 0; i < 3; i++) {
    float q = (r - uRing[i].x - 0.018 * sin(a + 2.0) - 0.03 * (streak.b - 0.5)) / uRing[i].y;
    float lumps = mix(0.12 + 2.0 * smoothstep(0.36, 0.85, streak.r * 0.45 + small.r * 0.55), 1.0, uRing[i].w);
    y += exp(-q * q * (q > 0.0 ? 0.7 : 1.5)) * lumps * uRing[i].z;
    c += tint * exp(-0.4 * q * q) * uRing[i].z * 0.25;
  }
  // ── patches of young stars everywhere ──
  y += uFloc.x * smoothstep(0.50, 0.86, streak.b * 0.4 + fine.r * 0.3 + small.r * 0.3) * smoothstep(uFloc.w, uFloc.w + 0.2, r) * (1.0 - smoothstep(0.75, 1.0, r)) * 1.6;
  // ── tap: begin ── The young light answers most: it is torn and small, so a front is seen in it
  // without lighting everything. The smooth light answers a little, in its own color.
  vec3 shine = vec3(1.0); float young1 = 1.0, pale = 1.0;
  if (uTapOn > 0.0) {
    float front = tapFront(vX, tapBent(vX, uArm.y) + 1.7 * (streak.b - 0.5) + 1.5 * (cloud.b - 0.5) + 0.8 * (small.b - 0.5));
    vec4 place = tapPlaces(vX, uArm.y);
    shine = max(vec3(0.0), 1.0 + tapOwn(tint) * (uTapHow.x * front + 0.35 * uTapAll + 0.8 * place.x + 0.5 * place.y));
    pale += 0.7 * front + 0.8 * uTapAll + 1.3 * min(1.0, place.x + place.y);
    young1 = max(0.0, 1.0 + uTapHow.y * front + 0.8 * uTapAll + 0.8 * place.x + 1.5 * place.y);
  }
  // ── tap: end ──
  vec3 rest = WHOLE(c, y);
  c = uTapOn > 0.0 ? WHOLE(c * shine, y * young1) : rest;
  // Not opened yet: the same galaxy as a short exposure shows it, pale and without its pink light.
  float early = dot(rest, vec3(0.3, 0.5, 0.2));
  float open = smoothstep(0.0, 1.0, clamp(uOpen * 1.7 - r * 0.7, 0.0, 1.0));
  c = mix(vec3(0.58, 0.76, 1.06) * early * uEarly * pale, c, open);
  c *= disc;
  // Its brightest places keep their color instead of running to white. As at rest: what a tap adds is seen whole.
  c /= 1.0 + uKeep * max(0.0, disc * dot(rest, vec3(0.4, 0.45, 0.15)) - 0.16);
  // Under a bulge the disc gives way to it, after the line above and not before: that one would even it out again, and
  // the middle would be a flat plate instead of a light that comes from inside.
  c *= 1.0 - uYield * exp(-r * r * uYieldTo);
  gl_FragColor = vec4(c * uGain, 1.0);
}`;

const FS_DUST = /* glsl */ `
#define EDGE ${EDGE.toFixed(1)}
varying vec2 vX;
uniform sampler2D uNoise;
uniform vec4 uArm, uArmTo, uFloc, uRing[3];
uniform vec3 uDust;
uniform vec2 uShift;
uniform float uGain, uLoose, uCalm, uStreaks, uOpen;
${SPIRAL_NOISE}
${TAP_DISC}
void main() {
  float r = length(vX) / EDGE;
  if (r > 1.0) discard;
  float a = atan(vX.y, vX.x), L = log(max(r, 0.004));
  vec4 cloud = texture2D(uNoise, vX * 0.21 + uShift), small = texture2D(uNoise, vX * 0.72 + uShift.yx), grain = texture2D(uNoise, vX * 1.9 + uShift);
  vec4 swirl = spiralNoise(L + (cloud.b - 0.5) * 0.1, a, uFloc.y, uFloc.z + 1.0, 1.0, uShift + 0.6), thread = spiralNoise(L + (cloud.r - 0.5) * 0.14, a, uFloc.y * 0.85, uFloc.z * 2.0, 2.6, uShift + 0.11);
  swirl = mix(swirl, texture2D(uNoise, vX * 0.4 + uShift + 0.6), uLoose); thread = mix(thread, texture2D(uNoise, vX * 0.9 + uShift + 0.11), uLoose);
  float reach = smoothstep(uArmTo.x, uArmTo.x + 0.1, r) * (1.0 - smoothstep(uArmTo.y - 0.35, uArmTo.y, r));
  float ph = uArm.x * (a - uArm.y * L - uArm.z) + uArmTo.w * ((cloud.r - 0.5) * 2.6 + 0.6 * sin(L * 5.0 + uShift.x * 40.0));
  float lane = exp(uArm.w * 2.6 * (cos(ph - 0.55 + (small.b - 0.5) * 0.8) - 1.0)) * (0.25 + 1.2 * small.g) * smoothstep(0.15, 0.6, swirl.r + 0.2);
  float tau = lane * reach * uDust.x * 1.7;
  for (int i = 0; i < 3; i++) {
    float q = (r - uRing[i].x + 0.55 * uRing[i].y - 0.018 * sin(a + 2.0) - 0.03 * (small.b - 0.5)) / (uRing[i].y * 0.55);
    tau += exp(-q * q) * min(1.0, uRing[i].z) * uDust.y * (0.2 + 1.3 * smoothstep(0.3, 0.8, swirl.g * 0.6 + small.g * 0.4));
  }
  float web = smoothstep(0.55, 1.0, swirl.g) * (0.35 + 0.9 * cloud.r) + smoothstep(0.5, 1.05, thread.a) * smoothstep(0.35, 0.8, swirl.r) * 0.7;
  tau += web * uDust.z * mix(0.45, 1.0, smoothstep(0.18, 0.36, r)) * smoothstep(0.05, 0.2, r) * smoothstep(uCalm * 0.7, uCalm + 0.26, r) * (1.0 - smoothstep(0.55, 0.95, r));
  tau *= 0.55 + 0.9 * grain.g;
  if (uTapOn > 0.0) tau *= 1.0 + 1.2 * tapPlaces(vX, uArm.y).w; // tap
  gl_FragColor = vec4(1.0 - exp(-tau * uGain * max(0.5, smoothstep(0.0, 1.0, clamp(uOpen * 1.7 - r * 0.7, 0.0, 1.0))) * ${EXTINCTION}), 1.0);
}`;

// What stands behind the disc is dimmed by it.
const FS_VEIL = /* glsl */ `
varying vec2 vX;
uniform float uVeil;
void main() { gl_FragColor = vec4(vec3(uVeil * (1.0 - smoothstep(${VEIL.from.toFixed(2)}, ${VEIL.to.toFixed(2)}, length(vX) / ${EDGE.toFixed(1)}))), 1.0); }`;
// Seen from its edge a disc is a thin line of light, with its dust as a torn dark thread along the middle. The flat
// sheet above has no thickness and would be gone. These two stand upright in the disc and turn with the eye; they
// are there only while the disc is nearly closed.
const VS_LANE = /* glsl */ `
varying vec2 vAt;
void main() {
  vec3 eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz, side = normalize(vec3(eye.z, 0.0, -eye.x));
  vAt = position.xy * 2.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(side * vAt.x * ${(EDGE * 0.86).toFixed(2)} + vec3(0.0, vAt.y * 0.5, 0.0), 1.0);
}`;
const FS_SLAB = /* glsl */ `
varying vec2 vAt;
uniform sampler2D uNoise;
uniform vec3 uInner, uYoung;
uniform float uGain, uLane;
void main() {
  float x = abs(vAt.x); vec4 n = texture2D(uNoise, vec2(vAt.x * 2.6 + 0.1, vAt.y * 0.12)), m = texture2D(uNoise, vec2(vAt.x * 9.0, vAt.y * 0.5));
  float high = 0.17 * (1.0 + 0.5 * (n.g - 0.5)) * (1.0 - 0.35 * x), y = vAt.y / high;
  float light = (0.62 * exp(-x * 1.7) + 0.20 * exp(-pow((x - 0.5) / 0.13, 2.0))) * (1.0 - smoothstep(0.7, 1.0, x + 0.12 * (n.r - 0.5))) * (0.65 + 0.7 * m.r);
  vec3 c = mix(uInner * vec3(1.0, 0.95, 0.9), mix(uYoung, vec3(1.0), 0.35), smoothstep(0.16, 0.48, x + 0.1 * (n.b - 0.5)));
  gl_FragColor = vec4(c * light * (0.7 * exp(-y * y) + 0.3 * exp(-1.4 * abs(y))) * (1.0 - smoothstep(0.75, 1.0, abs(vAt.y))) * uLane * uGain, 1.0);
}`;
const FS_LANE = /* glsl */ `
varying vec2 vAt;
uniform sampler2D uNoise;
uniform float uLane;
void main() {
  vec4 n = texture2D(uNoise, vec2(vAt.x * 1.9, vAt.y * 0.16)), m = texture2D(uNoise, vec2(vAt.x * 1.7 + 0.3, vAt.y * 0.3));
  float y = vAt.y + (n.r - 0.5) * 0.16 + (m.b - 0.5) * 0.09, thick = 0.062 * (0.6 + 0.9 * n.b) * (1.0 - 0.45 * abs(vAt.x));
  float tau = exp(-y * y / (thick * thick)) * (0.3 + 1.0 * smoothstep(0.2, 0.8, m.r)) * (1.0 - smoothstep(0.6, 0.95, abs(vAt.x))) * uLane;
  gl_FragColor = vec4(1.0 - exp(-tau * ${EXTINCTION}), 1.0);
}`;

const VS_CORE = /* glsl */ `
varying vec3 vFrom, vP;
void main() {
  vP = position;
  vFrom = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FS_CORE = /* glsl */ `
varying vec3 vFrom, vP;
uniform vec3 uAt[${BLOBS}], uSize[${BLOBS}], uCol[${BLOBS}];
uniform vec2 uTurn[${BLOBS}];
uniform float uGain, uMost, uOpen;
uniform vec4 uTapHow; // tap
float upTo(float x) { return 1.0 / (1.0 + exp(clamp(-x * (1.5976 + 0.07056 * x * x), -40.0, 40.0))); }
vec3 turned(vec3 p, vec2 t) { return vec3(t.x * p.x + t.y * p.z, p.y, t.x * p.z - t.y * p.x); }
void main() {
  vec3 dir = normalize(vP - vFrom);
  float cut = -vFrom.y / (abs(dir.y) < 1e-4 ? 1e-4 : dir.y);
  if (cut < 0.0) cut = 1e4;
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${BLOBS}; i++) {
    vec3 p = turned(vFrom - uAt[i], uTurn[i]) / uSize[i], d = turned(dir, uTurn[i]) / uSize[i];
    float dd = dot(d, d), pd = dot(p, d), nearest = -pd / dd;
    float light = exp(-0.5 * max(0.0, dot(p, p) - pd * pd / dd)) / (sqrt(dd) * uSize[i].y);
    float before = upTo((cut - nearest) * sqrt(dd));
    #if SIDE == 0
    c += uCol[i] * light * (1.0 - before);
    #else
    c += uCol[i] * light * before;
    #endif
  }
  c = mix(vec3(0.95, 0.95, 1.0) * dot(c, vec3(0.3, 0.5, 0.2)) * 0.32, c, uOpen);
  c /= 1.0 + dot(c, vec3(0.45, 0.45, 0.1)) / uMost;
  c *= 1.0 + uTapHow.w * vec3(0.36, 0.25, 0.05); // tap: the middle shines, and stays gold
  gl_FragColor = vec4(c * uGain, 1.0);
}`;

const val = <T>(value: T) => ({ value });
export function additive(vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, dust = false, defines: Record<string, number> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, defines, side: THREE.DoubleSide,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: dust ? THREE.ZeroFactor : THREE.OneFactor, blendDst: dust ? THREE.OneMinusSrcColorFactor : THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}
const rgb = (hex: string) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r, c.g, c.b); };

export class Dots {
  readonly at: number[] = []; readonly col: number[] = []; readonly size: number[] = [];
  add(x: number, y: number, z: number, hex: string, bright: number, size: number): void {
    const c = colors.get(hex) ?? colors.set(hex, new THREE.Color(hex)).get(hex)!;
    this.at.push(x, y, z); this.col.push(c.r * bright, c.g * bright, c.b * bright); this.size.push(size);
  }
  geometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.at), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(this.size), 1));
    return g;
  }
}
const colors = new Map<string, THREE.Color>();

/** Where its young light is, without the noise: for the points. */
function youngAt(s: DiscSpec, r: number, a: number): number {
  const L = Math.log(Math.max(r, 0.004)), up = (from: number, to: number) => THREE.MathUtils.smoothstep(r, from, to);
  const ph = s.arms.many * (a - L / Math.tan(s.arms.pitch * Math.PI / 180) - s.arms.phase) + s.arms.stray * 0.6 * Math.sin(L * 5 + shiftOf(s)[0] * 40);
  let y = Math.exp(s.arms.narrow * (Math.cos(ph + 0.35) - 1)) * up(s.arms.from, s.arms.from + 0.12) * (1 - up(s.arms.to - 0.3, s.arms.to)) * s.arms.light;
  for (const g of s.rings) { const q = (r - g.at - 0.018 * Math.sin(a + 2)) / g.wide; y += Math.exp(-q * q * (q > 0 ? 0.7 : 1.5)) * g.light; }
  return y + 0.35 * s.floc.light * up(s.floc.from, s.floc.from + 0.2) * (1 - up(0.75, 1));
}
const shiftOf = (s: DiscSpec): [number, number] => [(s.seed * 0.377) % 1, (s.seed * 0.613) % 1];
const falls = (s: DiscSpec, r: number) => Math.exp(-r / s.fall) * (1 - THREE.MathUtils.smoothstep(r, 0.62, 1));

export interface Drawn { group: THREE.Group; gain: (k: number) => void; /** 0: a pale patch, as a short exposure shows it. 1: all of it. */ open: (k: number) => void; /** On which side of the disc the eye is, and how far from its plane: 0 edge-on, 1 straight above. */ face: (above: boolean, lean?: number) => void; setHeight: (h: number) => void; count: number; tap: DiscTap; /** Pink clouds a finger may find; `card`: only when that is bought. */ pinks: Array<{ x: number; z: number; size: number; card?: string }>; /** The Clouds: where the Tarantula is. */ heart?: { x: number; z: number }; spec?: DiscSpec }

export function createDisc(s: DiscSpec): Drawn {
  const group = new THREE.Group(), rand = seeded(s.seed), shift = shiftOf(s), halfH = val(1);
  group.name = s.name;
  const tap = discTap(), pinks: Drawn['pinks'] = [], opened = val(1), grain = val(1), veil = val(0), lane = val(0), gains: Array<[THREE.IUniform, number]> = [], swaps: Array<[THREE.Object3D, number, number]> = [];
  const gain = (k: number) => { const u = val(k); gains.push([u, k]); return u; };
  const dots: Array<[THREE.IUniform, number, number]> = [], dot = (k: number, early: number) => { const u = val(k); dots.push([u, k, early]); return u; };
  const put = (o: THREE.Mesh | THREE.Points, order: number, other = order) => { o.renderOrder = order; o.frustumCulled = false; swaps.push([o, order, other]); group.add(o); };
  const ring = (i: number) => { const g = s.rings[i]; return g ? new THREE.Vector4(g.at, g.wide, g.light, g.even) : new THREE.Vector4(9, 0.1, 0, 1); };
  const shared = {
    uNoise: val(noiseTexture()), uShift: val(new THREE.Vector2(...shift)), uRing: val([0, 1, 2].map(ring)),
    uArm: val(new THREE.Vector4(s.arms.many, 1 / Math.tan(s.arms.pitch * Math.PI / 180), s.arms.phase, s.arms.narrow)),
    uArmTo: val(new THREE.Vector4(s.arms.from, s.arms.to, s.arms.light, s.arms.stray)), uFloc: val(new THREE.Vector4(s.floc.light, s.floc.cot, s.floc.turns, s.floc.from)), uLoose: val(s.loose),
    uCalm: val(s.calm ?? 0.08), uStreaks: val(s.streaks ?? 1), uOpen: opened, uYield: val(s.yields ?? 0), uYieldTo: val(s.yieldsTo ?? 20), uKeep: val(s.keeps ?? 0), uEarly: val(0.4),
  };
  const plane = new THREE.PlaneGeometry(EDGE * 2.3, EDGE * 2.3).rotateX(-Math.PI / 2);
  put(new THREE.Mesh(plane, additive(G.VS_PLANE, FS_LIGHT, { ...shared, uDisc: val(new THREE.Vector4(s.fall, s.ragged, s.disc, 0)), uInner: val(rgb(s.inner)), uOuter: val(rgb(s.outer)), uYoung: val(rgb(s.young)), uSplit: val(new THREE.Vector2(...s.split)), uLop: val(new THREE.Vector2(...s.lop)), uGain: gain(1), ...tap })), 1);
  put(new THREE.Mesh(plane, additive(G.VS_PLANE, FS_DUST, { ...shared, uDust: val(new THREE.Vector3(s.dust.arm, s.dust.ring, s.dust.web)), uGain: val(1), ...tap }, true)), 4);

  if (s.veil) put(new THREE.Mesh(plane, additive(G.VS_PLANE, FS_VEIL, { uVeil: veil }, true)), 0.2);
  const upright = s.veil ? new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(VS_LANE, FS_LANE, { uNoise: shared.uNoise, uLane: lane }, true)) : null;
  if (upright) put(upright, 6.4);
  const slab = s.veil ? new THREE.Mesh(upright!.geometry, additive(VS_LANE, FS_SLAB, { uNoise: shared.uNoise, uLane: lane, uInner: val(rgb(s.inner)), uYoung: val(rgb(s.young)), uGain: gain(1) })) : null;
  if (slab) put(slab, 3.4);
  let closed = 1;

  const blob = (i: number): Blob => s.blobs[i] ?? { size: [1, 1, 1], light: 0, color: '#000' };
  const each = <T>(f: (b: Blob) => T) => val(Array.from({ length: BLOBS }, (_, i) => f(blob(i))));
  const blobs = { uAt: each((b) => new THREE.Vector3(...(b.at ?? [0, 0, 0]))), uSize: each((b) => new THREE.Vector3(...b.size)), uCol: each((b) => rgb(b.color).multiplyScalar(b.light)), uTurn: each((b) => new THREE.Vector2(Math.cos(b.turn ?? 0), Math.sin(b.turn ?? 0))) };
  const far = Math.max(...s.blobs.map((b) => Math.max(b.size[0], b.size[2]) * 3.2)), high = Math.max(...s.blobs.map((b) => b.size[1] * 3.4));
  for (const side of [0, 1]) {
    const m = additive(VS_CORE, FS_CORE, { ...blobs, uGain: gain(1), uMost: val(s.most ?? 1e3), uOpen: opened, uTapHow: tap.uTapHow }, false, { SIDE: side });
    m.side = THREE.BackSide;
    put(new THREE.Mesh(new THREE.BoxGeometry(2 * far, 2 * high, 2 * far), m), side ? 5 : 2);
  }

  const points = (d: Dots, order: number, light: number, glow = false, other = order, early = EARLY_STARS) =>
    put(new THREE.Points(d.geometry(), additive(VS_DOT, glow ? G.FS_GLOW : G.FS_STAR, { uHalfH: halfH, uGain: dot(light, early), uMinPx: val(2), uCot: val(1 / Math.tan(s.arms.pitch * Math.PI / 180)), ...tap })), order, other);
  let count = 0;
  const pick = (t: ReadonlyArray<readonly [number, string]>) => { let u = rand(); for (const [k, c] of t) { if (u < k) return c; u -= k; } return t[t.length - 1][1]; };
  const radius = (w: (r: number, a: number) => number, top: number): [number, number] => {
    for (let k = 0; k < 90; k++) { const r = rand(), a = rand() * 6.28318; if (rand() * top < r * w(r, a)) return [r, a]; }
    return [0.3 + 0.4 * rand(), rand() * 6.28318];
  };
  const lop = ([r, a]: [number, number]) => { const k = EDGE * r * (1 + s.lop[0] * Math.cos(a - s.lop[1])); return [k * Math.cos(a), k * Math.sin(a)] as const; };
  const OLD = [[0.5, '#ffd9a8'], [0.3, '#f0b878'], [0.2, '#fff0dc']] as const, PALE = [[0.4, '#d8c4b4'], [0.35, '#b9bfd6'], [0.25, '#9fb4e0']] as const, BLUE = [[0.5, '#cfe0ff'], [0.32, '#9fc0ff'], [0.18, '#ffffff']] as const;

  // Old stars, half of them on each side of the dust.
  for (const up of [-1, 1]) {
    const d = new Dots();
    for (let i = 0; i < s.stars.old / 2; i++) {
      const [r, a] = radius((x) => falls(s, x), 0.16), [x, z] = lop([r, a]);
      d.add(x, up * Math.abs(gaussian(rand)) * 0.12, z, pick(r < s.split[1] * s.stars.warm + rand() * 0.2 ? OLD : PALE), 0.09 + rand() ** 10 * 0.9, 0.032 + rand() ** 10 * 0.03);
    }
    points(d, up < 0 ? 3 : 6, 0.42 * s.stars.bright, false, up < 0 ? 6 : 3); count += d.size.length;
  }
  // Stars of the bulge.
  const inner = s.blobs.filter((b) => b.size[0] < EDGE * 0.32);
  for (const up of [-1, 1]) {
    const d = new Dots();
    for (let i = 0; i < (s.stars.bulge ?? 2000) / 2 && inner.length; i++) {
      const b = inner[Math.floor(rand() * inner.length)], [x, y, z] = [gaussian(rand) * b.size[0], Math.abs(gaussian(rand)) * b.size[1] * up, gaussian(rand) * b.size[2]], c = Math.cos(b.turn ?? 0), k = Math.sin(b.turn ?? 0), at = b.at ?? [0, 0, 0];
      d.add(at[0] + c * x - k * z, at[1] + y, at[2] + k * x + c * z, pick(OLD), 0.1 + rand() ** 6 * 0.7, 0.034 + rand() ** 8 * 0.02);
    }
    points(d, up < 0 ? 2.1 : 5.1, 0.34 * s.stars.bright, false, up < 0 ? 5.1 : 2.1); count += d.size.length;
  }
  // Young stars, star clouds, pink regions.
  const young = new Dots(), clouds = new Dots(), glows = new Dots(), weight = (r: number, a: number) => youngAt(s, r, a) * falls(s, r) ** 0.75;
  let top = 0;
  for (let i = 0; i < 4000; i++) { const r = rand(); top = Math.max(top, r * weight(r, rand() * 6.28318)); }
  for (let i = 0; i < s.stars.young; i++) { const [x, z] = lop(radius(weight, top)); young.add(x + gaussian(rand) * 0.06, gaussian(rand) * 0.06, z + gaussian(rand) * 0.06, pick(BLUE), 0.11 + rand() ** 9 * 1.5, 0.034 + rand() ** 9 * 0.03); }
  const knot = (x: number, z: number, size: number, dim: number) => {
    for (let k = 0, n = Math.round(5 + size * size * 26); k < n; k++) { const q = 0.085 * size * rand() ** 1.4; clouds.add(x + gaussian(rand) * q, gaussian(rand) * q * 0.4, z + gaussian(rand) * q, pick(BLUE), (0.22 + rand() ** 6 * 2.2) * dim, 0.034 + rand() ** 6 * 0.034); }
    glows.add(x, 0, z, '#9dbcff', 0.29 * dim * Math.min(1, size), 0.17 * size); glows.add(x, 0, z, '#86a8f0', 0.12 * dim, 0.42 * size);
  };
  const pink = (x: number, z: number, size: number, dim: number) => {
    pinks.push({ x, z, size }); // tap
    glows.add(x, 0, z, '#ff4f86', 0.3 * dim, 0.26 * size);
    for (let k = 0, n = 2 + Math.round(size * 4); k < n; k++) { const q = 0.05 * size; glows.add(x + gaussian(rand) * q, gaussian(rand) * q * 0.4, z + gaussian(rand) * q, rand() < 0.6 ? '#ff4f86' : '#ff7fa6', (0.45 + rand() * 0.6) * dim, (0.06 + rand() * 0.06) * (0.6 + 0.5 * size)); }
    clouds.add(x, 0, z, '#ffe0ea', 0.9 * dim, 0.045);
  };
  for (let i = 0; i < s.stars.clouds; i++) { const at = radius(weight, top), [x, z] = lop(at); knot(x, z, 0.45 + 0.35 * rand() + 0.8 * rand() ** 5, 0.35 + 0.65 * Math.min(1, falls(s, at[0]) / 0.3)); }
  for (let i = 0; i < s.stars.pink; i++) { const at = radius(weight, top), [x, z] = lop(at), big = i % 5 === 0; pink(x, z, (s.stars.pinkSize ?? 1) * (big ? 0.8 + rand() * 0.5 : 0.3 + rand() * 0.4), (big ? 1 : 0.4 + 0.5 * rand()) * (0.55 + 0.45 * Math.min(1, falls(s, at[0]) / 0.3))); }
  for (const n of s.named ?? []) for (let k = 0; k < (n.kind === 'pink' ? 5 : 4); k++) { const q = 0.09 * n.size; (n.kind === 'pink' ? pink : knot)(n.x + gaussian(rand) * q, n.z + gaussian(rand) * q, n.size * (k ? 0.6 : 1), 1.1); }
  points(young, 6, 0.33 * s.stars.bright); points(glows, 6.1, 0.54 * s.stars.bright, true, 6.1, 0); points(clouds, 6.2, 0.28 * s.stars.bright, false, 6.2, 0);
  count += young.size.length + clouds.size.length + glows.size.length;

  let all = 1;
  const light = () => { gains.forEach(([u, was]) => { u.value = was * all; }); dots.forEach(([u, was, early]) => { u.value = was * all * (early + (1 - early) * grain.value) * closed; }); veil.value = (s.veil ?? 0) * Math.min(1, all) * opened.value; };
  light();
  return {
    group, count, tap, pinks, spec: s,
    gain: (k) => { all = k; light(); },
    open: (k) => { opened.value = k; grain.value = k * k; light(); },
    face: (above, lean = 1) => {
      swaps.forEach(([o, a, b]) => { o.userData.order = above ? a : b; });
      // Nearly closed, all its single lights fall on one line and would add up to white.
      const k = THREE.MathUtils.smoothstep(lean, 0.0, 0.3), was = closed; closed = 0.3 + 0.7 * k; if (closed !== was) light();
      lane.value = (1 - THREE.MathUtils.smoothstep(lean, 0.015, 0.1)) * opened.value; if (upright && slab) upright.visible = slab.visible = lane.value > 0.003;
    },
    setHeight: (h) => { halfH.value = h; },
  };
}
