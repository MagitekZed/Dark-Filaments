// components/SolarSystem.tsx — the player's solar system: the sun, six planets and
// their moons, a thin scatter of rock, the dust and a comet; and everything T1's seven
// upgrades add to that (the parts are in components/solar).
//
// T1 is this, close up. T2 has the same thing at its place among the neighbouring
// stars, small. Everything here is seeded, runs on the shared clock and reads the one
// record of what has been bought (solar/solarNow.ts), so the two are the same picture
// at every moment and one can take over from the other unseen. Keep it that way: no
// Math.random, no per-mount timers.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3, type Group } from 'three';
import { Planet } from './Planet';
import { AsteroidBelt } from './AsteroidBelt';
import { ZodiacalLight } from './ZodiacalLight';
import { Comet } from './Comet';
import { Heliopause } from './Heliopause';
import { Sun } from './solar/Sun';
import { SolarWind } from './solar/SolarWind';
import { Magnetosphere } from './solar/Magnetosphere';
import { OrbitLight } from './solar/OrbitLight';
import { FarPair, standsOut } from './solar/FarPair';
import { EARTH, orbitAngle, PLANETS } from './solar/planets';
import { pointOn, roundPath } from './solar/orbits';
import { SHELLS } from './solar/shells';
import { solarNow, view } from './solar/solarNow';
import { ANSWERS, BELTS } from './solar/touches';
import { RESONANCE_SECONDS, type SolarProgress } from './solar/progress';
import { acrossFreePart } from '../stage/room';
import { smootherstep } from '../transitions/nestedMove';

const KUIPER_COLORS = ['#b8c8d8', '#c8d4e0', '#a8b4c4', '#9ca0b4', '#b0bcc8', '#9a9aae'];

// A few dozen rocks before the first level, a real belt by the ninth.
const beltRocks = (level: number) => 45 + (7000 * level) / (level + 6);
const MOST_ROCKS = 6650;
// Neptune is what gathered the far belt, so it fills in as its path is drawn.
const MOST_FAR_ROCKS = 1500;
const farRocks = (now: SolarProgress) => 420 + 1080 * Math.min(1, (now.resonance * RESONANCE_SECONDS) / 9);

/** How far round Stellar Coupling's arcs reach: a seventh of a turn, then ever nearer to
 *  the whole of it. */
const arcReach = ({ coupling }: SolarProgress) => Math.PI * 2 * (0.97 * coupling) / (coupling + 5.8);
/** A new level stands out before it settles in among everything else. */
const arcLift = (now: SolarProgress) => smootherstep(now.couplingNew);
/** Short arcs add up to little edge-on; long ones would be a beam. */
const arcEdgeOn = (now: SolarProgress) => lerp(0.45, 0.12, Math.min(1, now.coupling / 6)) * (1 + arcLift(now));
/** The arcs step back for the two far paths, furthest while those are being drawn. */
const arcBrightness = (now: SolarProgress) =>
  Math.min(1, now.coupling) * (0.75 + (0.15 * now.coupling) / (now.coupling + 8)) * (1 + 0.6 * arcLift(now)) * lerp(1 - 0.4 * Math.min(1, now.resonance * RESONANCE_SECONDS), 0.3, standsOut(now));
const reaching = (now: SolarProgress) => 0.5 * now.reaching;
/** Pale light, each arc with a little of its planet in it. */
const ARCS = [['#c8b8a8', 0.024], ['#ffe2a8', 0.028], ['#a8ccff', 0.028], ['#ff9c78', 0.026], ['#f2cc9c', 0.032], ['#f0dcb4', 0.032]] as const;

const { lerp } = MathUtils;
const EARTH_PATH = roundPath(EARTH.orbitRadius);
const at = new Vector3();
/** Half of the picture's width beside the menu, less a margin; and the seconds the Earth has
 *  to stay within it for the shell around it to be worth starting. */
const IN_PICTURE = 0.9, LONG_ENOUGH = 5;

interface SolarSystemProps {
  /** World size of one unit of it, and where its sun is in the world: sprites and
   *  light need to be told, whatever group this is placed in. */
  scale?: number;
  sunAt?: readonly [number, number, number];
  /** Radius of the sun at rest. */
  sunRadius?: number;
  /** 0..1, how finely to draw it. */
  detail?: number;
}

export function SolarSystem({ scale = 1, sunAt, sunRadius = 1, detail = 1 }: SolarSystemProps) {
  const all = useRef<Group>(null);
  const earthWas = useRef(0);
  const segments = Math.round(20 + 44 * detail);
  // A uniform of this system's own: while T1 dissolves into T2 the two differ.
  const swell = useMemo(() => ({ value: sunRadius }), [sunRadius]);
  const planets = useMemo(
    () => PLANETS.map((p, i) => (
      <group key={i}>
        <Planet {...p} gleam={ANSWERS.bodies[i].gleam} sunAt={sunAt} scale={scale} segments={segments} />
        <OrbitLight path={roundPath(p.orbitRadius)} color={ARCS[i][0]} width={ARCS[i][1]} swell={swell} lift={arcLift} edgeOn={arcEdgeOn} head={(t) => orbitAngle(p, t)} reach={arcReach} brightness={arcBrightness} tip={reaching} />
      </group>
    )),
    [sunAt, scale, segments, swell],
  );

  useFrame(({ scene, clock, gl, camera, size }, dt) => {
    if (!all.current) return;
    swell.value = scene.userData.starSwell ?? sunRadius;
    acrossFreePart(all.current.localToWorld(pointOn(EARTH_PATH, orbitAngle(EARTH, clock.elapsedTime), at)).project(camera), size.width, size.height);
    const soon = at.x + ((at.x - earthWas.current) / Math.max(dt, 1e-3)) * LONG_ENOUGH;
    view.earth = Math.max(Math.abs(at.x), Math.abs(soon)) < IN_PICTURE;
    earthWas.current = at.x;
    all.current.worldToLocal(at.copy(camera.position));
    view.behindSun = Math.atan2(-at.z, -at.x);
    // Not drawn until it is known what is owned, or a sun that has been lit would show
    // as an ember first.
    all.current.visible = solarNow(clock, gl) !== null;
  }, -2);

  return (
    <group ref={all} visible={false}>
      <Sun scale={scale} swell={swell} detail={detail} />
      <SolarWind swell={swell} />
      <Heliopause swell={swell} />
      {planets}
      {SHELLS.map((shell, i) => <Magnetosphere key={i} {...shell} />)}
      <FarPair sunAt={sunAt} scale={scale} segments={segments} swell={swell} />

      <AsteroidBelt {...BELTS[0]} knocks={ANSWERS.knocks[0]} count={MOST_ROCKS} settled={(now) => beltRocks(now.belt)} shown={(now) => beltRocks(now.beltNext)} swell={swell} tilt={0.045} particleSize={0.05} />
      <AsteroidBelt {...BELTS[1]} knocks={ANSWERS.knocks[1]} count={MOST_FAR_ROCKS} shown={farRocks} swell={swell} tilt={0.05} particleSize={0.05} colors={KUIPER_COLORS} />

      <ZodiacalLight innerRadius={1.5} outerRadius={9.5} count={1500} thickness={0.10} />
      <Comet />
    </group>
  );
}
