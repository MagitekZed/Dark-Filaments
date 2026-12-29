import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import * as heard from './heard'
import { consumePulls, type PullEvent } from './pullEvents'
import { useTapOwnership } from './tapOwner'
import { TapGlows } from './tapGlows'
import { TapLight } from './TapLight'
import { MoteTrails, Trails } from './MoteTrails'
import { discTexture } from '../components/discTexture'
import { distantPoints } from '../components/distantPoints'
import { nowSeconds } from './clock'
import { LENS } from '../stage/room'
import { prefersReducedMotion } from '../stage/reducedMotion'
import { BLUE_WHITE, GOLD, stepCarried, type Mote, type Rgb, type TapPower, type Tint } from './mote'

const PLAIN: TapPower = { more: 0, trail: 0, size: 1, flash: 1, flashes: Infinity, together: 0 }

interface PullParticlesProps {
  /** World-space gravity target. T1 = the Sun at origin. */
  sunPosition?: [number, number, number]
  /** Number of particles spawned per tap. */
  particlesPerTap?: number
  /** Pool size — max simultaneous particles. */
  maxParticles?: number
  /** Acceleration toward the Sun, in scene-units / sec². Higher = stronger pull. */
  gravity?: number
  /** Particles inside this radius around the Sun are absorbed (despawn). */
  absorbRadius?: number
  /** How many times its own size the sun here is drawn at rest. While a tier-up draws it
   *  another size, particles land and flash in the same proportion to it. */
  sunSwell?: number
  /** Minimum spawn distance from the target, so that a tap on it leaves the
   *  particles somewhere to fall from: with depthRange they are pushed outward to
   *  it, otherwise the burst starts nearer the camera on the same line of sight. */
  minSpawnRadius?: number
  /** Initial speed range, units/sec. Random per-particle inside [min, max].
   *  Values near orbital speed (~sqrt(gravity * radius)) produce particles
   *  that swing partway around the Sun before being absorbed. Slow ones
   *  fall straight in; fast ones make multiple curves before reaching the
   *  photosphere. The mix is what gives every burst its own character. */
  speedMin?: number
  speedMax?: number
  /** Drag coefficient, per second. Each frame velocity decays by
   *  exp(-drag * dt). Drains angular momentum so orbital particles
   *  spiral inward over a few seconds — no permanent orbits. Set to 0
   *  to disable. The default value gives particles enough orbital
   *  character to take varied curves while still guaranteeing they
   *  all get absorbed in roughly 2-5 seconds. */
  drag?: number
  /** World-space size of each particle. With sizeAttenuation they shrink
   *  naturally with camera distance. */
  particleSize?: number
  /** Nothing of a tap grows any larger on screen than it is this far from the
   *  camera. For a tier whose camera starts out in the middle of it. */
  nearest?: number
  /** Per-particle depth variance along the camera ray, in world units.
   *  Spreads spawn points "into" the scene around the screen tap point so
   *  the burst reads as occupying 3D space, not a single 2D screen point.
   *  ±depthSpread around where the burst starts. */
  depthSpread?: number
  /** For a scene laid out on the orbital plane (y = 0): a burst starts where the
   *  finger's line of sight meets that plane, but never nearer to the camera or
   *  farther from it than this. Near the horizon the plane is hundreds of units
   *  away, and when the camera itself is close to it, right at the lens. Without
   *  this a burst starts level with the target, whichever way the camera looks. */
  depthRange?: readonly [number, number]
  /** Colour of a particle far from the target, and as it arrives. */
  tint?: Tint
  /** Size and light of the flash a particle ends in, as a share of the full one. */
  flash?: number
  /** Asked at every tap: what it touched, by the name the sound knows it by, and how each mote
   *  sets out from it. That is null for a tap on nothing in particular, whose motes start under
   *  the finger. */
  answer?: (tap: PullEvent, eye: THREE.PerspectiveCamera, width: number, height: number, time: number) => { of: string; setsOut: ((mote: Mote) => void) | null }
  power?: () => TapPower
  /** A mote has reached the target. */
  onLand?: () => void
  /** A soft light under the finger: how wide, in world units, and its colour. */
  glow?: { width: number; color: Rgb }
  /** Soft cap on alive particles. Above this count, the oldest alive
   *  particle starts a fade-out. Prevents pile-up without imposing a
   *  hard lifetime on every particle. */
  softCapAlive?: number
  /** Fade-out duration in seconds. */
  fadeDuration?: number
}

