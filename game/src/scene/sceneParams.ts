// scene/sceneParams.ts — numbers that more than one part of the scene has to agree
// on: where things sit across a tier-up, and each tier's camera and bloom.
//
// Pure data — no JSX, no Three import — so any scene module, and the tests, can
// read it.

/** Middle of the T2 neighbourhood: beside the player's sun, so that a narrow
 *  screen circling it always has the sun in view. */
export const NEIGHBOURHOOD_CENTER: [number, number, number] = [-4.6, 0, 3.1];

/** The player's solar system as it sits in the T2 neighbourhood: the same planets on
 *  the same orbits, `scale` new units to one of T1's. Its sun is drawn larger than
 *  that, like every star there, or none of them would show: from far away a star is
 *  its glare, not its disc. */
export const SUN_IN_NEIGHBOURHOOD = {
  position: [-6, 1, 4] as [number, number, number],
  scale: 0.18,
  sunRadius: 0.55,
};

/** So while the camera leaves the solar system, its planets shrink with distance and
 *  its sun shrinks less: by the end it is this many times too large for them. (T1
 *  draws the sun with radius 1.) The other suns swell the same way, from points. */
export const STAR_SWELL = SUN_IN_NEIGHBOURHOOD.sunRadius / SUN_IN_NEIGHBOURHOOD.scale;

/** How fast a circling camera goes. Per frame the azimuth advances by
 *  `radPerSec * delta * 60`, so the steady angular velocity is `radPerSec * 60` rad/s. */
export const DRIFT_RAD_PER_SEC = 0.0008;

export interface DriftFraming {
  fov: number;
  /** Lens for a tall window, where `fov` would cut the scene off at the sides. */
  tallFov?: number;
  baseDistance: number;
  height: number;
  lookAtY: number;
  /**
   * Optional vertical bob coupled to the orbit azimuth: the camera's y becomes
   * `height + verticalAmp * sin(azimuth)`, so the orbit is inclined off the
   * planetary plane and the viewpoint rises above and dips below as it goes
   * around (one above + one below per full orbit) — varied angles instead of a
   * flat ring. Undefined / 0 = the original flat orbit (the generic title drift).
   */
  verticalAmp?: number;
  /** Per-framing orbit speed; falls back to DRIFT_RAD_PER_SEC. */
  radPerSec?: number;
  /** Point on the ground plane (x, z) to orbit and look at. Default: the origin. */
  center?: readonly [number, number];
  /** Azimuth to stand at for someone who has asked for less movement, if not where the orbit
   *  begins. */
  stillFrom?: number;
}

/** Radians a second. */
export const orbitSpeed = ({ radPerSec = DRIFT_RAD_PER_SEC }: DriftFraming): number => radPerSec * 60;

/** Where a circling camera stands at an azimuth. The rig moves it by this, and the narrator's
 *  lines look ahead by it. */
export function orbitPlace({ center: [x, z] = [0, 0], baseDistance, height, verticalAmp = 0 }: DriftFraming, azimuth: number): [number, number, number] {
  return [x + Math.sin(azimuth) * baseDistance, height + verticalAmp * Math.sin(azimuth), z + Math.cos(azimuth) * baseDistance];
}

// Viewport-aware framing (lifted from MainScene.pickTitleFraming): pull back to
// show more deep field on desktop; pull in and lift for portrait framing on
// mobile. Used for the title/T1 contemplative drift.
export function pickDriftFraming(aspect: number): DriftFraming {
  if (aspect >= 1.4) return { fov: 38, baseDistance: 28.0, height: 4.5, lookAtY: 0 };
  if (aspect >= 1.0) return { fov: 45, baseDistance: 24.0, height: 4.0, lookAtY: 0 };
  return { fov: 52, baseDistance: 20.0, height: 5.5, lookAtY: -0.5 };
}

/** T2's framing. On a tall, narrow screen it circles the player's sun rather than
 *  the origin: from the origin the sun, off to one side, is out of frame for more
 *  than half of every orbit. The place to stand still has the most of what can be bought
 *  in view, on every screen shape. */
