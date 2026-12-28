// localGroup/giants.ts — Council of Giants: four of its large galaxies (twelve in the paper of 2014, ten
// since 2024), one for each level, the only ones that are in the picture from beyond Andromeda, behind
// ours. They are not ours. Each has its own face.
//
// Places from their catalog right ascension and declination (J2000), distances 3.5 to 4.6 million
// parsecs. Each is a flat picture in the plane of the sky as we see it from here; the eye looks from
// almost the same side. As much larger than life as the other large ones, so they come out truly small,
// and dimmer than anything of ours: they are far behind.
//
// The two one sees from above turn at their true pace, Messier 83 clockwise (45 km/s for each kpc; Hirota 2014,
// arXiv 1405.2991), Circinus the other way (about 30; Curran 2008, arXiv 0807.4766). Of the other two one sees
// the edge and a round body, and nothing in them would show it.

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { KPC } from '../galaxy/satellites';
import { PointTable } from '../pointTable';
import { eased, paint, put, val } from './paint';
import { drawnAt, skyAxes, type FromTheSun, type Sky } from './places';
import type { Shared } from './shared';

interface Giant {
  name: string;
  sky: Sky;
  from: FromTheSun;
  /** Half its size on photographs, kpc. */
  radius: number;
  /** Its long axis, degrees from north through east. */
  turn: number;
  /** Which picture. */
  kind: number;
  /** How often it turns in ROUND, above 0 counterclockwise, and how much it is drawn out by leaning. */
  rounds?: number;
  leans?: number;
}
const LIST: readonly Giant[] = [
  { name: 'NGC 4945', sky: { ra: 196.3637, dec: -49.4679 }, from: { l: 305.27, b: 13.34, d: 3500 }, radius: 13, turn: 43, kind: 2 },
  { name: 'Centaurus A', sky: { ra: 201.3651, dec: -43.0191 }, from: { l: 309.52, b: 19.42, d: 3800 }, radius: 15.5, turn: 35, kind: 0 },
  { name: 'Circinus', sky: { ra: 213.2915, dec: -65.3391 }, from: { l: 311.33, b: -3.81, d: 4200 }, radius: 11, turn: 36, kind: 3, rounds: 26, leans: 2.3 },
  { name: 'Messier 83', sky: { ra: 204.2538, dec: -29.8658 }, from: { l: 314.58, b: 31.97, d: 4600 }, radius: 15, turn: 45, kind: 1, rounds: -38, leans: 1.1 },
];
export const GIANTS = LIST.map((g) => ({ ...g, at: drawnAt(g.from, 'alone'), reach: g.radius / KPC }));
const LIGHT = 1.1;

const VERTEX = /* glsl */ `
uniform float uRound, uRounds, uLeans;
varying vec2 vAt, vDisc;
void main() {
  vAt = position.xy * 2.0;
  // As it lies in its own disc, turned: there the arms are round.
  float a = 6.283185 * fract(uRound * uRounds);
  vDisc = mat2(cos(a), -sin(a), sin(a), cos(a)) * (vAt * vec2(1.0, uLeans));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const FRAGMENT = /* glsl */ `
