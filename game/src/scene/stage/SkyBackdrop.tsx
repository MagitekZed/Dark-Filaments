// scene/stage/SkyBackdrop.tsx — wraps the layers that are meant to be infinitely
// far away (star shells, the Milky Way band, background nebulae).
//
// They are really shells 55-240 units across, so during a tier-up, when the
// camera travels much further than that, the compositor carries this group along
// and turns it so the sky never jumps. The shells are seeded, so two tiers that
// both have one have the same one. Must be a direct child of the tier's scene.

import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { prefersReducedMotion } from './reducedMotion';

export const SKY_NAME = 'sky-backdrop';

interface SkyBackdropProps {
  children: ReactNode;
  /** Keep the sky centered on the camera at all times, for a tier whose camera
   *  sits far from the origin. */
  follow?: boolean;
  /** Slow turning of the whole sky, radians per second. */
  turning?: number;
}

export function SkyBackdrop({ children, follow = false, turning = 0 }: SkyBackdropProps) {
  const ref = useRef<Group>(null);
  useFrame((_, delta) => {
    if (turning && !prefersReducedMotion()) ref.current?.rotateY(turning * Math.min(delta, 0.1));
  });
  return <group ref={ref} name={SKY_NAME} userData={{ follow }}>{children}</group>;
}
