// solar/OrbitLight.tsx — a line of light along an orbit, drawn back from whatever is
// going round it: the arcs of Stellar Coupling, and the two far paths of Orbital
// Resonance.

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { Path } from './orbits';
import { solarNow } from './solarNow';
import type { SolarProgress } from './progress';
import { LINE_FRAG, LINE_GLSL, lightMaterial } from './solarShaders';

const STEPS = 220;
/** x runs back along the path from the head (0) to the end (1), y is the side. */
const STRIP = new Float32Array(Array.from({ length: (STEPS + 1) * 2 }, (_, i) => [(i >> 1) / STEPS, (i & 1) * 2 - 1, 0]).flat());
const STRIP_INDEX = new Uint16Array(Array.from({ length: STEPS }, (_, i) => [i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2]).flat());

const VERT = /* glsl */ `
uniform vec3 uCenter, uA, uB, uColor;
uniform float uTime, uHead, uLength, uTip, uLit, uWidth, uEven;
varying vec3 vColor;
varying float vSide;
${LINE_GLSL}
vec3 onPath(float e) { return uCenter + uA * cos(e) + uB * sin(e); }
void main() {
  vSide = position.y;
  float back = position.x, e = uHead - back * uLength;
  // Finest and faintest at the far end, unless it is a path to be seen whole.
  float fade = mix(pow(1.0 - back, 1.6), 0.42 + 0.58 * pow(1.0 - back, 5.0), uEven);
  float thin;
  gl_Position = line(onPath(e), onPath(e - 0.01), position.y, uWidth * mix(0.45 + 0.55 * (1.0 - back), 1.0, uEven), thin);
  // Gentler where it passes close to the camera, and never quite still.
  fade *= 0.55 + 0.45 * smoothstep(12.0, 27.0, gl_Position.w / length(modelMatrix[0].xyz));
  fade *= 0.86 + 0.14 * sin(7.0 * back * uLength + 0.9 * uTime);
  // Seen edge-on a whole path falls on one line, and would add up to a beam.
  vec3 seen = (modelViewMatrix * vec4(onPath(e), 1.0)).xyz;
  fade *= mix(0.45, 1.0, smoothstep(0.0, 0.09, abs(dot(normalize(normalMatrix * cross(uA, uB)), normalize(seen)))));
  // The end that is still being drawn is the brightest thing on it.
  float tip = uTip * exp(-10.0 * (1.0 - back) * uLength);
  vColor = (uColor * fade + mix(uColor, vec3(1.0), 0.3) * 1.9 * tip) * uLit * thin;
}
`;

interface OrbitLightProps {
  path: Path;
  color: string;
  width: number;
  /** True for a path that is there all the way round, false for one that dies away. */
  even?: boolean;
  /** Angle along the path of what draws it, at a time on the shared clock. */
  head: (t: number) => number;
  /** How far back it reaches, in radians, and how bright it is. */
  reach: (now: SolarProgress) => number;
  brightness: (now: SolarProgress) => number;
  /** 0..1, how brightly its far end shows. */
  tip?: (now: SolarProgress) => number;
}

export function OrbitLight({ path, color, width, even = false, head, reach, brightness, tip }: OrbitLightProps) {
  const { material, own } = useMemo(() => {
    const own = {
      uCenter: { value: new THREE.Vector3(...path.center) }, uA: { value: new THREE.Vector3(...path.a) }, uB: { value: new THREE.Vector3(...path.b) },
      uColor: { value: new THREE.Color(color) }, uWidth: { value: width }, uEven: { value: even ? 1 : 0 },
      uHead: { value: 0 }, uLength: { value: 0 }, uLit: { value: 0 }, uTip: { value: 0 },
    };
    return { own, material: lightMaterial(VERT, LINE_FRAG, own) };
  }, [path, color, width, even]);

  useFrame(({ clock, gl }) => {
    const now = solarNow(clock, gl);
    // Kept small for the GPU: a full turn changes nothing.
    own.uHead.value = head(clock.elapsedTime) % (Math.PI * 2);
    own.uLength.value = now ? reach(now) : 0;
    own.uLit.value = now ? brightness(now) : 0;
    own.uTip.value = (now && tip?.(now)) ?? 0;
  });

  return (
    <mesh frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="index" args={[STRIP_INDEX, 1]} />
        <bufferAttribute attach="attributes-position" args={[STRIP, 3]} />
      </bufferGeometry>
      <shaderMaterial args={[material]} side={THREE.DoubleSide} />
    </mesh>
  );
}
