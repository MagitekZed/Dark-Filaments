// solar/Sun.tsx — the player's star: an ember still glowing from its own collapse until
// First Photons, then gold-white, with the corona and prominences that go with it. It
// is never still: a star too young to burn hydrogen is a restless one, with big flares.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MathUtils, Vector4, type Group, type IUniform, type Mesh, type PointsMaterial } from 'three';
import { PlasmaArcs } from '../PlasmaArcs';
import { seeded } from '../seeded';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { STAR_SWELL } from '../../sceneParams';
import { smootherstep } from '../../transitions/nestedMove';
import { solarNow } from './solarNow';
import { lightMaterial } from './solarShaders';
import { CORONA_FRAG, CORONA_VERT, FACE_FRAG, FACE_VERT, FLARES, OCTAVES, OWN_FLARES } from './sunShaders';
import { ANSWERS } from './touches';

const { lerp } = MathUtils;
const PROMINENCE_SIZE = 0.075;

const EMBER = { brightness: 0.66, corona: new Color('#e2581a').multiplyScalar(0.42), rays: 0.26, flames: new Color('#ff8038'), prominences: 0.32 };
const GOLD = { brightness: 0.82, corona: new Color('#ffd9a8').multiplyScalar(0.42), rays: 1, flames: new Color('#ffb890'), prominences: 0.85 };
/** Share of the arrival in which the sun itself changes; its light travels after that. */
const LIGHTING_UP = 0.36;

/** Seconds from one flare to the next, for each of those that can overlap; seconds one
 *  takes to light up, and to die down. */
const FLARE_EVERY = [9, 13, 17], FLARE_UP = 0.35, FLARE_DOWN = 1.6;
/** How fast the plasma churns, and with the system's "reduce motion" set. */
const BOILS = 1.25, BOILS_STILL = 0.15;
/** How far the sun has turned about its axis by a time on the shared clock. */
export const sunTurned = (t: number) => t * 0.05;
/** How bright the flares of taps are next to its own, before First Photons and after, and
 *  how many at full light all of them together may come to. */
const TOUCHED = { ember: 1.4, gold: 1.2 }, TOUCHED_MOST = 1;
/** Lit, it has less to gain from what falls in. */
const FED = { ember: 1, gold: 0.25 };

/** Where flare `i` is at `now`, on the star itself, and in w how bright. */
function flareAt(i: number, now: number, out: Vector4): void {
  const every = FLARE_EVERY[i], lived = now + every * (i + 1) * 0.37, turn = Math.floor(lived / every);
  const random = seeded(977 * (i + 1) + 31 * turn);
  const height = random() * 1.5 - 0.75, around = random() * Math.PI * 2, flat = Math.sqrt(1 - height * height);
  const age = lived - turn * every - random() * every * 0.4;
  const bright = age < 0 ? 0 : MathUtils.smoothstep(age, 0, FLARE_UP) * Math.exp(-Math.max(0, age - FLARE_UP) / FLARE_DOWN);
  out.set(Math.cos(around) * flat, height, Math.sin(around) * flat, bright * (0.6 + 0.4 * random()));
}

interface SunProps {
  /** World size of one unit: sprites take no scale from the group they are in. */
  scale: number;
  /** How many times its own size it is drawn. */
  swell: IUniform<number>;
  detail: number;
}

