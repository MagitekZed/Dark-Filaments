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
// Depth testing is off and the order explicit, as in T4's arm: the camera is always
// above the disc, so "light below, dust, light above" is right from everywhere.

import * as THREE from 'three';
import { noiseTexture } from '../arm/armTextures';
import { seeded } from '../seeded';
import { coreStars, TABLES } from './galaxyBuffers';
import { ARM_HOME, globularAt, inGalaxy, SGR_B2, wavering } from '../arm/armMath';
import { BAR_ANGLE, barLane, BLOBS, DISC } from './galaxyMath';
import * as G from './galaxyShaders';

type Uniforms = Record<string, THREE.IUniform>;
const val = <T>(value: T): { value: T } => ({ value });
const { lerp } = THREE.MathUtils;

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
  /** Moves them on. Only while they are not lit. */
  skipAhead(seconds: number): void;
  update(frame: { dt: number; sceneClock: number; look: GalaxyLook; bufferHeight: number }): void;
  dispose(): void;
}

export function createGalaxy(): Galaxy {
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
  const plane = new THREE.PlaneGeometry(DISC.end * 2, DISC.end * 2).rotateX(-Math.PI / 2);
  const light = material(G.VS_PLANE, G.FS_LIGHT, { uNoise: noise, uBar: bar, uRing: ring, uGain: val(EXPOSURE) }, 'light');
  const dust = material(G.VS_PLANE, G.FS_DUST, {
    uNoise: noise, uBar: bar, uGain: val(1),
    uLane: val([...barLane(0), ...barLane(1)].map(([x, z]) => new THREE.Vector2(x, z))),
  }, 'dust');
  light.side = dust.side = THREE.DoubleSide;
  disposables.add(plane).add(light).add(dust);
  add('disc-light', 1, new THREE.Mesh(plane, light));
  add('disc-dust', 4, new THREE.Mesh(plane, dust));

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
    points(above ? 'old-stars-above' : 'old-stars-below', above ? 5.1 : 2.1, coreStars(3000, above, share), val(0.28), G.FS_STAR, G.VS_CORE_POINT, { ...blobs, uFrame: frame });
  }

  // ── stars and nebulae ──
  points('disc-stars', 3, TABLES.discStars(), val(0.42));
  points('arm-stars-below', 3, TABLES.armsBelow(), val(0.29));
  points('arm-stars-above', 6, TABLES.armsAbove(), val(0.29));
  const young = TABLES.young();
  points('broken-arm-stars', 6, TABLES.minorStars(), val(0.33));
  points('nebulae', 6.1, young.glows, val(0.54), G.FS_GLOW);
  points('star-clouds', 6.2, young.stars, val(0.28));
  points('bar-tip-clusters', 6.3, TABLES.barTips(), tips, G.FS_GLOW);
  points('nuclear-ring-beads', 6.4, TABLES.ringBeads(), beads, G.FS_GLOW);

  // ── the center ──
  const orbits = makeOrbits();
  const near = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(ORBITS * 3), 3).setUsage(THREE.DynamicDrawUsage);
  near.setAttribute('position', at);
  near.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(orbits.flatMap(() => [2.2, 3.6, 7])), 3));
  near.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(orbits.map(() => 0.08)), 1));
  points('sagittarius-a-star', 7, near, sgrA);
  const star = new THREE.Vector3();
  let clock = 0;

  // ── what was built in T4, still in its place ──
  type Light = readonly [color: readonly number[], size: number];
  const lights = (p: { x: number; y: number; z: number }, ...all: Light[]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(all.flatMap(() => [p.x, p.y, p.z])), 3));
    g.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(all.flatMap(([color]) => color)), 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(all.map(([, size]) => size)), 1));
    return g;
  };
  const spot = (p: { x: number; y: number; z: number }, color: readonly number[], size: number) => lights(p, [color, size]);
  const globular = val(0), sgrB2 = val(0), globularPlace = spot(inGalaxy(globularAt(0)), [2.2, 1.8, 1.2], 0.17);
  points('dwarf-galaxy', 6.5, spot(inGalaxy(ARM_HOME), [0.9, 0.62, 0.36], 0.16), val(1), G.FS_GLOW);
  points('globular-cluster', 7.1, globularPlace, globular);
  // Dark first, then the fires inside it, or it would be lost against the bulge.
  points('sagittarius-b2-cloud', 5.2, spot(inGalaxy(SGR_B2), [0.5, 0.72, 0.9], 0.3), sgrB2, G.FS_GLOW, G.VS_POINT, {}, 'dust');
  points('sagittarius-b2', 5.3, spot(inGalaxy(SGR_B2), [1.5, 0.3, 0.42], 0.12), sgrB2, G.FS_GLOW);
  // One unresolved point and its glow, a little larger than in T4 at this scale, or the
  // bulge would swallow it.
  const nucleus = val(0);
  points('active-nucleus', 7.2, lights({ x: 0, y: 0, z: 0 }, [[9, 8.6, 8], 0.24], [[0.5, 0.44, 0.36], 0.5], [[0.06, 0.047, 0.034], 2.2]), nucleus, G.FS_GLOW);

  let drawn: GalaxyLook | null = null;
  function apply(look: GalaxyLook): void {
    if (drawn && (Object.keys(look) as Array<keyof GalaxyLook>).every((k) => drawn![k] === look[k])) return;
    drawn = { ...look };
    bar.value = look.bar;
    ring.value = look.ring * 0.15;
    beads.value = look.ring;
    tips.value = look.bar ** 2;
    sgrA.value = look.sgrA;
    globular.value = look.globular;
    sgrB2.value = look.sgrB2;
    BLOBS.forEach((b, i) => {
      const size = blobs.uSize.value[i].set(
        lerp(b.round[0], b.barred[0], look.bar), lerp(b.round[1], b.barred[1], look.bar), lerp(b.round[2], b.barred[2], look.bar));
      blobs.uAt.value[i].set(b.at * look.bar, 0, 0);
      const bright = (b.light * (1 - (EMPTIED[i] ?? 0) * look.sgrA)) / (size.x * size.y * size.z);
      blobs.uCol.value[i].set(tint[i].r * bright, tint[i].g * bright, tint[i].b * bright);
    });
  }

  return {
    group,
    circling: (inSeconds) => orbits.map((o) => onOrbit(o, clock + inSeconds, new THREE.Vector3())),
    skipAhead: (seconds) => { clock += seconds; },
    update({ dt, sceneClock, look, bufferHeight }) {
      halfHeight.value = bufferHeight / 2;
      apply(look);
      nucleus.value = look.nucleus * wavering(sceneClock);
      const g = inGalaxy(globularAt(sceneClock)), place = globularPlace.getAttribute('position') as THREE.BufferAttribute;
      place.setXYZ(0, g.x, g.y, g.z);
      place.needsUpdate = true;
      if (look.sgrA <= 0) return;
      clock += dt;
      orbits.forEach((o, i) => at.setXYZ(i, ...onOrbit(o, clock, star).toArray()));
      at.needsUpdate = true;
    },
    dispose() {
      for (const o of disposables) o.dispose();
    },
  };
}
