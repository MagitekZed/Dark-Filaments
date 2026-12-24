// scene/tiers/T2StellarNeighborhood.tsx — the T2 Stellar Neighborhood scene
// content.
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera.
//
// What each upgrade adds is mounted from the owned levels, once the upgrade sheet is out
// of the way (useShownLevels). What was not there when the scene opened is `fresh`: it
// comes in gradually.
//
// A tap answers to what it touches (neighbourhood/touches.ts), and to the upgrades that
// strengthen it: Microlensing gives more motes, with longer trails, and bends light around
// the star that is touched; Binary Partner sends them out in pairs; Wolf-Rayet Star turns
// them from gold to blue-white, and Moving Group has them travel side by side, except those
// that circle a planet or leave the open cluster.
//
// Reads the STORE only (§12.7) — no engineClient import.

import { useMemo, useRef } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { SolarSystem } from '../components/SolarSystem';
import { DeepStarfield } from '../components/DeepStarfield';
import { MilkyWayBand } from '../components/MilkyWayBand';
import { MidStarfield } from '../components/MidStarfield';
import { DustHaze } from '../components/DustHaze';
import { FAR_NEBULA, Nebula } from '../components/Nebula';
import { FieldStarSystem } from '../components/FieldStarSystem';
import { LOCAL_BUBBLE_NAME, LocalBubble } from '../components/LocalBubble';
import { Microlensing } from '../components/Microlensing';
import { CloseCompanion, RocheLobeOverflow } from '../components/RocheLobeOverflow';
import { OURS } from '../components/neighbourhood/gasStream';
import { answer, ANSWERS } from '../components/neighbourhood/answers';
import { inPairs, setsOut } from '../components/neighbourhood/falling';
import type { Owned } from '../components/neighbourhood/things';
import { whatIsTouched } from '../components/neighbourhood/touches';
import { TouchLights } from '../components/neighbourhood/TouchLights';
import { WindShells } from '../components/neighbourhood/WindShells';
import { BrownDwarfs } from '../components/BrownDwarfs';
import { KinematicsTracer } from '../components/StellarKinematics';
import { OpenCluster } from '../components/OpenCluster';
import { MovingGroupTracer } from '../components/MovingGroup';
import { FIELD_STARS, MOVING_GROUP, PARTNER, ROCHE_LOBE_HOST, seedOf, WOLF_RAYET_HOSTS } from '../components/neighbours';
import { OPEN_CLUSTER_NAME } from '../components/openClusterStars';
import { sunTurned } from '../components/solar/Sun';
import { solarNow } from '../components/solar/solarNow';
import { feedSun } from '../components/solar/touches';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { NESTED_NAME } from '../stage/nested';
import { STAR_SWELL, SUN_IN_NEIGHBOURHOOD } from '../sceneParams';
import { PullParticles } from '../feedback/PullParticles';
import { blend, BLUE_WHITE, GOLD, type Mote, type Rgb, type TapPower } from '../feedback/mote';
import { Swell } from '../components/Swell';
import { useNamedOneShots } from '../hooks/useNamedOneShots';
import { useShownLevels } from '../hooks/useShownLevels';
import { useStore } from '../../store';

// ─── Authoring constants ─────────────────────────────────────────────────

const PLAYER_STAR_POSITION = SUN_IN_NEIGHBOURHOOD.position;
const PLAYER_STAR_RADIUS = SUN_IN_NEIGHBOURHOOD.sunRadius;

const PECULIAR_VELOCITY_DIRECTION: [number, number, number] = [0.55, 0.65, -0.30];
const PECULIAR_VELOCITY_COLOR = new THREE.Color(0.95, 0.45, 0.92);
const PECULIAR_VELOCITY_LENGTH = 6.0;
const PECULIAR_VELOCITY_RADIUS = 0.12;

// ─── Taps ────────────────────────────────────────────────────────────────

/** A tap begins as a finished T1 leaves it: motes on top of the usual nine, and seconds of
 *  path behind each. Then what all levels of Microlensing can add to that. */