export function Sun({ scale, swell, detail }: SunProps) {
  const body = useRef<Group>(null);
  const prominences = useRef<PointsMaterial>(null);
  const face = useRef<Mesh>(null);
  const { own, faceMaterial, coronaMaterial } = useMemo(() => {
    const boil = { value: 0 }, flares = { value: Array.from({ length: FLARES }, () => new Vector4()) };
    const turned = { value: Array.from({ length: FLARES }, () => new Vector4()) };
    const own = { boil, flares, turned, lit: { value: 0 }, brightness: { value: 0 }, corona: new Color(), rays: { value: 0 } };
    return {
      own,
      faceMaterial: { vertexShader: FACE_VERT, fragmentShader: FACE_FRAG, uniforms: { uOctaves: OCTAVES, uBoil: boil, uLit: own.lit, uBrightness: own.brightness, uFlares: flares } },
      coronaMaterial: lightMaterial(CORONA_VERT, CORONA_FRAG, { uOctaves: OCTAVES, uBoil: boil, uColor: { value: own.corona }, uRays: own.rays, uFlares: turned }),
    };
  }, []);

  useFrame(({ clock }) => {
    const photons = solarNow(clock)?.photons ?? 0;
    const flares = !prefersReducedMotion();
    const lit = smootherstep(photons / (flares ? LIGHTING_UP : 1));
    const flare = flares ? Math.exp(-(((photons - LIGHTING_UP * 0.8) / 0.09) ** 2)) : 0;
    const now = clock.elapsedTime, angle = sunTurned(now);
    own.boil.value = now * (flares ? BOILS : BOILS_STILL);
    own.lit.value = lit;
    // From far off a star is its glare; an ember has the more to gain.
    const glare = (swell.value - 1) / (STAR_SWELL - 1);
    const unsteady = flares ? 1 + 0.035 * Math.sin(1.3 * now) + 0.025 * Math.sin(2.3 * now + 1) : 1;
    const fed = ANSWERS.fed.value * lerp(FED.ember, FED.gold, lit);
    const all = ANSWERS.sun.reduce((sum, s) => sum + s.value, 0);
    const touched = lerp(TOUCHED.ember, TOUCHED.gold, lit) * Math.min(1, TOUCHED_MOST / Math.max(all, 1e-3));
    own.brightness.value = (lerp(EMBER.brightness, GOLD.brightness, lit) + 0.4 * glare) * (unsteady + fed) + flare;
    own.corona.lerpColors(EMBER.corona, GOLD.corona, lit).multiplyScalar((1 + glare * lerp(1.4, 0.3, lit)) * (unsteady + 2 * fed) + flare);
    own.rays.value = lerp(EMBER.rays, GOLD.rays, lit) + 0.5 * flare + 0.3 * glare * (1 - lit);
    if (face.current) face.current.rotation.y = angle;
    for (let i = 0; i < FLARES; i++) {
      const spot = own.flares.value[i];
      if (i >= OWN_FLARES) {
        const touch = ANSWERS.sun[i - OWN_FLARES];
        spot.set(touch.at.x, touch.at.y, touch.at.z, touched * touch.value);
      } else if (flares) flareAt(i, now, spot);
      const { x, z } = spot, cos = Math.cos(angle), sin = Math.sin(angle);
      own.turned.value[i].set(x * cos + z * sin, spot.y, z * cos - x * sin, spot.w);
    }

    body.current?.scale.setScalar(swell.value);
    // These grow by less than the star, or its flames would close up into a ball.
    if (prominences.current) {
      prominences.current.size = PROMINENCE_SIZE * scale * Math.sqrt(swell.value);
      prominences.current.opacity = lerp(EMBER.prominences, GOLD.prominences, lit);
      prominences.current.color.lerpColors(EMBER.flames, GOLD.flames, lit);
    }
  });

  return (
    <group ref={body}>
      <mesh ref={face}>
        <sphereGeometry args={[1, 96, 96]} />
        <shaderMaterial args={[faceMaterial]} />
      </mesh>
      <mesh>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial args={[coronaMaterial]} />
      </mesh>
      <PlasmaArcs
        materialRef={prominences}
        seed={501}
        arcs={8}
        particlesPerArc={Math.round(825 * detail)}
        heightMin={1.60}
        heightMax={2.50}
        angularSpanMin={0.20}
        angularSpanMax={1.10}
        speedMin={0.07}
        speedMax={0.14}
        particleSize={PROMINENCE_SIZE}
        hotColor="#ffe060"
        coolColor="#a01806"
        perpJitter={0.032}
        wobbleAmp={0.06}
        wobbleFreq={2.5}
        widthFluxAmp={0.55}
        widthFluxFreq={2.8}
        widthFluxSpeed={0.3}
        fireSpeed={0.6}
        fireBands={2.2}
        lifetimeMin={13}
        lifetimeMax={24}
        restless
        textureKind="soft"
        opacity={GOLD.prominences}
      />
    </group>
  );
}
