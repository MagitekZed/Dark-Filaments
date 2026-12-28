// localGroup/tapOwnLight.ts — the only lights a tap in T6 brings itself: a nova in Andromeda's gold, and
// the thin gas under the finger in the dark. Who lights them: tapping.ts.

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { paint, put, val } from './paint';
import type { Shared } from './shared';
import { noiseAt } from './tapDust';
import type { Lens } from './tapFind';

const { smoothstep } = THREE.MathUtils;

// ── novae ───────────────────────────────────────────────────────────────────

const NOVAE = 12, LASTS = 6;
/** Closer in time and place than this two taps are one nova. */
const SAME = { seconds: 0.5, units: 1 };
/** If there are more than so many at once each is over sooner, so that none has to go out for a new one. */
const IN_PEACE = 5;
const HOT = new THREE.Color('#dfe9ff'), WARM = new THREE.Color('#ffcf8a'), RED = new THREE.Color('#ff7a5c');
const NOVA_FRAGMENT = /* glsl */ `
varying vec3 vC;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float d = dot(c, c) * 4.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vC * (5.0 * exp(-d * 260.0) + 0.55 * exp(-d * 45.0) + 0.09 * (exp(-d * 6.0) - 0.0025)), 1.0);
}`;

export function createTapNovae(into: THREE.Object3D, order: number) {
  const all = Array.from({ length: NOVAE }, () => ({ at: new THREE.Vector3(), age: Infinity, large: 1 })), g = new THREE.BufferGeometry(), uHalfH = val(1);
  const at = new THREE.BufferAttribute(new Float32Array(NOVAE * 3), 3), color = new THREE.BufferAttribute(new Float32Array(NOVAE * 3), 3), size = new THREE.BufferAttribute(new Float32Array(NOVAE), 1);
  for (const [name, attribute] of [['position', at], ['aCol', color], ['aSize', size]] as const) g.setAttribute(name, attribute.setUsage(THREE.DynamicDrawUsage));
  const c = new THREE.Color();
  put(into, new THREE.Points(g, paint(G.VS_POINT, NOVA_FRAGMENT, { uHalfH, uGain: val(1), uMinPx: val(2) })), order);
  return {
    /** Where they are. Andromeda carries them along (tapping.ts). */
    places: all.map(({ at }) => at),
    /** @param large about 1  @param wait seconds until it flares */
    flare(place: THREE.Vector3, large: number, wait: number) {
      if (all.some((n) => n.age < SAME.seconds && n.at.distanceTo(place) < SAME.units)) return;
      const free = all.find((n) => n.age >= LASTS);
      if (!free) return;
      free.at.copy(place);
      free.age = -wait;
      free.large = large;
    },
    step(dt: number, still: boolean) {
      const hurry = Math.max(1, all.filter((n) => n.age < LASTS).length / IN_PEACE) ** 2;
      all.forEach((n, i) => {
        // What is still to flare waits for the gas that falls on it.
        n.age += n.age < 0 ? dt : dt * hurry;
        // Up at once, and slowly out again, redder and redder.
        const up = still ? smoothstep(n.age, 0, 0.4) : 1 - Math.exp(-n.age * 24), k = n.age < 0 || n.age > LASTS ? 0 : up * Math.exp(-n.age / 1.5) * n.large;
        c.copy(HOT).lerp(WARM, smoothstep(n.age, 0.25, 1.4)).lerp(RED, smoothstep(n.age, 1.4, 3.6)).multiplyScalar(1.6 * k);
        at.setXYZ(i, ...n.at.toArray());
        color.setXYZ(i, c.r, c.g, c.b);
        size.setX(i, k > 0.004 ? 2.1 : 0);
      });
      at.needsUpdate = color.needsUpdate = size.needsUpdate = true;
    },
    sized(half: number) {
      uHalfH.value = half;
    },
  };
}

// ── the gas under the finger ────────────────────────────────────────────────

const AIR_VERTEX = /* glsl */ `
uniform float uSize;
varying vec2 vAt;
void main() {
  vAt = position.xy * 2.0;
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += vAt * uSize;
  gl_Position = projectionMatrix * mv;
}`;
const AIR_FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform vec2 uShift;
uniform float uLight;
varying vec2 vAt;
void main() {
  float r = dot(vAt, vAt);
  if (r > 1.0) discard;
  float edge = 1.0 - r;
  vec4 wide = texture2D(uNoise, vAt * 0.13 + uShift);
  vec2 bend = wide.rb - 0.5;
  // Not round: it reaches farther where the gas is.
  r *= 0.35 + 3.2 * smoothstep(0.2, 0.8, wide.b);
  vec4 n = texture2D(uNoise, vAt * 0.24 + bend * 0.25 + uShift), m = texture2D(uNoise, vAt * 0.6 + bend * 0.4 + uShift.yx);
  float torn = 0.08 + 1.1 * smoothstep(0.3, 0.85, n.r * 0.65 + n.b * 0.2 + m.b * 0.15);
  gl_FragColor = vec4(vec3(0.058, 0.069, 0.105) * uLight * torn * exp(-3.0 * r) * edge * edge, 1.0);
}`;
/** Which piece of the gas is there: always the same at the same place, and thick in its middle. */
function pieceAt({ x, y, z }: THREE.Vector3, out: THREE.Vector2): void {
  let most = -Infinity;
  for (let i = 0; i < 24; i++) {
    const u = x * 0.137 + z * 0.071 + i * 0.173, v = y * 0.119 - z * 0.093 + i * 0.311, thick = noiseAt(u, v, 0) * 0.75 - noiseAt(u, v, 2) * 0.35;
    if (thick <= most) continue;
    most = thick;
    out.set(u % 1, v % 1);
  }
}

/** As many as places can be touched there at a time. */
export function createTapAir(into: THREE.Object3D, order: number, many: number, { uNoise }: Shared) {
  const plane = new THREE.PlaneGeometry(1, 1), p = new THREE.Vector3();
  const all = Array.from({ length: many }, () => {
    const uSize = val(1), uShift = val(new THREE.Vector2()), uLight = val(0);
    return { mesh: put(into, new THREE.Mesh(plane, paint(AIR_VERTEX, AIR_FRAGMENT, { uNoise, uSize, uShift, uLight })), order), uSize, uShift, uLight };
  });
  return {
    begin(which: number, at: THREE.Vector3) {
      all[which].mesh.position.copy(at);
      pieceAt(at, all[which].uShift.value);
    },
    /** @param light 0 to 1  @param age seconds since it began  @param far how far it reaches, of the shorter
     *  side of the window */
    show(which: number, light: number, age: number, still: boolean, { camera, width, height }: Lens, far: number) {
      const { mesh, uSize, uLight } = all[which];
      mesh.visible = light > 0.004;
      if (!mesh.visible) return;
      uLight.value = light;
      const depth = Math.max(4, -p.copy(mesh.position).applyMatrix4(camera.matrixWorldInverse).z), unit = (camera.projectionMatrix.elements[5] * height) / 2 / depth;
      uSize.value = ((far * Math.min(width, height)) / unit) * (still ? 1.1 : 0.85 + 0.35 * (1 - Math.exp(-age / 0.9)));
    },
  };
}
