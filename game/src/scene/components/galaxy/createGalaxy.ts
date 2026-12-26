// galaxy/createGalaxy.ts — assembles the T5 galaxy: its layers, and the numbers
// that decide which of them are lit.
//
// Everything is built once at full size. The parts that are bought are plain 0..1
// values, so owning one can only ever move a number:
//   bar      0 = a round bulge and arms that wind on into it (an unbarred spiral,
//            as about a quarter of real ones are); 1 = the same stars drawn out into
//            a bar, its two dust lanes, and new stars at its tips. In between is a
//            true in-between, for the purchase to play through.
//   ring     the small ring of new stars that a bar feeds
//   sgrA     stars circling something that cannot be seen
//   nucleus  the bright point T4's Active Nucleus left, until Sagittarius A* is bought
// The disc, both arms and the round old center are not among them: the galaxy is
// whole without any.
//
// What was built in T4 is still here, small and in its place: the globular cluster
// and Sagittarius B2 if they were bought, and the dwarf that T3 was.
//
// What a tap lights up in the disc comes from tap.ts, as numbers and uniforms.
//
// Depth testing is off and the order explicit, as in T4's arm: the camera is always
// above the disc, so "light below, dust, light above" is right from everywhere.

import * as THREE from 'three';
import { noiseTexture } from '../arm/armTextures';
import { flatRound } from '../flatRound';
import { seeded } from '../seeded';
import { coreStars, globularCluster, sagittariusB2, TABLES } from './galaxyBuffers';
import { ARM_HOME, globularAt, inGalaxy, SGR_B2, wavering } from '../arm/armMath';
import { BAR_ANGLE, barLane, BLOBS, DISC } from './galaxyMath';
import * as G from './galaxyShaders';
import type { TapLight } from './tap';
import { STARS_ALONG } from './tapTouches';

type Uniforms = Record<string, THREE.IUniform>;
const val = <T>(value: T): { value: T } => ({ value });
const { lerp, smoothstep } = THREE.MathUtils;

/** Overall exposure of the disc and arms. */
const EXPOSURE = 0.78;

export interface GalaxyLook {
  bar: number;
  ring: number;
  sgrA: number;
  /** From T4, owned or not. */
  nucleus: number;
  globular: number;
  sgrB2: number;
}

function material(vertexShader: string, fragmentShader: string, uniforms: Uniforms, kind: 'light' | 'dust', defines: Record<string, number> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader, fragmentShader, uniforms, defines,
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    // Dust multiplies what is behind it down; it never paints over it.
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
    blendSrc: kind === 'dust' ? THREE.ZeroFactor : THREE.OneFactor,
    blendDst: kind === 'dust' ? THREE.OneMinusSrcColorFactor : THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}

// ── Sagittarius A* ────────────────────────────────────────────────────────────
//
// At this scale a black hole, its disc and its shadow are all far too small to see.
// What gives it away is stars circling nothing, fastest when closest, which is how
// its mass was measured. Drawn far larger than life, like T4's nebulae.
const ORBITS = 6;
/** How much of the innermost blobs' light is given up for them, or they would not stand out. */
const EMPTIED = [0.8, 0.5];
function makeOrbits() {
  const rand = seeded(359);
  return Array.from({ length: ORBITS }, (_, i) => {
    const size = 0.08 + 0.09 * (i / (ORBITS - 1)), out = 0.3 + 0.4 * rand();
    const plane = new THREE.Quaternion().setFromEuler(new THREE.Euler((rand() - 0.5) * 1.9, rand() * 6.283, (rand() - 0.5) * 1.9));
    return {
      out, phase: rand(),
      // Kepler: the period grows as size to the 3/2.
      seconds: 9 * Math.pow(size / 0.08, 1.5),
      long: new THREE.Vector3(size, 0, 0).applyQuaternion(plane),
      wide: new THREE.Vector3(0, 0, size * Math.sqrt(1 - out * out)).applyQuaternion(plane),
    };
  });
}
type Orbit = ReturnType<typeof makeOrbits>[number];

