// neighbourhood/WindShells.tsx — what a tap on a Wolf-Rayet star sets loose: a shell of its
// wind, blown off all around it and thinning out as it goes. Real ones are ragged, and
// around some of these stars several can be seen, one outside the other.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { ANSWERS, SHELL_SECONDS, SHELLS } from './answers';
import { lightAt } from './things';

/** How far out a shell gets, in world units, and with "reduce motion" set. */
const FARTHEST = 2.6, FARTHEST_STILL = 0.9;

const VERT = /* glsl */ `
attribute vec4 aAt;   // where, and how far out it has got
attribute vec2 aLook; // its light, and a number of its own
varying vec2 vAt, vLook;
void main() {
  vAt = position.xy * 1.12;
  vLook = aLook;
  vec4 seen = viewMatrix * vec4(aAt.xyz, 1.0);
  seen.xy += vAt * aAt.w;
  gl_Position = aLook.x > 0.002 ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
}
`;
// A thin round shell of clumps, seen from outside: its near and its far wall one behind the
// other, and most of it along the edge, where the line of sight runs through the wall.
const FRAG = /* glsl */ `
varying vec2 vAt, vLook;
float hash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1) * 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float noise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}
float clumps(vec3 at) {
  vec3 p = at * 2.6 + 50.0 * vLook.y;
  float n = 0.55 * noise(p) + 0.3 * noise(p * 2.7) + 0.15 * noise(p * 6.1);
  return smoothstep(0.34, 0.74, n);
}
void main() {
  gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  if (dot(vAt, vAt) > 1.25) return;
  // It is no perfect ball.
  float a = atan(vAt.y, vAt.x);
  float r = length(vAt) * (1.0 + 0.09 * (noise(vec3(cos(a), sin(a), 7.0 * vLook.y) * 2.2) - 0.5));
  float deep = sqrt(max(0.0, 1.0 - r * r));
  vec2 at = r > 1.0 ? vAt / r : vAt;
  float wall = min(1.0 / (deep + 0.16), 4.0) * (1.0 - smoothstep(0.97, 1.06, r));
  float light = wall * (clumps(vec3(at, deep)) + clumps(vec3(at, -deep)));
  gl_FragColor = vec4(vec3(0.42, 0.62, 1.2) * light * vLook.x, 1.0);
}
`;
const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]);
const CORNERS = new Uint16Array([0, 1, 2, 0, 2, 3]);
const at = new THREE.Vector3();

export function WindShells() {
  const mesh = useRef<THREE.Mesh<THREE.InstancedBufferGeometry>>(null);
  const buffers = useMemo(() => ({ at: new Float32Array(SHELLS * 4), look: new Float32Array(SHELLS * 2) }), []);
  const material = useMemo(() => ({
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);

  useFrame(({ clock }) => {
    if (!mesh.current) return;
    const farthest = prefersReducedMotion() ? FARTHEST_STILL : FARTHEST;
    ANSWERS.shells.forEach(({ age, star, ragged }, i) => {
      const k = Math.min(1, age / SHELL_SECONDS);
      lightAt(star, clock.elapsedTime, at);
      // Fast at first; it runs into the gas between the stars.
      buffers.at.set([at.x, at.y, at.z, 0.2 + farthest * (1 - (1 - k) ** 2)], i * 4);
      buffers.look.set([0.28 * Math.min(1, age / 0.08) * (1 - k) ** 1.5, ragged], i * 2);
    });
    const { attributes } = mesh.current.geometry;
    for (const name of ['aAt', 'aLook']) attributes[name].needsUpdate = true;
  });

  return (
    <mesh ref={mesh} frustumCulled={false}>
      <instancedBufferGeometry instanceCount={SHELLS}>
        <bufferAttribute attach="index" args={[CORNERS, 1]} />
        <bufferAttribute attach="attributes-position" args={[QUAD, 3]} />
        <instancedBufferAttribute attach="attributes-aAt" args={[buffers.at, 4]} />
        <instancedBufferAttribute attach="attributes-aLook" args={[buffers.look, 2]} />
      </instancedBufferGeometry>
      <shaderMaterial args={[material]} />
    </mesh>
  );
}