// Click feedback: each tap spawns a small burst of particles at the
// player's tap point. Each particle drifts in its own random direction
// at its own speed (near orbital), and gravity from the Sun curves its
// path inward until it's absorbed at the photosphere. Different curves
// per particle, every time, because each one has its own initial vector
// — slow ones fall straight in, fast ones swing around the Sun one or
// more times before being captured.
//
// Visually this directly enacts the T1 click verb (Pull): the player
// pulls matter inward, and the Sun draws it in. With `answer` the burst
// starts from whatever was touched, and with `power` it grows with the
// player's upgrades.
//
// Particles never time out — they're only removed when (a) they touch
// the Sun's photosphere or (b) the alive count exceeds softCapAlive,
// in which case the oldest particle fades out gracefully to free its
// pool slot. Except with less movement set: then they only light up where
// they would set out from, and go out.

const FLASH_DURATION = 0.10        // 100ms ramp from absorption to despawn
const FLASH_PEAK_BRIGHTNESS = 7.0  // additive RGB peak — bloom will catch this
const FLASH_SIZE_MIN_MUL = 5       // smallest flash = 5× the in-fall particle size
const FLASH_SIZE_MAX_MUL = 15      // largest flash = 15× the in-fall particle size

// Custom shader for the absorption flash. Per-vertex size via an aSize
// attribute (pointsMaterial.size is a single material-wide value, so
// we can't vary it per particle without going custom). The fragment
// shader paints a gaussian radial falloff so each flash reads as a
// soft glow rather than a hard-edged disc.
const FLASH_VERT = /* glsl */`
  attribute vec3 color;
  attribute float aSize;
  uniform float uScale, uNearest, uLens[2];
  varying vec3 vColor;
  void main() {
    vColor = color;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uLens[0] * uLens[1] * (uScale / max(-mvPos.z, uNearest));
    gl_Position = projectionMatrix * mvPos;
  }
`
const FLASH_FRAG = /* glsl */`
  varying vec3 vColor;
  void main() {
    vec2 uv = gl_PointCoord - 0.5;
    float r2 = dot(uv, uv);                  // squared radius (0 center → 0.5 edge)
    if (r2 > 0.25) discard;                  // clip beyond the point quad
    // Gaussian-ish falloff. Higher coefficient = harder edge.
    // 9 lands a soft, smoothly-tapering glow.
    float glow = exp(-r2 * 9.0);
    gl_FragColor = vec4(vColor * glow, glow);
  }
`

const ORBITAL_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)
const TMP_GRAV = new THREE.Vector3()
const TMP_HIT  = new THREE.Vector3()
const TMP_DIR  = new THREE.Vector3()

/** A trail's light, as a share of its mote's; and its width, of the mote's. */
const TRAIL_LIGHT = 0.8, TRAIL_WIDTH = 0.32
/** Far out, motes of a colour of their own are this much brighter than it: they start
 *  among stars and rocks. */
const TINT_LIGHT = 1.7
// Enough that the fastest tapping never cuts a glow short.
const GLOW_SLOTS = 16
/** The way of a mote that stays where it is. */
const STAYS = () => {}

