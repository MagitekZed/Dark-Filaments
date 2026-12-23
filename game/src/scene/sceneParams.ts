// scene/sceneParams.ts — per-tier "must-match-across-components" constants
// (scaffold §3 / §6.1 step 2).
//
// NOTES.md "Couplings to fix in the real scaffold" flags two magic-number
// duplications that are silent bugs waiting to happen:
//   1. The galaxy disc spin rate (delta * 0.04 rad/s) is written in both
//      Galaxy.tsx and TwinklingStars.tsx so the embedded twinkling stars stay
//      locked to the rotating disc. If one changes the other drifts.
//   2. The black-hole axis tilt tuple [Math.PI / 2.3, 0.18, 0] is repeated
//      across BlackHoleAccretionDisc / BlackHoleInfall / BlackHoleJets /
//      BlackHoleLensing — all the BH-axis-aligned features share it and would
//      drift apart if any one changed independently.
//
// This module is the single source of truth for those couplings, keyed by
// tier. Components that need a shared constant import it from here rather than
// redefine it inline. Pure data — no JSX, no Three import — so it is safe for
// any scene module to read.
//
// As tier scenes are authored (T3/T4/T6-T11), their shared constants land here
// too. For now T1/T2/T5 are populated from the spike's proven values.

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
  /** Half-width of the swing, degrees, and seconds for one full swing. */
  azimuth: { degrees: number; seconds: number };
  elevation: { degrees: number; seconds: number };
}

export interface TierSceneParams {
  /** Initial camera position the CosmicCanvas seeds for this tier. */
  cameraPosition: [number, number, number];
  /** Initial camera field of view (degrees). */
  cameraFov: number;
  /**
   * Optional look-at point. When present, the tier uses a STATIC curated camera
   * (no drift) holding exactly cameraPosition → cameraTarget at cameraFov — the
   * "captured default view" workflow: compose a framing in dev free-look, read
   * off the position/target/fov, and paste them here. Tiers WITHOUT a
   * cameraTarget keep the slow azimuthal CameraDrift.
   */
  cameraTarget?: [number, number, number];
  /**
   * Optional inclined-orbit framing. When present, the tier uses CameraDrift
   * with this framing (a slow azimuthal orbit anchored at baseDistance/fov,
   * looking at the origin, with an optional verticalAmp bob above/below the
   * plane). Takes precedence over cameraTarget. Tiers with neither use the
   * generic viewport-aware CameraDrift. Mirrors cameraRig's DriftFraming plus an
   * initial azimuth so the orbit starts at a chosen composition.
   */
  cameraDrift?: {
    fov: number;
    baseDistance: number;
    height: number;
    lookAtY: number;
    verticalAmp?: number;
    radPerSec?: number;
    initialAzimuth?: number;
  };
  /**
   * Optional bounded sway, for a composition that only works from one side (T4:
   * the arm must enter from below with the center beyond it). The camera swings
   * a few degrees about its target instead of orbiting. Takes precedence over
   * cameraDrift. Two poses, blended by aspect ratio between tall and wide.
   */
  cameraSway?: SwayFraming;
  /** Bloom rig parameters for this tier (the spike tuned these per scene). */
  bloom: { strength: number; radius: number; threshold: number };
}

// ─── T5 Galaxy couplings ────────────────────────────────────────────────
//
// The disc spin rate shared by Galaxy.tsx (spinRef) and TwinklingStars.tsx
// (the embedded named stars track the disc). Both import GALAXY_SPIN_RATE so
// they can never drift apart again.
export const GALAXY_SPIN_RATE = 0.04; // rad/s, applied as delta * rate

// The galaxy's overall view tilt (T5Scene wrapped the disc + BH group in this).
export const GALAXY_VIEW_TILT: [number, number, number] = [-0.45, 0, 0.18];

// The black-hole axis-aligned feature tilt, shared by every BH accessory
// (accretion disc, infall, jets, lensing). Pulled out of the per-component
// inline literals so the BH axis is defined once.
export const BLACK_HOLE_AXIS_TILT: [number, number, number] = [Math.PI / 2.3, 0.18, 0];