const MOTES = 9, TRAIL = 0.15, MORE_MOTES = 14, LONGER_TRAIL = 0.13;
/** Levels by which half of that is there, and how much more each counts with a partner. */
const HALF_AT = 8, WITH_PARTNER = 1.5;
/** The motes of the hottest stars' winds, and their flashes. */
const HOT = { far: [0.42, 0.66, 1.35], near: [0.86, 0.97, 1.16], flash: [0.62, 0.80, 1.25] } satisfies Record<string, Rgb>;
/** Motes of a tap before any are added, and the seconds in which the count of those sent
 *  lately dies down to a third. Most fall for far longer than that. */
const PER_TAP = 9, LATELY = 1.2;
/** As many motes as may have been sent lately at full light, those of one strong tap. More
 *  of them share it, or fast tapping would drown the sun in white and the dark sky in grey. */
const AT_FULL_LIGHT = 30;
/** How much brighter a tap on it makes the wind of a Wolf-Rayet star. */
const GUST = 1.4;
/** How far from the middle of the sun a mote lands, just above its face; and how large and
 *  bright the flash there is: small next to the sun. */
const LANDS_AT = 0.62, LANDING = 0.45;

const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];

function tapPower(microlensing: number, partner: boolean, wolfRayet: number, movingGroup: boolean) {
  const counts = microlensing * (partner ? WITH_PARTNER : 1), strong = counts / (counts + HALF_AT), hot = wolfRayet / WOLF_RAYET_HOSTS.length;
  return {
    more: MOTES + Math.round(MORE_MOTES * strong),
    trail: TRAIL + LONGER_TRAIL * strong,
    size: 1.3 + 0.2 * strong,
    tint: { far: dim(blend(GOLD.far, HOT.far, hot), 1.35), near: blend(GOLD.near, HOT.near, hot) },
    flashColor: blend(BLUE_WHITE, HOT.flash, hot),
    flash: 1,
    flashes: 1.2,
    together: movingGroup ? 0.65 : 0,
  } satisfies TapPower;
}

/** What T2 makes of a tap. */
function useTaps(plain: boolean, owned: Owned, strength: ReturnType<typeof tapPower>) {
  const clock = useThree((s) => s.clock), gl = useThree((s) => s.gl), scene = useThree((s) => s.scene);
  const now = useRef({ owned, strength });
  now.current = { owned, strength };
  return useMemo(() => {
    if (plain) return { depthRange: [13, 20] as const };
    /** How many were sent lately, and when they were last counted. */
    const crowd = { motes: 0, at: 0 };
    /** How much of its light each mote has left. */
    const share = () => Math.min(1, Math.sqrt(AT_FULL_LIGHT / Math.max(1, crowd.motes)));
    const respond: React.ComponentProps<typeof PullParticles>['answer'] = (tap, eye, width, height, t) => {
      const { owned } = now.current, swell = scene.userData.starSwell ?? STAR_SWELL;
      const places = {
        solar: scene.getObjectByName(NESTED_NAME)!.matrixWorld,
        cluster: scene.getObjectByName(OPEN_CLUSTER_NAME)?.matrixWorld ?? null,
        bubble: scene.getObjectByName(LOCAL_BUBBLE_NAME)?.scale.x ?? 0,
      };
      const touch = whatIsTouched(eye, width, height, tap.screenX, tap.screenY, tap.touch, owned, places, swell, solarNow(clock, gl), t);
      crowd.motes += PER_TAP + now.current.strength.more;
      answer(touch, owned, places);
      const setOut = setsOut(touch, owned, places, swell, sunTurned(t), eye.position, t), speed = Math.sqrt(swell / STAR_SWELL), light = share();
      const tapped = (m: Mote) => {
        setOut(m);
        if (m.tint) m.tint = dim(m.tint, light);
        m.vel.multiplyScalar(speed);
      };
      return owned.partner ? inPairs(tapped) : tapped;
    };
    const power = (): TapPower => {
      const { strength } = now.current, t = clock.elapsedTime;
      // While the tier begins, everything here is still as small next to the sun as it was
      // in T1.
      const grown = (scene.userData.starSwell ?? STAR_SWELL) / STAR_SWELL;
      crowd.motes *= Math.exp(-Math.max(0, t - crowd.at) / LATELY);
      crowd.at = t;
      const light = share();
      return { ...strength, size: strength.size * grown, trail: strength.trail * grown, tint: { far: dim(strength.tint.far, light), near: dim(strength.tint.near, light) } };
    };
    return { answer: respond, power, onLand: feedSun, particlesPerTap: PER_TAP, absorbRadius: LANDS_AT, flash: LANDING, drag: 0.5, nearest: 14, maxParticles: 700, softCapAlive: 400 };
  }, [plain, clock, gl, scene]);
}

