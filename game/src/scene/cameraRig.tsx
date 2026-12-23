// scene/cameraRig.tsx — curated camera + the single OrbitControls ref-type fix
// (scaffold §6.3 #2 + §6.4).
//
// Camera philosophy (NOTES.md "Camera/interaction philosophy decision"):
// curated camera by default; free orbit reserved for dev/authoring and the
// future Inventory artifact. This module owns:
//   - CameraDrift: slow curated azimuthal drift around the system center
//     (folded from the spike's MainScene CameraDrift), with a graceful decay
//     so a transition into free-orbit doesn't jolt.
//   - DevOrbitControls: drei <OrbitControls> mounted ONLY when devSlice.freeOrbit
//     is true. This is the single place OrbitControls is mounted in the shipped
//     tree, so the drei ref-type mismatch is solved exactly once here.
//   - useOrbitControlsRef(): the typed ref hook, against three-stdlib's actual
//     OrbitControlsImpl element type (the type drei forwards its ref to). This
//     replaces the per-file hand-rolled `type OrbitControlsImpl = { reset(): void }`
//     workaround that the spike repeated across ~6 scene files.
//
// Engine purity / §12.7: this module reads the STORE (useStore selector for
// freeOrbit), never the Worker. No engineClient import.

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { PerspectiveCamera } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { useStore } from '../store';
import { consumeDriftHandoff } from './transitions/cameraHandoff';
import { prefersReducedMotion } from './stage/reducedMotion';
import { NEIGHBOURHOOD_CENTER, type SwayFraming } from './sceneParams';

// The one true OrbitControls ref type. drei's <OrbitControls> forwards its ref
// to three-stdlib's OrbitControlsImpl (see drei core/OrbitControls.d.ts), so a
// ref typed against it carries the real .reset() / .target / .update() surface
// — no hand-rolled stub, no `as unknown as` cast.
export type { OrbitControlsImpl };

export function useOrbitControlsRef() {
  return useRef<OrbitControlsImpl | null>(null);
}

// ─── Curated drift ──────────────────────────────────────────────────────
//
// Slow azimuthal rotation around the system center, no translation. Folded
// from MainScene's CameraDrift. `decayStartMs` (wall-clock) optionally decays
// the drift rate to zero over DRIFT_DECAY_MS so a hand-off into OrbitControls
// (free-orbit) or a transition tween doesn't jolt the camera.

// Per-frame the drift advances azimuth by `radPerSec * delta * 60`, so the
// steady angular velocity is `radPerSec * 60` rad/s. Exported so a transition
// cinematic can match the drift's pan speed at the hand-off (velocity-continuous,
// not just position-continuous).
export const DRIFT_RAD_PER_SEC = 0.0008;
const DRIFT_DECAY_MS = 1400;
const ORIGIN = [0, 0] as const;

// Default starting azimuth for the curated drift. Shared so a transition
// cinematic can compute the EXACT pose the live drift will hold on its first
// frame and end there — a seamless hand-off, no snap. (T1→T2 reads this to
// match its exit pose to T2's CameraDrift frame 1.) If a tier overrides
// initialAzimuth, that tier's transition must match it the same way.
export const DEFAULT_DRIFT_AZIMUTH = 0.7;

