// components/neighbours.ts — the stars around the player's sun in T2. PURE.
// Shared by the T2 scene and by its small copy inside the T3 dwarf.
//
// The camera circles the neighbourhood on a ring that depends on the screen's shape
// (neighbourhoodFraming): keep every star several units off all of them, or it
// floods the picture once per orbit.

export interface MiniPlanetProps {
  /** Distance from the local origin (the parent star). */
  orbitRadius: number
  /** Seconds for one full revolution. */
  orbitPeriod: number
  /** Sphere radius. Keep small (0.020 – 0.090). */
  radius?: number
  /** Starting angle in radians. */
  initialAngle?: number
  /** Orbit-plane tilt (radians) about x-axis. */
  inclination?: number
  /** Dark surface color (sunspots / low ground / shadowed bands). */
  colorA?: string
  /** Mid surface color. */
  colorB?: string
  /** Bright surface color (peaks / highlights). */
  colorC?: string
  /** 0 = rocky terrain noise, 1 = full latitudinal banding (gas giant). */
  banded?: number
  /** Noise scale on the surface; higher = finer terrain. */
  noiseScale?: number
  /** Surface brightness multiplier. Default 0.7 — planets do not bloom. */
  brightness?: number
  /** If true, render a thin ring along the orbit path. */
  showOrbitRing?: boolean
  /** Ring color (defaults to a dim near-white). */
  ringColor?: string
  /** Ring opacity (0-1). */
  ringOpacity?: number
}

export interface FieldStar {
  position: [number, number, number];
  radius: number;
  temperature: number;
  planets: MiniPlanetProps[];
}

