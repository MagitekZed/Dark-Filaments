import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sparkTexture } from './discTexture'
import { CLUSTER_CLOUD_OPACITY, clusterClouds, clusterStars, hash01, OPEN_CLUSTER, OPEN_CLUSTER_NAME } from './openClusterStars'
import { Nebula } from './Nebula'

interface OpenClusterProps {
  /** Cluster center in world space. */
  center?: [number, number, number]
  /** Approximate spatial radius (half-extent) of the cluster cloud. */
  radius?: number
  /** Number of cluster member stars to render. */
  starCount?: number
  /** Seed for deterministic star positions/colors. */
  seed?: number
}

// Open Cluster — a loosely bound group of stars formed together from
// the same giant molecular cloud. Real examples: the Pleiades (M45),
// Hyades, M44 (Beehive), M11 (Wild Duck). Typically a few dozen to
// a few thousand stars, young (~10–100 Myr), kinematically coherent,
// often surrounded by residual reflection nebulosity from the parent
// cloud.
//
// In the T2 design slate this is the T2→T3 gate one-shot — the
// "we made it to galactic-arm-scale" moment. Visual goal: a coherent
// chunk of young blue-white stars appearing mid-field, with subtle
// natal-gas nebulosity backing the cluster center.
//
// Implementation: bright billboarded sprite-style points (Points rig
// with sparkTexture), per-star temperature variation toward the young
// blue-white end of the palette, plus a small Nebula instance for the
// gas. Slow coherent rotation suggests shared cluster kinematics.

export function OpenCluster({
  center = OPEN_CLUSTER.center,
  radius = OPEN_CLUSTER.radius,
  starCount = OPEN_CLUSTER.starCount,
  seed = OPEN_CLUSTER.seed,
}: OpenClusterProps) {
  const texture = useMemo(() => sparkTexture(), [])
  const groupRef = useRef<THREE.Group>(null)

  // Primitive useMemo deps so an inline-array `center` prop default
  // doesn't churn the buffers on each parent re-render. (The math is
  // already seeded via `hash01`, so even an invalidated re-compute
  // would produce identical buffers — but the wasted work is real.)
  const cx0 = center[0], cy0 = center[1], cz0 = center[2]

  // Generate deterministic cluster star positions, target colors, and
  // per-particle fade durations.
  const { positions, targetColors, fadeDurations } = useMemo(
    () => clusterStars({ center: [cx0, cy0, cz0], radius, starCount, seed }),
    [cx0, cy0, cz0, radius, starCount, seed],
  )

  const clouds = useMemo(() => clusterClouds([cx0, cy0, cz0], radius), [cx0, cy0, cz0, radius])

  // Live (mutated each frame) color buffer for fade-in animation.
  const colors = useMemo(() => new Float32Array(starCount * 3), [starCount])

  // Per-nebula fade durations — randomised so they brighten on
  // different schedules. Stored as refs so we don't recompute.
  const nebulaFades = useMemo(() => ({
    main:    3 + hash01(seed * 53) * 12,    // 3–15s
    pocket1: 3 + hash01(seed * 59) * 12,
    pocket2: 3 + hash01(seed * 61) * 12,
  }), [seed])

  // Nebula material refs so we can drive opacity each frame.
  const mainNebMat    = useRef<THREE.PointsMaterial>(null)
  const pocket1NebMat = useRef<THREE.PointsMaterial>(null)
  const pocket2NebMat = useRef<THREE.PointsMaterial>(null)

  // Ref to the cluster Points so we can write into its color buffer.
  const clusterPointsRef = useRef<THREE.Points>(null)

  // Elapsed time since mount (when OpenCluster was first enabled).
  const elapsed = useRef(0)

  // Slow coherent rotation + fade-in animation.
  useFrame((_, delta) => {
    elapsed.current += delta

    if (groupRef.current) {
      groupRef.current.rotation.y += delta * 0.015
    }

    // Per-particle fade-in for cluster stars.
    if (clusterPointsRef.current) {
      const geom = clusterPointsRef.current.geometry as THREE.BufferGeometry
      const colAttr = geom.attributes.color as THREE.BufferAttribute
      const colArr  = colAttr.array as Float32Array
      for (let i = 0; i < starCount; i++) {
        const tt = Math.min(1, elapsed.current / fadeDurations[i])
        // smoothstep for an ease-in feel
        const fade = tt * tt * (3 - 2 * tt)
        colArr[i * 3 + 0] = targetColors[i * 3 + 0] * fade
        colArr[i * 3 + 1] = targetColors[i * 3 + 1] * fade
        colArr[i * 3 + 2] = targetColors[i * 3 + 2] * fade
      }
      colAttr.needsUpdate = true
    }

    // Nebula fade-ins, each on its own random duration.
    const fadeNeb = (mat: THREE.PointsMaterial | null, dur: number, target: number) => {
      if (!mat) return
      const tt = Math.min(1, elapsed.current / dur)
      const fade = tt * tt * (3 - 2 * tt)
      mat.opacity = target * fade
    }
    fadeNeb(mainNebMat.current,    nebulaFades.main,    CLUSTER_CLOUD_OPACITY)
    fadeNeb(pocket1NebMat.current, nebulaFades.pocket1, CLUSTER_CLOUD_OPACITY)
    fadeNeb(pocket2NebMat.current, nebulaFades.pocket2, CLUSTER_CLOUD_OPACITY)
  })

  return (
    <group ref={groupRef} name={OPEN_CLUSTER_NAME}>
      {/* The gas it formed from, each cloud brightening on its own schedule. */}
      <Nebula {...clouds.main} opacity={0} materialRef={mainNebMat} />
      <Nebula {...clouds.pocket1} opacity={0} materialRef={pocket1NebMat} />
      <Nebula {...clouds.pocket2} opacity={0} materialRef={pocket2NebMat} />

      {/* Cluster member stars — bright billboarded sprites with
          sparkTexture for tight cores + soft bloom feed. Uniform
          point size is small so most members read as pinpricks; the
          brightness variation (vertex colors) makes a few bloom into
          notable beacons. Color buffer is mutated each frame to
          drive per-particle fade-in. */}
      <points ref={clusterPointsRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[positions, 3]}
            count={starCount}
          />
          <bufferAttribute
            attach="attributes-color"
            args={[colors, 3]}
            count={starCount}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.9}
          sizeAttenuation
          map={texture}
          vertexColors
          transparent
          opacity={0.95}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          alphaTest={0.01}
          toneMapped={false}
        />
      </points>
    </group>
  )
}