export function T2StellarNeighborhood() {
  const { levels, first } = useShownLevels();

  const lvl = (name: string): number => levels[name] ?? 0;
  const owned = (name: string): boolean => lvl(name) >= 1;
  const fresh = (name: string): boolean => (first[name] ?? 0) < 1;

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

  const inSight: Owned = {
    partner: binaryPartner, streams: rocheLobeOverflow > 0, dwarfs: brownDwarf, wolfRayets: wolfRayet,
  };
  const plainTaps = useStore((s) => s.plainTaps);
  const taps = useTaps(plainTaps, inSight, tapPower(microlensing, binaryPartner, wolfRayet, movingGroup));

  // Local Bubble thins the base dust haze as it stacks.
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
          <Swell fresh={fresh('Peculiar Velocity')}>
            <KinematicsTracer
              direction={PECULIAR_VELOCITY_DIRECTION}
              length={PECULIAR_VELOCITY_LENGTH}
              radius={PECULIAR_VELOCITY_RADIUS}
              startOffset={PLAYER_STAR_RADIUS}
              color={PECULIAR_VELOCITY_COLOR}
            />
          </Swell>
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
            seed={seedOf(i)}
            planets={s.planets}
            kinematicsLevel={stellarKinematics}
            kinematicsFresh={fresh('Stellar Kinematics')}
            wolfRayetActive={wolfRayetNumber >= 0 && wolfRayetNumber < wolfRayet}
            wolfRayetFresh={wolfRayetNumber >= (first['Wolf-Rayet Star'] ?? 0)}
            gust={() => 1 + GUST * ANSWERS.lights[i].value}
          >
            {movingGroup && MOVING_GROUP.includes(i) && (
              <Swell fresh={fresh('Moving Group')}><MovingGroupTracer starRadius={s.radius} /></Swell>
            )}
            {rocheLobeOverflow > 0 && i === ROCHE_LOBE_HOST && (
              <CloseCompanion hostRadius={s.radius} level={rocheLobeOverflow} fresh={fresh('Roche Lobe Overflow')} />
            )}
          </FieldStarSystem>
        );
      })}

      {localBubble > 0 && <LocalBubble level={localBubble} center={PLAYER_STAR_POSITION} fresh={fresh('Local Bubble')} />}
      {microlensing > 0 && <Microlensing lensStars={FIELD_STARS} level={microlensing} />}
      {binaryPartner && (
        <FieldStarSystem
          position={PARTNER.position}
          radius={PARTNER.radius}
          temperature={PARTNER.temperature}
          brightness={1.4}
          seed={99}
          bobAmplitude={0}
          fresh={fresh('Binary Partner')}
        />
      )}
      {binaryPartner && rocheLobeOverflow > 0 && (
        <RocheLobeOverflow
          stream={OURS}
          donorRadius={PARTNER.radius}
          level={rocheLobeOverflow}
          fresh={fresh('Binary Partner') || fresh('Roche Lobe Overflow')}
        />
      )}
      {brownDwarf > 0 && <BrownDwarfs level={brownDwarf} first={first['Brown Dwarf'] ?? 0} />}
      {openCluster && <OpenCluster freshStart={openCluster.freshStart} />}

      <TouchLights owned={inSight} lensing={microlensing} />
      {wolfRayet > 0 && <WindShells />}
      {/* Built afresh for the plain taps: how large it may draw a mote is set only once. */}
      <PullParticles key={plainTaps ? 'plain' : 'answered'} sunPosition={PLAYER_STAR_POSITION} sunSwell={STAR_SWELL} {...taps} />
    </>
  );
}