export const FIELD_STARS: FieldStar[] = [
  { position: [-18, 2, -8], radius: 0.18, temperature: 0.10, planets: [
    { orbitRadius: 0.40, orbitPeriod: 4, radius: 0.025, initialAngle: 1.8, colorA: '#1a0808', colorB: '#5a2818', colorC: '#a85838', banded: 0, noiseScale: 4.0, brightness: 0.9 } ] },
  { position: [12, 8, -32], radius: 0.20, temperature: 0.17, planets: [
    { orbitRadius: 0.42, orbitPeriod: 6, radius: 0.032, initialAngle: 2.0, colorA: '#180a06', colorB: '#683820', colorC: '#b86840', banded: 0, noiseScale: 4.4, brightness: 0.9 } ] },
  { position: [-33, 7, -5], radius: 0.22, temperature: 0.22, planets: [
    { orbitRadius: 0.45, orbitPeriod: 5, radius: 0.035, initialAngle: 2.7, colorA: '#2a1408', colorB: '#a05038', colorC: '#d8a878', banded: 0, noiseScale: 4.6, brightness: 0.95, inclination: 0.12 },
    { orbitRadius: 0.78, orbitPeriod: 16, radius: 0.042, initialAngle: 4.4, colorA: '#1a1414', colorB: '#605040', colorC: '#a89888', banded: 0, noiseScale: 4.2, brightness: 0.85 } ] },
  { position: [6, -8, 26], radius: 0.30, temperature: 0.35, planets: [
    { orbitRadius: 0.80, orbitPeriod: 11, radius: 0.038, initialAngle: 0.9, colorA: '#3a2010', colorB: '#b08068', colorC: '#e8c898', banded: 0, noiseScale: 4.0, brightness: 0.95, inclination: -0.05 },
    { orbitRadius: 1.30, orbitPeriod: 22, radius: 0.048, initialAngle: 2.6, colorA: '#10283c', colorB: '#5878a0', colorC: '#c8d8e8', banded: 0.4, noiseScale: 3.4, brightness: 0.95, showOrbitRing: true, ringOpacity: 0.12 },
    { orbitRadius: 1.90, orbitPeriod: 44, radius: 0.058, initialAngle: 5.3, colorA: '#102a48', colorB: '#5078b0', colorC: '#a0c0e0', banded: 0.9, noiseScale: 2.8, brightness: 0.85, inclination: 0.08 } ] },
  { position: [-4, -6, 34], radius: 0.28, temperature: 0.40, planets: [
    { orbitRadius: 0.85, orbitPeriod: 13, radius: 0.038, initialAngle: 5.4, colorA: '#2a1a10', colorB: '#a87858', colorC: '#e8b890', banded: 0, noiseScale: 4.0, brightness: 0.95 },
    { orbitRadius: 1.75, orbitPeriod: 40, radius: 0.075, initialAngle: 0.7, colorA: '#4a2808', colorB: '#c89060', colorC: '#f0d098', banded: 1.0, noiseScale: 3.0, brightness: 0.95, showOrbitRing: true, ringOpacity: 0.16, inclination: -0.04 } ] },
  { position: [36, 3, -28], radius: 0.32, temperature: 0.52, planets: [
    { orbitRadius: 0.65, orbitPeriod: 9, radius: 0.035, initialAngle: 1.7, colorA: '#28180c', colorB: '#a07858', colorC: '#d8b890', banded: 0, noiseScale: 4.2, brightness: 0.95 },
    { orbitRadius: 1.10, orbitPeriod: 24, radius: 0.045, initialAngle: 4.1, colorA: '#0c2030', colorB: '#5078a0', colorC: '#c8d8e8', banded: 0.3, noiseScale: 3.6, brightness: 0.95 } ] },
  { position: [-14, -3, -26], radius: 0.32, temperature: 0.58, planets: [
    { orbitRadius: 0.75, orbitPeriod: 14, radius: 0.038, initialAngle: 5.1, colorA: '#28140c', colorB: '#a06848', colorC: '#e8b890', banded: 0, noiseScale: 4.2, brightness: 0.95 } ] },
  { position: [-34, -4, 18], radius: 0.38, temperature: 0.68, planets: [
    { orbitRadius: 1.40, orbitPeriod: 32, radius: 0.058, initialAngle: 3.0, colorA: '#48301a', colorB: '#c89868', colorC: '#f0d8b0', banded: 0.85, noiseScale: 2.8, brightness: 0.95, showOrbitRing: true, ringOpacity: 0.15, inclination: 0.07 } ] },
  { position: [30, 4, -14], radius: 0.42, temperature: 0.74, planets: [
    { orbitRadius: 0.85, orbitPeriod: 12, radius: 0.042, initialAngle: 1.2, colorA: '#2a180c', colorB: '#a07858', colorC: '#e0b890', banded: 0, noiseScale: 4.0, brightness: 0.95 },
    { orbitRadius: 1.55, orbitPeriod: 28, radius: 0.055, initialAngle: 3.8, colorA: '#10283c', colorB: '#5078a0', colorC: '#c8d8e8', banded: 0.4, noiseScale: 3.2, brightness: 0.95, inclination: 0.1, showOrbitRing: true, ringOpacity: 0.12 } ] },
  { position: [28, 5, 32], radius: 0.48, temperature: 0.85, planets: [
    { orbitRadius: 0.95, orbitPeriod: 8, radius: 0.045, initialAngle: 3.2, colorA: '#3a1810', colorB: '#c87038', colorC: '#f0c878', banded: 0, noiseScale: 3.8, brightness: 1.0 } ] },
  { position: [30, -5, 14], radius: 0.50, temperature: 0.90, planets: [
    { orbitRadius: 1.00, orbitPeriod: 7, radius: 0.052, initialAngle: 0.6, colorA: '#481810', colorB: '#c84818', colorC: '#f0a060', banded: 0, noiseScale: 3.8, brightness: 1.0 } ] },
  { position: [38, -2, -22], radius: 0.55, temperature: 0.95, planets: [
    { orbitRadius: 1.20, orbitPeriod: 6, radius: 0.055, initialAngle: 4.0, colorA: '#481408', colorB: '#c83820', colorC: '#f08858', banded: 0, noiseScale: 3.6, brightness: 1.0 } ] },
  // The two beside the player's sun, in frame from every side on every screen shape.
  { position: [-6.9, 5.2, 2.0], radius: 0.13, temperature: 0.93, planets: [] },
  { position: [-3.2, -1.7, 1.3], radius: 0.21, temperature: 0.24, planets: [] },
];

/** Each Wolf-Rayet level promotes the next of these: the one beside the sun, which
 *  is small enough not to outshine it, then the two hottest of the far ones. */
export const WOLF_RAYET_HOSTS = [12, 11, 10];
/** Each is drawn this much larger than the star it was. */
export const WOLF_RAYET_SWELL = 1.55;