export function neighbourhoodFraming(aspect: number): DriftFraming {
  const framing = { ...pickDriftFraming(aspect), stillFrom: 4.1 };
  return aspect < 1 ? { ...framing, center: [NEIGHBOURHOOD_CENTER[0], NEIGHBOURHOOD_CENTER[2]] } : framing;
}

export interface SwayPose {
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export interface SwayFraming {
  /** Used at aspect 0.5 and narrower. */
  tall: SwayPose;
  /** Used at aspect 1.5 and wider. */
  wide: SwayPose;
  /** A window wider than this aspect ratio shows no more of the scene to the sides;
   *  it gives up the bottom of the picture instead. */
  widest?: number;
  /** Half-width of the swing, degrees, and seconds for one full swing. */
  azimuth: { degrees: number; seconds: number };
  elevation: { degrees: number; seconds: number };
}

interface Bloom {
  strength: number;
  radius: number;
  threshold: number;
  /** For a tier whose glow comes from stars of a pixel or two: in a less sharp picture
   *  (stage/sharpness.ts) they lose their highest light, and it has to begin earlier. */
  earlier?: number;
}
/** Where bloom begins in a picture drawn at a share of its full width. */
export const thresholdAt = ({ threshold, earlier = 0 }: Bloom, share: number): number => threshold - earlier * (1 - share) ** 2;

export interface TierSceneParams {
  /** Initial camera position the CosmicCanvas seeds for this tier. */
  cameraPosition: [number, number, number];
  /** Initial camera field of view (degrees). */
  cameraFov: number;
  /**
   * Optional inclined-orbit framing. When present, the tier uses CameraDrift
   * with this framing (a slow azimuthal orbit anchored at baseDistance/fov,
   * looking at the origin, with an optional verticalAmp bob above/below the
   * plane), from an azimuth on that opens on a chosen composition. Tiers with
   * neither this nor a sway use the generic viewport-aware CameraDrift.
   */
  cameraDrift?: DriftFraming & { initialAzimuth?: number };
  /**
   * Optional bounded sway, for a composition that only works from one side (T4:
   * the arm must enter from below with the center beyond it). The camera swings
   * a few degrees about its target instead of orbiting. Takes precedence over
   * cameraDrift. Two poses, blended by aspect ratio between tall and wide.
   */
  cameraSway?: SwayFraming;
  /** T6 has two resting views, and the way between them is a move of its own (moves/ways.ts). Then
   *  RestingEye in cameraRig.tsx holds the camera. */
  restingEye?: boolean;
  /** How far the camera sees, if not 1000 units. */
  cameraFar?: number;
  /** Stars, gas and dust, and nothing with an edge. So it is drawn with one sample to a pixel
   *  (stage/LayerPass.ts): the same picture for two thirds of the time. */
  onlyLight?: boolean;
  /** Bloom rig parameters for this tier (the spike tuned these per scene). */
  bloom: Bloom;
}

// ─── T5 Galaxy ──────────────────────────────────────────────────────────

// How fast the disc turns.
export const GALAXY_SPIN_RATE = 0.04; // rad/s, applied as delta * rate

// The galaxy's overall view tilt.
export const GALAXY_VIEW_TILT: [number, number, number] = [-0.45, 0, 0.18];

// ─── Per-tier camera + bloom table ──────────────────────────────────────
//
// cameraPosition and cameraFov only seed the camera; the tier's rig (cameraSway,
// cameraDrift, a static hold, or the generic drift) sets it from the first frame.
//
// Tiers without a scene yet use DEFAULT_SCENE_PARAMS below.
export const TIER_SCENE_PARAMS: Record<number, TierSceneParams> = {
  1: {
    // A slow INCLINED orbit that looks at the origin and rides above and below the
    // planetary plane (verticalAmp) for varied angles. cameraPosition is just the
    // initial seed before CameraDrift takes over.
    cameraPosition: [7.9, 2.56, -25.63],
    cameraFov: 40,
    cameraDrift: {
      // Any closer, and the sun's bloom overpowers the frame.
      fov: 40,
      baseDistance: 29.0,
      height: 2.0,
      lookAtY: 0,
      verticalAmp: 4.4,
      radPerSec: 0.0011,
      initialAzimuth: 2.85,
    },
    // Lower, and the sun's glow washes over the planets that cross in front of it.
    bloom: { strength: 0.75, radius: 0.65, threshold: 0.5 },
  },
  2: {
    cameraPosition: [0, 8, 52],
    cameraFov: 55,
    bloom: { strength: 0.55, radius: 0.65, threshold: 0.42 },
  },
  3: {
    // Dwarf Spheroidal — the first patient-universe-return tier. A very slow
    // inclined orbit (the cloud reads "framed a little differently each return"
    // — on-theme for a calm calendar return). Old, dim population: a gentle
    // bloom with a high-ish threshold so only the red-giant beacons glow and the
    // diffuse bulk stays a quiet swarm rather than blowing out.
    cameraPosition: [0, 9, 54],
    cameraFov: 46,
    cameraDrift: {
      fov: 46,
      // On a phone the whole cloud fits, and no companion is ever out of frame. The
      // lens, not the distance: farther out the camera would be among the sky's own
      // stars.
      tallFov: 64,
      baseDistance: 54.0,
      height: 7.0,
      lookAtY: 0,
      verticalAmp: 6.0,
      radPerSec: 0.0009,
      // Opens where a phone has both companions whole and the Sagittarius Stream is
      // a loop: a little further round, one looks straight along its bright head.
      initialAzimuth: 1.65,
    },
    bloom: { strength: 0.5, radius: 0.7, threshold: 0.46, earlier: 0.375 },
  },
  4: {
    // Above the arm, looking along it past the galactic center (origin), which sits
    // in the upper left corner. The galaxy's second arm starts in front of the center
    // and curls around its left and far sides, so nothing on those sides is in frame:
    // it would be a stretch of disc with an arm missing.
    // Seeded pose only: cameraSway takes over on the first frame.
    cameraPosition: [-0.5, 48, 72],
    cameraFov: 64.5,
    onlyLight: true,
    cameraSway: {
      // Tall keeps the center above the open upgrade menu: the bulge and the named
      // structures are bought from it. Wide keeps it below the mass readout.
      tall: { position: [-0.5, 48, 72], target: [10.5, -21.5, 27.5], fov: 64.5 },
      wide: { position: [-13, 32, 91], target: [23.5, -12, 16], fov: 26.5 },
      widest: 1.9,
      // 6° is the cap: the center comes within 6% of a phone's left edge there.
      azimuth: { degrees: 6, seconds: 170 },
      elevation: { degrees: 1.5, seconds: 113 },
    },
    bloom: { strength: 0.5, radius: 0.65, threshold: 0.5 },
  },
  5: {
    // Always from above the disc, on the side the T4 arm is left from, so the
    // galaxy opens out of the arm without turning over. Far enough back on a phone
    // for the whole disc to fit.
    cameraPosition: [0, 5.3, -29.6],
    cameraFov: 52,
    onlyLight: true,
    cameraSway: {
      tall: { position: [0, 5.3, -29.6], target: [0, 1.4, 0], fov: 52 },
      wide: { position: [0, 3.6, -19.7], target: [0, 0.6, 0], fov: 38 },
      azimuth: { degrees: 14, seconds: 190 },
      elevation: { degrees: 3, seconds: 127 },
    },
    bloom: { strength: 0.45, radius: 0.6, threshold: 0.45 },
  },
  6: {
    // Beside Andromeda, on a wide window. Seeded pose only: restingEye.
    cameraPosition: [81.52, 32.15, -19.83],
    cameraFov: 33.86,
    restingEye: true,
    onlyLight: true,
    // Its sky is drawn 2400 units out.
    cameraFar: 6000,
    // T5's, from which the view comes over without a seam.
    bloom: { strength: 0.45, radius: 0.6, threshold: 0.45 },
  },
};

// Default framing for tiers whose scene is not yet authored. Standalone, NOT an
// alias of T1: they keep the generic CameraDrift.
export const DEFAULT_SCENE_PARAMS: TierSceneParams = {
  cameraPosition: [0, 4.5, 28.0],
  cameraFov: 38,
  bloom: { strength: 0.75, radius: 0.65, threshold: 0.4 },
};

export function sceneParamsForTier(tier: number): TierSceneParams {
  return TIER_SCENE_PARAMS[tier] ?? DEFAULT_SCENE_PARAMS;
}
