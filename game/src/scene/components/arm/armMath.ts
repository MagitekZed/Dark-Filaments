// arm/armMath.ts — the shape of the T4 spiral arm. PURE.
//
// World frame: galactic center at the origin, disc in the plane y = 0. Distances
// along and across the arm are to scale, one unit being 0.135 kpc (440
// light-years). Nebulae, clusters and clouds are drawn far larger or nearer than
// life, or they could not be seen at all.
//
// Everything in the arm is stored in ARM COORDINATES (s, n, y) and bent into
// place by one function, here for the CPU and in armShaders.ts for the GPU:
//   s  distance along the arm. 0 is nearest the camera; + runs inward.
//   n  distance across it, in half-widths. + is the outer (convex) side.
//   y  height above the disc, in half-widths.
//
// A logarithmic spiral, trailing, wound the same way as the T5 galaxy. Gas
// overtakes the arm from its concave side, so from that side outward: dust lane,
// then HII regions, then young blue stars. That is the order inside the corotation
// radius (about 8.5 kpc in the Milky Way), and the whole arm is drawn that way. The
// 20° pitch is the open end of what is measured in the Milky Way (about 7-20°); a
// 10° arm seen from inside reads as a ring.

const DEG = Math.PI / 180;

export const ARM = {
  r0: 58,
  pitch: 20 * DEG,
  phi0: 90 * DEG,
  sOuter: -60,
  /** Fades out from sFade: 3.5 kpc, where the Milky Way's bar takes over. The
   *  bar belongs to T5 and is not drawn here. */
  sFade: 93,
  sInner: 118,
  /** Half-width as a fraction of galactic radius. */
  sigma: 0.125,
} as const;

/** Where the player is: a place on the arm, unlabelled. T3 closes to this point. */
export const ARM_HOME: [number, number, number] = [13.4, 1.5, 51.3];

/** The arm is never a clean tube: its centerline strays by up to 0.6 widths. */
const wander = (s: number) => 0.38 * Math.sin(s * 0.085 + 1.3) + 0.22 * Math.sin(s * 0.21 + 2.2);

export function armPoint(s: number, n = 0, y = 0): [number, number, number] {
  const sp = Math.sin(ARM.pitch), cp = Math.cos(ARM.pitch);
  const r = Math.max(ARM.r0 - s * sp, 2);
  const phi = ARM.phi0 - (Math.log(ARM.r0 / r) * cp) / sp;
  const halfWidth = ARM.sigma * r;
  const c = Math.cos(phi), k = Math.sin(phi);
  // Unit vector across the arm, pointing to the convex side.
  const ax = c * cp + k * sp, az = k * cp - c * sp;
  const across = (n + wander(s)) * halfWidth;
  return [c * r + ax * across, y * halfWidth, k * r + az * across];
}
