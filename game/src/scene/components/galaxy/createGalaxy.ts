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
//   bulge    the round old center
// The disc and both arms are not among them: the galaxy is whole without any.
//
// Depth testing is off and the order explicit, as in T4's arm: the camera is always
// above the disc, so "light below, dust, light above" is right from everywhere.

import * as THREE from 'three';
import { noiseTexture } from '../arm/armTextures';
import { seeded } from '../seeded';
import { coreStars, TABLES } from './galaxyBuffers';
import { BAR_ANGLE, barLane, DISC } from './galaxyMath';
import * as G from './galaxyShaders';

type Uniforms = Record<string, THREE.IUniform>;
const val = <T>(value: T): { value: T } => ({ value });
const { lerp } = THREE.MathUtils;

/** Overall exposure of the disc and arms. */
const EXPOSURE = 0.78;

export interface GalaxyLook {
  bulge: number;
  bar: number;
  ring: number;
  sgrA: number;
}

// ── the old center, as blobs of light ─────────────────────────────────────────
//
// Each is [distance along the bar, sizes along / up / across, light, color], first
// as part of the round bulge and then as part of the bar. Its total light is the
// same in both: a bar is made of stars that were already there.
interface Blob { round: readonly [number, number, number]; at: number; barred: readonly [number, number, number]; light: number; color: string }
const BULGE: readonly Blob[] = [
  { round: [0.085, 0.07, 0.085], at: 0, barred: [0.085, 0.07, 0.085], light: 0.00016, color: '#fff0d8' },
  { round: [0.28, 0.2, 0.28], at: 0, barred: [0.25, 0.16, 0.2], light: 0.001, color: '#ffe0b4' },
  { round: [0.52, 0.35, 0.52], at: 0, barred: [0.58, 0.27, 0.4], light: 0.0084, color: '#f8c88c' },
];
const BAR: readonly Blob[] = [
  [0.24, 0.2, 0.36, 0.0064, '#f3c48e'],
  [0.73, 0.18, 0.34, 0.0076, '#f3c48e'],
  [1.22, 0.13, 0.28, 0.0072, '#e8b684'],
  [1.76, 0.09, 0.21, 0.0062, '#d9a878'],
].flatMap(([x, up, across, light, color]) => [-1, 1].map((side): Blob => ({
  round: [0.84, 0.36, 0.84], at: side * (x as number), barred: [0.32, up as number, across as number], light: light as number, color: color as string,
})));
const BLOBS = [...BULGE, ...BAR];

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

export interface Galaxy {
  group: THREE.Group;
  update(frame: { dt: number; look: GalaxyLook; bufferHeight: number }): void;
  dispose(): void;
}

export function createGalaxy(): Galaxy {
  const group = new THREE.Group();
  const disposables = new Set<{ dispose(): void }>();
  const halfHeight = val(1), noise = val(noiseTexture());
  const bar = val(1), ring = val(1), bulge = val(1), tips = val(1), beads = val(1), sgrA = val(1);

  function add(name: string, order: number, object: THREE.Mesh | THREE.Points): void {
    object.name = name;
    object.renderOrder = order;
    object.frustumCulled = false;
    group.add(object);
  }
  function points(name: string, order: number, g: THREE.BufferGeometry, gain: THREE.IUniform, fragment = G.FS_STAR, vertex = G.VS_POINT, own: Uniforms = {}): void {
    const m = material(vertex, fragment, { uHalfH: halfHeight, uGain: gain, uMinPx: val(2), ...own }, 'light');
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
    points(above ? 'old-stars-above' : 'old-stars-below', above ? 5.1 : 2.1, coreStars(3000, above, share), bulge, G.FS_STAR, G.VS_CORE_POINT, { ...blobs, uFrame: frame });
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
  const at = new THREE.BufferAttribute(new Float32Array((ORBITS + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage);
  near.setAttribute('position', at);
  near.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array([5, 4.4, 3.4, ...orbits.flatMap(() => [2.2, 3.6, 7])]), 3));
  near.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array([0.04, ...orbits.map(() => 0.08)]), 1));
  points('sagittarius-a-star', 7, near, sgrA);
  let clock = 0;

  let drawn: GalaxyLook | null = null;
  function apply(look: GalaxyLook): void {
    if (drawn && (Object.keys(look) as Array<keyof GalaxyLook>).every((k) => drawn![k] === look[k])) return;
    drawn = { ...look };
    bar.value = look.bar;
    ring.value = look.ring * 0.15;
    beads.value = look.ring;
    tips.value = look.bar ** 2;
    bulge.value = 0.28 * look.bulge;
    sgrA.value = look.sgrA;
    BLOBS.forEach((b, i) => {
      const size = blobs.uSize.value[i].set(
        lerp(b.round[0], b.barred[0], look.bar), lerp(b.round[1], b.barred[1], look.bar), lerp(b.round[2], b.barred[2], look.bar));
      blobs.uAt.value[i].set(b.at * look.bar, 0, 0);
      // The innermost light steps back a little, so the circling stars stand out.
      const bright = (b.light * look.bulge * (i < 2 ? 1 - 0.35 * look.sgrA : 1)) / (size.x * size.y * size.z);
      blobs.uCol.value[i].set(tint[i].r * bright, tint[i].g * bright, tint[i].b * bright);
    });
  }

  return {
    group,
    update({ dt, look, bufferHeight }) {
      halfHeight.value = bufferHeight / 2;
      apply(look);
      if (look.sgrA <= 0) return;
      clock += dt;
      orbits.forEach((o, i) => {
        // Where a star is on its ellipse: Kepler's equation, a few steps of it.
        const mean = ((clock / o.seconds + o.phase) % 1) * Math.PI * 2;
        let e = mean + o.out * Math.sin(mean);
        for (let k = 0; k < 3; k++) e -= (e - o.out * Math.sin(e) - mean) / (1 - o.out * Math.cos(e));
        const x = Math.cos(e) - o.out, z = Math.sin(e);
        at.setXYZ(i + 1, o.long.x * x + o.wide.x * z, o.long.y * x + o.wide.y * z, o.long.z * x + o.wide.z * z);
      });
      at.needsUpdate = true;
    },
    dispose() {
      for (const o of disposables) o.dispose();
    },
  };
}
