// study/clouds.ts — the two Magellanic Clouds. They are no spirals, so they are not made by
// disc.ts: a pale blue-white patch with a warm bar off its middle and one stubby arm (the Large
// one), a wedge with a wing toward its neighbor (the Small one). Named places stand where they
// are: the Tarantula, Constellation III, N11, N44, N206; NGC 346 in the Small Cloud.
//
// Own frame as in disc.ts: the disc in y = 0, EDGE units from the middle to where its light ends.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { gaussian, seeded } from '../scene/components/seeded';
import { additive, Dots, EDGE, type Drawn } from './disc';
import { createNebula } from './nebula';

type P2 = [number, number];
/** A drawn-out body of stars from one end to the other, with its width at both. */
export interface Limb { from: P2; to: P2; wide: P2; light: number; color: string }
export interface Patch { at: P2; size: number; light: number; color: string }
export interface CloudSpec { name: string; seed: number; body: { at: P2; long: number; wide: number; turn: number; light: number; color: string }; limbs: Limb[]; patches: Patch[]; pinks: Array<{ at: P2; size: number }>; great?: { at: P2; size: number }; stars: number }

// A tap's light, as in disc.ts.
const FRONT = /* glsl */ `
uniform vec4 uFrom; uniform vec3 uFront;
float passing(vec3 p) {
  float d = distance(p, uFrom.xyz), q = (d - uFrom.w) / uFront.x;
  return uFront.y * exp(-q * q * (q > 0.0 ? 5.0 : 0.3)) + uFront.z * exp(-d * d / (0.35 * uFront.x * uFront.x));
}`;
const val = <T>(value: T) => ({ value });
const rgb = (hex: string, k = 1) => { const c = new THREE.Color(hex); return new THREE.Vector3(c.r * k, c.g * k, c.b * k); };
const FS = /* glsl */ `
varying vec2 vX;
uniform sampler2D uNoise;
uniform vec4 uBody, uLimb[3], uPatch[8];
uniform vec3 uBodyCol, uLimbCol[3], uPatchCol[8];
uniform vec2 uLimbWide[3], uTurn;
uniform float uGain, uOpen, uSeed;
${FRONT}
void main() {
  float rim = length(vX) / ${EDGE.toFixed(1)};
  if (rim > 1.15) discard;
  vec2 o = vec2(uSeed * 0.37, uSeed * 0.61);
  vec4 n = texture2D(uNoise, vX * 0.045 + o), m = texture2D(uNoise, vX * 0.12 + o.yx), f = texture2D(uNoise, vX * 0.33 + o);
  // Its outline wanders in large soft bays, nothing frayed.
  vec2 p = vX + (n.rb - 0.5) * 2.6 + (m.br - 0.5) * 0.7, q = p - uBody.xy;
  q = vec2(uTurn.x * q.x + uTurn.y * q.y, uTurn.x * q.y - uTurn.y * q.x) / uBody.zw;
  float d = dot(q, q), soft = 0.75 * exp(-d * 1.5) + 0.25 * exp(-sqrt(d) * 2.0);
  float patchy = 0.55 + 0.9 * smoothstep(0.25, 0.8, m.r * 0.6 + n.b * 0.4) + 0.35 * (f.r - 0.5);
  vec3 c = uBodyCol * soft * patchy;
  float whole = soft;
  for (int i = 0; i < 3; i++) {
    vec2 way = uLimb[i].zw - uLimb[i].xy, e = vX + (m.rb - 0.5) * 0.5 - uLimb[i].xy;
    float t = clamp(dot(e, way) / dot(way, way), 0.0, 1.0), w = mix(uLimbWide[i].x, uLimbWide[i].y, t), a = length(e - way * t) / w;
    float limb = (0.7 * exp(-a * a * 1.8) + 0.3 * exp(-a * a * 0.7)) * (0.55 + 0.6 * f.b + 0.4 * m.g) * (1.0 - 0.35 * pow(abs(t * 2.0 - 1.0), 3.0));
    c += uLimbCol[i] * limb; whole += limb * 0.6 * uLimbCol[i].g;
  }
  vec3 bright = vec3(0.0);
  for (int i = 0; i < 8; i++) { vec2 e = (vX - uPatch[i].xy + (f.rb - 0.5) * 0.5) / uPatch[i].z; bright += uPatchCol[i] * exp(-dot(e, e) * 1.6) * (0.5 + f.r); }
  float open = smoothstep(0.0, 1.0, clamp(uOpen * 1.7 - rim * 0.7, 0.0, 1.0));
  c = mix(vec3(0.8, 0.88, 1.0) * whole * 0.13, c + bright, open);
  float lit = passing(vec3(vX.x, 0.0, vX.y));
  c *= 1.0 + lit * (0.55 + 1.5 * c / max(0.02, max(c.r, max(c.g, c.b))));
  gl_FragColor = vec4(c * uGain * (1.0 - smoothstep(0.8, 1.15, rim)), 1.0);
}`;
const VS_DOT = G.VS_POINT.replace('void main() { put(position, uGain); }', `${FRONT}
void main() { put(position, uGain); vC *= 1.0 + 1.5 * passing(position); }`);

