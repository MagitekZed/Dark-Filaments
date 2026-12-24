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
export const ARM_HOME: [number, number, number] = [11, 1.5, 53.2];

/** Where the arm's curve crosses the disc's zero angle, in T5's units. This only sets
 *  how the arm is turned there; the bar it leaves really ends at 2.2 (galaxyMath). */
const BAR_TIP = 1.6;
const ARM_SCALE = 0.083;

/** This arm as one of the T5 galaxy's two: how large it is there, and how far it is
 *  turned about the disc's axis to grow out of the end of the bar. */
export const ARM_IN_GALAXY = {
  scale: ARM_SCALE,
  angle: ARM.phi0 - Math.log((ARM.r0 * ARM_SCALE) / BAR_TIP) / Math.tan(ARM.pitch),
} as const;

/** How rich the arm is along its length, 0..1 (four dense stretches with real gaps
 *  between them). u is the fraction of its length, from the outer end. */
export function armDensity(u: number): number {
  const along = (phase: number, cycles: number) =>
    Math.sin(2 * Math.PI * cycles * u + phase) * 0.5 +
    Math.sin(2 * Math.PI * (2 * cycles + 1) * u + phase * 2.1) * 0.3 +
    Math.sin(2 * Math.PI * (5 * cycles + 2) * u + phase * 0.7) * 0.2;
  return 0.55 + 0.38 * along(2.7, 4) + 0.22 * along(5.1, 11);
}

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

/** Where a place in the disc lies in arm coordinates. Beyond the ends of the arm, s stays
 *  at the end. */
export function armCoordinates(x: number, z: number): { s: number; n: number } {
  const sp = Math.sin(ARM.pitch), cp = Math.cos(ARM.pitch);
  let s = 0, ahead = 0, across = 0, nearest = Infinity;
  const look = (at: number) => {
    const r = Math.max(ARM.r0 - at * sp, 2), phi = ARM.phi0 - (Math.log(ARM.r0 / r) * cp) / sp;
    const c = Math.cos(phi), k = Math.sin(phi), dx = x - c * r, dz = z - k * r;
    ahead = dx * (k * cp - c * sp) - dz * (c * cp + k * sp);
    across = (dx * (c * cp + k * sp) + dz * (k * cp - c * sp)) / (ARM.sigma * r);
    return Math.hypot(dx, dz);
  };
  for (let at: number = ARM.sOuter; at <= ARM.sInner; at += 6) {
    const away = look(at);
    if (away < nearest) [s, nearest] = [at, away];
  }
  for (let i = 0; i < 5; i++) {
    look(s);
    s = Math.min(ARM.sInner, Math.max(ARM.sOuter, s + ahead));
  }
  look(s);
  return { s, n: across - wander(s) };
}

/** Named structures bought in T4, where they stand. T5 keeps them. */
export const SGR_B2: readonly [number, number, number] = [4.4, 0.4, 6.4];
/** How brightly the Active Nucleus shines from moment to moment: a slow, uneven waver. T5
 *  keeps that too. */
export const wavering = (seconds: number): number =>
  1 + 0.05 * Math.sin((seconds / 7) * 6.283) + 0.04 * Math.sin((seconds / 11) * 6.283 + 1) + 0.03 * Math.sin((seconds / 17) * 6.283 + 2);
/** The globular cluster, about thirty times too large. Its slow drift stands in for an
 *  orbit far too long to see. From the shared clock, so T4 and T5 agree on it. */
export function globularAt(clock: number): [number, number, number] {
  const orbit = (clock / 240) * Math.PI * 2;
  return [13 + Math.sin(orbit) * 2, 8 + Math.sin(orbit) * 0.4, 30 + Math.cos(orbit) * 0.8];
}

/** A place in T4, in the T5 disc's own frame. */
export function inGalaxy([x, y, z]: readonly [number, number, number]): { x: number; y: number; z: number } {
  const { scale, angle } = ARM_IN_GALAXY;
  const c = Math.cos(angle), k = Math.sin(angle);
  return { x: (x * c + z * k) * scale, y: y * scale, z: (z * c - x * k) * scale };
}

/** A point on this arm as one of the T5 galaxy's two, in the disc's own frame: the
 *  same spiral, stray for stray, so when T4 closes into T5 the arm the player built
 *  comes to rest on itself. (The other arm is in galaxy/galaxyMath.ts.)
 *  @param r radius in T5 units  @param across half-widths, + on the outer side */
export function galaxyArmPoint(r: number, across: number, y: number): { x: number; y: number; z: number } {
  return inGalaxy(armPoint((ARM.r0 - r / ARM_IN_GALAXY.scale) / Math.sin(ARM.pitch), across, y));
}
