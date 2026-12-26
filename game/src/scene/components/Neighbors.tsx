// components/Neighbors.tsx — the three small galaxies in T5's sky: faint smudges, always the
// same. T6 is where the galaxies around ours are seen for what they are. One of them, Leo I, comes
// nearer to being seen with the last level of Satellite Galaxies (galaxy/satellites.ts).

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { DISTANCES, KPC, SATELLITES } from './galaxy/satellites';

interface Neighbor {
  name: string;
  /** From the middle of our galaxy: which way, and how far in kiloparsecs. */
  toward: readonly [number, number, number];
  kpc: number;
  /** Of the part bright enough to see: kiloparsecs along and across, and how it is turned. */
  size: readonly [number, number];
  turned: number;
  color: string;
  light: number;
}

const LEO_I = SATELLITES.find((s) => s.name === 'Leo I')!;

// Directions are true, and so are the distances but for Leo I's, which has to stay in the
// window (galaxy/satellites.ts). They are drawn larger than life, or they could not be
// seen at all. Andromeda, Triangulum and the Magellanic Clouds are not in this view: it looks
// at our galaxy from the south, where they are.
const NEIGHBORS: readonly Neighbor[] = [
  { name: LEO_I.name, toward: LEO_I.toward, kpc: DISTANCES[LEO_I.name].drawn, size: [2.2, 1.6], turned: 1.65, color: '#ecdcc8', light: 0.035 },
  { name: 'Leo A', toward: [0.261, -0.416, 0.871], kpc: 803, size: [14, 9], turned: 1.2, color: '#d3dcf0', light: 0.03 },
  { name: 'Sextans Dwarf', toward: [-0.249, -0.347, 0.904], kpc: 89, size: [2.4, 1.7], turned: 0.9, color: '#ecdcc8', light: 0.03 },
];

const VERTEX = /* glsl */ `
attribute vec3 aAt, aLight;
attribute vec4 aShape;
varying vec2 vAt;
varying vec3 vLight;
void main() {
  vec2 corner = position.xy * aShape.xy;
  vec4 seen = modelViewMatrix * vec4(aAt, 1.0);
  seen.xy += mat2(aShape.z, aShape.w, -aShape.w, aShape.z) * corner;
  vAt = position.xy * 2.0;
  vLight = aLight;
  gl_Position = projectionMatrix * seen;
}
`;
const FRAGMENT = /* glsl */ `
uniform float uLight;
varying vec2 vAt;
varying vec3 vLight;
void main() {
  float d = dot(vAt, vAt);
  if (d > 1.0) discard;
  // A little brighter in the middle, and no edge.
  gl_FragColor = vec4(uLight * vLight * (0.6 * exp(-d * 5.0) + 0.4 * exp(-d * 28.0)) * (1.0 - d), 1.0);
}
`;

function smudges(): THREE.InstancedBufferGeometry {
  const geometry = new THREE.InstancedBufferGeometry(), plane = new THREE.PlaneGeometry(1, 1);
  geometry.setIndex(plane.index);
  geometry.setAttribute('position', plane.getAttribute('position'));
  const each = (name: string, size: number, of: (n: Neighbor) => readonly number[]) =>
    geometry.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(NEIGHBORS.flatMap(of)), size));
  each('aAt', 3, (n) => new THREE.Vector3(...n.toward).setLength(n.kpc / KPC).toArray());
  // The light thins out toward the edge of the quad: twice as large, it looks its size.
  each('aShape', 4, (n) => [(2 * n.size[0]) / KPC, (2 * n.size[1]) / KPC, Math.cos(n.turned), Math.sin(n.turned)]);
  each('aLight', 3, (n) => new THREE.Color(n.color).multiplyScalar(n.light).toArray());
  geometry.instanceCount = NEIGHBORS.length;
  return geometry;
}

/** All of them. T6 lets it go out as the view leaves. */
const UNIFORMS = { uLight: { value: 1 } };

export function Neighbors() {
  const geometry = useMemo(() => smudges(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={VERTEX} fragmentShader={FRAGMENT} uniforms={UNIFORMS} transparent depthTest={false} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}
