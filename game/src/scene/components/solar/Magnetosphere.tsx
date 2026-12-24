// solar/Magnetosphere.tsx — the shell a planet's magnetic field holds open in the wind.
//
// The field itself cannot be seen. What shows is the wind going around it: threads that
// come in straight from the sun, part at the nose and close behind the planet, bluest
// where they are squeezed along the edge. The edge itself is only the faintest rim.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { seeded } from '../seeded';
import { solarNow } from './solarNow';
import { FLOW, hollowRadius, windLines } from './magnetopause';
import { orbitAngle, PLANETS } from './planets';
import type { SHELLS } from './shells';
import { ANSWERS } from './touches';
import { drawIfLit, LINE_GLSL, lightMaterial, THREAD_FRAG } from './solarShaders';

const THREADS = 620;
/** Pieces in one thread, so that it bends with the flow. */
const BENDS = 9;

let lines: THREE.DataTexture | null = null;
/** windLines() for the GPU: half floats, which every device can blend between. */
function windTexture(): THREE.DataTexture {
  if (lines) return lines;
  const half = Uint16Array.from(windLines(), (v) => THREE.DataUtils.toHalfFloat(v));
  lines = new THREE.DataTexture(half, FLOW.steps, FLOW.lines, THREE.RGFormat, THREE.HalfFloatType);
  lines.minFilter = lines.magFilter = THREE.LinearFilter;
  lines.needsUpdate = true;
  return lines;
}

const THREAD_VERT = /* glsl */ `
attribute vec4 aSeed;
uniform sampler2D uLines;
uniform float uTime, uSize, uLit, uWind, uTail;
varying vec3 vColor;
varying float vSide, vAlong;
${LINE_GLSL}
// Along the wind at a moment of its passing: y away from the axis, turned about it.
vec3 along(float when, float row, float turn) {
  vec2 xh = texture2D(uLines, vec2((when * ${(FLOW.steps - 1).toFixed(1)} + 0.5) / ${FLOW.steps.toFixed(1)}, row)).xy;
  return vec3(xh.x, xh.y * cos(turn), xh.y * sin(turn)) * uSize;
}
void main() {
  vSide = position.y;
  vAlong = position.x;
  float row = pow(aSeed.y, 0.75), turn = aSeed.z * 6.2832;
  row = (row * ${(FLOW.lines - 1).toFixed(1)} + 0.5) / ${FLOW.lines.toFixed(1)};
  float head = fract(aSeed.x + uTime * 0.07 * (0.9 + 0.2 * aSeed.w));
  float when = max(0.0, head - 0.10 * (1.0 - position.x));
  vec3 at = along(when, row, turn);
  float x = at.x / uSize;
  float lit = smoothstep(-4.2, -2.0, x) * (1.0 - smoothstep(0.27 * uTail, uTail, x)) * (0.3 + 0.9 * aSeed.w);
  // Squeezed along the edge, the wind is densest and hottest.
  float close = exp(-1.5 * row) * smoothstep(-1.9, -0.7, x);
  float thin;
  gl_Position = line(at, along(when + 0.004, row, turn), position.y, 0.012, thin);
  // Nor does any streak past the camera.
  lit *= uWind * smoothstep(15.0, 25.0, gl_Position.w / length(modelMatrix[0].xyz));
  vColor = mix(vec3(0.62, 0.66, 0.80) * 0.35, vec3(0.42, 0.44, 1.0) * 1.65, close) * lit * uLit * thin;
  if (lit * uLit <= 0.0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
}
`;

const RIM_VERT = /* glsl */ `
uniform float uLit;
varying vec3 vNormal, vToEye;
varying float vX;
void main() {
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  vNormal = normalize(normalMatrix * normal);
  vToEye = normalize(-seen.xyz);
  vX = position.x;
  gl_Position = uLit > 0.0 ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
}
`;
const RIM_FRAG = /* glsl */ `
uniform float uLit;
varying vec3 vNormal, vToEye;
varying float vX;
void main() {
  // Faintest looked straight through, and gone again before the very edge.
  float flat_on = min(1.0, abs(dot(normalize(vNormal), normalize(vToEye))));
  float lit = pow(1.0 - flat_on, 3.0) * smoothstep(0.0, 0.5, flat_on) * 0.5 * (1.0 - smoothstep(-0.6, 2.4, vX));
  gl_FragColor = vec4(mix(vec3(0.34, 0.40, 1.0), vec3(0.52, 0.26, 0.95), smoothstep(-1.0, 2.0, vX)) * lit * uLit, 1.0);
}
`;

/** The edge: hollowRadius turned about the axis, x pointing away from the sun. */
function edgeGeometry(): THREE.BufferGeometry {
  const profile = Array.from({ length: 41 }, (_, i) => {
    const angle = (i / 40) * 2.62, r = hollowRadius(angle);
    return new THREE.Vector2(r * Math.sin(angle), r * Math.cos(angle));
  });
  // A lathe turns about y, with the nose up; laid over, the nose points at -x.
  return new THREE.LatheGeometry(profile, 56).rotateZ(Math.PI / 2);
}
const EDGE = edgeGeometry();

export function Magnetosphere({ planet, size, strength, tail }: (typeof SHELLS)[number]) {
  const { orbitRadius } = planet;
  const body = PLANETS.indexOf(planet);
  const place = useRef<THREE.Group>(null);
  const parts = useMemo(() => {
    const random = seeded(1103 + Math.round(orbitRadius * 10));
    const seed = Float32Array.from({ length: THREADS * 4 }, random);
    const strip = new Float32Array(Array.from({ length: (BENDS + 1) * 2 }, (_, i) => [(i >> 1) / BENDS, (i & 1) * 2 - 1, 0]).flat());
    const index = new Uint16Array(Array.from({ length: BENDS }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());
    const lit = { value: 0 }, wind = { value: 0 }, reach = { value: 0 };
    return {
      seed, strip, index, lit, wind, reach,
      threads: lightMaterial(THREAD_VERT, THREAD_FRAG, { uLines: { value: windTexture() }, uSize: { value: size }, uLit: lit, uWind: wind, uTail: reach }),
      rim: lightMaterial(RIM_VERT, RIM_FRAG, { uLit: lit }),
    };
  }, [orbitRadius, size]);

  useFrame(({ clock, gl }) => {
    const now = solarNow(clock, gl);
    if (!now || !place.current) return;
    // It lights up with the planet in it.
    parts.lit.value = strength(now) * (1 + 1.4 * ANSWERS.bodies[body].value);
    // Only a trace of the wind before Solar Wind is owned.
    parts.wind.value = 0.35 + 0.65 * Math.min(1, now.wind / 3);
    parts.reach.value = tail(now);
    for (const part of place.current.children) drawIfLit(part, parts.lit.value > 0);
    const a = orbitAngle(planet, clock.elapsedTime);
    place.current.position.set(Math.cos(a) * orbitRadius, 0, Math.sin(a) * orbitRadius);
    place.current.rotation.y = -a;
  });

  return (
    <group ref={place}>
      <mesh frustumCulled={false}>
        <instancedBufferGeometry instanceCount={THREADS}>
          <bufferAttribute attach="index" args={[parts.index, 1]} />
          <bufferAttribute attach="attributes-position" args={[parts.strip, 3]} />
          <instancedBufferAttribute attach="attributes-aSeed" args={[parts.seed, 4]} />
        </instancedBufferGeometry>
        <shaderMaterial args={[parts.threads]} side={THREE.DoubleSide} />
      </mesh>
      <mesh scale={size}>
        <primitive object={EDGE} attach="geometry" />
        <shaderMaterial args={[parts.rim]} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}
