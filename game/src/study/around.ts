// study/around.ts — what is not a disc: the small round galaxies, the streams, the thin gas and
// the galaxies far behind.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { gaussian, seeded } from '../scene/components/seeded';
import { additive, Dots } from './disc';
import { between, GONE, smallTap, TAP_BETWEEN, TAP_SMALL } from './tapLight';
import { SEEN_PAST, veils } from './veil';

const val = <T>(value: T) => ({ value });
const lin = (hex: string, k = 1) => { const c = new THREE.Color(hex); return [c.r * k, c.g * k, c.b * k]; };

/** `who`: which row of the table it is, for the light of a tap. */
export interface Round { who: number; at: THREE.Vector3; long: THREE.Vector3; size: number; ratio: number; light: number; color: string; dense: number; stars: number }

/** The five of T5 are moved during the arrival: so far each is from its place, and how large it is there. */
const MOVED = /* glsl */ `uniform vec4 uMoved[5]; vec4 moved(float i) { int k = int(i + 0.5); return k < 5 ? uMoved[k] : vec4(0.0, 0.0, 0.0, 1.0); }`;
const GLOW_VS = /* glsl */ `
attribute vec3 aAt, aLong, aColor; attribute vec4 aShape;
uniform float uGain;
varying vec2 vAt; varying vec3 vC; varying vec2 vKind;
${TAP_SMALL}
${MOVED}
${SEEN_PAST}
void main() {
  vec4 there = moved(aShape.w), mv = modelViewMatrix * vec4(aAt + there.xyz, 1.0);
  vec3 way = (modelViewMatrix * vec4(aLong, 0.0)).xyz, eye = normalize(mv.xyz);
  float off = dot(way, eye), reach = length(vec2(aShape.x * sqrt(max(0.0, 1.0 - off * off)), aShape.y * off));
  vec3 up = normalize(way - eye * off), side = cross(up, eye);
  vAt = position.xy * 8.0; vC = aColor * uGain * (1.0 + 2.6 * tapSmall()) * seenPast(aAt + there.xyz); vKind = aShape.zw; // tap
  mv.xyz += (up * vAt.x * reach + side * vAt.y * aShape.y) * there.w;
  gl_Position = projectionMatrix * mv;
}`;
const GLOW_FS = /* glsl */ `
uniform sampler2D uNoise; varying vec2 vAt; varying vec3 vC; varying vec2 vKind;
void main() {
  vec4 n = texture2D(uNoise, vAt * 0.06 + vKind.y * vec2(0.37, 0.21));
  float body = pow(1.0 + dot(vAt, vAt) * (0.8 + 0.4 * n.b) * vKind.x, -2.0);
  gl_FragColor = vec4(vC * body * (1.0 - smoothstep(0.4, 1.0, length(vAt) / 4.0)) * (0.7 + 0.6 * n.r), 1.0);
}`;

export function createRounds(all: readonly Round[]) {
  const group = new THREE.Group(), halfH = val(1), gain = val(1), quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1), d = new Dots(), rand = seeded(77), moved = val(Array.from({ length: 5 }, () => new THREE.Vector4(0, 0, 0, 1))), middle = val(Array.from({ length: 5 }, (_, i) => all[i]?.at ?? new THREE.Vector3()));
  quad.setIndex(plane.index); quad.setAttribute('position', plane.getAttribute('position'));
  const each = (name: string, size: number, f: (r: Round, i: number) => number[]) => quad.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(all.flatMap(f)), size));
  each('aAt', 3, (r) => r.at.toArray()); each('aLong', 3, (r) => r.long.toArray()); each('aColor', 3, (r) => lin(r.color, r.light)); each('aShape', 4, (r, i) => [r.size, r.size * r.ratio, r.dense, i]);
  quad.instanceCount = all.length;
  each('aWho', 1, (r) => [r.who]); const who: number[] = [], nth: number[] = []; // tap
  const glow = new THREE.Mesh(quad, additive(GLOW_VS, GLOW_FS, { uNoise: val(noiseTexture()), uGain: gain, uTapSmall: smallTap, uMoved: moved, ...veils }));
  for (const r of all) {
    const side = new THREE.Vector3(0.3, 0.5, 0.8).cross(r.long).normalize(), deep = r.long.clone().cross(side);
    for (let i = 0; i < r.stars; i++) {
      const far = Math.min(3.4, 1 / Math.sqrt(r.dense * (Math.max(rand(), 0.004) ** (-2 / 3) - 0.999))), up = 2 * rand() - 1, turn = 6.2832 * rand(), flat = far * Math.sqrt(1 - up * up);
      const p = r.at.clone().addScaledVector(r.long, far * up * r.size).addScaledVector(side, flat * Math.cos(turn) * r.size * r.ratio).addScaledVector(deep, flat * Math.sin(turn) * r.size * r.ratio);
      d.add(p.x, p.y, p.z, rand() < 0.75 ? r.color : '#fff0dc', 0.12 + 0.5 * rand() ** 3 + 2.2 * rand() ** 24, 0.03); who.push(r.who); nth.push(all.indexOf(r)); // tap
    }
  }
  // tap: each star knows its galaxy
  const stars = new THREE.Points(d.geometry().setAttribute('aWho', new THREE.BufferAttribute(new Float32Array(who), 1)).setAttribute('aNth', new THREE.BufferAttribute(new Float32Array(nth), 1)), additive(G.VS_POINT.replace('void main() { put(position, uGain); }', `${TAP_SMALL}\n${MOVED}\n${SEEN_PAST}\nattribute float aNth; uniform vec3 uMiddle[5];\nvoid main() { vec4 there = moved(aNth); vec3 p = position; if (there.w < 1.0) { vec3 m = uMiddle[int(aNth + 0.5)]; p = m + (p - m) * there.w; } put(p + there.xyz, uGain * (1.0 + 2.2 * tapSmall()) * max(0.001, seenPast(p + there.xyz))); }`), G.FS_STAR, { uHalfH: halfH, uGain: gain, uMinPx: val(2), uTapSmall: smallTap, uMoved: moved, uMiddle: middle, ...veils }));
  for (const o of [glow, stars]) { o.frustumCulled = false; group.add(o); }
  return { group, count: d.size.length, moved: moved.value, setHeight: (h: number) => { halfH.value = h; }, gain: (k: number) => { gain.value = k; } };
}

