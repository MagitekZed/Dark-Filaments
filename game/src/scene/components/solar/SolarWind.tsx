// solar/SolarWind.tsx — Solar Wind: fine threads streaming out from the sun in every
// direction, past every planet, until the heliopause stops them.
//
// Each keeps its speed, so they thin with distance by themselves. The sun turns under
// them and does not blow evenly, so the streams wind into the slow spiral the real wind
// has. Nothing is moved by the CPU: a thread knows from the clock where it is.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type * as THREE from 'three';
import { seeded } from '../seeded';
import { smootherstep } from '../../transitions/nestedMove';
import { solarNow } from './solarNow';
import { HELIOPAUSE_GLSL } from './orbits';
import { WIND_END, WIND_SPEED, type SolarProgress } from './progress';
import { SHELLS } from './shells';
import { LINE_GLSL, lightMaterial, THREAD_FRAG } from './solarShaders';

const MOST = 12000;
/** Threads for a level: a breath at the first, and always a little more. */
const threadsAt = (level: number) => (MOST * 1.1 * level) / (level + 6);
/** It dims to half while the asteroid belt fills, so that the new rock is what shows. */
const besideBelt = ({ sweep }: SolarProgress) => 1 - 0.5 * smootherstep(sweep * 12) * (1 - smootherstep((sweep - 0.75) * 4));

/** One thread: x runs from its tail (0) to its head (1), y is the side. */
const THREAD = new Float32Array([0, -1, 0, 0, 1, 0, 1, -1, 0, 1, 1, 0]);
const THREAD_INDEX = new Uint16Array([0, 2, 1, 2, 3, 1]);

const VERT = /* glsl */ `
attribute vec3 aDir;
attribute vec4 aSeed;
uniform float uTime, uThreads, uLit;
uniform vec2 uWindFront;
uniform vec3 uShell;
uniform vec4 uHollows[${SHELLS.length}];
varying vec3 vColor;
varying float vSide, vAlong;
${LINE_GLSL}
${HELIOPAUSE_GLSL}
// None of it inside a planet's shell, nor, for a way, in the lee of one.
float outside(vec3 at) {
  float open = 1.0;
  for (int i = 0; i < ${SHELLS.length}; i++) {
    vec3 from = (at - uHollows[i].xyz) / max(uHollows[i].w, 1e-3);
    float far = length(from), lee = dot(from, normalize(uHollows[i].xyz));
    float edge = sqrt(2.0 / max(1.0 - lee / max(far, 1e-3), 1e-3));
    open *= max(smoothstep(0.95 * edge, 1.15 * edge, far), smoothstep(3.0, 7.0, lee));
  }
  return open;
}
void main() {
  vSide = position.y;
  vAlong = position.x;
  float speed = ${WIND_SPEED.toFixed(2)} * (0.85 + 0.15 * aSeed.y + 0.3 * aDir.y * aDir.y);
  float life = ${WIND_END.toFixed(1)} / speed;
  float turn = aSeed.x + uTime / life;
  float head = 1.05 + fract(turn) * ${WIND_END.toFixed(1)};
  float tail = max(1.05, head - 0.10 - 0.022 * head);
  // When it left the sun decides which stream it is in, for as long as it lasts.
  float leftAt = uTime - fract(turn) * life;
  float lon = atan(aDir.z, aDir.x) - 0.13 * leftAt;
  float stream = 0.5 + 0.28 * sin(2.0 * lon + 2.6 * aDir.y) + 0.22 * sin(3.0 * lon - 3.7 * aDir.y + 1.3);
  float gust = 0.72 + 0.28 * sin(leftAt * 0.62 + 1.7 * aDir.y);
  float edge = mix(${WIND_END.toFixed(1)}, heliopause(aDir) * 0.985, smoothstep(0.8, 1.0, uShell.x) * uShell.y);
  float past = (head - uWindFront.y + 1.6) / 1.3;
  float lit = uLit * smoothstep(1.05, 2.2, head) * (1.0 - smoothstep(edge - 2.2, edge, head)) * (1.0 - smoothstep(uWindFront.x - 1.0, uWindFront.x, head))
    * smoothstep(0.0, 40.0, uThreads - float(gl_InstanceID)) * (0.10 + 3.2 * stream * stream * stream) * gust * (0.5 + aSeed.z) / (1.0 + 0.012 * head * head);
  // A gust brings out the faint threads; the bright ones would turn into sparks.
  lit += min(4.0 * lit, 1.3) * exp(-past * past);
  float thin;
  vec3 at = aDir * mix(tail, head, position.x);
  lit *= outside(at);
  gl_Position = line(at, at + aDir * 0.1, position.y, 0.0085, thin);
  // Nor does any streak past the camera.
  lit *= smoothstep(5.0, 17.0, gl_Position.w / length(modelMatrix[0].xyz));
  // Warm only close to the sun: farther out, a warm grain is rock.
  vColor = mix(vec3(1.0, 0.66, 0.34), vec3(0.42, 0.60, 1.0), smoothstep(1.2, 4.5, head)) * lit * thin;
  if (lit < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

export function SolarWind({ swell }: { swell: THREE.IUniform<number> }) {
  const geometry = useRef<THREE.InstancedBufferGeometry>(null);
  const { dir, seed } = useMemo(() => {
    const random = seeded(1101);
    const dir = new Float32Array(MOST * 3), seed = new Float32Array(MOST * 4);
    for (let i = 0; i < MOST; i++) {
      // Densest over the equator, thinner and faster over the poles.
      const u = random() * 2 - 1, y = u * Math.sqrt(Math.abs(u)), a = random() * Math.PI * 2, flat = Math.sqrt(1 - y * y);
      dir.set([flat * Math.cos(a), y, flat * Math.sin(a)], i * 3);
      seed.set([random(), random(), random(), random()], i * 4);
    }
    return { dir, seed };
  }, []);
  const { threads, lit, material } = useMemo(() => {
    const threads = { value: 0 }, lit = { value: 1 };
    return { threads, lit, material: lightMaterial(VERT, THREAD_FRAG, { uThreads: threads, uLit: lit, uSwell: swell }) };
  }, [swell]);

  useFrame(({ clock, gl }) => {
    const now = solarNow(clock, gl), wind = now?.wind ?? 0;
    lit.value = now ? besideBelt(now) : 0;
    threads.value = wind > 0 ? threadsAt(wind) + 40 * Math.min(1, wind) : 0;
    if (geometry.current) geometry.current.instanceCount = Math.min(MOST, Math.ceil(threads.value));
  });

  return (
    <mesh frustumCulled={false}>
      <instancedBufferGeometry ref={geometry} instanceCount={0}>
        <bufferAttribute attach="index" args={[THREAD_INDEX, 1]} />
        <bufferAttribute attach="attributes-position" args={[THREAD, 3]} />
        <instancedBufferAttribute attach="attributes-aDir" args={[dir, 3]} />
        <instancedBufferAttribute attach="attributes-aSeed" args={[seed, 4]} />
      </instancedBufferGeometry>
      <shaderMaterial args={[material]} />
    </mesh>
  );
}
