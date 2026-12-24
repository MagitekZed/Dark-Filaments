// neighbourhood/TouchLights.tsx — the light around every star, partner and brown dwarf of
// T2 that a tap has touched (touches.ts): its flare, and, once Microlensing is owned, the
// light of a star far behind it, bent around it into a ring. Also what carries all of T2's
// answers on.

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { pseudoRandom } from '../neighbours';
import { STAR_SWELL } from '../../sceneParams';
import { ANSWERS, stepAnswers } from './answers';
import { FLARE_TINTS } from './falling';
import { FIRST_DWARF_LIGHT, isThere, lightAt, LIGHTS, radiusOf, SUN_LIGHT, type Owned } from './things';

/** Radii of the star that its flare reaches out to. */
const REACH = 8;
/** How far from the star the ring of bent light is, for the smallest stars and as a multiple
 *  of the radius for the others; the size of the star it is the light of, and how far to the
 *  side that one passes. All as shares of the ring but the first two. */
const RING_LEAST = 0.62, RING = 1.9, SOURCE = 0.13, ASIDE = 1.25;

const VERT = /* glsl */ `
attribute vec4 aAt;    // where, and its radius
attribute vec4 aFlare; // which way out from its middle it was touched, and how bright that is
attribute vec4 aLook;  // its colour, and a number of its own
attribute vec2 aLens;  // how far the star behind has passed (-1..1), and how much of its light there is
varying vec2 vAt, vWay, vSource;
varying vec4 vLook;
varying vec3 vLight; // of the flare; of the bent light; radius of the ring, in radii
void main() {
  float radius = aAt.w, ring = max(${RING_LEAST.toFixed(2)}, ${RING.toFixed(1)} * radius);
  float reach = max(${REACH.toFixed(1)} * radius, 2.3 * ring) / radius;
  vAt = position.xy * reach;
  vWay = (viewMatrix * vec4(aFlare.xyz, 0.0)).xy;
  vLook = aLook;
  vLight = vec3(aFlare.w, aLens.y, ring / radius);
  float across = 6.28 * aLook.w;
  // It never passes quite behind, so the ring is always a little brighter on one side.
  vSource = ${ASIDE.toFixed(2)} * aLens.x * vec2(cos(across), sin(across)) + 0.05 * vec2(-sin(across), cos(across));
  vec4 seen = viewMatrix * vec4(aAt.xyz, 1.0);
  seen.xy += vAt * radius;
  gl_Position = aFlare.w + aLens.y > 0.004 ? projectionMatrix * seen : vec4(2.0, 2.0, 2.0, 1.0);
}
`;
const FRAG = /* glsl */ `
uniform float uTime;
varying vec2 vAt, vWay, vSource;
varying vec4 vLook;
varying vec3 vLight;
void main() {
  float r = length(vAt), a = atan(vAt.y, vAt.x), height = max(0.0, r - 1.0);
  float ray = 0.5 + 0.22 * sin(5.0 * a + 40.0 * vLook.w + 0.8 * uTime) + 0.16 * sin(11.0 * a - 17.0 * vLook.w - 1.3 * uTime) + 0.12 * sin(23.0 * a + 2.1 * uTime);
  float flare = 0.6 * exp(-height / 0.55) + 0.5 * exp(-height / (0.3 + 2.0 * vLight.x * ray * ray * ray));
  // Thrown up from where it was touched.
  vec2 off = vAt - 1.3 * vWay;
  flare += 1.6 * exp(-dot(off, off) * 1.5);
  // Nothing over its face, which is not always there to hide it (a tier-up draws the sun apart).
  flare *= smoothstep(0.88, 1.0, r) * (1.0 - smoothstep(0.55 * ${REACH.toFixed(1)}, ${REACH.toFixed(1)}, r));
  vec3 light = vLook.rgb * flare * vLight.x;

  // Where light seen here would have come from without the mass in the middle.
  if (vLight.y > 0.0) {
    vec2 at = vAt / vLight.z;
    vec2 from = at - at / max(dot(at, at), 1e-3) - vSource;
    light += vec3(0.62, 0.80, 1.15) * exp(-dot(from, from) / ${(SOURCE * SOURCE).toFixed(4)}) * vLight.y;
  }
  gl_FragColor = vec4(light, 1.0);
}
`;
/** The square each light is drawn on. */
export const QUAD = new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), CORNERS = new Uint16Array([0, 1, 2, 0, 2, 3]);
const at = new THREE.Vector3();
/** Of its flare, next to those of the other stars: the sun is a glare already, and a brown
 *  dwarf no star. */
const brightness = (light: number) => (light === SUN_LIGHT ? 0.65 : light < FIRST_DWARF_LIGHT ? 1 : 0.5);

/** @param lensing levels of Microlensing */
export function TouchLights({ owned, lensing }: { owned: Owned; lensing: number }) {
  const mesh = useRef<THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>>(null);
  const buffers = useMemo(() => {
    const look = new Float32Array(LIGHTS * 4);
    FLARE_TINTS.forEach((tint, i) => look.set([...tint, pseudoRandom(i + 1, 11)], i * 4));
    return { at: new Float32Array(LIGHTS * 4), flare: new Float32Array(LIGHTS * 4), look, lens: new Float32Array(LIGHTS * 2) };
  }, []);
  const material = useMemo(() => ({
    vertexShader: VERT, fragmentShader: FRAG, uniforms: { uTime: { value: 0 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }), []);

  useFrame(({ clock, scene }, delta) => {
    stepAnswers(Math.min(delta, 0.1));
    if (!mesh.current) return;
    const t = clock.elapsedTime, grown = (scene.userData.starSwell ?? STAR_SWELL) / STAR_SWELL;
    material.uniforms.uTime.value = t;
    const bends = lensing > 0 ? 0.55 + 0.45 * Math.min(1, Math.sqrt(lensing / 25)) : 0;
    ANSWERS.lights.forEach(({ value, at: way, passing }, i) => {
      const there = isThere(i, owned);
      lightAt(i, t, at);
      buffers.at.set([at.x, at.y, at.z, radiusOf(i, owned) * grown], i * 4);
      buffers.flare.set([way.x, way.y, way.z, there ? value * brightness(i) : 0], i * 4);
      buffers.lens.set([passing, there ? bends * (1 - passing * passing) ** 1.5 * (i === SUN_LIGHT ? 0.6 : 1) : 0], i * 2);
    });
    const { attributes } = mesh.current.geometry;
    for (const name of ['aAt', 'aFlare', 'aLens']) attributes[name].needsUpdate = true;
  }, -2);

  return (
    <mesh ref={mesh} frustumCulled={false}>
      <instancedBufferGeometry instanceCount={LIGHTS}>
        <bufferAttribute attach="index" args={[CORNERS, 1]} />
        <bufferAttribute attach="attributes-position" args={[QUAD, 3]} />
        <instancedBufferAttribute attach="attributes-aAt" args={[buffers.at, 4]} />
        <instancedBufferAttribute attach="attributes-aFlare" args={[buffers.flare, 4]} />
        <instancedBufferAttribute attach="attributes-aLook" args={[buffers.look, 4]} />
        <instancedBufferAttribute attach="attributes-aLens" args={[buffers.lens, 2]} />
      </instancedBufferGeometry>
      <shaderMaterial args={[material]} />
    </mesh>
  );
}
