// solar/OrbitLight.tsx — a line of light along an orbit: the arcs of Stellar Coupling,
// each drawn back from its planet, and the two far paths of Orbital Resonance, seen
// whole and only brightest behind the world that is on them.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Path } from './orbits';
import { solarNow } from './solarNow';
import type { SolarProgress } from './progress';
import { drawIfLit, LINE_FRAG, LINE_GLSL, lightMaterial } from './solarShaders';

const STEPS = 220;
/** x runs back along the path from one end (0) to the other (1), y is the side. */
const STRIP = new Float32Array(Array.from({ length: (STEPS + 1) * 2 }, (_, i) => [(i >> 1) / STEPS, (i & 1) * 2 - 1, 0]).flat());
const STRIP_INDEX = new Uint16Array(Array.from({ length: STEPS }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());

const VERT = /* glsl */ `
const float TURN = 6.2832;
uniform vec3 uCenter, uA, uB, uColor;
uniform float uTime, uHead, uLength, uFrom, uLift, uTip, uLit, uWidth, uWhole, uSwell;
varying vec3 vColor;
varying float vSide;
${LINE_GLSL}
vec3 onPath(float e) { return uCenter + uA * cos(e) + uB * sin(e); }
void main() {
  vSide = position.y;
  float x = position.x, e = mix(uHead - x * uLength, uFrom + (0.5 - x) * uLength, uWhole);
  // How far behind the world, and how far from an end that is being drawn.
  float behind = mix(x * uLength, mod(uHead - e, TURN), uWhole);
  float toEnd = mix(1.0 - x, 0.5 - abs(x - 0.5), uWhole) * uLength;
  // An arc is finest and faintest at its far end.
  float trail = max(pow(1.0 - behind / TURN, 5.0), exp(30.0 * (behind - TURN)));
  float fade = mix(pow(1.0 - x, 1.6), mix(0.42 + 0.5 * uLift, 1.0, trail), uWhole);
  float thin;
  gl_Position = line(onPath(e), onPath(e - 0.01), position.y, uWidth * mix(0.45 + 0.55 * (1.0 - x), 1.0 + 0.7 * uLift, uWhole), thin);
  float unit = length(modelMatrix[0].xyz);
  // Gentler where it passes close to the camera, and never quite still.
  float gentle = 0.55 + 0.45 * smoothstep(12.0, 27.0, gl_Position.w / unit);
  fade *= 0.86 + 0.14 * sin(7.0 * behind + 0.9 * uTime);
  // Seen edge-on they all fall on one line, and the arcs together would be a beam.
  vec3 seen = (modelViewMatrix * vec4(onPath(e), 1.0)).xyz;
  fade *= mix(mix(0.12, 0.6, uWhole), 1.0, smoothstep(0.0, 0.16, abs(dot(normalize(normalMatrix * cross(uA, uB)), normalize(seen)))));
  // Nor does it draw a wire across the face of the sun.
  vec3 sun = (modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  float fromSun = length(seen.xy * sun.z / seen.z - sun.xy) / (unit * uSwell);
  fade *= mix(1.0, mix(0.1, 1.0, smoothstep(1.0, 1.4, fromSun)), smoothstep(0.0, unit, seen.z - sun.z));
  // An end that is still being drawn is the brightest thing on it, and comes to nothing
  // softly.
  float soft = smoothstep(0.0, 0.052, toEnd);
  float tip = uTip * exp(-10.0 * toEnd) * soft;
  vColor = (uColor * fade * mix(1.0, soft, uTip) + mix(uColor, vec3(1.0), 0.3) * 1.1 * tip) * gentle * uLit * thin;
}
`;

interface OrbitLightProps {
  path: Path;
  color: string;
  width: number;
  /** How many times its own size the sun is drawn. */
  swell: THREE.IUniform<number>;
  /** For a path that is there all the way round: the angle it is drawn from, both ways
   *  at once, and how far it stands out from the other lines (0..1). Without it, it is
   *  an arc that dies away behind its planet. */
  whole?: { from: THREE.IUniform<number>; lift: (now: SolarProgress) => number };
  /** Angle along the path of the world on it, at a time on the shared clock. */
  head: (t: number) => number;
  /** How much of the path is lit, in radians, and how bright it is. */
  reach: (now: SolarProgress) => number;
  brightness: (now: SolarProgress) => number;
  /** 0..1, how brightly the end that is being drawn shows. */
  tip: (now: SolarProgress) => number;
}

export function OrbitLight({ path, color, width, swell, whole, head, reach, brightness, tip }: OrbitLightProps) {
  const strip = useRef<THREE.Mesh>(null);
  const { material, own } = useMemo(() => {
    const own = {
      uCenter: { value: new THREE.Vector3(...path.center) }, uA: { value: new THREE.Vector3(...path.a) }, uB: { value: new THREE.Vector3(...path.b) },
      uColor: { value: new THREE.Color(color) }, uWidth: { value: width }, uSwell: swell,
      uWhole: { value: whole ? 1 : 0 }, uFrom: whole?.from ?? { value: 0 }, uLift: { value: 0 },
      uHead: { value: 0 }, uLength: { value: 0 }, uLit: { value: 0 }, uTip: { value: 0 },
    };
    return { own, material: lightMaterial(VERT, LINE_FRAG, own) };
  }, [path, color, width, swell, whole]);

  useFrame(({ clock, gl }) => {
    const now = solarNow(clock, gl);
    drawIfLit(strip.current, now !== null && brightness(now) > 0);
    if (!now) return;
    // Kept small for the GPU: a full turn changes nothing.
    own.uHead.value = head(clock.elapsedTime) % (Math.PI * 2);
    own.uLength.value = reach(now);
    own.uLit.value = brightness(now);
    own.uTip.value = tip(now);
    own.uLift.value = whole?.lift(now) ?? 0;
  });

  return (
    <mesh ref={strip} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="index" args={[STRIP_INDEX, 1]} />
        <bufferAttribute attach="attributes-position" args={[STRIP, 3]} />
      </bufferGeometry>
      <shaderMaterial args={[material]} side={THREE.DoubleSide} />
    </mesh>
  );
}
