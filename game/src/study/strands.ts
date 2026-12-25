// study/strands.ts — threads of thin gas along a line in space: the Magellanic Bridge, Stream and
// Leading Arm. Each thread is a row of long soft torn clouds that lie along the line and turn their
// face to the eye. The Stream is two threads wound around each other, one from each Cloud (Nidever
// et al. 2010), and breaks up into single clouds toward its end. Seen in radio light, not by eye.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { gaussian, seeded } from '../scene/components/seeded';
import { additive, Dots } from './disc';
import { between, TAP_BETWEEN } from './tapLight';

const val = <T>(value: T) => ({ value });
export interface Strand {
  path: THREE.Vector3[]; /** Half the width of one thread at the start and at the end. */ wide: [number, number]; light: number; color: string;
  /** How many threads, how far they stand apart and how often they wind around each other. */ threads: 1 | 2; apart: [number, number]; wind: number;
  /** 0: whole to its end. 1: only single clouds are left at its end. */ breaks: number; /** Clouds in a thread. */ many: number; /** Young blue stars among the gas (the Bridge). */ stars?: number; seed: number;
}
const VS = /* glsl */ `
attribute vec3 aAt, aAlong; attribute vec4 aShape; attribute float aT; uniform float uShown; varying vec2 vAt; varying float vLight, vSeed, vLong;
${TAP_BETWEEN}
void main() {
  vec4 mv = modelViewMatrix * vec4(aAt, 1.0); vec3 way = normalize((modelViewMatrix * vec4(aAlong, 0.0)).xyz), eye = normalize(mv.xyz);
  float off = dot(way, eye), across = sqrt(max(0.0, 1.0 - off * off)), reach = length(vec2(aShape.x * across, aShape.y * off));
  vec3 up = across > 0.02 ? normalize(way - eye * off) : normalize(cross(eye, vec3(0.0, 1.0, 0.0))), side = cross(up, eye);
  vAt = position.xy * 2.0; vSeed = aShape.w; vLong = reach / aShape.y;
  // Seen along its length it would pile up: then each cloud gives less.
  vLight = aShape.z * (0.3 + 0.7 * across) * (1.0 - smoothstep(uShown * 1.25 - 0.25, uShown * 1.25, aT));
  vec2 tap = tapBetween(aAt, 1.5 * sin(aAt.x * 1.7 + aAt.z)); vLight *= 1.0 + 1.6 * tap.x + 2.0 * tap.y;
  mv.xyz += up * vAt.x * reach + side * vAt.y * aShape.y; gl_Position = projectionMatrix * mv;
}`;
const FS = /* glsl */ `
uniform sampler2D uNoise; uniform vec3 uColor; uniform float uGain; varying vec2 vAt; varying float vLight, vSeed, vLong;
void main() {
  vec2 o = vec2(vSeed * 0.37, vSeed * 0.23), p = vec2(vAt.x * vLong, vAt.y);
  vec4 n = texture2D(uNoise, p * vec2(0.055, 0.13) + o), m = texture2D(uNoise, p * vec2(0.12, 0.33) + o.yx + (n.rb - 0.5) * 0.12);
  float y = vAt.y + (n.r - 0.5) * 0.9, d = y * y * 3.4 + vAt.x * vAt.x * 2.2;
  float body = exp(-d) * (1.0 - smoothstep(0.6, 1.0, abs(vAt.x))) * (1.0 - smoothstep(0.6, 1.0, abs(vAt.y)));
  gl_FragColor = vec4(uColor * uGain * vLight * body * (0.2 + 1.15 * smoothstep(0.32, 0.8, m.r * 0.55 + n.b * 0.45) + 0.5 * m.g * m.g), 1.0);
}`;
export function createStrands(all: readonly Strand[]) {
  const group = new THREE.Group(), gain = val(1), shown = val(1), halfH = val(1);
  let count = 0;
  for (const s of all) {
    const curve = new THREE.CatmullRomCurve3(s.path, false, 'centripetal'), rand = seeded(1300 + s.seed), at: number[] = [], along: number[] = [], shape: number[] = [], where: number[] = [], long = curve.getLength(), p = new THREE.Vector3(), q = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
    const place = (t: number, k: number) => {
      curve.getPointAt(t, p); curve.getTangentAt(t, q); a.set(0.3, 0.7, 0.2).cross(q).normalize(); b.copy(q).cross(a);
      const turn = t * s.wind * 6.2832 + k * Math.PI + s.seed, far = s.threads > 1 ? s.apart[0] + (s.apart[1] - s.apart[0]) * t : 0;
      p.addScaledVector(a, Math.cos(turn) * far).addScaledVector(b, Math.sin(turn) * far);
      // The way of the thread itself: along the line and around it.
      if (far) q.multiplyScalar(long).addScaledVector(a, -Math.sin(turn) * far * s.wind * 6.2832).addScaledVector(b, Math.cos(turn) * far * s.wind * 6.2832).normalize();
      return s.wide[0] + (s.wide[1] - s.wide[0]) * t;
    };
    for (let k = 0; k < s.threads; k++) for (let i = 0; i < s.many; i++) {
      const t = Math.min(1, (i + 0.5 + (rand() - 0.5) * 0.7) / s.many), broken = s.breaks * THREE.MathUtils.smoothstep(t, 0.3, 0.95);
      if (rand() < broken * 0.55) continue;
      const w = place(t, k); at.push(p.x + gaussian(rand) * w * 0.25, p.y + gaussian(rand) * w * 0.25, p.z + gaussian(rand) * w * 0.25); along.push(q.x, q.y, q.z);
      const light = s.light * (0.55 + 0.9 * rand() * rand() + 0.5 * broken * rand()) * (k ? 0.75 : 1) * Math.min(1, 0.45 + 6 * (1 - t));
      shape.push((long / s.many) * (1.5 - 0.6 * broken) * (0.8 + 0.6 * rand()), w * (0.75 + 0.6 * rand()), light, rand() * 17); where.push(t);
    }
    const quad = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1); quad.setIndex(plane.index); quad.setAttribute('position', plane.getAttribute('position'));
    for (const [name, list, size] of [['aAt', at, 3], ['aAlong', along, 3], ['aShape', shape, 4], ['aT', where, 1]] as const) quad.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list), size));
    quad.instanceCount = where.length;
    const c = new THREE.Color(s.color), mesh = new THREE.Mesh(quad, additive(VS, FS, { uNoise: val(noiseTexture()), uColor: val(new THREE.Vector3(c.r, c.g, c.b)), uGain: gain, uShown: shown, ...between }));
    mesh.frustumCulled = false; group.add(mesh);
    if (s.stars) {
      const d = new Dots(); for (let i = 0; i < s.stars; i++) { const w = place(rand(), 0) * 0.45; d.add(p.x + gaussian(rand) * w, p.y + gaussian(rand) * w, p.z + gaussian(rand) * w, rand() < 0.6 ? '#a9c8ff' : '#e6efff', 0.2 + 0.8 * rand() ** 4, 0.03); }
      const stars = new THREE.Points(d.geometry(), additive(G.VS_POINT, G.FS_STAR, { uHalfH: halfH, uGain: shown, uMinPx: val(2) })); stars.frustumCulled = false; group.add(stars); count += s.stars;
    }
  }
  return { group, count, setHeight: (h: number) => { halfH.value = h; }, gain: (k: number) => { gain.value = k; }, show: (k: number) => { shown.value = k; group.visible = k > 0; } };
}
