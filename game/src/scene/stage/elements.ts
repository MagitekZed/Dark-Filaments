// scene/stage/elements.ts — the three.js classes the scenes write as elements (<mesh>,
// <points>). The library's own Canvas makes every class of three.js available and so brings
// the whole of it into the shipped file, 50 kB more. A scene that writes a new one adds it
// here; src/test/engine/stage_elements.test.ts says so if it is forgotten.

import {
  BufferAttribute, BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial,
  PlaneGeometry, Points, PointsMaterial, RingGeometry, ShaderMaterial, SphereGeometry,
} from 'three';

export const ELEMENTS = {
  BufferAttribute, BufferGeometry, Color, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, MeshBasicMaterial,
  PlaneGeometry, Points, PointsMaterial, RingGeometry, ShaderMaterial, SphereGeometry,
};
