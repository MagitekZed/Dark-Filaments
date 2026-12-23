// scene/stage/SkyBackdrop.tsx — wraps the layers that are meant to be infinitely
// far away (star shells, the Milky Way band, background nebulae).
//
// They are really shells 55-240 units across. During a tier-up the camera pulls
// back many times further than that, so the compositor carries this group along
// with the camera; otherwise the sky would shrink into a ball of stars.

import type { ReactNode } from 'react';

export const SKY_NAME = 'sky-backdrop';

export function SkyBackdrop({ children }: { children: ReactNode }) {
  return <group name={SKY_NAME}>{children}</group>;
}
