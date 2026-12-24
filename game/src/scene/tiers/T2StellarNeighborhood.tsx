// scene/tiers/T2StellarNeighborhood.tsx — the T2 Stellar Neighborhood scene
// content (absorbed from the spike's T2Scene composition, scaffold §6.1/§6.2).
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera.
//
// The big change from the spike (§6.2): the conditional upgrade components no
// longer read a mock `T2Controls` object — they read the ENGINE's owned upgrade
// levels via useSceneLevels (store selector under useShallow). Buying an upgrade
// in the running game raises its level in the snapshot; the corresponding scene
// component mounts. This satisfies CD-7 (named one-shots are universe events)
// and the stackable-density seam structurally, for the upgrades the spike has
// visuals for. Click feedback pulls toward the player star.
//
// Reads the STORE only (§12.7) — no engineClient import.

import { useRef } from 'react';
import * as THREE from 'three';
import { SolarSystem } from '../components/SolarSystem';
import { DeepStarfield } from '../components/DeepStarfield';
import { MilkyWayBand } from '../components/MilkyWayBand';
import { MidStarfield } from '../components/MidStarfield';
import { DustHaze } from '../components/DustHaze';
import { FAR_NEBULA, Nebula } from '../components/Nebula';
import { FieldStarSystem } from '../components/FieldStarSystem';
import { LocalBubble } from '../components/LocalBubble';
import { Microlensing } from '../components/Microlensing';
import { CloseCompanion, RocheLobeOverflow } from '../components/RocheLobeOverflow';
import { BrownDwarfs } from '../components/BrownDwarfs';
import { KinematicsTracer } from '../components/StellarKinematics';
import { OpenCluster } from '../components/OpenCluster';
import { MovingGroupTracer } from '../components/MovingGroup';
import { FIELD_STARS, MOVING_GROUP, ROCHE_LOBE_HOST, WOLF_RAYET_HOSTS } from '../components/neighbours';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { NESTED_NAME } from '../stage/nested';
import { STAR_SWELL, SUN_IN_NEIGHBOURHOOD } from '../sceneParams';
import { PullParticles } from '../feedback/PullParticles';
import { useSceneLevels } from '../hooks/useEngineScene';
import { useNamedOneShots } from '../hooks/useNamedOneShots';
import { useStore } from '../../store';

// ─── Authoring constants (lifted verbatim from the spike's T2Scene) ──────

export const PLAYER_STAR_POSITION = SUN_IN_NEIGHBOURHOOD.position;
export const PLAYER_STAR_RADIUS = SUN_IN_NEIGHBOURHOOD.sunRadius;

export const COMPANION_STAR_POSITION: [number, number, number] = [-3.0, 1.4, 3.0];
export const COMPANION_STAR_RADIUS = 0.28;
export const COMPANION_STAR_TEMP = 0.30;

export const PECULIAR_VELOCITY_DIRECTION: [number, number, number] = [0.55, 0.65, -0.30];
export const PECULIAR_VELOCITY_COLOR = new THREE.Color(0.95, 0.45, 0.92);
export const PECULIAR_VELOCITY_LENGTH = 6.0;
export const PECULIAR_VELOCITY_RADIUS = 0.12;