export function PullParticles({
  sunPosition = [0, 0, 0],
  particlesPerTap = 9,
  maxParticles = 240,
  gravity = 9.5,
  absorbRadius = 1.15,
  sunSwell = 1,
  minSpawnRadius = 2.2,
  speedMin = 1.75,
  speedMax = 4.75,
  drag = 0.30,
  particleSize = 0.11,
  nearest = 0,
  depthSpread = 3.5,
  depthRange,
  tint = GOLD,
  flash = 1,
  glow,
  answer,
  power,
  onLand,
  softCapAlive = 110,
  fadeDuration = 0.7,
}: PullParticlesProps) {
  const { camera, size } = useThree()
  const taps = useTapOwnership()
  const geomRef = useRef<THREE.BufferGeometry>(null)
  const flashGeomRef = useRef<THREE.BufferGeometry>(null)
  const texture = useMemo(() => discTexture(), [])
  const patch = useMemo(() => distantPoints(nearest), [nearest])
  const sunPos = useMemo(
    () => new THREE.Vector3(sunPosition[0], sunPosition[1], sunPosition[2]),
    [sunPosition],
  )
  const glows = useMemo(() => (glow ? new TapGlows(GLOW_SLOTS, glow.width) : null), [glow])
  const raycaster = useMemo(() => new THREE.Raycaster(), [])
  const ndcVec = useMemo(() => new THREE.Vector2(), [])

  const particles = useMemo<Mote[]>(() => {
    const arr: Mote[] = []
    for (let i = 0; i < maxParticles; i++) {
      arr.push({
        alive: false,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        spawnTime: 0,
        fadeStart: 0,
        flashStart: 0,
        twinklePhase: 0,
        twinkleFreq: 0,
        tint: null,
        carry: null,
        carriedFor: 0,
      })
    }
    return arr
  }, [maxParticles])

  /** The motes of the tap being answered. */
  const burst = useRef<Mote[]>([]).current
  const trails = useMemo(() => (power ? new Trails(maxParticles) : null), [power, maxParticles])
  const sizeRef = useRef<THREE.PointsMaterial>(null)
  const flashShare = useRef(1)

  // Parallel buffers: in-fall particles render via the first <points>
  // (small, additive, soft texture), flashing particles via a second
  // <points> with a much larger pointsMaterial size. Each particle
  // exists in exactly one buffer at any moment; the other slot is
  // parked off-screen (y = -10000).
  const positions = useMemo(
    () => new Float32Array(maxParticles * 3),
    [maxParticles],
  )
  const colors = useMemo(
    () => new Float32Array(maxParticles * 3),
    [maxParticles],
  )
  const positionsFlash = useMemo(
    () => new Float32Array(maxParticles * 3),
    [maxParticles],
  )
  const colorsFlash = useMemo(
    () => new Float32Array(maxParticles * 3),
    [maxParticles],
  )
  // Per-vertex size for flash particles. Set when a particle transitions
  // to flash state (random 5–15× the in-fall particle size); back to 0
  // when the particle is not flashing.
  const sizesFlash = useMemo(
    () => new Float32Array(maxParticles),
    [maxParticles],
  )

  useMemo(() => {
    for (let i = 0; i < maxParticles; i++) {
      positions[i * 3 + 1] = -10000
      positionsFlash[i * 3 + 1] = -10000
    }
    return null
  }, [maxParticles, positions, positionsFlash])

  // Uniform for size attenuation. PointsMaterial's built-in scale is
  // roughly viewport.height / 2; we match it so 1.0 world unit appears
  // at the same pixel size as a non-custom point. Updated on resize.
  const flashUniforms = useMemo(
    () => ({ uScale: { value: size.height / 2 }, uNearest: { value: nearest }, uLens: LENS }),
    // size.height is captured initially; the uniforms-uScale-value prop keeps it live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )

  // Spawn helper. Finds a dead slot (or recycles the oldest) and seeds
  // it with a random direction + speed. Speed is sampled from a range
  // that brackets orbital velocity at typical spawn distances, so the
  // burst's trajectories vary from straight-in fall to multi-orbit swing.
  function spawn(origin: THREE.Vector3, now: number): Mote {
    let slot: Mote | undefined = particles.find(p => !p.alive)
    if (!slot) {
      // Pool exhausted — recycle the oldest alive particle.
      slot = particles[0]
      for (let i = 1; i < particles.length; i++) {
        if (particles[i].spawnTime < slot.spawnTime) slot = particles[i]
      }
    }
    slot.alive = true
    slot.fadeStart = 0
    slot.flashStart = 0
    slot.spawnTime = now
    slot.pos.copy(origin)
    // Random direction on the sphere, with a vertical squash so particles
    // bias toward the orbital plane (where the visible action lives).
    const u = Math.random() * 2 - 1
    const theta = Math.random() * Math.PI * 2
    const r = Math.sqrt(1 - u * u)
    const speed = speedMin + Math.random() * (speedMax - speedMin)
    slot.vel.set(
      r * Math.cos(theta) * speed,
      u * speed * 0.35,            // squash Y so particles stay near the disc
      r * Math.sin(theta) * speed,
    )
    // Scintillation: each particle gets its own phase and frequency so
    // the burst shimmers without all particles flickering in lockstep.
    // Frequency range ~3-7 Hz gives a fast twinkle.
    slot.twinklePhase = Math.random() * Math.PI * 2
    slot.twinkleFreq  = (3.0 + Math.random() * 4.0) * Math.PI * 2  // rad/sec
    slot.tint = null
    slot.carry = null
    return slot
  }

  // Points the raycaster through the finger and returns how far along it a burst
  // starts.
  function aim(sx: number, sy: number): number {
    const eye = taps.view ?? camera
    ndcVec.x = (sx / size.width) * 2 - 1
    ndcVec.y = -(sy / size.height) * 2 + 1
    raycaster.setFromCamera(ndcVec, eye)
    const { ray } = raycaster
    if (depthRange) {
      const hit = ray.intersectPlane(ORBITAL_PLANE, TMP_HIT)
      return THREE.MathUtils.clamp(hit ? hit.distanceTo(ray.origin) : 15, ...depthRange)
    }
    eye.getWorldDirection(TMP_DIR)
    const level = TMP_GRAV.copy(sunPos).sub(ray.origin).dot(TMP_DIR) / ray.direction.dot(TMP_DIR)
    // On the target itself, start in front of it: still under the finger, and with
    // somewhere to fall from.
    const miss = ray.at(level, TMP_HIT).distanceTo(sunPos)
    return level - Math.sqrt(Math.max(0, minSpawnRadius ** 2 - miss ** 2))
  }

  // One particle's starting point on that ray. Each gets a depth of its own, so
  // the burst leaves from one spot on screen but reads as "in" the scene, not
  // pasted flat.
  function spawnPoint(start: number): THREE.Vector3 {
    const t = Math.max(0.5, start + (Math.random() * 2 - 1) * depthSpread)
    const hit = raycaster.ray.at(t, TMP_HIT)
    if (depthRange && hit.distanceTo(sunPos) < minSpawnRadius) {
      TMP_DIR.copy(hit).sub(sunPos)
      if (TMP_DIR.lengthSq() < 1e-4) {
        TMP_DIR.setFromMatrixColumn(camera.matrixWorld, 0)
      }
      TMP_DIR.normalize().multiplyScalar(minSpawnRadius)
      hit.copy(sunPos).add(TMP_DIR)
    }
    return hit
  }

  useFrame(({ scene, clock }, delta) => {
    const now = nowSeconds()
    const strength = power?.() ?? PLAIN
    const { far, near } = strength.tint ?? tint, flashColor = strength.flashColor ?? BLUE_WHITE
    const sunSize = (scene.userData.starSwell ?? sunSwell) / sunSwell // 1 at rest
    const absorbAt = absorbRadius * sunSize

    // 1. Drain pending pull events, spawn a burst per event.
    const events = taps.owned ? consumePulls() : []
    for (const ev of events) {
      const count = particlesPerTap + strength.more
      const eye = (taps.view ?? camera) as THREE.PerspectiveCamera
      const touched = answer?.(ev, eye, size.width, size.height, clock.elapsedTime), setOut = touched?.setsOut
      if (touched) heard.touched(touched.of, ev.screenX / size.width)
      burst.length = 0
      if (setOut) {
        for (let i = 0; i < count; i++) {
          const mote = spawn(sunPos, now)
          setOut(mote)
          mote.carry?.(clock.elapsedTime, 0, mote.pos)
          burst.push(mote)
        }
      } else {
        const start = aim(ev.screenX, ev.screenY)
        glows?.tap(raycaster.ray.at(start, TMP_HIT))
        for (let i = 0; i < count; i++) burst.push(spawn(spawnPoint(start), now))
      }
      if (strength.together > 0) {
        TMP_DIR.set(0, 0, 0)
        for (const mote of burst) TMP_DIR.addScaledVector(mote.vel, 1 / count)
        for (const mote of burst) if (!mote.carry) mote.vel.lerp(TMP_DIR, strength.together)
      }
      if (prefersReducedMotion()) for (const mote of burst) Object.assign(mote, { carry: STAYS, carriedFor: fadeDuration, fadeStart: now })
    }

    // 2. Soft-cap fade trigger: when too many particles are alive, mark
    //    the oldest as fading until the count is back under the cap. They
    //    fade out over fadeDuration while continuing their physics —
    //    graceful, not a hard cut. Those already on their way out do not
    //    count, or fast tapping would put out every particle at once.
    let count = 0
    for (const p of particles) if (p.alive && p.fadeStart === 0) count++
    while (count > softCapAlive) {
      let oldest: Mote | null = null
      for (const p of particles) {
        if (p.alive && p.fadeStart === 0 && (!oldest || p.spawnTime < oldest.spawnTime)) oldest = p
      }
      if (!oldest) break
      oldest.fadeStart = now
      count--
    }

    // 3. Step every live particle: gravity toward Sun, integrate position,
    //    check for absorption + fade completion.
    const dt = Math.min(delta, 0.1)
    const flashing = particles.reduce((n, p) => n + (p.flashStart > 0 ? 1 : 0), 0)
    flashShare.current += (Math.min(1, strength.flashes / Math.max(1, flashing)) - flashShare.current) * Math.min(1, dt * 12)
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i]
      trails?.color.fill(0, i * 3, i * 3 + 3)
      if (!p.alive) continue

      // Flash state: particle has reached the photosphere. Render via
      // the SECOND <points> (custom ShaderMaterial with per-vertex size
      // and gaussian falloff). The in-fall slot is parked off-screen
      // for this particle while it's flashing.
      if (p.flashStart > 0) {
        positions[i * 3 + 1] = -10000  // park in-fall slot
        const ft = (now - p.flashStart) / FLASH_DURATION
        if (ft >= 1) {
          p.alive = false
          p.flashStart = 0
          positionsFlash[i * 3 + 1] = -10000
          sizesFlash[i] = 0
          continue
        }
        // Ease-in quadratic — slow start, snap to peak. Reads as a
        // sharp "spark" rather than a uniform ramp.
        const flashCurve = ft * ft
        const b = flashCurve * FLASH_PEAK_BRIGHTNESS * flash * flashShare.current
        positionsFlash[i * 3]     = p.pos.x
        positionsFlash[i * 3 + 1] = p.pos.y
        positionsFlash[i * 3 + 2] = p.pos.z
        for (let c = 0; c < 3; c++) {
          colorsFlash[i * 3 + c] = b * flashColor[c]
        }
        // sizesFlash[i] was set at flash-trigger time and stays constant
        // for the duration. No write needed each frame.
        continue
      }

      // Non-flashing particle — ensure the flash slot is parked.
      positionsFlash[i * 3 + 1] = -10000
      sizesFlash[i] = 0

      const age = now - p.spawnTime
      stepCarried(p, clock.elapsedTime, age, dt)

      TMP_GRAV.copy(sunPos).sub(p.pos)
      const distToSun = TMP_GRAV.length()
      // Not while it still circles something that is itself this close, as Mercury is in T2.
      if (distToSun <= absorbAt && !(p.carry && p.carriedFor < Infinity)) {
        // Trigger the absorption flash. Lock position at the photosphere
        // boundary so the flash sits where the particle hit, not at the
        // center of the Sun.
        TMP_GRAV.divideScalar(distToSun)
        p.pos.x = sunPos.x - TMP_GRAV.x * absorbAt
        p.pos.y = sunPos.y - TMP_GRAV.y * absorbAt
        p.pos.z = sunPos.z - TMP_GRAV.z * absorbAt
        p.vel.set(0, 0, 0)
        p.flashStart = now
        onLand?.()
        // Roll this flash's size once, here. Used unchanged for the
        // full 100 ms duration so each absorption reads as a single
        // glow at a stable size — varying it per-frame would jitter.
        const sizeMul = FLASH_SIZE_MIN_MUL +
          Math.random() * (FLASH_SIZE_MAX_MUL - FLASH_SIZE_MIN_MUL)
        sizesFlash[i] = particleSize * sizeMul * flash * strength.flash * sunSize
        continue
      }
      if (!p.carry) p.vel.addScaledVector(TMP_GRAV, (gravity * dt) / distToSun)
      // Drag: exponential velocity decay. Drains angular momentum so
      // orbital particles spiral inward instead of looping forever.
      // Constant-magnitude gravity (not 1/r²) gives conserved orbits
      // without dissipation, so drag is necessary to guarantee that
      // every particle eventually reaches the photosphere.
      if (drag > 0 && !p.carry) {
        const dragFactor = Math.exp(-drag * dt)
        p.vel.x *= dragFactor
        p.vel.y *= dragFactor
        p.vel.z *= dragFactor
      }
      if (!p.carry) p.pos.addScaledVector(p.vel, dt)

      // Fade-out completion check.
      let fadeFactor = 1
      if (p.fadeStart > 0) {
        const ft = (now - p.fadeStart) / fadeDuration
        if (ft >= 1) {
          p.alive = false
          p.fadeStart = 0
          positions[i * 3 + 1] = -10000
          continue
        }
        fadeFactor = 1 - ft
      }

      positions[i * 3]     = p.pos.x
      positions[i * 3 + 1] = p.pos.y
      positions[i * 3 + 2] = p.pos.z

      // Colour: the tint's far end at distance, shifting toward its near end as
      // the particle falls inward (radiation heating the infalling matter).
      // closeFactor = 1 at the photosphere edge, 0 at distance ≥ 9.
      // Brightness ramps the same way + brief attack + soft-cap fade.
      // Per-particle scintillation multiplies on top so the burst shimmers
      // organically (each particle has its own phase + frequency).
      const closeFactor = Math.max(0, 1 - distToSun / 9)
      const attack = Math.min(1, age / 0.18)
      const twinkle = 1 + Math.sin(now * p.twinkleFreq + p.twinklePhase) * 0.22
      const brightness = (0.55 + closeFactor * 1.10) * attack * fadeFactor * twinkle * (strength.beat?.(age) ?? 1)
      for (let c = 0; c < 3; c++) {
        colors[i * 3 + c] = brightness * THREE.MathUtils.lerp(p.tint ? p.tint[c] * TINT_LIGHT : far[c], near[c], closeFactor)
      }
      if (trails && strength.trail > 0) {
        const behind = Math.min(strength.trail, age)
        for (let c = 0; c < 3; c++) {
          const at = p.pos.getComponent(c)
          trails.head[i * 3 + c] = at
          trails.tail[i * 3 + c] = at - p.vel.getComponent(c) * behind
          trails.color[i * 3 + c] = colors[i * 3 + c] * TRAIL_LIGHT
        }
      }
    }

    if (sizeRef.current) sizeRef.current.size = particleSize * strength.size
    if (geomRef.current) {
      geomRef.current.attributes.position.needsUpdate = true
      geomRef.current.attributes.color.needsUpdate    = true
    }
    if (flashGeomRef.current) {
      flashGeomRef.current.attributes.position.needsUpdate = true
      flashGeomRef.current.attributes.color.needsUpdate    = true
      const aSizeAttr = flashGeomRef.current.attributes.aSize
      if (aSizeAttr) aSizeAttr.needsUpdate = true
    }
  })

  return (
    // frustumCulled={false} — initial positions are parked at y=-10000
    // for the "dead slot" sentinel, which gives the geometry a stale
    // bounding sphere centered below the scene. Three.js then culls the
    // whole Points object even when live particles are at sensible
    // positions. We're updating positions every frame anyway, so the
    // frustum cull saves nothing — just disable it.
    <>
      {glow && glows && <TapLight glows={glows} nearest={nearest} {...glow} />}
      {trails && <MoteTrails trails={trails} width={particleSize * TRAIL_WIDTH} nearest={nearest} />}
      {/* In-fall particles — small additive points. */}
      <points frustumCulled={false}>
        <bufferGeometry ref={geomRef}>
          <bufferAttribute attach="attributes-position" args={[positions, 3]} />
          <bufferAttribute attach="attributes-color"    args={[colors, 3]} />
        </bufferGeometry>
        <pointsMaterial
          ref={sizeRef}
          size={particleSize}
          sizeAttenuation
          vertexColors
          map={texture}
          alphaMap={texture}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          {...patch}
        />
      </points>
      {/* Absorption-flash particles — same pool, custom ShaderMaterial
          with per-vertex size (random 5–15× the in-fall size per flash)
          and a gaussian radial falloff in the fragment shader so each
          flash reads as a soft glow rather than a hard-edged disc. A
          particle in flash state writes to positionsFlash/colorsFlash
          instead of positions/colors. */}
      <points frustumCulled={false}>
        <bufferGeometry ref={flashGeomRef}>
          <bufferAttribute attach="attributes-position" args={[positionsFlash, 3]} />
          <bufferAttribute attach="attributes-color"    args={[colorsFlash, 3]} />
          <bufferAttribute attach="attributes-aSize"    args={[sizesFlash, 1]} />
        </bufferGeometry>
        <shaderMaterial
          vertexShader={FLASH_VERT}
          fragmentShader={FLASH_FRAG}
          uniforms={flashUniforms}
          uniforms-uScale-value={size.height / 2}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
        />
      </points>
    </>
  )
}