uniform sampler2D uNoise;
uniform float uGain, uLeans;
varying vec2 vAt, vDisc;
float bell(float x) { return exp(-x * x); }
void main() {
  // x runs along the long axis.
  vec2 p = vAt;
  float d = length(p);
  if (d > 1.0) discard;
  vec2 q = vDisc, own = q / vec2(1.0, uLeans);
  vec4 n = texture2D(uNoise, own * 0.31), m = texture2D(uNoise, own * 0.83 + 0.3);
  vec3 c = vec3(0.0);
  #if KIND == 0
  // Centaurus A: a large round golden body, a torn dark band right across it, young stars along the band.
  float r = length(p * vec2(0.9, 1.08));
  c = vec3(1.0, 0.70, 0.38) * (exp(-r * r * 30.0) + 0.75 * exp(-r * 6.0)) * (1.0 - smoothstep(0.25, 0.95, r));
  float s = p.y + 0.12 * p.x, t = p.x - 0.12 * p.y + 0.022 * sin(s * 6.0 + 0.6) + (n.r - 0.5) * 0.06;
  float wide = 0.075 + 0.05 * abs(s), band = bell(t / wide) * (1.0 - smoothstep(0.34, 0.6, abs(s))) * (0.7 + 0.6 * m.r);
  c *= exp(-band * 3.6 * vec3(0.72, 1.0, 1.3));
  float side = bell((abs(t) - 0.085) / 0.028) * (1.0 - smoothstep(0.25, 0.5, abs(s)));
  c += side * smoothstep(0.45, 0.8, m.b) * mix(vec3(0.5, 0.68, 1.0), vec3(1.0, 0.25, 0.4), step(0.5, n.b)) * 0.30;
  #elif KIND == 1
  // Messier 83: seen from above, a short bar and open blue arms with pink in them.
  float r = length(q), a = atan(q.y, q.x), L = log(max(r, 0.02));
  float ph = 2.0 * (a - L * 3.1 + 0.4), arm = exp(2.4 * (cos(ph + (n.r - 0.5) * 1.2) - 1.0)) + 0.35 * exp(2.0 * (cos(ph + 2.4 + (n.b - 0.5) * 2.0) - 1.0));
  float reach = smoothstep(0.13, 0.24, r) * exp(-r * 1.9) * (1.0 - smoothstep(0.65, 0.98, r + (n.b - 0.5) * 0.3));
  c = vec3(1.0, 0.76, 0.48) * (1.2 * exp(-r * r * 260.0) + 0.42 * exp(-r * 8.0)) + vec3(0.62, 0.66, 0.78) * 0.20 * exp(-r * 2.8);
  vec2 bar = vec2(q.x * 0.72 + q.y * 0.69, q.y * 0.72 - q.x * 0.69);
  c += vec3(1.0, 0.76, 0.5) * 0.32 * exp(-bar.x * bar.x * 32.0 - bar.y * bar.y * 420.0);
  c += vec3(0.50, 0.66, 1.0) * arm * reach * (0.45 + 0.9 * m.r) * 1.05;
  c += vec3(1.0, 0.18, 0.36) * arm * reach * smoothstep(0.60, 0.82, m.b) * 1.7;
  c *= 1.0 - 0.5 * smoothstep(0.1, 0.2, r) * exp(2.8 * (cos(ph - 0.9) - 1.0));
  #elif KIND == 2
  // NGC 4945: a thin streak seen from its edge, mottled with dust, brighter in the middle.
  float t = p.y + 0.012 * sin(p.x * 6.0), w = 0.075 * (1.0 - 0.45 * abs(p.x)) + 0.02;
  float body = bell(t / w) * exp(-abs(p.x) * 2.0) * (1.0 - smoothstep(0.7, 1.0, abs(p.x)));
  c = mix(vec3(1.0, 0.72, 0.42), vec3(0.62, 0.74, 1.0), smoothstep(0.1, 0.75, abs(p.x))) * body * 1.15;
  c += vec3(1.0, 0.74, 0.44) * 0.5 * exp(-p.x * p.x * 60.0 - t * t * 700.0);
  float lane = bell((t + 0.018) / 0.026) * (0.35 + 1.2 * m.g) * (1.0 - smoothstep(0.55, 0.85, abs(p.x)));
  c *= exp(-1.9 * lane * vec3(0.7, 1.0, 1.35)) * (0.65 + 0.7 * m.r);
  c += vec3(1.0, 0.2, 0.36) * body * smoothstep(0.62, 0.8, n.b) * 0.7;
  #else
  // Circinus: small and slanted, a bright golden middle in a ring of new stars.
  float r = length(q), a = atan(q.y, q.x), L = log(max(r, 0.03));
  float arm = exp(1.6 * (cos(2.0 * (a + L * 2.4)) - 1.0));
  c = vec3(1.0, 0.70, 0.40) * (1.7 * exp(-r * r * 120.0) + 0.5 * exp(-r * 4.6)) + vec3(0.86, 0.66, 0.56) * 0.35 * arm * exp(-r * 2.4) * (1.0 - smoothstep(0.7, 1.0, r)) * (0.5 + m.r);
  c += vec3(1.0, 0.26, 0.40) * bell((r - 0.33) / 0.075) * (0.18 + 0.75 * smoothstep(0.4, 0.8, m.b));
  c *= 1.0 - 0.45 * bell((r - 0.52) / 0.06) * smoothstep(-0.05, 0.1, p.y * uLeans);
  #endif
  c /= 1.0 + dot(c, vec3(0.45, 0.45, 0.1)) * 0.55;
  // Less light and less contrast than anything of ours.
  c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(1.05, 0.98, 0.92), c, 0.8) * 0.62;
  gl_FragColor = vec4(c * (1.0 - smoothstep(0.7, 1.0, d)) * uGain, 1.0);
}`;

/** The pale point each is before. */
const EARLY = { light: 0.3, pixels: 2.6 };
export function createGiants(into: THREE.Object3D, order: number, { uNoise, uStill, uRound }: Shared) {
  const uHalfH = val(1), uPoint = val(1);
  const all = GIANTS.map((g) => {
    const { away, north, east } = skyAxes(g.sky), a = THREE.MathUtils.degToRad(g.turn), long = north.clone().multiplyScalar(Math.cos(a)).addScaledVector(east, Math.sin(a)), toUs = away.clone().negate();
    const group = new THREE.Group(), uGain = val(0), uEarly = val(1), point = new PointTable();
    group.name = g.name;
    group.renderOrder = order;
    group.position.copy(g.at);
    group.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(long, toUs.clone().cross(long), toUs));
    into.add(group);
    const mesh = put(group, new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paint(VERTEX, FRAGMENT, { uNoise, uGain, uRound, uRounds: val(g.rounds ?? 0), uLeans: val(g.leans ?? 1) }, { defines: { KIND: g.kind } })));
    point.add({ x: 0, y: 0, z: 0 }, '#ffe6c8', 1, 0.4);
    put(group, new THREE.Points(point.geometry(), paint(G.VS_POINT, G.FS_STAR, { uHalfH, uGain: uEarly, uMinPx: uPoint })));
    let own = 0, much = 1, touched = 0;
    const shine = () => {
      uGain.value = LIGHT * own * much * (1 + 1.6 * touched);
      uEarly.value = EARLY.light * (1 - own) * much * (1 + 1.6 * touched);
    };
    return {
      /** `k`: 0 the pale point, 1 all of it. */
      show(k: number, light: number) {
        own = eased(k);
        much = light;
        mesh.visible = k > 0.001;
        mesh.scale.setScalar(2 * g.reach * (uStill.value ? 1 : 0.1 + 0.9 * own));
        shine();
      },
      /** How much brighter a tap makes it just now, 0 to 1. */
      touched(k: number) {
        touched = k;
        shine();
      },
    };
  });
  return {
    all,
    sized(half: number, density: number) {
      uHalfH.value = half;
      uPoint.value = EARLY.pixels * Math.max(1, density);
    },
  };
}
