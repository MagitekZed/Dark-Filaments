// study/giants.ts — four of the twelve large galaxies of the Council of Giants, the ones that stand
// behind ours as seen from beyond Andromeda. Places from their catalog right ascension and
// declination (J2000), distances 3.5 to 4.6 million parsecs. Each is a flat picture in the plane of
// the sky as we see it from here; the eye looks from almost the same side. Nearly as much larger than life
// as the other large ones, so they come out truly small, and dimmer than anything of ours: they are far behind.

import * as THREE from 'three';
import { noiseTexture } from '../scene/components/arm/armTextures';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { additive, Dots } from './disc';
import { placeOf, skyAxes, type Sky } from './places';

const val = <T>(value: T) => ({ value });
/** Dimmer than all that is ours, or they look like companions of ours and not like something far behind. */
const DIM = 1.1;
/** \`radius\`: half its size on photographs, kpc. \`turn\`: its long axis, degrees from north through east. */
export const GIANTS: ReadonlyArray<{ name: string; sky: Sky; l: number; b: number; d: number; radius: number; turn: number; kind: number }> = [
  { name: 'NGC 4945', sky: { ra: 196.3637, dec: -49.4679 }, l: 305.27, b: 13.34, d: 3500, radius: 13, turn: 43, kind: 2 },
  { name: 'Centaurus A', sky: { ra: 201.3651, dec: -43.0191 }, l: 309.52, b: 19.42, d: 3800, radius: 15.5, turn: 35, kind: 0 },
  { name: 'Circinus', sky: { ra: 213.2915, dec: -65.3391 }, l: 311.33, b: -3.81, d: 4200, radius: 11, turn: 36, kind: 3 },
  { name: 'Messier 83', sky: { ra: 204.2538, dec: -29.8658 }, l: 314.58, b: 31.97, d: 4600, radius: 15, turn: 45, kind: 1 },
];
const VS = /* glsl */ `varying vec2 vAt; void main() { vAt = position.xy * 2.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const FS = /* glsl */ `
uniform sampler2D uNoise; uniform float uGain, uOpen; varying vec2 vAt;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.5); }
void main() {
  // x runs along the long axis.
  vec2 p = vAt; float d = length(p); if (d > 1.0) discard;
  vec4 n = texture2D(uNoise, p * 0.31), m = texture2D(uNoise, p * 0.83 + 0.3); vec3 c = vec3(0.0);
  float edge = 1.0 - smoothstep(0.7, 1.0, d);
  #if KIND == 0
  // Centaurus A: a large round golden body, a torn dark band right across it, young stars along the band.
  float r = length(p * vec2(0.9, 1.08));
  c = vec3(1.0, 0.70, 0.38) * (1.0 * exp(-r * r * 30.0) + 0.75 * exp(-r * 6.0)) * (1.0 - smoothstep(0.25, 0.95, r));
  float s = p.y + 0.12 * p.x, t = p.x - 0.12 * p.y + 0.022 * sin(s * 6.0 + 0.6) + (n.r - 0.5) * 0.06;
  float wide = 0.075 + 0.05 * abs(s), band = exp(-t * t / (wide * wide)) * (1.0 - smoothstep(0.34, 0.6, abs(s))) * (0.7 + 0.6 * m.r);
  c *= exp(-band * 3.6 * vec3(0.72, 1.0, 1.3));
  float side = exp(-pow((abs(t) - 0.085) / 0.028, 2.0)) * (1.0 - smoothstep(0.25, 0.5, abs(s)));
  c += side * smoothstep(0.45, 0.8, m.b) * mix(vec3(0.5, 0.68, 1.0), vec3(1.0, 0.25, 0.4), step(0.5, n.b)) * 0.30;
  #elif KIND == 1
  // Messier 83: seen from above, a short bar and open blue arms with pink in them.
  vec2 q = p * vec2(1.0, 1.1); float r = length(q), a = atan(q.y, q.x), L = log(max(r, 0.02));
  float ph = 2.0 * (a - L * 3.1 + 0.4), arm = exp(2.4 * (cos(ph + (n.r - 0.5) * 1.2) - 1.0)) + 0.35 * exp(2.0 * (cos(ph + 2.4 + (n.b - 0.5) * 2.0) - 1.0));
  float reach = smoothstep(0.13, 0.24, r) * exp(-r * 1.9) * (1.0 - smoothstep(0.65, 0.98, r + (n.b - 0.5) * 0.3));
  c = vec3(1.0, 0.76, 0.48) * (1.2 * exp(-r * r * 260.0) + 0.42 * exp(-r * 8.0)) + vec3(0.62, 0.66, 0.78) * 0.20 * exp(-r * 2.8);
  vec2 b = vec2(q.x * 0.72 + q.y * 0.69, q.y * 0.72 - q.x * 0.69); c += vec3(1.0, 0.76, 0.5) * 0.32 * exp(-b.x * b.x * 32.0 - b.y * b.y * 420.0);
  c += vec3(0.50, 0.66, 1.0) * arm * reach * (0.45 + 0.9 * m.r) * 1.05;
  c += vec3(1.0, 0.18, 0.36) * arm * reach * smoothstep(0.60, 0.82, m.b) * 1.7;
  c *= 1.0 - 0.5 * smoothstep(0.1, 0.2, r) * exp(2.8 * (cos(ph - 0.9) - 1.0));
  #elif KIND == 2
  // NGC 4945: a thin streak seen from its edge, mottled with dust, brighter in the middle.
  float t = p.y + 0.012 * sin(p.x * 6.0), w = 0.075 * (1.0 - 0.45 * abs(p.x)) + 0.02;
  float body = exp(-t * t / (w * w)) * exp(-abs(p.x) * 2.0) * (1.0 - smoothstep(0.7, 1.0, abs(p.x)));
  c = mix(vec3(1.0, 0.72, 0.42), vec3(0.62, 0.74, 1.0), smoothstep(0.1, 0.75, abs(p.x))) * body * 1.15;
  c += vec3(1.0, 0.74, 0.44) * 0.5 * exp(-p.x * p.x * 60.0 - t * t * 700.0);
  float lane = exp(-pow((t + 0.018) / 0.026, 2.0)) * (0.35 + 1.2 * m.g) * (1.0 - smoothstep(0.55, 0.85, abs(p.x)));
  c *= exp(-1.9 * lane * vec3(0.7, 1.0, 1.35)) * (0.65 + 0.7 * m.r);
  c += vec3(1.0, 0.2, 0.36) * body * smoothstep(0.62, 0.8, n.b) * 0.7;
  #else
  // Circinus: small and slanted, a bright golden middle in a ring of new stars.
  vec2 q = p * vec2(1.0, 2.3); float r = length(q), a = atan(q.y, q.x), L = log(max(r, 0.03));
  float arm = exp(1.6 * (cos(2.0 * (a - L * 2.4)) - 1.0));
  c = vec3(1.0, 0.70, 0.40) * (1.7 * exp(-r * r * 120.0) + 0.5 * exp(-r * 4.6)) + vec3(0.86, 0.66, 0.56) * 0.35 * arm * exp(-r * 2.4) * (1.0 - smoothstep(0.7, 1.0, r)) * (0.5 + m.r);
  float ring = exp(-pow((r - 0.33) / 0.075, 2.0)); c += vec3(1.0, 0.26, 0.40) * ring * (0.18 + 0.75 * smoothstep(0.4, 0.8, m.b));
  c *= 1.0 - 0.45 * exp(-pow((r - 0.52) / 0.06, 2.0)) * smoothstep(-0.05, 0.1, q.y);
  #endif
  c /= 1.0 + dot(c, vec3(0.45, 0.45, 0.1)) * 0.55;
  // Far behind us: less light and less contrast than anything of ours.
  c = mix(vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(1.05, 0.98, 0.92), c, 0.8) * 0.62;
  gl_FragColor = vec4(c * edge * uGain, 1.0);
}`;
export function createGiants(units: number, larger = 1) {
  const group = new THREE.Group(), halfH = val(1), min = val(3);
  const all = GIANTS.map((g) => {
    const axes = skyAxes(g.sky), a = (g.turn * Math.PI) / 180, long = axes.north.clone().multiplyScalar(Math.cos(a)).addScaledVector(axes.east, Math.sin(a)), at = placeOf(g.l, g.b, g.d).divideScalar(units), size = (g.radius / 1.63) * larger;
    const holder = new THREE.Group(), gain = val(1), open = val(1), early = val(0.3), z = axes.away.clone().negate(), y = z.clone().cross(long);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), additive(VS, FS, { uNoise: val(noiseTexture()), uGain: gain, uOpen: open }, false, { KIND: g.kind }));
    holder.name = g.name; holder.position.copy(at); holder.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(long, y, z)); holder.add(mesh);
    const e = new Dots(); e.add(0, 0, 0, '#ffe6c8', 1, 0.4); const point = new THREE.Points(e.geometry(), additive(G.VS_POINT, G.FS_STAR, { uHalfH: halfH, uGain: early, uMinPx: min })); holder.add(point);
    mesh.frustumCulled = point.frustumCulled = false; group.add(holder);
    let own = 0, much = 1, touched = 0;
    const shine = () => { gain.value = DIM * own * much * (1 + 1.6 * touched); early.value = 0.3 * (1 - own) * much * (1 + 1.6 * touched); };
    return { name: g.name, at, reach: size, group: holder, light: (k: number) => { touched = k; shine(); }, show: (k: number, light = 1) => { const s = k * k * (3 - 2 * k); mesh.visible = k > 0.001; mesh.scale.setScalar(2 * size * (0.1 + 0.9 * s)); own = s; much = light; shine(); } };
  });
  return { group, all, setHeight: (h: number, pixels: number) => { halfH.value = h; min.value = 2.6 * Math.max(1, pixels); } };
}
