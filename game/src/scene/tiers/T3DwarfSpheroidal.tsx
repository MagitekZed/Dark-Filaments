// scene/tiers/T3DwarfSpheroidal.tsx — the T3 Dwarf Spheroidal scene content.
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera.
//
// The T3 scale jump (10³ → 10⁶·⁵ M☉) changes the frame: the player no longer
// has a single star. The STRUCTURE is the player — a diffuse, gas-poor,
// dark-matter-dominated swarm of old Population II stars, held by velocity
// dispersion in a halo we cannot see. The first patient-universe-return tier:
// quiet, old, "the rest holds." Clicks pull matter toward the cloud's
// gravitational center (the dark matter well at the origin).
//
// Engine wiring:
//   • useShownLevels() says how far each stackable has got, once the upgrade sheet is out
//     of the way, and what was there when the scene opened: the rest comes in gradually.
//   • useNamedOneShots(3) drives the named tidal-stream / companion-dwarf
//     structures via a name→component registry (T3_ONE_SHOTS).
//
// Reads the STORE only (§12.7) — no engineClient import.

import { Fragment, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'
import { DeepStarfield } from '../components/DeepStarfield'
import { MidStarfield } from '../components/MidStarfield'
import { DSPH_NEAREST, DSPH_STAR_SIZE, DwarfSpheroidalCloud } from '../components/DwarfSpheroidalCloud'
import { NestedNeighbourhood } from '../components/NestedNeighbourhood'
import { RRLyraePulsators } from '../components/RRLyraePulsators'
import { VelocityDispersion } from '../components/VelocityDispersion'
import { SubhaloSignature } from '../components/SubhaloSignature'
import { StellarStream } from '../components/StellarStream'
import { CompanionDwarf } from '../components/CompanionDwarf'
import { lightCurve } from '../components/dwarf/pulsators'
import { ANSWERS, DRACO_LENS_RADIUS, FALL, feedWell, LENS_RADIUS, stepAnswers, touched, whatIsTouched } from '../components/dwarf/touches'
import { COMPANIONS, DSPH_RADIUS } from '../components/dwarfStars'
import { SkyBackdrop } from '../stage/SkyBackdrop'
import { prefersReducedMotion } from '../stage/reducedMotion'
import { PullParticles } from '../feedback/PullParticles'
import type { Rgb, TapPower } from '../feedback/mote'
import { useStore } from '../../store'
import { useNamedOneShots } from '../hooks/useNamedOneShots'
import { useShownLevels } from '../hooks/useShownLevels'

// The dwarf spheroidal sits at the origin; clicks pull toward its center.
export const DSPH_CENTER: [number, number, number] = [0, 0, 0]

// What a tap draws in, sized for a camera 54 units out. Blue among all this gold:
// a gold mote is one more star of the cloud, and the tap would go unseen.
const TAP = {
  particlesPerTap: 7,
  particleSize: 0.6,
  nearest: DSPH_NEAREST,
  speedMin: 1.5,
  speedMax: 5,
  ...FALL,
  absorbRadius: 1.6,
  minSpawnRadius: 5,
  depthSpread: 3,
  tint: { far: [1.2, 1.45, 1.9], near: [1.2, 1.45, 1.9] },
  flash: 0.25,
  glow: { width: 16, color: [0.12, 0.155, 0.22] },
} as const

const { clamp } = MathUtils

/** Levels of RR Lyrae by which half of what it can do to a tap is there. */
const HALF_AT = 6
/** Seconds of path behind a mote: before any RR Lyrae, and what all its levels can add. */
const FIRST_TRAIL = 0.07, LONGER_TRAIL = 0.17
/** About as many motes as are ever on their way at once. The faster the taps, the fewer
 *  each one gets, or they would run together into one white light. */
const MOST_MOTES = 80
/** Seconds from one beat of a tap's light to the next. */
const BEAT = 1.15
/** A clear blue, which no star here has. */
const MOTE: Rgb = [0.42, 1.0, 2.1], LANDING: Rgb = [0.8, 1.25, 2.0]
/** Share of the way things move for someone who has asked for less of that. */
const STILLER = 0.2

/** What T3 makes of a tap: it answers to what it touches (dwarf/touches.ts), and to the two
 *  upgrades that strengthen it. RR Lyrae gives more motes with longer trails, whose light
 *  beats as those stars do, rising fast and falling slowly. Orphan Stream sends them down
 *  one path, as one thin stream. */
function useTaps(pulsators: number, stream: boolean) {
  const plain = useStore((s) => s.plainTaps)
  const owned = useRef({ pulsators, stream })
  useEffect(() => void (owned.current = { pulsators, stream }), [pulsators, stream])
  useFrame((_, delta) => stepAnswers(Math.min(delta, 0.1), prefersReducedMotion() ? STILLER : 1))
  return useMemo(() => {
    if (plain) return {}
    const answer: React.ComponentProps<typeof PullParticles>['answer'] = (tap, eye, width, height, t) =>
      touched(whatIsTouched(eye, width, height, tap.screenX, tap.screenY, tap.touch, t), eye.position, owned.current.stream)
    const power = (): TapPower => {
      const { pulsators, stream } = owned.current, strong = pulsators / (pulsators + HALF_AT)
      const beats = pulsators > 0 ? 0.45 + 0.4 * strong : 0
      // Around the well they are close together: many share their light.
      const alone = 0.2 + 0.65 * Math.exp(-ANSWERS.busy / 9)
      return {
        more: Math.round(clamp(MOST_MOTES / ANSWERS.busy, 2, TAP.particlesPerTap + 12 * strong)) - TAP.particlesPerTap,
        // One behind the other, their trails would make a solid line.
        trail: (FIRST_TRAIL + LONGER_TRAIL * strong) * (stream ? 0.45 : 1),
        size: (1.35 + 0.25 * strong) * (stream ? 0.75 : 1),
        tint: { far: MOTE, near: [MOTE[0] * alone, MOTE[1] * alone, MOTE[2] * alone] },
        flashColor: LANDING,
        flash: 1,
        flashes: 1,
        beat: (age) => 1 + beats * (lightCurve((age / BEAT) % 1) - 1),
        together: 0,
      }
    }
    return { answer, power, onLand: feedWell, glow: undefined, softCapAlive: 110 }
  }, [plain])
}

// ─── Named one-shot registry (CD-7, generalized) ────────────────────────────
//
// useNamedOneShots(3) reports which named one-shots are owned and whether each
// was just purchased (freshStart). The scene owns the mapping from name → scene
// structure here, so the mount loop is generic: any owned one-shot whose name is
// in this registry mounts its structure; freshStart drives the fade-in envelope.
const T3_ONE_SHOTS: Record<string, (freshStart: boolean) => ReactNode> = {
  'Orphan Stream': (fresh) => <StellarStream name="Orphan Stream" freshStart={fresh} />,
  'Sagittarius Stream': (fresh) => <StellarStream name="Sagittarius Stream" freshStart={fresh} />,
  'Sculptor Dwarf': (fresh) => <CompanionDwarf name="Sculptor Dwarf" freshStart={fresh} />,
  'Draco Dwarf': (fresh) => (
    <Fragment>
      <CompanionDwarf name="Draco Dwarf" freshStart={fresh} />
      <SubhaloSignature of="Draco Dwarf" level={2.8} center={[...COMPANIONS['Draco Dwarf'].center]} radius={DRACO_LENS_RADIUS} freshStart={fresh} />
    </Fragment>
  ),
}

export function T3DwarfSpheroidal() {
  const { levels, first } = useShownLevels()
  const lvl = (name: string): number => levels[name] ?? 0
  const had = (name: string): number => first[name] ?? 0

  // The VISIBLE cloud is driven only by the LUMINOUS old population (Population II),
  // not by all that is owned. Subhalo is dark matter (SD-2: inferred, not rendered),
  // so buying it must never add luminous stars; it surfaces only as the lensing
  // signature below. The result is the tier's thesis made visual: the player
  // pours mass into the unseen mass, the lensing ring strengthens, and the
  // stars they can count stay the small part. The rest holds.
  const oldStars = lvl('Population II')
  const subhalo = lvl('Subhalo')
  const pulsators = lvl('RR Lyrae')
  const dispersion = lvl('Velocity Dispersion')

  // Named one-shots owned this tier (the tidal streams + companion dwarfs).
  // Each owned one-shot whose name is in T3_ONE_SHOTS mounts its structure;
  // freshStart drives the fade-in on first purchase. (CD-7, via the registry.)
  const oneShots = useNamedOneShots(3)
  const taps = useTaps(pulsators, oneShots.some((m) => m.name === 'Orphan Stream'))

  return (
    <>
      <SkyBackdrop>
        <DeepStarfield />
        <MidStarfield />
      </SkyBackdrop>

      {/* The tier body — the diffuse old-star swarm, luminous-density-driven. */}
      <DwarfSpheroidalCloud level={oldStars} first={had('Population II')} center={DSPH_CENTER} radius={DSPH_RADIUS}>
        {/* Velocity Dispersion — the dark-matter smoking gun: isotropic motion. */}
        {dispersion > 0 && <VelocityDispersion level={dispersion} first={had('Velocity Dispersion')} />}
      </DwarfSpheroidalCloud>

      {/* The stellar neighbourhood of T2, still here: a dozen of its stars, and
          whatever was gathered there. */}
      <NestedNeighbourhood size={DSPH_STAR_SIZE} nearest={DSPH_NEAREST} />

      {/* Subhalo — SD-2 inferred-not-rendered: a faint lensing ring of bent
          background light at the cloud's edge (its top/bottom arcs read against
          the dark margins; the unseen mass itself is never drawn). */}
      {subhalo > 0 && <SubhaloSignature level={subhalo} freshStart={had('Subhalo') < 1} center={DSPH_CENTER} radius={LENS_RADIUS} />}

      {/* RR Lyrae — pulsating standard-candle variables embedded in the cloud. */}
      {pulsators > 0 && <RRLyraePulsators level={pulsators} first={had('RR Lyrae')} />}

      {/* Named one-shots — tidal streams + companion dwarfs (CD-7), mounted off
          the owned-one-shot list with per-structure fresh-start fade-ins. */}
      {oneShots.map((m) => {
        const render = T3_ONE_SHOTS[m.name]
        return render ? <Fragment key={m.name}>{render(m.freshStart)}</Fragment> : null
      })}

      {/* Click feedback — matter pulled toward the cloud's dark matter well. */}
      <PullParticles sunPosition={DSPH_CENTER} {...TAP} {...taps} />
    </>
  )
}