/** Stars and a soft glow along a line in space, uneven, wider toward its end. */
export interface Stream { path: THREE.Vector3[]; wide: [number, number]; stars: number; color: string[]; glow: number; star: number; seed: number }
// tap: they shine more where a tap's light passes, and where they are touched
const VS_STREAM = G.VS_POINT.replace('void main() { put(position, uGain); }', `${TAP_BETWEEN}\nvoid main() { vec2 tap = tapBetween(position, 1.5 * sin(position.x * 1.7 + position.z)); put(position, uGain * (1.0 + 1.6 * tap.x + 2.0 * tap.y)); }`);
export function createStreams(all: readonly Stream[]) {
  const group = new THREE.Group(), halfH = val(1), gain = val(1), stars = new Dots(), soft = new Dots();
  for (const s of all) {
    const curve = new THREE.CatmullRomCurve3(s.path), rand = seeded(s.seed), p = new THREE.Vector3();
    const lump = (t: number) => 0.55 + 0.45 * Math.sin(t * 19 + s.seed) * Math.sin(t * 7.3 + 1);
    const place = (t: number) => { const w = s.wide[0] + (s.wide[1] - s.wide[0]) * t; curve.getPoint(t, p); p.x += gaussian(rand) * w; p.y += gaussian(rand) * w; p.z += gaussian(rand) * w; return p; };
    for (let i = 0; i < s.stars; i++) { const t = rand(); if (rand() > 0.35 + 0.65 * lump(t)) continue; place(t); stars.add(p.x, p.y, p.z, s.color[Math.floor(rand() * s.color.length)], s.star * (0.12 + 0.5 * rand() ** 3 + 2 * rand() ** 22) * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.98)) ** 0.5, 0.032); }
    const n = Math.round(curve.getLength() / (0.32 * (s.wide[0] + s.wide[1]) / 2) * 1.6);
    for (let i = 0; i < n; i++) { const t = (i + rand()) / n; place(t); const w = s.wide[0] + (s.wide[1] - s.wide[0]) * t; soft.add(p.x, p.y, p.z, s.color[0], (s.glow * (0.4 + 0.6 * lump(t)) * Math.sin(Math.PI * Math.min(1, 0.05 + t * 0.95)) ** 0.7) / 3, w * (3.2 + 2.6 * rand())); }
  }
  for (const [d, fs, k] of [[soft, G.FS_GLOW, 1], [stars, G.FS_STAR, 1]] as const) { const o = new THREE.Points(d.geometry(), additive(VS_STREAM, fs, { uHalfH: halfH, uGain: gain, uMinPx: val(2 * k), ...between })); o.frustumCulled = false; group.add(o); }
  return { group, count: stars.size.length + soft.size.length, setHeight: (h: number) => { halfH.value = h; }, gain: (k: number) => { gain.value = k; } };
}