export function T2StellarNeighborhood() {
  // Engine-driven: owned upgrade levels replace the spike's mock T2Controls.
  const levels = useSceneLevels();

  const lvl = (name: string): number => levels[name] ?? 0;
  const owned = (name: string): boolean => lvl(name) >= 1;

  const stellarKinematics = lvl('Stellar Kinematics');
  const localBubble = lvl('Local Bubble');
  const microlensing = lvl('Microlensing');
  const rocheLobeOverflow = lvl('Roche Lobe Overflow');
  const brownDwarf = lvl('Brown Dwarf');
  const wolfRayet = lvl('Wolf-Rayet Star');
  const binaryPartner = owned('Binary Partner');
  const peculiarVelocity = owned('Peculiar Velocity');
  const openCluster = useNamedOneShots(2).find((m) => m.name === 'Open Cluster');
  const movingGroup = owned('Moving Group');

  // Wolf-Rayet stars that came with the save are already blowing; only one bought
  // while the player watches goes through its change.
  const hydrated = useStore((st) => st.snapshot !== null);
  const wolfRayetAtFirst = useRef<number | null>(null);
  if (hydrated) wolfRayetAtFirst.current ??= wolfRayet;

  // Local Bubble thins the base dust haze as it stacks (engine-driven now).
  const dustDensity = 1.0 - Math.min(localBubble / 99, 1) * 0.7;

  return (
    <>
      <SkyBackdrop>
        <MilkyWayBand />
        <DeepStarfield />
        <MidStarfield />
        <Nebula {...FAR_NEBULA} />
      </SkyBackdrop>
      <DustHaze density={dustDensity} extent={42} thickness={9} count={2600} />

      {/* The player's solar system, whole, at its place among the neighbours. */}
      <group name={NESTED_NAME} position={SUN_IN_NEIGHBOURHOOD.position} scale={SUN_IN_NEIGHBOURHOOD.scale}>
        <SolarSystem scale={SUN_IN_NEIGHBOURHOOD.scale} sunAt={SUN_IN_NEIGHBOURHOOD.position} sunRadius={STAR_SWELL} detail={0.55} />
      </group>
      {peculiarVelocity && (
        <group position={PLAYER_STAR_POSITION}>
          <KinematicsTracer
            direction={PECULIAR_VELOCITY_DIRECTION}
            length={PECULIAR_VELOCITY_LENGTH}
            radius={PECULIAR_VELOCITY_RADIUS}
            startOffset={PLAYER_STAR_RADIUS}
            color={PECULIAR_VELOCITY_COLOR}
          />
        </group>
      )}

      {/* Sparse field — Wolf-Rayet promotes one host per level. */}
      {FIELD_STARS.map((s, i) => {
        const wolfRayetNumber = WOLF_RAYET_HOSTS.indexOf(i);
        return (
          <FieldStarSystem
            key={i}
            position={s.position}
            radius={s.radius}
            temperature={s.temperature}
            seed={i + 1}
            planets={s.planets}
            kinematicsLevel={stellarKinematics}
            wolfRayetActive={wolfRayetNumber >= 0 && wolfRayetNumber < wolfRayet}
            wolfRayetFresh={wolfRayetNumber >= (wolfRayetAtFirst.current ?? 0)}
          >
            {movingGroup && MOVING_GROUP.includes(i) && <MovingGroupTracer starRadius={s.radius} />}
            {rocheLobeOverflow > 0 && i === ROCHE_LOBE_HOST && <CloseCompanion hostRadius={s.radius} level={rocheLobeOverflow} />}
          </FieldStarSystem>
        );
      })}

      {localBubble > 0 && <LocalBubble level={localBubble} center={PLAYER_STAR_POSITION} />}
      {microlensing > 0 && <Microlensing lensStars={FIELD_STARS} level={microlensing} />}
      {binaryPartner && (
        <FieldStarSystem
          position={COMPANION_STAR_POSITION}
          radius={COMPANION_STAR_RADIUS}
          temperature={COMPANION_STAR_TEMP}
          brightness={1.4}
          seed={99}
          bobAmplitude={0}
        />
      )}
      {binaryPartner && rocheLobeOverflow > 0 && (
        <RocheLobeOverflow
          accretorPos={PLAYER_STAR_POSITION}
          accretorRadius={PLAYER_STAR_RADIUS}
          donorPos={COMPANION_STAR_POSITION}
          donorRadius={COMPANION_STAR_RADIUS}
          level={rocheLobeOverflow}
        />
      )}
      {brownDwarf > 0 && <BrownDwarfs level={brownDwarf} />}
      {openCluster && <OpenCluster freshStart={openCluster.freshStart} />}

      {/* Click feedback — matter pulled toward the off-center player star. */}
      <PullParticles sunPosition={PLAYER_STAR_POSITION} depthRange={[13, 20]} />
    </>
  );
}