/** Where a star is on its ellipse, from the center: Kepler's equation, a few steps of it. */
function onOrbit(o: Orbit, seconds: number, place: THREE.Vector3): THREE.Vector3 {
  const mean = ((seconds / o.seconds + o.phase) % 1) * Math.PI * 2;
  let e = mean + o.out * Math.sin(mean);
  for (let k = 0; k < 3; k++) e -= (e - o.out * Math.sin(e) - mean) / (1 - o.out * Math.cos(e));
  return place.copy(o.long).multiplyScalar(Math.cos(e) - o.out).addScaledVector(o.wide, Math.sin(e));
}

export interface Galaxy {
  group: THREE.Group;
  /** Where the stars around the center will be in so many seconds. */
  circling(inSeconds: number): THREE.Vector3[];
  /** For how many seconds they have gone round. */
  circled: { value: number };
  update(frame: { dt: number; sceneClock: number; look: GalaxyLook; bufferHeight: number }): void;
  dispose(): void;
}

/** How long they are to be seen. */
const BORN_FOR = 2.6;
/** Stars that light in tapped dust come out of it red and turn blue-white. */
const RED = [1.9, 0.27, 0.09] as const, BLUE = [1.2, 1.6, 2.5] as const;
/** Of the light a tap sends through the bulge and the bar, how much each color gets: amber. */
const AMBER = [0.75, 0.42, 0.03] as const;