// ── the thin gas around a galaxy: light no eye can see ──
const HAZE_VS = /* glsl */ `
uniform float uSize; varying vec2 vAt; varying vec3 vMid;
void main() { vAt = position.xy * 2.0; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); vMid = mv.xyz; mv.xy += vAt * uSize; gl_Position = projectionMatrix * mv; }`;
const HAZE_FS = /* glsl */ `
uniform sampler2D uNoise; uniform vec3 uColor; uniform float uGain, uCore; uniform vec2 uShift; varying vec2 vAt; varying vec3 vMid; uniform float uSize, uLit, uOwn, uEdge[7], uStrong[6]; uniform vec4 uGoneFrom[${GONE}]; uniform float uGoneLight[${GONE}];
void main() {
  float r = length(vAt);
  if (r > 1.0) discard;
  vec2 bend = texture2D(uNoise, vAt * 0.35 + uShift).rb - 0.5;
  vec4 n = texture2D(uNoise, vAt * 0.55 + bend * 0.3 + uShift), m = texture2D(uNoise, vAt * 1.4 + bend * 0.5 + uShift.yx);
  // One layer after the other, each farther out: a torn band with its own clouds. The innermost
  // is lumpy, the outer ones are smoother and thinner, as measured (Project AMIGA).
  float layers = 0.0, wob = (n.b - 0.5) * 0.24 + (m.r - 0.5) * 0.07;
  for (int i = 0; i < 6; i++) {
    float own = clamp(uOwn - float(i), 0.0, 1.0);
    if (own <= 0.0) break;
    float from = uEdge[i], to = mix(from, uEdge[i + 1], 0.35 + 0.65 * own), q = r + wob;
    float band = smoothstep(from * 0.62, from * 1.02, q) * (1.0 - smoothstep(to * 0.86, to * 1.12, q));
    float k = float(i) * 0.37, a = i == 0 || i == 3 ? n.r : i == 1 || i == 4 ? n.b : m.b, b = i == 0 || i == 2 ? m.g : i == 3 || i == 5 ? n.g : m.a;
    layers += own * uStrong[i] * band * (0.16 + 1.15 * smoothstep(0.3, 0.8, a * 0.75 + m.r * 0.25) + 0.45 * smoothstep(0.45, 1.0, b) * a);
  }
  float thin = layers * (1.0 - smoothstep(0.8, 1.0, r)), torn = 1.0;
  // The light of a tap on its way: the gas it passes shines a little more. No edge to be seen.
  float shell = 0.0;
  for (int i = 0; i < ${GONE}; i++) {
    if (uGoneLight[i] <= 0.0) continue;
    vec3 from = (viewMatrix * vec4(uGoneFrom[i].xyz, 1.0)).xyz;
    float s = (length(vec3(vAt * uSize + vMid.xy - from.xy, 0.4 * (vMid.z - from.z))) + (m.r - 0.5) * 9.0 + (n.b - 0.5) * 8.0 - uGoneFrom[i].w) / 5.0;
    shell += uGoneLight[i] * exp(-s * s * (s > 0.0 ? 1.4 : 0.5));
  }
  // Not over the galaxy itself: there it would only be fog.
  shell *= uLit * (0.25 + 1.3 * n.g) * smoothstep(0.16, 0.42, r);
  gl_FragColor = vec4(uColor * uGain * thin * torn * (1.0 + shell), 1.0);
}`;
/** `edges`: where each of its layers begins and ends, in units. */
export function createHaze(size: number, core: number, color: string, seed: number, edges: number[], strong: number[]) {
  const gain = val(1), own = val(6), lit = val(3.6), mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(HAZE_VS, HAZE_FS, { uOwn: own, uEdge: val(edges.map((e) => e / size)), uStrong: val(strong), uGoneFrom: between.uGoneFrom, uGoneLight: between.uGoneLight, uLit: lit, uSize: val(size), uCore: val(core), uGain: gain, uColor: val(new THREE.Vector3(...lin(color))), uShift: val(new THREE.Vector2((seed * 0.37) % 1, (seed * 0.61) % 1)), uNoise: val(noiseTexture()) }));
  mesh.frustumCulled = false;
  return { mesh, lit, own: (levels: number) => { own.value = levels; mesh.visible = levels > 0; }, gain: (k: number) => { gain.value = k; } };
}

// ── far behind: other galaxies, points and the smallest smudges ──
export function createFar(many: number, distance: number) {
  const d = new Dots(), rand = seeded(909);
  for (let i = 0; i < many; i++) {
    const u = 2 * rand() - 1, a = 6.28318 * rand(), f = Math.sqrt(1 - u * u), big = rand() ** 14;
    // Not evenly: they stand in groups and threads.
    const x = f * Math.cos(a), y = f * Math.sin(a), lumpy = Math.sin(x * 9 + y * 5) * Math.cos(y * 8 - u * 6) + Math.sin(u * 11 + x * 4) * Math.cos(x * 7 - y * 9);
    if (rand() > 0.45 + 0.35 * lumpy) continue;
    d.add(x * distance, y * distance, u * distance, rand() < 0.55 ? '#ffdcb8' : rand() < 0.5 ? '#c8d6ff' : '#ffb98c', 0.05 + 0.35 * rand() ** 4 + 0.3 * big, distance * (0.0013 + 0.006 * big));
  }
  const halfH = val(1), gain = val(1), points = new THREE.Points(d.geometry(), additive(G.VS_POINT, G.FS_GLOW, { uHalfH: halfH, uGain: gain, uMinPx: val(1.6) }));
  points.frustumCulled = false;
  return { points, count: d.size.length, setHeight: (h: number) => { halfH.value = h; }, gain: (k: number) => { gain.value = k; } };
}