// ─── Per-tier camera + bloom table ──────────────────────────────────────
//
// cameraPosition and cameraFov only seed the camera; the tier's rig (cameraSway,
// cameraDrift, a static hold, or the generic drift) sets it from the first frame.
//
// Tiers without an authored scene yet fall back to the T1 framing (the
// registry mounts a quiet default scene for them — see tiers/registry.ts).
export const TIER_SCENE_PARAMS: Record<number, TierSceneParams> = {
  1: {
    // Captured framing (2026-05-23, composed in dev free-look) used as the ANCHOR
    // for a slow INCLINED orbit — not a static hold. The orbit sits at the
    // captured radius (~26.8) and fov (38) looking at the origin, starting at the
    // captured azimuth, and rides above/below the planetary plane (verticalAmp)
    // for varied angles. cameraPosition is just the initial seed before
    // CameraDrift takes over.
    cameraPosition: [7.9, 2.56, -25.63],
    cameraFov: 40,
    cameraDrift: {
      // Pulled back ~8% on distance (26.8 → 29.0) and widened fov ~5% (38 → 40)
      // from the original capture, so the sun reads smaller and its bloom no
      // longer overpowers the frame.
      fov: 40,
      baseDistance: 29.0,
      height: 2.0,
      lookAtY: 0,
      verticalAmp: 4.4,
      radPerSec: 0.0011,
      initialAzimuth: 2.85,
    },
    bloom: { strength: 0.75, radius: 0.65, threshold: 0.4 },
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
      baseDistance: 54.0,
      height: 7.0,
      lookAtY: 0,
      verticalAmp: 6.0,
      radPerSec: 0.0009,
      initialAzimuth: 0.6,
    },
    bloom: { strength: 0.5, radius: 0.7, threshold: 0.46 },
  },
  4: {
    // Just above the arm, looking along it toward the galactic center (origin).
    // Seeded pose only: cameraSway takes over on the first frame.
    cameraPosition: [-2, 38, 92],
    cameraFov: 63,
    cameraSway: {
      // Tall is tilted so the center stays above the open upgrade sheet: the
      // bulge and the named structures are bought from it, and all sit there.
      tall: { position: [-2, 38, 92], target: [12.5, -20.8, 23], fov: 63 },
      wide: { position: [-4, 36, 92], target: [9, -7, 16], fov: 46 },
      // At 10° the center starts to leave a phone's frame; 6° is the cap.
      azimuth: { degrees: 6, seconds: 170 },
      elevation: { degrees: 1.5, seconds: 113 },
    },
    bloom: { strength: 0.5, radius: 0.65, threshold: 0.5 },
  },
  5: {
    // Always from above the disc, on the side the T4 arm is left from, so the
    // galaxy opens out of the arm without turning over. (First framing; T5's own
    // pass is still to come.)
    cameraPosition: [0, 4.5, -25.6],
    cameraFov: 52,
    cameraSway: {
      tall: { position: [0, 4.6, -25.6], target: [0, 1.2, 0], fov: 52 },
      wide: { position: [0, 3.6, -19.7], target: [0, 0.6, 0], fov: 38 },
      azimuth: { degrees: 14, seconds: 190 },
      elevation: { degrees: 3, seconds: 127 },
    },
    bloom: { strength: 0.45, radius: 0.6, threshold: 0.45 },
  },
};

// Default framing for tiers whose scene is not yet authored. Standalone (NOT an
// alias of T1) and intentionally WITHOUT a cameraTarget, so unauthored tiers
// keep the slow CameraDrift rather than inheriting T1's static composition.
export const DEFAULT_SCENE_PARAMS: TierSceneParams = {
  cameraPosition: [0, 4.5, 28.0],
  cameraFov: 38,
  bloom: { strength: 0.75, radius: 0.65, threshold: 0.4 },
};

export function sceneParamsForTier(tier: number): TierSceneParams {
  return TIER_SCENE_PARAMS[tier] ?? DEFAULT_SCENE_PARAMS;
}
