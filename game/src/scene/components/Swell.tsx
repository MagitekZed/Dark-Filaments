// components/Swell.tsx — lets what is inside grow from a point, and from one size to the
// next. Draw the children at `size`; not for points, which keep their size on screen.

import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGlide } from '../hooks/useGlide';

interface SwellProps {
  size?: number;
  /** False for what was there when the scene opened. */
  fresh: boolean;
  seconds?: number;
  children: ReactNode;
}

export function Swell({ size = 1, fresh, seconds, children }: SwellProps) {
  const group = useRef<THREE.Group>(null);
  const glide = useGlide(size, fresh, seconds);
  useFrame((_, delta) => {
    // Never quite nothing: a group of no size has no normals.
    group.current?.scale.setScalar(Math.max(1e-3, glide(delta) / size));
  });
  return <group ref={group}>{children}</group>;
}
