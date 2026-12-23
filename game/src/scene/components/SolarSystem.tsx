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
import { Vector3, type Group } from 'three';
import { Planet } from './Planet';
import { AsteroidBelt } from './AsteroidBelt';
import { ZodiacalLight } from './ZodiacalLight';
import { Comet } from './Comet';
import { Heliopause } from './Heliopause';
import { Sun } from './solar/Sun';
import { SolarWind } from './solar/SolarWind';
import { Magnetosphere } from './solar/Magnetosphere';
import { OrbitLight } from './solar/OrbitLight';
import { FarPair } from './solar/FarPair';
import { EARTH, orbitAngle, PLANETS } from './solar/planets';
import { roundPath } from './solar/orbits';
import { SHELLS } from './solar/shells';
import { earth, solarNow } from './solar/solarNow';
import type { SolarProgress } from './solar/progress';

const KUIPER_COLORS = ['#b8c8d8', '#c8d4e0', '#a8b4c4', '#9ca0b4', '#b0bcc8', '#9a9aae'];

// A few dozen rocks before the first level, a real belt by the ninth.
const beltRocks = (now: SolarProgress) => 45 + (7000 * now.belt) / (now.belt + 6);
const MOST_ROCKS = 6650;
// Neptune is what gathered the far belt, so it fills in as its path is drawn.
const farRocks = (now: SolarProgress) => 420 + 1080 * now.resonance;

/** How far round Stellar Coupling's arcs reach: a seventh of a turn, then ever nearer to
 *  the whole of it. */
const arcReach = ({ coupling }: SolarProgress) => Math.PI * 2 * (0.97 * coupling) / (coupling + 5.8);
const arcBrightness = ({ coupling }: SolarProgress) => Math.min(1, coupling) * (0.75 + (0.15 * coupling) / (coupling + 8));
const reaching = (now: SolarProgress) => 0.5 * now.rising.coupling;
/** Pale light, each arc with a little of its planet in it. */
const ARCS = [['#c8b8a8', 0.024], ['#ffe2a8', 0.028], ['#a8ccff', 0.028], ['#ff9c78', 0.026], ['#f2cc9c', 0.032], ['#f0dcb4', 0.032]] as const;

const earthAt = new Vector3();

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
  const segments = Math.round(20 + 44 * detail);
  const planets = useMemo(
    () => PLANETS.map((p, i) => (
      <group key={i}>
        <Planet {...p} sunAt={sunAt} scale={scale} segments={segments} />
        <OrbitLight path={roundPath(p.orbitRadius)} color={ARCS[i][0]} width={ARCS[i][1]} head={orbitAngle(p)} reach={arcReach} brightness={arcBrightness} tip={reaching} />
      </group>
    )),
    [sunAt, scale, segments],
  );

  useFrame(({ clock, gl, camera }) => {
    if (!all.current) return;
    const a = orbitAngle(EARTH)(clock.elapsedTime);
    all.current.localToWorld(earthAt.set(Math.cos(a) * EARTH.orbitRadius, 0, Math.sin(a) * EARTH.orbitRadius)).project(camera);
    earth.inView = Math.abs(earthAt.x) < 0.9;
    // Not drawn until it is known what is owned, or a sun that has been lit would show
    // as an ember first.
    all.current.visible = solarNow(clock, gl) !== null;
  }, -2);

  return (
    <group ref={all} visible={false}>
      <Sun scale={scale} radius={sunRadius} detail={detail} />
      <SolarWind />
      <Heliopause />
      {planets}
      {SHELLS.map((shell, i) => <Magnetosphere key={i} {...shell} />)}
      <FarPair sunAt={sunAt} scale={scale} segments={segments} />

      {/* Asteroid belt (Mars–Jupiter gap), then the Kuiper belt, icy */}
      <AsteroidBelt innerRadius={8.0} outerRadius={9.1} count={MOST_ROCKS} shown={beltRocks} arriving={(now) => now.rising.belt} tilt={0.07} midOrbitPeriod={160} particleSize={0.05} />
      <AsteroidBelt innerRadius={14.5} outerRadius={16.8} count={1500} shown={farRocks} arriving={(now) => 4 * now.resonance * (1 - now.resonance)} tilt={0.05} midOrbitPeriod={680} particleSize={0.05} colors={KUIPER_COLORS} />

      <ZodiacalLight innerRadius={1.5} outerRadius={9.5} count={1500} thickness={0.10} />

      <Comet
        semiMajorAxis={16}
        eccentricity={0.78}
        inclination={0.42}
        argumentOfPerihelion={0.6}
        orbitPeriod={220}
        initialAnomaly={1.4}
        nucleusRadius={0.08}
        tailLength={5.0}
        tailParticles={700}
        scale={scale}
      />
    </group>
  );
}
