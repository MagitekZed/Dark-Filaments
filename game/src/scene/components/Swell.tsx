// components/Swell.tsx — lets what is inside grow from a point. Not for points, which keep
// their size on screen.

import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { useGlide } from '../hooks/useGlide';

interface SwellProps {
  /** False for what was there when the scene opened. */
  fresh: boolean;
  children: ReactNode;
}

export function Swell({ fresh, children }: SwellProps) {
  const group = useRef<THREE.Group>(null);
  const glide = useGlide(1, fresh);
  useFrame((_, delta) => {
    // Never quite nothing: a group of no size has no normals.
    group.current?.scale.setScalar(Math.max(1e-3, glide(delta)));
  });
  return <group ref={group}>{children}</group>;
}