/** The star whose close companion Roche Lobe Overflow gives away. */
export const ROCHE_LOBE_HOST = 13;

/** One per level. The first is in frame from every side on every screen shape. The others are
 *  farther out, so a narrow screen meets them as it circles. */
export const BROWN_DWARFS: [number, number, number][] = [
  [-1.9, 3.4, 5.2], // just above the sun
  [11, 7, 4], // upper right
  [-15, -3, 6], // lower left
  [-10, 6, 10], // upper left
  [12, -4, 14], // lower right
];

/** The star beside the player's own, once Binary Partner is owned. */
export const PARTNER = { position: [-3.0, 1.4, 3.0] as [number, number, number], radius: 0.28, temperature: 0.30 };

type Point = { x: number; y: number; z: number };
type Way = readonly [number, number, number];

/** A number in [0, 1), always the same for the same two. */
export function pseudoRandom(seed: number, salt: number): number {
  const x = Math.sin(seed * 374.761 + salt * 51.937) * 43758.5453;
  return x - Math.floor(x);
}

const unit = (x: number, y: number, z: number): Way => {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
};

/** The stars that share one motion, and where they are all headed. They formed together,
 *  and have drifted apart since. From nowhere on the camera's circle is that straight toward
 *  it or away, or their streaks would be lost to sight; and our own sun goes another way. */
export const MOVING_GROUP = [0, 2, 3, 6, 8, 12, 13];
const TOGETHER = unit(-0.62, 0.7, 0.36);

/** Where our own sun is headed, and how far that is drawn out. */
export const SUN_MOTION = { way: unit(0.55, 0.65, -0.3), length: 3.9 };

/** The way each of FIELD_STARS goes by itself. Two that are near each other in the picture
 *  never seem to go the same way. */
const OWN_WAYS: readonly Way[] = [
  [-0.04, -0.98, 0.18], [0.89, -0.05, 0.46], [-0.2, 0.13, -0.97], [0.79, -0.39, 0.47], [0.72, 0.36, -0.6],
  [0.6, 0.3, 0.74], [0.7, 0.62, 0.36], [-0.91, 0.38, -0.15], [-0.53, 0.2, -0.82], [0.1, -0.5, -0.86],
  [-0.67, -0.7, -0.27], [-0.59, -0.38, 0.71], [0.24, 0.39, 0.89], [0.3, 0.95, -0.1],
];

/** How far the stars' motions are drawn out at a level of Stellar Kinematics: fastest at
 *  first. */
const measured = (level: number) => 1.3 + 0.8 * Math.sqrt(level / 58);

/** Which way a star of FIELD_STARS moves, and how far that is drawn out behind it: nothing
 *  before it has been measured. Those of the Moving Group turn to one common way, and are
 *  longer, once it is there. */
export function motionOf(star: number, kinematics: number, movingGroup: boolean): { way: Way; length: number } | null {
  const member = movingGroup && MOVING_GROUP.includes(star);
  if (kinematics <= 0 && !member) return null;
  const { radius } = FIELD_STARS[star], speed = 0.8 + 0.3 * pseudoRandom(star, 11), far = measured(kinematics);
  return { way: member ? TOGETHER : OWN_WAYS[star], length: 1.2 * radius + (member ? 1.6 + 0.46 * far : speed * far) };
}

/** How far a field star strays from its place, and the seconds each way takes. */
export const BOB = 0.18;
const BOB_SECONDS = [45, 63, 81] as const;

/** Where a star that drifts to and fro about `anchor` is at a time on the shared clock:
 *  three slow swings that never fall into step, each star in its own time. */
export function bobbing<Out extends Point>(anchor: readonly [number, number, number], seed: number, amplitude: number, t: number, out: Out): Out {
  const time = t + pseudoRandom(seed, 1) * 30;
  const swing = (i: number) => Math.sin((time / BOB_SECONDS[i] + pseudoRandom(seed, i + 1)) * Math.PI * 2) * amplitude * (0.8 + pseudoRandom(seed, i + 4) * 0.5);
  out.x = anchor[0] + swing(0);
  out.y = anchor[1] + swing(1) * 0.6;
  out.z = anchor[2] + swing(2);
  return out;
}
/** Of each star in FIELD_STARS. */
export const seedOf = (star: number) => star + 1;
