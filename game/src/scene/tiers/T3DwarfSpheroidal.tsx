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

import { Fragment, type ReactNode } from 'react'
import { DeepStarfield } from '../components/DeepStarfield'
import { MidStarfield } from '../components/MidStarfield'
import { DSPH_NEAREST, DSPH_STAR_SIZE, DwarfSpheroidalCloud } from '../components/DwarfSpheroidalCloud'
import { NestedNeighbourhood } from '../components/NestedNeighbourhood'
import { RRLyraePulsators } from '../components/RRLyraePulsators'
import { VelocityDispersion } from '../components/VelocityDispersion'
import { SubhaloSignature } from '../components/SubhaloSignature'
import { StellarStream } from '../components/StellarStream'
import { CompanionDwarf } from '../components/CompanionDwarf'
import { COMPANIONS, DSPH_RADIUS, STREAMS } from '../components/dwarfStars'
import { SkyBackdrop } from '../stage/SkyBackdrop'
import { PullParticles } from '../feedback/PullParticles'
import { useNamedOneShots } from '../hooks/useNamedOneShots'
import { useShownLevels } from '../hooks/useShownLevels'

// The dwarf spheroidal sits at the origin; clicks pull toward its center.
export const DSPH_CENTER: [number, number, number] = [0, 0, 0]

// What a tap draws in, sized for a camera 54 units out. Pale blue among all this
// gold: a gold mote is one more star of the cloud, and the tap would go unseen.
const TAP = {
  particlesPerTap: 7,
  particleSize: 0.6,
  nearest: DSPH_NEAREST,
  speedMin: 1.5,
  speedMax: 5,
  gravity: 13,
  absorbRadius: 1.6,
  minSpawnRadius: 5,
  depthSpread: 3,
  tint: { far: [1.2, 1.45, 1.9], near: [1.2, 1.45, 1.9] },
  flash: 0.25,
  glow: { width: 16, color: [0.12, 0.155, 0.22] },
} as const

// ─── Named one-shot registry (CD-7, generalized) ────────────────────────────
//
// useNamedOneShots(3) reports which named one-shots are owned and whether each
// was just purchased (freshStart). The scene owns the mapping from name → scene
// structure here, so the mount loop is generic: any owned one-shot whose name is
// in this registry mounts its structure; freshStart drives the fade-in envelope.
const T3_ONE_SHOTS: Record<string, (freshStart: boolean) => ReactNode> = {
  'Orphan Stream': (fresh) => <StellarStream stream={STREAMS['Orphan Stream']} freshStart={fresh} />,
  'Sagittarius Stream': (fresh) => <StellarStream stream={STREAMS['Sagittarius Stream']} freshStart={fresh} />,
  'Sculptor Dwarf': (fresh) => <CompanionDwarf dwarf={COMPANIONS['Sculptor Dwarf']} freshStart={fresh} />,
  'Draco Dwarf': (fresh) => (
    <Fragment>
      <CompanionDwarf dwarf={COMPANIONS['Draco Dwarf']} freshStart={fresh} />
      <SubhaloSignature level={2.8} center={[...COMPANIONS['Draco Dwarf'].center]} radius={7} freshStart={fresh} />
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
      {subhalo > 0 && <SubhaloSignature level={subhalo} freshStart={had('Subhalo') < 1} center={DSPH_CENTER} radius={DSPH_RADIUS + 1} />}

      {/* RR Lyrae — pulsating standard-candle variables embedded in the cloud. */}
      {pulsators > 0 && <RRLyraePulsators level={pulsators} first={had('RR Lyrae')} radius={DSPH_RADIUS * 0.78} />}

      {/* Named one-shots — tidal streams + companion dwarfs (CD-7), mounted off
          the owned-one-shot list with per-structure fresh-start fade-ins. */}
      {oneShots.map((m) => {
        const render = T3_ONE_SHOTS[m.name]
        return render ? <Fragment key={m.name}>{render(m.freshStart)}</Fragment> : null
      })}

      {/* Click feedback — matter pulled toward the cloud's dark matter well. */}
      <PullParticles sunPosition={DSPH_CENTER} {...TAP} />
    </>
  )
}