export interface DriftFraming {
  fov: number;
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
  /** Per-framing orbit speed (rad/s); falls back to DRIFT_RAD_PER_SEC. */
  radPerSec?: number;
  /** Point on the ground plane (x, z) to orbit and look at. Default: the origin. */
  center?: readonly [number, number];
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
 *  than half of every orbit. T1→T2 flies to this same framing. */
export function neighbourhoodFraming(aspect: number): DriftFraming {
  const framing = pickDriftFraming(aspect);
  return aspect < 1 ? { ...framing, center: [NEIGHBOURHOOD_CENTER[0], NEIGHBOURHOOD_CENTER[2]] } : framing;
}

interface CameraDriftProps {
  active: boolean;
  /** Wall-clock ms at which to begin decaying the drift to zero. null = no decay. */
  decayStartMs?: number | null;
  /** Override framing, fixed or by aspect ratio; defaults to pickDriftFraming. */
  framing?: DriftFraming | ((aspect: number) => DriftFraming);
  /** Initial azimuth (radians). */
  initialAzimuth?: number;
  /**
   * When true, on mount this drift consumes a pending transition hand-off
   * azimuth (set by the cinematic that just played) and starts its pan from
   * there instead of `initialAzimuth` — so the camera flows continuously out of
   * the transition into the drift, no snap and no stop-then-start. If no
   * hand-off is pending (a normal scene-start mount) it falls back to
   * `initialAzimuth`. Set this only on the drift for a tier reached via a
   * transition (CosmicCanvas sets it on the generic post-transition drift).
   */
  consumeHandoff?: boolean;
}

export function CameraDrift({
  active,
  decayStartMs = null,
  framing: framingOverride,
  initialAzimuth = DEFAULT_DRIFT_AZIMUTH,
  consumeHandoff = false,
}: CameraDriftProps) {
  const { camera, size } = useThree();
  const azimuthRef = useRef(initialAzimuth);
  // Consume the transition hand-off azimuth ONCE, on the first active frame (not
  // in render — a side effect in the useRef initializer is not StrictMode-safe).
  const consumedHandoffRef = useRef(false);

  const framing = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    if (typeof framingOverride === 'function') return framingOverride(aspect);
    return framingOverride ?? pickDriftFraming(aspect);
  }, [framingOverride, size.width, size.height]);

  // Layout effect, so the lens is right before the first frame is drawn; a
  // passive effect can land one frame late, which shows as a blink. Follows the
  // framing, so turning a phone re-frames the lens along with the distance.
  useLayoutEffect(() => {
    const persp = camera as PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;
    persp.fov = framing.fov;
    persp.updateProjectionMatrix();
  }, [camera, framing]);

  useFrame((_state, delta) => {
    if (!active) return;
    // First active frame: if a transition cinematic stashed an end azimuth, pick
    // up from there (read-and-clear) so the pan continues seamlessly out of it.
    if (consumeHandoff && !consumedHandoffRef.current) {
      consumedHandoffRef.current = true;
      const h = consumeDriftHandoff();
      if (h != null) azimuthRef.current = h;
    }
    let rateScale = 1.0;
    if (decayStartMs != null) {
      const elapsed = performance.now() - decayStartMs;
      rateScale = Math.max(0, 1 - elapsed / DRIFT_DECAY_MS);
    }
    if (rateScale > 0) {
      const rate = framing.radPerSec ?? DRIFT_RAD_PER_SEC;
      azimuthRef.current += rate * delta * 60 * rateScale;
    }
    const a = azimuthRef.current;
    const r = framing.baseDistance;
    // Inclined orbit: bob above/below the planetary plane as the azimuth advances
    // (verticalAmp 0/undefined → flat ring, the original behavior).
    const y = framing.height + (framing.verticalAmp ?? 0) * Math.sin(a);
    const [cx, cz] = framing.center ?? ORIGIN;
    camera.position.set(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r);
    camera.lookAt(cx, framing.lookAtY, cz);
  });

  return null;
}

// ─── Bounded sway ────────────────────────────────────────────────────────
//
// Swings the camera a few degrees about its target and back, never around it.
// For a tier composed from one side (sceneParams cameraSway).
interface CameraSwayProps {
  active: boolean;
  framing: SwayFraming;
}

const DEG = Math.PI / 180;

export function CameraSway({ active, framing }: CameraSwayProps) {
  const { camera, size } = useThree();
  const elapsedRef = useRef(0);

  const calm = useMemo(() => (prefersReducedMotion() ? 0.25 : 1), []);

  // The pose for this screen shape, as an offset from its target.
  const pose = useMemo(() => {
    const aspect = size.width / Math.max(1, size.height);
    const x = Math.min(1, Math.max(0, aspect - 0.5)); // tall at 0.5, wide at 1.5
    const t = x * x * (3 - 2 * x);
    const mix = (a: number, b: number) => a + (b - a) * t;
    const { tall, wide } = framing;
    const at = (k: 0 | 1 | 2) => mix(tall.position[k], wide.position[k]);
    const to = (k: 0 | 1 | 2) => mix(tall.target[k], wide.target[k]);
    const dx = at(0) - to(0), dy = at(1) - to(1), dz = at(2) - to(2);
    const flat = Math.hypot(dx, dz);
    return {
      target: [to(0), to(1), to(2)] as const,
      fov: mix(tall.fov, wide.fov),
      distance: Math.hypot(flat, dy),
      azimuth: Math.atan2(dx, dz),
      elevation: Math.atan2(dy, flat),
    };
  }, [framing, size.width, size.height]);

  useLayoutEffect(() => {
    const persp = camera as PerspectiveCamera;
    if (!persp.isPerspectiveCamera) return;
    persp.fov = pose.fov;
    persp.updateProjectionMatrix();
  }, [camera, pose, active]);

  useFrame((_state, delta) => {
    if (!active) return;
    elapsedRef.current += delta;
    const swing = (o: { degrees: number; seconds: number }) =>
      o.degrees * DEG * calm * Math.sin((elapsedRef.current / o.seconds) * Math.PI * 2);
    const az = pose.azimuth + swing(framing.azimuth);
    const el = pose.elevation + swing(framing.elevation);
    const [tx, ty, tz] = pose.target;
    const flat = pose.distance * Math.cos(el);
    camera.position.set(tx + flat * Math.sin(az), ty + pose.distance * Math.sin(el), tz + flat * Math.cos(az));
    camera.lookAt(tx, ty, tz);
  });

  return null;
}