export function createGalaxy({ answers, uniforms: tapped }: TapLight): Galaxy {
  const group = new THREE.Group();
  const disposables = new Set<{ dispose(): void }>();
  const halfHeight = val(1), noise = val(noiseTexture());
  const bar = val(1), ring = val(1), tips = val(1), beads = val(1), sgrA = val(1);

  function add(name: string, order: number, object: THREE.Mesh | THREE.Points): void {
    object.name = name;
    object.renderOrder = order;
    object.frustumCulled = false;
    group.add(object);
  }
  function points(name: string, order: number, g: THREE.BufferGeometry, gain: THREE.IUniform, fragment = G.FS_STAR, vertex = G.VS_POINT, own: Uniforms = {}, kind: 'light' | 'dust' = 'light'): void {
    const m = material(vertex, fragment, { uHalfH: halfHeight, uGain: gain, uMinPx: val(2), ...own }, kind);
    disposables.add(g).add(m);
    add(name, order, new THREE.Points(g, m));
  }

  // ── the disc: its light, and the dust that cuts into it ──
  const lit = flatRound(DISC.end), dusty = flatRound(6.4);
  const light = material(G.VS_PLANE, G.FS_LIGHT, { ...tapped, uNoise: noise, uBar: bar, uRing: ring, uGain: val(EXPOSURE) }, 'light');
  const dust = material(G.VS_PLANE, G.FS_DUST, {
    ...tapped, uNoise: noise, uBar: bar, uGain: val(1),
    uLane: val([...barLane(0), ...barLane(1)].map(([x, z]) => new THREE.Vector2(x, z))),
  }, 'dust');
  light.side = dust.side = THREE.DoubleSide;
  disposables.add(lit).add(dusty).add(light).add(dust);
  add('disc-light', 1, new THREE.Mesh(lit, light));
  add('disc-dust', 4, new THREE.Mesh(dusty, dust));

  // ── the bulge and bar, one half on each side of the dust ──
  const blobs = {
    uAt: val(BLOBS.map(() => new THREE.Vector3())),
    uSize: val(BLOBS.map(() => new THREE.Vector3(1, 1, 1))),
    uCol: val(BLOBS.map(() => new THREE.Vector3())),
  };
  const tint = BLOBS.map((b) => new THREE.Color(b.color));
  const box = new THREE.BoxGeometry(5.8, 1.9, 4.6);
  disposables.add(box);
  for (const side of [0, 1]) {
    const m = material(G.VS_CORE, G.FS_CORE, { ...blobs, uGain: val(1) }, 'light', { SIDE: side });
    m.side = THREE.BackSide; // drawn from inside it too
    disposables.add(m);
    const mesh = new THREE.Mesh(box, m);
    mesh.rotation.y = -BAR_ANGLE;
    add(side ? 'bulge-and-bar-above' : 'bulge-and-bar-below', side ? 5 : 2, mesh);
  }
  const total = BLOBS.reduce((sum, b) => sum + b.light, 0);
  const share = BLOBS.map((b) => b.light / total);
  const frame = val(new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationY(-BAR_ANGLE)));
  for (const above of [false, true]) {
    points(above ? 'old-stars-above' : 'old-stars-below', above ? 5.1 : 2.1, coreStars(3000, above, share), val(0.28), G.FS_STAR, G.VS_CORE_POINT, { ...blobs, uFrame: frame, uLight: val(answers.blobs) });
  }

  // ── stars and nebulae ──
  // The brightest, crowded as they are, answer least, or a wave would turn them white.
  const answering = (name: string, order: number, g: THREE.BufferGeometry, gain: THREE.IUniform, strongly: number, fragment = G.FS_STAR) =>
    points(name, order, g, gain, fragment, G.VS_ANSWERING, { ...tapped, uAnswer: val(strongly) });
  answering('disc-stars', 3, TABLES.discStars(), val(0.42), 1.8);
  answering('arm-stars-below', 3, TABLES.armsBelow(), val(0.29), 0.85);
  answering('arm-stars-above', 6, TABLES.armsAbove(), val(0.29), 0.85);
  const young = TABLES.young();
  answering('broken-arm-stars', 6, TABLES.minorStars(), val(0.33), 1.5);
  answering('nebulae', 6.1, young.glows, val(0.54), 0.8, G.FS_GLOW);
  answering('star-clouds', 6.2, young.stars, val(0.28), 0.45);
  answering('bar-tip-clusters', 6.3, TABLES.barTips(), tips, 0.5, G.FS_GLOW);
  points('nuclear-ring-beads', 6.4, TABLES.ringBeads(), beads, G.FS_GLOW);

  // ── stars that light in tapped dust ──
  const newborn = new THREE.BufferGeometry(), born = answers.newborn.length, bornAlight = val(0);
  const bornAt = new THREE.BufferAttribute(new Float32Array(born * 3), 3).setUsage(THREE.DynamicDrawUsage), bornColor = new THREE.BufferAttribute(new Float32Array(born * 3), 3).setUsage(THREE.DynamicDrawUsage);
  newborn.setAttribute('position', bornAt);
  newborn.setAttribute('aCol', bornColor);
  newborn.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(born).fill(0.075), 1));
  points('newborn-stars', 6.25, newborn, bornAlight);

  // ── the center ──
  const orbits = makeOrbits();
  const near = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(ORBITS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  near.setAttribute('position', at);
  near.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(orbits.flatMap(() => [2.2, 3.6, 7])), 3));
  near.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(orbits.map(() => 0.08)), 1));
  points('sagittarius-a-star', 7, near, sgrA);
  const star = new THREE.Vector3(), circled = { value: 0 };

  // ── what was built in T4, still in its place ──
  type Light = readonly [color: readonly number[], size: number];
  const lights = (p: { x: number; y: number; z: number }, ...all: Light[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(all.flatMap(() => [p.x, p.y, p.z])), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(all.flatMap(([color]) => color)), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(all.map(([, size]) => size)), 1));
    return g;
  };
  const globular = val(0), sgrB2 = val(0), sgrB2Fires = val(0), dwarf = val(1);
  points('dwarf-galaxy', 6.5, lights(inGalaxy(ARM_HOME), [[0.9, 0.62, 0.36], 0.16]), dwarf, G.FS_GLOW);
  const ball = globularCluster(), b2 = sagittariusB2(inGalaxy(SGR_B2));
  points('globular-cluster-glow', 7.1, ball.glow, globular, G.FS_GLOW);
  points('globular-cluster', 7.1, ball.stars, globular);
  const cluster = group.children.slice(-2);
  points('sagittarius-b2-cloud', 5.2, b2.cloud, sgrB2, G.FS_GLOW, G.VS_POINT, {}, 'dust');
  points('sagittarius-b2', 5.3, b2.fires, sgrB2Fires, G.FS_GLOW);
  // One unresolved point and its glow, a little larger than in T4 at this scale, or the
  // bulge would swallow it.
  const nucleus = val(0);
  points('active-nucleus', 7.2, lights({ x: 0, y: 0, z: 0 }, [[9, 8.6, 8], 0.24], [[0.5, 0.44, 0.36], 0.5], [[0.06, 0.047, 0.034], 2.2]), nucleus, G.FS_GLOW);

  let drawn: GalaxyLook | null = null;
  const blobColor = BLOBS.map(() => new THREE.Vector3());
  function apply(look: GalaxyLook): void {
    if (drawn && (Object.keys(look) as Array<keyof GalaxyLook>).every((k) => drawn![k] === look[k])) return;
    drawn = { ...look };
    bar.value = look.bar;
    tips.value = look.bar ** 2;
    sgrB2.value = look.sgrB2;
    BLOBS.forEach((b, i) => {
      const size = blobs.uSize.value[i].set(
        lerp(b.round[0], b.barred[0], look.bar), lerp(b.round[1], b.barred[1], look.bar), lerp(b.round[2], b.barred[2], look.bar));
      blobs.uAt.value[i].set(b.at * look.bar, 0, 0);
      const bright = (b.light * (1 - (EMPTIED[i] ?? 0) * look.sgrA)) / (size.x * size.y * size.z);
      blobColor[i].set(tint[i].r * bright, tint[i].g * bright, tint[i].b * bright);
    });
  }

  /** What is lit up by a tap just now has more light than it keeps. */
  function answer(look: GalaxyLook): void {
    ring.value = look.ring * 0.15 * (1 + 0.8 * answers.ring.value);
    beads.value = look.ring * (1 + 0.9 * answers.ring.value);
    sgrA.value = look.sgrA * (1 + 0.5 * answers.center.value);
    globular.value = look.globular * (1 + 0.9 * answers.globular.value);
    sgrB2Fires.value = look.sgrB2 * (1 + 1.6 * answers.sgrB2.value);
    dwarf.value = 1 + 1.4 * answers.dwarf.value;
    answers.blobs.forEach((light, i) => {
      const { x, y, z } = blobColor[i];
      blobs.uCol.value[i].set(x * (1 + AMBER[0] * light), y * (1 + AMBER[1] * light), z * (1 + AMBER[2] * light));
    });
    bornAlight.value = answers.newborn.some(({ w }) => w < BORN_FOR) ? 1 : 0;
    if (!bornAlight.value) return;
    answers.newborn.forEach(({ x, y, z, w }, i) => {
      const light = w < BORN_FOR ? STARS_ALONG[i % STARS_ALONG.length][1] * smoothstep(w, 0, 0.3) * (1 - smoothstep(w, 0.45 * BORN_FOR, BORN_FOR)) : 0, blue = smoothstep(w, 0.5, 1.3);
      bornAt.setXYZ(i, x, y, z);
      bornColor.setXYZ(i, light * lerp(RED[0], BLUE[0], blue), light * lerp(RED[1], BLUE[1], blue), light * lerp(RED[2], BLUE[2], blue));
    });
    bornAt.needsUpdate = bornColor.needsUpdate = true;
  }

  return {
    group,
    circling: (inSeconds) => orbits.map((o) => onOrbit(o, circled.value + inSeconds, new THREE.Vector3())),
    circled,
    update({ dt, sceneClock, look, bufferHeight }) {
      halfHeight.value = bufferHeight / 2;
      apply(look);
      answer(look);
      nucleus.value = look.nucleus * wavering(sceneClock) * (1 + 0.35 * answers.center.value);
      const g = inGalaxy(globularAt(sceneClock));
      for (const part of cluster) part.position.set(g.x, g.y, g.z);
      circled.value += dt;
      if (look.sgrA <= 0) return;
      orbits.forEach((o, i) => at.setXYZ(i, ...onOrbit(o, circled.value, star).toArray()));
      at.needsUpdate = true;
    },
    dispose() {
      for (const o of disposables) o.dispose();
    },
  };
}
