// solar/Sun.tsx — the player's star: an ember still glowing from its own collapse until
// First Photons, then gold-white, with the prominences and loops that go with it.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MathUtils, type Group, type PointsMaterial } from 'three';
import { Star } from '../Star';
import { PlasmaArcs } from '../PlasmaArcs';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { STAR_SWELL } from '../../sceneParams';
import { smootherstep } from '../../transitions/nestedMove';
import { solarNow } from './solarNow';
import { lightMaterial } from './solarShaders';

const { lerp } = MathUtils;
const PROMINENCE_SIZE = 0.075;
const LOOP_SIZE = 0.02;

// Cooler than any star in T2: it has only its own collapse to shine by.
const EMBER = { temperature: -0.07, brightness: 0.64, corona: new Color('#e2581a').multiplyScalar(0.42), rays: 0.26, flames: new Color('#ff8038'), prominences: 0.32, loops: 0.1 };
const GOLD = { temperature: 0.38, brightness: 0.62, corona: new Color('#ffbe66').multiplyScalar(0.5), rays: 1, flames: new Color('#ffffff'), prominences: 0.85, loops: 1 };
/** Share of the arrival in which the sun itself changes; its light travels after that. */
const LIGHTING_UP = 0.36;

// The corona, on a card that always faces the camera; the star hides the middle of it.
// Longest over the equator, in rays that lean and change slowly.
const CORONA_REACH = 6;
const CORONA_VERT = /* glsl */ `
varying vec2 vAt;
void main() {
  vAt = position.xy * ${CORONA_REACH.toFixed(1)};
  vec4 seen = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  seen.xy += vAt * length(modelMatrix[0].xyz);
  gl_Position = projectionMatrix * seen;
}
`;
const CORONA_FRAG = /* glsl */ `
uniform float uTime, uRays;
uniform vec3 uColor;
varying vec2 vAt;
void main() {
  float r = length(vAt), a = atan(vAt.y, vAt.x);
  float ray = 0.44 + 0.17 * sin(5.0 * a + 0.011 * uTime + 0.6 * sin(3.0 * a - 0.019 * uTime)) + 0.13 * sin(13.0 * a - 0.017 * uTime + 1.4 * sin(2.0 * a))
    + 0.09 * sin(29.0 * a + 0.023 * uTime + 2.0 * sin(4.0 * a)) + 0.12 * cos(2.0 * a);
  float height = max(0.0, r - 1.0);
  float glow = 0.62 * exp(-height / (0.08 + 0.14 * uRays)) + 0.42 * exp(-height / (0.10 + 1.7 * uRays * ray * ray * ray));
  gl_FragColor = vec4(uColor * glow * (1.0 - smoothstep(3.5, ${CORONA_REACH.toFixed(1)}, r)), 1.0);
}
`;

interface SunProps {
  /** World size of one unit: sprites take no scale from the group they are in. */
  scale: number;
  /** Radius at rest. During T1→T2 the compositor drives it in both scenes at once
   *  (scene.userData.starSwell). */
  radius: number;
  detail: number;
}

export function Sun({ scale, radius, detail }: SunProps) {
  const body = useRef<Group>(null);
  const prominences = useRef<PointsMaterial>(null);
  const loops = useRef<PointsMaterial>(null);
  const temperature = useRef<number | null>(null);
  const brightness = useRef<number | null>(null);
  const { corona, rays, coronaMaterial } = useMemo(() => {
    const corona = new Color(), rays = { value: 0 };
    return { corona, rays, coronaMaterial: lightMaterial(CORONA_VERT, CORONA_FRAG, { uColor: { value: corona }, uRays: rays }) };
  }, []);
  const flares = useMemo(() => !prefersReducedMotion(), []);

  // Before the star's own turn, which reads what is set here.
  useFrame(({ scene, clock, gl }) => {
    const photons = solarNow(clock, gl)?.photons ?? 0;
    const lit = smootherstep(photons / (flares ? LIGHTING_UP : 1));
    const flare = flares ? Math.exp(-(((photons - LIGHTING_UP * 0.8) / 0.09) ** 2)) : 0;
    temperature.current = lerp(EMBER.temperature, GOLD.temperature, lit);
    brightness.current = lerp(EMBER.brightness, GOLD.brightness, lit) + flare;
    const swell: number = scene.userData.starSwell ?? radius;
    // From far off a star is its glare; an ember has the more to gain.
    const glare = (swell - 1) / (STAR_SWELL - 1);
    brightness.current += 0.4 * glare;
    corona.lerpColors(EMBER.corona, GOLD.corona, lit).multiplyScalar(1 + flare + glare * lerp(1.4, 0.3, lit));
    rays.value = lerp(EMBER.rays, GOLD.rays, lit) + 0.5 * flare + 0.3 * glare * (1 - lit);

    body.current?.scale.setScalar(swell);
    // These grow by less than the star, or its flames would close up into a ball.
    const sprite = scale * Math.sqrt(swell);
    if (prominences.current) {
      prominences.current.size = PROMINENCE_SIZE * sprite;
      prominences.current.opacity = lerp(EMBER.prominences, GOLD.prominences, lit);
      prominences.current.color.lerpColors(EMBER.flames, GOLD.flames, lit);
    }
    if (loops.current) {
      loops.current.size = LOOP_SIZE * sprite;
      loops.current.opacity = lerp(EMBER.loops, GOLD.loops, lit);
    }
  }, -1);

  return (
    <group ref={body}>
      <Star radius={1} tempOverrideRef={temperature} brightnessOverrideRef={brightness} corona={false} />
      <mesh>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial args={[coronaMaterial]} />
      </mesh>
      <PlasmaArcs
        materialRef={prominences}
        seed={501}
        arcs={6}
        particlesPerArc={Math.round(1100 * detail)}
        heightMin={1.60}
        heightMax={2.50}
        angularSpanMin={0.20}
        angularSpanMax={1.10}
        speedMin={0.030}
        speedMax={0.060}
        particleSize={PROMINENCE_SIZE}
        hotColor="#ffe060"
        coolColor="#a01806"
        perpJitter={0.032}
        wobbleAmp={0.06}
        wobbleFreq={2.5}
        widthFluxAmp={0.55}
        widthFluxFreq={2.8}
        widthFluxSpeed={0.18}
        fireSpeed={0.35}
        fireBands={2.2}
        lifetimeMin={22}
        lifetimeMax={42}
        textureKind="soft"
        opacity={GOLD.prominences}
      />
      {/* Coronal loops */}
      <PlasmaArcs
        materialRef={loops}
        seed={502}
        arcs={18}
        particlesPerArc={Math.round(280 * detail)}
        heightMin={1.22}
        heightMax={1.55}
        angularSpanMin={0.10}
        angularSpanMax={0.40}
        speedMin={0.10}
        speedMax={0.18}
        particleSize={LOOP_SIZE}
        hotColor="#fff5d6"
        coolColor="#ffb858"
        perpJitter={0.005}
        wobbleAmp={0.018}
        wobbleFreq={3.5}
        lifetimeMin={10}
        lifetimeMax={22}
        opacity={GOLD.loops}
      />
    </group>
  );
}