// ─── Static curated camera ───────────────────────────────────────────────
//
// A fixed curated camera that HOLDS an exact composed framing (no drift), for
// tiers whose sceneParams define a cameraTarget — the "captured default view"
// workflow (compose in dev free-look, paste position/target/fov into
// sceneParams). Snaps the camera to the framing on mount and whenever it
// re-activates (e.g. after dev free-orbit is turned off, which leaves the camera
// wherever the orbit ended). Disabled while free-orbit is on so they don't
// fight for the camera. Nothing else moves the camera on a static tier, so a
// one-shot set holds in steady state.
interface StaticCameraProps {
  active: boolean;
  position: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export function StaticCamera({ active, position, target, fov }: StaticCameraProps) {
  const { camera } = useThree();
  const [px, py, pz] = position;
  const [tx, ty, tz] = target;
  useLayoutEffect(() => {
    if (!active) return;
    const persp = camera as PerspectiveCamera;
    camera.position.set(px, py, pz);
    if (persp.isPerspectiveCamera && persp.fov !== fov) {
      persp.fov = fov;
      persp.updateProjectionMatrix();
    }
    camera.lookAt(tx, ty, tz);
  }, [active, camera, px, py, pz, tx, ty, tz, fov]);
  return null;
}

// ─── Camera reset watcher ───────────────────────────────────────────────
//
// Calls OrbitControls.reset() when `version` changes (the spike's cross-Canvas
// reset mechanism). Lives inside the Canvas so it can hold the controls ref.
export function CameraResetWatcher({
  version,
  controlsRef,
}: {
  version: number;
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  useEffect(() => {
    if (version > 0) controlsRef.current?.reset();
  }, [version, controlsRef]);
  return null;
}

// ─── Free-look camera reporter (dev capture) ──────────────────────────────
//
// While free-look is active, sample the live camera (position, the OrbitControls
// orbit target, fov, distance) ~5 Hz and write it to devSlice.cameraReadout so
// the dev panel can show — and copy — the exact framing. This is how the dev
// finds the best static view for a tier and hands back the numbers to set as the
// default. Cleared to null on unmount (free-look turned off). Dev-only: only ever
// mounted under DevOrbitControls, which is gated on freeOrbit (dev flips it).
function CameraReporter({
  controlsRef,
}: {
  controlsRef: React.RefObject<OrbitControlsImpl | null>;
}) {
  const { camera } = useThree();
  const setCameraReadout = useStore((s) => s.setCameraReadout);
  const accRef = useRef(0);

  useFrame((_state, delta) => {
    accRef.current += delta;
    if (accRef.current < 0.2) return;
    accRef.current = 0;
    const persp = camera as PerspectiveCamera;
    const t = controlsRef.current?.target;
    const tx = t ? t.x : 0, ty = t ? t.y : 0, tz = t ? t.z : 0;
    const px = camera.position.x, py = camera.position.y, pz = camera.position.z;
    const dist = Math.hypot(px - tx, py - ty, pz - tz);
    const r = (n: number) => Math.round(n * 100) / 100;
    setCameraReadout({
      position: [r(px), r(py), r(pz)],
      target: [r(tx), r(ty), r(tz)],
      fov: persp.isPerspectiveCamera ? r(persp.fov) : 0,
      distance: r(dist),
    });
  });

  useEffect(() => () => setCameraReadout(null), [setCameraReadout]);
  return null;
}

// ─── Dev free-orbit controls ────────────────────────────────────────────
//
// drei <OrbitControls> mounted ONLY when devSlice.freeOrbit is true (§6.4).
// Shipped gameplay never mounts this — the curated camera is the experience.
// The dev camera tools (G6) and the future Inventory artifact flip freeOrbit.
//
// resetVersion drives the reset watcher (snap camera back to default view).
export function DevOrbitControls({ resetVersion = 0 }: { resetVersion?: number }) {
  const freeOrbit = useStore((s) => s.freeOrbit);
  const controlsRef = useOrbitControlsRef();
  if (!freeOrbit) return null;
  return (
    <>
      <OrbitControls ref={controlsRef} enableDamping dampingFactor={0.08} enablePan />
      <CameraResetWatcher version={resetVersion} controlsRef={controlsRef} />
      <CameraReporter controlsRef={controlsRef} />
    </>
  );
}
