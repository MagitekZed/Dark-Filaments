// components/Neighbors.tsx — the galaxies around ours, as T5 shows them: faint smudges,
// always the same ones. T6 is where they are seen for what they are.

import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/** Of T5's units, in kiloparsecs. */
const KPC = 1.63;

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

// All distances are true. So are the directions of the three dwarfs, which are drawn larger
// than life, or they could not be seen at all. The four others are really behind the camera:
// T5 looks at our galaxy from the south, and that is where they are. They are shown on the
// far side instead, both pairs as far apart as they are.
const NEIGHBORS: readonly Neighbor[] = [
  { name: 'Andromeda', toward: [-0.105, 0.076, 0.992], kpc: 780, size: [44, 15], turned: 0.75, color: '#f1e2d0', light: 0.11 },
  { name: 'Triangulum', toward: [0.163, 0.03, 0.986], kpc: 860, size: [27, 18], turned: -0.5, color: '#cfd9ee', light: 0.055 },
  { name: 'Large Magellanic Cloud', toward: [-0.27, -0.494, 0.826], kpc: 50, size: [3.4, 2.3], turned: 0.3, color: '#d3dcf0', light: 0.075 },
  { name: 'Small Magellanic Cloud', toward: [0.11, -0.565, 0.818], kpc: 62, size: [2.5, 1.4], turned: -0.9, color: '#d3dcf0', light: 0.055 },
  { name: 'Leo I', toward: [-0.048, -0.41, 0.911], kpc: 258, size: [5, 3.8], turned: 0.2, color: '#ecdcc8', light: 0.035 },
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
varying vec2 vAt;
varying vec3 vLight;
void main() {
  float d = dot(vAt, vAt);
  if (d > 1.0) discard;
  // A little brighter in the middle, and no edge.
  gl_FragColor = vec4(vLight * (0.6 * exp(-d * 5.0) + 0.4 * exp(-d * 28.0)) * (1.0 - d), 1.0);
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

export function Neighbors() {
  const geometry = useMemo(() => smudges(), []);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} frustumCulled={false}>
      <shaderMaterial vertexShader={VERTEX} fragmentShader={FRAGMENT} transparent depthTest={false} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
    </mesh>
  );
}