export function createCloud(s: CloudSpec): Drawn & { great?: ReturnType<typeof createNebula> } {
  const group = new THREE.Group(), rand = seeded(s.seed), halfH = val(1), gain = val(1), grain = val(1), pinkGain = val(1), opened = val(1), from = val(new THREE.Vector4(0, 0, 0, -99)), front = val(new THREE.Vector3(1, 0, 0));
  group.name = s.name;
  const none: Limb = { from: [0, 0], to: [1, 0], wide: [1, 1], light: 0, color: '#000' }, limbs = [0, 1, 2].map((i) => s.limbs[i] ?? none), patches = Array.from({ length: 8 }, (_, i): Patch => s.patches[i] ?? { at: [0, 0], size: 1, light: 0, color: '#000' });
  const put = (o: THREE.Object3D, order: number) => { o.renderOrder = order; o.userData.order = order; o.frustumCulled = false; group.add(o); };
  put(new THREE.Mesh(new THREE.PlaneGeometry(EDGE * 2.4, EDGE * 2.4).rotateX(-Math.PI / 2), additive(G.VS_PLANE, FS, {
    uNoise: val(noiseTexture()), uSeed: val(s.seed % 13), uGain: gain, uOpen: opened, uFrom: from, uFront: front,
    uBody: val(new THREE.Vector4(...s.body.at, s.body.long, s.body.wide)), uTurn: val(new THREE.Vector2(Math.cos(s.body.turn), Math.sin(s.body.turn))), uBodyCol: val(rgb(s.body.color, s.body.light)),
    uLimb: val(limbs.map((l) => new THREE.Vector4(...l.from, ...l.to))), uLimbWide: val(limbs.map((l) => new THREE.Vector2(...l.wide))), uLimbCol: val(limbs.map((l) => rgb(l.color, l.light))),
    uPatch: val(patches.map((b) => new THREE.Vector4(...b.at, b.size, 0))), uPatchCol: val(patches.map((b) => rgb(b.color, b.light))),
  })), 1);
  // Grain: single bright stars, more of them where it is bright. Small and dim, or it looks frayed.
  const stars = new Dots(), glows = new Dots(), BLUE = ['#cfe0ff', '#a9c6ff', '#ffffff'], WARM = ['#ffe2b8', '#ffd09a', '#fff2de'];
  const c = Math.cos(s.body.turn), k = Math.sin(s.body.turn);
  for (let i = 0; i < s.stars; i++) {
    const u = rand(); let x: number, z: number, hue = BLUE;
    if (u < 0.5) { const a = gaussian(rand) * s.body.long * 0.55, b = gaussian(rand) * s.body.wide * 0.55; x = s.body.at[0] + c * a - k * b; z = s.body.at[1] + k * a + c * b; if (rand() < 0.4) hue = WARM; }
    else if (u < 0.75) { const l = s.limbs[Math.floor(rand() * s.limbs.length)], t = rand(), w = (l.wide[0] + (l.wide[1] - l.wide[0]) * t) * 0.6; x = l.from[0] + (l.to[0] - l.from[0]) * t + gaussian(rand) * w; z = l.from[1] + (l.to[1] - l.from[1]) * t + gaussian(rand) * w; hue = rand() < 0.6 ? WARM : BLUE; }
    else { const b = s.patches[Math.floor(rand() * s.patches.length)]; x = b.at[0] + gaussian(rand) * b.size * 0.6; z = b.at[1] + gaussian(rand) * b.size * 0.6; }
    stars.add(x, gaussian(rand) * 0.15, z, hue[Math.floor(rand() * 3)], 0.10 + 0.9 * rand() ** 9, 0.05);
  }
  for (const p of s.pinks) { glows.add(p.at[0], 0, p.at[1], '#ff4f86', 0.42, 0.62 * p.size); glows.add(p.at[0] + 0.1, 0, p.at[1], '#ff86a8', 0.75, 0.26 * p.size); }
  const points = (d: Dots, order: number, light: THREE.IUniform, glow = false) => put(new THREE.Points(d.geometry(), additive(VS_DOT, glow ? G.FS_GLOW : G.FS_STAR, { uHalfH: halfH, uGain: light, uMinPx: val(2), uFrom: from, uFront: front })), order);
  points(stars, 3, grain); points(glows, 4, pinkGain, true);
  const great = s.great && createNebula(s.great.size, s.seed % 7);
  if (great && s.great) { great.mesh.position.set(s.great.at[0], 0, s.great.at[1]); put(great.mesh, 5); }
  let all = 1, much = 1;
  const light = () => { gain.value = all; grain.value = all * much * 0.42; pinkGain.value = all * much; great?.show(Math.max(0, much * 1.6 - 0.6), all * 1.15); };
  light();
  return { group, count: stars.size.length + glows.size.length, from, front, great, gain: (v) => { all = v; light(); }, open: (v) => { much = v; opened.value = v; light(); }, face: () => {}, setHeight: (h) => { halfH.value = h; } };
}
