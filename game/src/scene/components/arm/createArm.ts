// arm/createArm.ts — assembles the T4 arm and animates it.
//
// Plain three.js behind one object: about thirty layers share a handful of
// uniforms (the ripples, the crests, how far stars have crossed), so one update
// moves everything and React is only told about the group.
//
// Draw order is explicit (renderOrder) with depth testing off: the camera always
// stays above the disc, so "stars under the dust, dust, stars over the dust" is
// correct from everywhere it goes. That sandwich is what gives the arm depth.
//
// People leave this open for hours, so no shader ever sees a clock that keeps
// growing: every phase is kept here and wrapped to 0..1.

import * as THREE from 'three';
import { armLook, BULGE_STATES, type ArmLook } from './armLook';
import { ARM_HOME, armPoint, globularAt, SGR_B2 } from './armMath';
import { ArmMotes } from './armMotes';
import { ArmAnswers, whatIsTouched, type Touch, type Touched } from './armTouches';
import { ArmWaves, CREST_SLOTS, RIPPLE_SLOTS } from './armWaves';
import { noiseTexture, puffTexture } from './armTextures';
import type { Rgb } from '../../feedback/mote';
import type { PullEvent } from '../../feedback/pullEvents';
import { TapGlows } from '../../feedback/tapGlows';
import { prefersReducedMotion } from '../../stage/reducedMotion';
import { nestingFor } from '../../transitions/nestings';
import { BODY_NAME, NESTED_NAME, type NestedData } from '../../stage/nested';
import { CLOUD_SIZES, cocoonEmbers, TABLES as T } from './armBuffers';
import * as G from './armShaders';
import * as Tap from './armTapShaders';

type Uniforms = Record<string, THREE.IUniform>;
type Kind = 'light' | 'dust' | 'mote';
type Vec3 = readonly [number, number, number];

const val = <T>(value: T): { value: T } => ({ value });
const near = (from: number, to: number) => val(new THREE.Vector2(from, to));
const smooth = (x: number) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const wrap = (x: number) => x - Math.floor(x);

// Dust multiplies what is behind it down; it never paints over it. That gives
// real occlusion in an otherwise additive scene, in any order, and dust over
// black stays black. A mote adds its light and hides part of what is behind it.
// Alpha is left alone in every case so the canvas stays opaque.
function material(vertexShader: string, fragmentShader: string, uniforms: Uniforms, kind: Kind, defines: Record<string, string> = {}): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms,
    defines,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: kind === 'dust' ? THREE.ZeroFactor : THREE.OneFactor,
    blendDst: kind === 'dust' ? THREE.OneMinusSrcColorFactor : kind === 'mote' ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor,
    blendSrcAlpha: THREE.ZeroFactor,
    blendDstAlpha: THREE.OneFactor,
  });
}

/** Quads with these corners, one for each entry of what each() gives them. */
function quads(corners: number[]): THREE.InstancedBufferGeometry {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}
function each(g: THREE.InstancedBufferGeometry, name: string, array: Float32Array, size: number): THREE.InstancedBufferAttribute {
  const attribute = new THREE.InstancedBufferAttribute(array, size).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute(name, attribute);
  return attribute;
}

// ── where the named structures sit ──
// Drawn about nine times too large and nine times too far out, so its size and
// its distance from the center stay in true proportion to each other.

// Seconds for each to arrive once bought.
const ARRIVE = { sgrB2: 6, globular: 7, nucleus: 7.5 };
// The nucleus is seen first, then its light crossing Sgr B2.
const ECHO_DELAY = 5;
const ECHO_SECONDS = 4;

// ── how long changes take ──
const EASE_SECONDS = 1.2;
const BULGE_EASE_SECONDS = 2.5;
// The upgrade sheet covers most of a phone, the near part of the arm with it. What the
// stackables add waits until it has been closed for this long. The bulge and the named
// structures stand clear above it there and do not wait.
const RELEASE_DELAY = 0.25;

// ── motion, in seconds per cycle ──
const CROSS_SECONDS = 120; // a star passing through the arm
const DISC_SECONDS = 1500;
const SPIN_SECONDS = 1200;
const BREATH_SECONDS = 840;
const INFLOW_SECONDS = 16;

// How far behind a crest each part of the arm answers, in units (20 per second).
const PINK_LAG = 10;
const BLUE_LAG = 18;

// ── high-velocity clouds: one per level ──
// Each hangs over the dark side of the arm and lets gas down, onto the arm at
// distance s along it, on its own clock. The periods share no factors, so five
// clouds never fall into a rhythm.
const CLOUDS: ReadonlyArray<{ at: Vec3; s: number; every: number }> = [
  // All in frame at every window shape, the first above a phone's open sheet.
  { at: [22, 6.5, 31], s: 50, every: 19 },
  { at: [26, 6, 13], s: 85, every: 23 },
  { at: [12, 6.5, 46], s: 30, every: 29 },
  { at: [13.5, 6, 10], s: 100, every: 31 },
  { at: [0.5, 9.5, 51], s: 15, every: 37 },
];
const LANDINGS = CLOUDS.map((c) => armPoint(c.s, 0.2));
const CLOUD_ARRIVE = 5;
const FIRST_FALL = CLOUD_ARRIVE + 3;
const FALL_SECONDS = 4, TAPPED_FALL_SECONDS = 2.2;

// ── what a tap adds to what it touches ──
/** Color and light of the glow under the finger, as a share of a tap's own on the dark
 *  disc. Whatever lights up by itself needs less of it, or none. */
const GLOW: Record<Touched, Rgb> = {
  disc: [0.6, 0.6, 0.6], arm: [0.45, 0.55, 0.8], dust: [0.5, 0.2, 0.1], region: [0.2, 0.01, 0.06], center: [0.9, 0.6, 0.28],
  nucleus: [0, 0, 0], sgrB2: [0.4, 0.1, 0.08], globular: [0, 0, 0], cloud: [0.1, 0.16, 0.26], dwarf: [0.5, 0.34, 0.16],
};
/** How strongly the arm ripples where it is touched. Where the arm is not touched, it
 *  ripples as the motes reach it, after this many seconds. */
const RIPPLE: Partial<Record<Touched, number>> = { arm: 1, dust: 0.7, region: 0.3 };
const MOTES_LAND_AFTER = 0.9;

const STACKED = ['dust', 'hii', 'motion', 'wave'] as const;
const NAMED = ['sgrB2', 'globular', 'nucleus'] as const;

export interface ArmFrame {
  dt: number;
  /** The clock every scene shares, for what T5 shows too. */
  sceneClock: number;
  levels: Record<string, number>;
  /** The upgrade sheet is open over the scene. */
  covered: boolean;
  /** Drawing-buffer height and device pixels per CSS pixel, for sprite sizes. */
  bufferHeight: number;
  pixelRatio: number;
}

export interface Arm {
  group: THREE.Group;
  update(frame: ArmFrame): void;
  /** A tap answered by what it touches. `hit`: where the finger points at the disc.
   *  `s`: the stretch of arm nearest to it. */
  touch(tap: PullEvent, eye: THREE.PerspectiveCamera, width: number, height: number, hit: THREE.Vector3, s: number): void;
  /** A tap answered by the arm alone, whatever it touches. */
  tap(from: THREE.Vector3, s: number): void;
  dispose(): void;
}

export function createArm(): Arm {
  const group = new THREE.Group();
  const disposables = new Set<{ dispose(): void }>();
  const waves = new ArmWaves(), answers = new ArmAnswers(), motes = new ArmMotes();

  // ── uniforms shared by many layers ──
  const halfHeight = val(1), density = val(1);
  const tight = val(1), answer = val(1);
  const ripple = val(Array.from({ length: RIPPLE_SLOTS }, () => new THREE.Vector4(0, 0, 1, 0)));
  const crest = val(Array.from({ length: CREST_SLOTS }, () => new THREE.Vector2()));
  const pinch = val(answers.pinches), region = val(answers.regions), swell = val(answers.swells);
  const cross = val(0), disc = val(0), spin = val(0), breath = val(0), inflowPhase = val(0);
  const puff = val(puffTexture()), noise = val(noiseTexture());

  const onArm = (lag = 0, behind = 14): Uniforms => ({
    uHalfH: halfHeight, uDensity: density, uTight: tight, uAnswer: answer, uRipple: ripple, uCrest: crest, uLag: val(lag), uBehind: val(behind), uCross: cross, uBreath: breath, uPinch: pinch,
  });
  const inWorld = (): Uniforms => ({ uHalfH: halfHeight, uDensity: density, uReveal: val(2), uNear: near(3, 9) });

  function add(object: THREE.Mesh | THREE.Points, order: number): void {
    object.frustumCulled = false; // positions are bent in the shader
    object.renderOrder = order;
    group.add(object);
  }
  /** Points, or quads when the geometry is instanced. */
  function sprites(
    order: number, geometry: THREE.BufferGeometry, vertex: string, fragment: string, uniforms: Uniforms,
    kind: Kind = 'light', defines: Record<string, string> = {},
  ): void {
    const quads = geometry instanceof THREE.InstancedBufferGeometry;
    const m = material(vertex, fragment, uniforms, kind, quads ? { ...defines, QUAD: '' } : defines);
    disposables.add(geometry).add(m);
    add(quads ? new THREE.Mesh(geometry, m) : new THREE.Points(geometry, m), order);
  }

  // ── the old disc between the arms ──
  const discPlane = new THREE.PlaneGeometry(180, 180).rotateX(-Math.PI / 2);
  const discGlow = material(G.VS_DISC, G.FS_DISC, { uNoise: noise, uGain: val(0.45) }, 'light');
  disposables.add(discPlane).add(discGlow);
  add(new THREE.Mesh(discPlane, discGlow), 1);
  sprites(1.1, T.discStars(), G.VS_DISC_STARS, G.FS_STAR, { ...inWorld(), uDisc: disc, uSwell: swell, uGain: val(0.5), uMinPx: val(2), uMaxPx: val(8), uNear: near(8, 30) });

  // The light a tap raises in it, and the light the nucleus sends out through it.
  const swells = quads([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1]), swellNow = each(swells, 'aSwell', new Float32Array(G.SWELL_SLOTS * 4), 4);
  const swellLight = material(Tap.VS_SWELL, Tap.FS_SWELL, { uNoise: noise }, 'light');
  const rings = material(Tap.VS_RINGS, Tap.FS_RINGS, { uNoise: noise, uRing: val(answers.rings) }, 'light');
  disposables.add(swells).add(swellLight).add(rings);
  add(new THREE.Mesh(swells, swellLight), 1.05);
  add(new THREE.Mesh(discPlane, rings), 1.05);

  // ── the bulge ──
  const bulge = { uSpin: spin, uRad: val(1), uFlat: val(1), uYoung: val(0), uTangle: val(0), uBody: val(new THREE.Vector3()) };
  const bulgeStars = val(0), bulgeLight = val(0.26), bulgeGlow = val(0), inflow = val(0), feeding = val(0);
  sprites(2, T.bulgeGlow(), G.VS_BULGE, G.FS_CALM_GLOW, { ...inWorld(), ...bulge, uGain: bulgeGlow, uMinPx: val(2), uMaxPx: val(900) }, 'light', { GLOW: '' });
  sprites(2.1, T.bulgeStars(), G.VS_BULGE, G.FS_STAR, { ...inWorld(), ...bulge, uGain: bulgeLight, uReveal: bulgeStars, uMinPx: val(2), uMaxPx: val(16) });
  const stream = (from: number, to: number, gain: THREE.IUniform): Uniforms =>
    ({ ...inWorld(), uFall: inflowPhase, uSpan: near(from, to), uGain: gain, uPuff: puff, uMinPx: val(2), uMaxPx: val(60) });
  const streamGas = T.inflowGas();
  sprites(2.5, streamGas, G.VS_INFLOW, G.FS_PUFF, stream(17, 2, inflow));
  sprites(2.5, streamGas, G.VS_INFLOW, G.FS_PUFF, stream(6, 0.8, feeding));

  // ── the arm: light, stars, dust, stars ──
  const grid = T.sheetGrid();
  disposables.add(grid);
  function sheet(order: number, fragment: string, own: Uniforms, kind: Kind = 'light'): void {
    const m = material(G.VS_SHEET, fragment, { uNoise: noise, ...own }, kind);
    disposables.add(m);
    add(new THREE.Mesh(grid, m), order);
  }
  const youngLow = val(0), youngHigh = val(0), dust = val(0);
  sheet(3, G.FS_LIGHT, { ...onArm(BLUE_LAG, 28), uY: val(-0.1), uGain: val(0.24), uShift: val(0), uFar: val(0.5), uYoung: youngLow, uNear: near(14, 44) });
  sheet(3.1, G.FS_LIGHT, { ...onArm(BLUE_LAG, 28), uY: val(0.03), uGain: val(0.15), uShift: val(0.37), uFar: val(0.5), uYoung: youngHigh, uNear: near(14, 44) });

  const gasGain = val(0);
  sprites(3.2, T.gasPuffs(), G.VS_ARM, G.FS_PUFF, { ...onArm(BLUE_LAG, 28), uPuff: puff, uGain: gasGain, uReveal: val(2), uMinPx: val(3), uMaxPx: val(150), uNear: near(9, 26), uFar: val(0.3), uWaveGain: val(0.9), uSqueeze: val(0.2) });

  const starReveal = val(0), clusterReveal = val(0);
  const starLight = (own: Uniforms = {}): Uniforms => ({
    ...onArm(BLUE_LAG, 28), uGain: val(1.25), uReveal: starReveal, uMinPx: val(2), uMaxPx: val(16), uNear: near(3, 9),
    uFar: val(0.45), uWaveGain: val(1.8), uSqueeze: val(0.22), ...own,
  });
  const CROSSING = { CROSSING: '' };
  sprites(4, T.starsBelow(), G.VS_ARM, G.FS_STAR, starLight(), 'light', CROSSING);
  sprites(4, T.oldStars(), G.VS_ARM, G.FS_STAR, starLight({ uGain: val(1), uReveal: val(2), uFar: val(0.5) }));
  // The dwarf we were, still here, with what was gathered around it (see
  // stage/nested.ts). Only the dwarf itself turned; the rest stood still.
  const nesting = nestingFor(3, 4);
  const nested = new THREE.Group();
  nested.name = NESTED_NAME;
  nested.position.set(...nesting.home);
  nested.scale.setScalar(nesting.scale);
  // They appear while the camera is still close, over the dwarf itself, whose own
  // stars are far smaller. Allowed to grow, they would make it flare.
  const NEVER_LARGER_THAN_AT_REST = { NEAREST: '52.0' };
  const remnants = ([
    [null, T.dwarfKnot()],
    ['Orphan Stream', T.orphanStream()],
    ['Sagittarius Stream', T.sagittariusStream()],
    ['Sculptor Dwarf', T.sculptorDwarf()],
    ['Draco Dwarf', T.dracoDwarf()],
  ] as const).map(([upgrade, geometry]) => {
    const gain = val(1);
    // Over the dust, which would otherwise swallow it as the arm fills.
    sprites(7.2, geometry, G.VS_FREE, G.FS_STAR, { ...inWorld(), uOffset: val(new THREE.Vector3()), uGain: gain, uMinPx: val(2), uMaxPx: val(16) }, 'light', NEVER_LARGER_THAN_AT_REST);
    const drawn = group.children[group.children.length - 1];
    if (!upgrade) drawn.userData = { follows: BODY_NAME } satisfies NestedData;
    nested.add(drawn);
    return { upgrade, gain };
  });
  let presence = 1;
  nested.userData = { presence: (k) => { presence = k; } } satisfies NestedData;
  group.add(nested);

  const hiiReveal = val(0), hiiGain = val(0);
  const hiiLight = (): Uniforms => ({
    ...onArm(PINK_LAG), uRegion: region, uPuff: puff, uGain: hiiGain, uReveal: hiiReveal, uMinPx: val(2.5), uMaxPx: val(120), uNear: near(12, 30),
    // Barely answers a tap: any more and its cores burn through pink to white.
    uFar: val(0.2), uWaveGain: val(0.35), uSqueeze: val(0.1),
  });
  sprites(5, T.hiiBehind(), G.VS_HII, G.FS_PUFF, hiiLight(), 'light', { BREATHE: '' });
  sprites(6.8, T.hiiInFront(), G.VS_HII, G.FS_PUFF, hiiLight(), 'light', { BREATHE: '' });
  sprites(6.9, T.hiiShells(), Tap.VS_SHELL, Tap.FS_SHELL, { ...onArm(), uRegion: region, uNoise: noise, uGain: val(0.5), uReveal: hiiReveal, uMinPx: val(2), uMaxPx: val(260), uNear: near(12, 30) });

  sheet(6, G.FS_DUST, { ...onArm(), uY: val(0), uGain: val(1), uShift: val(0), uFar: val(0.85), uDust: dust, uNear: near(8, 24) }, 'dust');
  sheet(6.1, G.FS_DUST, { ...onArm(), uY: val(0.07), uGain: val(0.45), uShift: val(0.05), uFar: val(0.85), uDust: dust, uNear: near(8, 24) }, 'dust');
  const dustReveal = val(0), dustGain = val(0);
  sprites(6.2, T.dustPuffs(), G.VS_ARM_DUST, G.FS_PUFF, { ...onArm(), uPuff: puff, uGain: dustGain, uReveal: dustReveal, uMinPx: val(2), uMaxPx: val(130), uNear: near(6, 16), uFar: val(0.85), uWaveGain: val(0.35), uSqueeze: val(0.15) }, 'dust', { DUST: '' });
  sprites(6.3, T.innerDust(), G.VS_FREE_DUST, G.FS_PUFF, { ...inWorld(), uOffset: val(new THREE.Vector3()), uPuff: puff, uGain: val(0.55), uMinPx: val(2), uMaxPx: val(36), uNear: near(6, 16) }, 'dust');

  sprites(7, T.starsAbove(), G.VS_ARM, G.FS_STAR, starLight(), 'light', CROSSING);
  sprites(7, T.clusterStars(), G.VS_ARM, G.FS_STAR, starLight({ uGain: val(1), uReveal: clusterReveal }), 'light', CROSSING);
  sprites(8, T.hiiStars(), G.VS_ARM, G.FS_STAR, { ...starLight({ uGain: val(1), uReveal: hiiReveal }), ...onArm(PINK_LAG) });

  const motionReveal = val(0), motionLength = val(1);
  sprites(8, T.motionStars(), G.VS_STREAK, G.FS_STREAK, { ...onArm(), uGain: val(0.5), uReveal: motionReveal, uLen: motionLength, uMinPx: val(8), uMaxPx: val(80), uNear: near(3, 9) });

  // ── named structures ──
  const cocoonGain = val(0), emberGain = val(0), echo = val(0), stir = val(new THREE.Vector2());
  const atB2 = val(new THREE.Vector3(...SGR_B2));
  sprites(6.5, T.cocoonDust(), G.VS_FREE_DUST, G.FS_PUFF, { ...inWorld(), uOffset: atB2, uPuff: puff, uGain: cocoonGain, uMinPx: val(2), uMaxPx: val(80) }, 'dust');
  sprites(6.6, cocoonEmbers(46, [-SGR_B2[0], -SGR_B2[1], -SGR_B2[2]]), G.VS_EMBERS, G.FS_GLOW, { ...inWorld(), uOffset: atB2, uGain: emberGain, uEcho: echo, uStir: stir, uMinPx: val(2), uMaxPx: val(40) });

  const globularReveal = val(0), globularPlace = val(new THREE.Vector3()), spark = val(new THREE.Vector3());
  sprites(8, T.globularStars(), G.VS_GLOBULAR, G.FS_STAR, { ...inWorld(), uOffset: globularPlace, uSpark: spark, uGain: val(0.75), uReveal: globularReveal, uMinPx: val(2), uMaxPx: val(9) });

  const nucleus = val(0);
  sprites(7.5, T.nucleusLight(), G.VS_FREE, G.FS_GLOW, { ...inWorld(), uOffset: val(new THREE.Vector3()), uGain: nucleus, uMinPx: val(2), uMaxPx: val(700) });

  // ── high-velocity clouds ──
  const cloudAt = val(CLOUDS.map((c) => new THREE.Vector4(...c.at, 0)));
  // The tail points back up the way the gas came: away from where it lands.
  const TAILS = CLOUDS.map(({ at }, i) => new THREE.Vector3(...at).sub(new THREE.Vector3(...LANDINGS[i])).setLength(4.8 * CLOUD_SIZES[i]));
  const cloudTail = val(TAILS.map((t) => t.clone()));
  sprites(8, T.cloudGas(), G.VS_CLOUDS, G.FS_PUFF, { ...inWorld(), uCloud: cloudAt, uTail: cloudTail, uPuff: puff, uGain: val(0.065), uMinPx: val(2), uMaxPx: val(110) });
  const fallFrom = val(CLOUDS.map((c) => new THREE.Vector4(...c.at, 0)));
  const fallTo = val(LANDINGS.map((p) => new THREE.Vector4(...p, 0)));
  sprites(8, T.fallingGas(), G.VS_FALL, G.FS_GLOW, { ...inWorld(), uFrom: fallFrom, uTo: fallTo, uGain: val(1), uMinPx: val(2), uMaxPx: val(36) });

  // ── taps ──
  const glows = new TapGlows(G.TAP_SLOTS, G.TAP_GLOW);
  const tapFrom = val(Array.from({ length: G.TAP_SLOTS }, () => new THREE.Vector4()));
  const tapTo = val(Array.from({ length: G.TAP_SLOTS }, () => new THREE.Vector4(0, 0, 0, 9)));
  /** The glow's color, and in w whether these motes go with it. */
  const tapTint = val(Array.from({ length: G.TAP_SLOTS }, () => new THREE.Vector4(1, 1, 1, 1)));
  const tapLight = (): Uniforms => ({ ...inWorld(), uTapFrom: tapFrom, uTapTo: tapTo, uTapTint: tapTint, uGain: val(1), uMinPx: val(2), uMaxPx: val(300) });
  // As near as a tap can be at rest. While T3 is being left the camera is closer, and a
  // mote allowed to grow would be a white ball.
  const TAP_NEAREST = { NEAREST: '40.0' };
  sprites(9, T.tapGlows(), G.VS_TAP_GLOW, G.FS_TAP_GLOW, tapLight(), 'light', TAP_NEAREST);
  sprites(9, T.tapMotes(), G.VS_TAP_MOTES, G.FS_GLOW, tapLight(), 'light', TAP_NEAREST);

  const moteTrail = val(0), moteShare = val(1);
  const moteQuads = quads([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0]);
  const moteData = [
    each(moteQuads, 'aFrom', motes.from, 3), each(moteQuads, 'aBurst', motes.burst, 3), each(moteQuads, 'aPath', motes.path, 4),
    each(moteQuads, 'aLook', motes.look, 4), each(moteQuads, 'aTime', motes.time, 4),
  ];
  const moteAge = each(moteQuads, 'aAge', motes.age, 1);
  const moteLight = material(Tap.VS_MOTES, Tap.FS_MOTES, { ...onArm(), uTrail: moteTrail, uShare: moteShare }, 'mote');
  disposables.add(moteQuads).add(moteLight);
  add(new THREE.Mesh(moteQuads, moteLight), 9.1);
  /** Seconds until motes reach the arm, and where. */
  const landings: Array<{ wait: number; s: number }> = [];

  // ── state that eases from frame to frame ──
  const now: ArmLook = { ...armLook({}), bulge: { ...BULGE_STATES[0] } };
  let settled = false; // the first frame is set, not eased: a restored arm is simply there
  let sinceUncovered = Infinity;
  let sinceNucleus = 0;
  let shared = 0; // the clock every scene shares, for where the globular cluster is
  let clock = 0; // slow wavering only, kept on the CPU
  let flicker = 0; // phase of what flickers or twinkles when tapped
  const cloudAge = CLOUDS.map(() => -1); // -1: not owned
  const untilFall = CLOUDS.map(() => 0);
  const falling = CLOUDS.map(() => -1); // seconds into a fall, or -1
  const fallTakes = CLOUDS.map(() => FALL_SECONDS);

  function ease(target: ArmLook, covered: boolean, dt: number): void {
    sinceUncovered = covered ? 0 : sinceUncovered + dt;
    if (!settled || sinceUncovered >= RELEASE_DELAY) {
      const k = settled ? 1 - Math.exp(-dt / EASE_SECONDS) : 1;
      for (const key of STACKED) now[key] += (target[key] - now[key]) * k;
      now.clouds = target.clouds;
    }
    const kb = settled ? 1 - Math.exp(-dt / BULGE_EASE_SECONDS) : 1;
    for (const key of Object.keys(now.bulge) as Array<keyof typeof now.bulge>) {
      now.bulge[key] += (target.bulge[key] - now.bulge[key]) * kb;
    }
    for (const key of NAMED) {
      now[key] = !target[key] ? 0 : settled ? Math.min(1, now[key] + dt / ARRIVE[key]) : 1;
    }
    sinceNucleus = !target.nucleus ? 0 : settled ? sinceNucleus + dt : ECHO_DELAY + ECHO_SECONDS;
  }

  /** Lets gas down out of cloud i, unless some is still on its way. */
  function fall(i: number, seconds: number): void {
    if (falling[i] >= 0) return;
    const at = cloudAt.value[i];
    falling[i] = 0;
    fallTakes[i] = seconds;
    fallFrom.value[i].set(at.x, at.y, at.z, 0);
  }

  function moveClouds(count: number, dt: number): void {
    CLOUDS.forEach((c, i) => {
      const at = cloudAt.value[i], from = fallFrom.value[i];
      if (i >= count) {
        cloudAge[i] = falling[i] = -1;
        at.w = from.w = 0;
        return;
      }
      if (cloudAge[i] < 0) {
        cloudAge[i] = settled ? 0 : CLOUD_ARRIVE;
        untilFall[i] = settled ? FIRST_FALL : c.every * wrap(0.35 + i * 0.41);
      }
      cloudAge[i] += dt;
      // A slow drift, a different one for each.
      const drift = Math.sin((clock / (40 + i * 5)) * Math.PI * 2 + i) * 0.6;
      const { value: tapped } = answers.clouds[i];
      // It lights up when tapped, and in the light the nucleus sends out: gas like this does
      // glow where the light of an active center has reached it.
      const lit = Math.max(tapped, answers.shoneOn(Math.hypot(at.x, at.z)));
      at.set(c.at[0] + drift, c.at[1] + drift * 0.3, c.at[2] - drift * 0.5, smooth(cloudAge[i] / CLOUD_ARRIVE) * (1 + 2 * lit));
      cloudTail.value[i].copy(TAILS[i]).multiplyScalar(1 + 0.35 * tapped);

      untilFall[i] -= dt;
      if (untilFall[i] <= 0) {
        untilFall[i] += c.every;
        fall(i, FALL_SECONDS);
      }
      if (falling[i] >= 0) {
        const before = falling[i];
        falling[i] += dt;
        from.w = Math.min(1, falling[i] / fallTakes[i]);
        const touchdown = fallTakes[i] * 0.8;
        if (before < touchdown && falling[i] >= touchdown) waves.land(c.s);
        if (falling[i] >= fallTakes[i]) {
          falling[i] = -1;
          from.w = 0;
        }
      }
    });
  }

  const stands = new THREE.Vector3();
  /** Where something touched is, or else where the finger points at the disc. */
  function standsAt(touch: Touch, hit: THREE.Vector3): THREE.Vector3 {
    switch (touch.what) {
      case 'nucleus': return stands.set(0, 0, 0);
      case 'sgrB2': return stands.copy(atB2.value);
      case 'globular': return stands.copy(globularPlace.value);
      case 'dwarf': return stands.set(...ARM_HOME);
      case 'cloud': {
        const { x, y, z } = cloudAt.value[touch.cloud];
        return stands.set(x, y, z);
      }
      default: return hit;
    }
  }

  return {
    group,

    update({ dt, sceneClock, levels, covered, bufferHeight, pixelRatio }) {
      const target = armLook(levels);
      ease(target, covered, dt);
      halfHeight.value = bufferHeight / 2;
      density.value = pixelRatio;
      clock += dt;
      shared = sceneClock;
      cross.value = wrap(cross.value + dt / CROSS_SECONDS);
      disc.value = wrap(disc.value + dt / DISC_SECONDS);
      breath.value = wrap(breath.value + dt / BREATH_SECONDS);
      inflowPhase.value = wrap(inflowPhase.value + dt / INFLOW_SECONDS);

      const { dust: d, hii: h, motion: m, wave: w, bulge: b } = now;
      const calm = prefersReducedMotion() ? 0.3 : 1;
      answers.step(dt, calm);
      const swelling = answers.center.value;
      spin.value = wrap(spin.value + (dt * (b.pace + 22 * calm * swelling)) / SPIN_SECONDS);

      dust.value = d;
      dustReveal.value = 0.34 + 0.72 * d;
      dustGain.value = 0.55 + 0.5 * d;
      hiiReveal.value = 0.23 + 0.8 * h;
      hiiGain.value = 0.26 + 0.08 * h;
      clusterReveal.value = 0.3 + 0.5 * h + 0.26 * w;
      gasGain.value = 0.1 + 0.04 * h;
      youngLow.value = 0.5 * h;
      youngHigh.value = 0.3 + 0.6 * h;
      starReveal.value = 0.55 + 0.255 * (d + h);
      motionReveal.value = m > 0.001 ? 0.3 + 0.76 * m : 0;
      motionLength.value = (2.0 + 1.4 * m) * (1 + 0.3 * smooth(now.sgrB2));

      bulgeStars.value = b.stars;
      bulge.uRad.value = b.radius * (1 + 0.05 * swelling);
      bulgeLight.value = 0.26 * (1 + 0.9 * swelling);
      bulge.uFlat.value = b.flat;
      bulge.uYoung.value = b.young;
      bulge.uTangle.value = b.tangle;
      bulge.uBody.value.set(b.r, b.g, b.b);
      bulgeGlow.value = b.glow * (1 + 0.6 * swelling);
      inflow.value = 0.075 * b.inflow;

      // Sgr B2 arrives darkness first, then the fires inside it.
      cocoonGain.value = 0.5 * smooth(now.sgrB2 / 0.58);
      emberGain.value = smooth((now.sgrB2 - 0.42) / 0.58);
      echo.value = now.sgrB2 > 0 ? Math.min(1, Math.max(0, (sinceNucleus - ECHO_DELAY) / ECHO_SECONDS)) : 0;
      flicker = wrap(flicker + dt / 6);
      stir.value.set(Math.max(answers.sgrB2.value, answers.shoneOn(Math.hypot(SGR_B2[0], SGR_B2[2]))), flicker);
      globularReveal.value = now.globular * 1.07;
      spark.value.set(answers.globular.value, answers.globular.age, flicker);
      globularPlace.value.set(...globularAt(sceneClock));

      // Gas first, then the point of light, then a slow uneven waver.
      feeding.value = 0.012 * smooth((now.nucleus * ARRIVE.nucleus) / 2);
      const waver = 0.05 * Math.sin((clock / 7) * 6.283) + 0.04 * Math.sin((clock / 11) * 6.283 + 1) + 0.03 * Math.sin((clock / 17) * 6.283 + 2);
      nucleus.value = smooth((now.nucleus - 0.2) / 0.8) * (1 + waver + 0.7 * answers.nucleus.value);

      for (const r of remnants) r.gain.value = !r.upgrade || (levels[r.upgrade] ?? 0) >= 1 ? presence * (1 + (r.upgrade ? 0 : 1.1) * answers.dwarf.value) : 0;

      moveClouds(now.clouds, dt);
      waves.update(dt, { wave: w > 0.001 ? w : 0, waveGap: target.waveGap, motion: m });
      ripple.value.forEach((v, i) => v.fromArray(waves.ripple, i * 4));
      crest.value.forEach((v, i) => v.fromArray(waves.crest, i * 2));
      tight.value = 1 - waves.tight;
      // A full arm is bright enough that the same wave would bleach it.
      answer.value = 1 - 0.6 * h;
      for (const l of landings) l.wait -= dt;
      while (landings.length && landings[0].wait <= 0) waves.tap(landings.shift()!.s, 0.8);
      answers.swells.forEach((v, i) => v.toArray(swellNow.array, i * 4));
      swellNow.needsUpdate = true;
      motes.step(dt);
      moteTrail.value = (0.13 + 0.09 * m) * (1 + 0.25 * smooth(now.sgrB2));
      moteShare.value = motes.share;
      if (motes.alive > 0) moteAge.needsUpdate = true;
      if (motes.sent) for (const a of moteData) a.needsUpdate = true;
      motes.sent = false;
      glows.update(dt);
      tapTo.value.forEach((v, i) => { v.w = glows.at[i].w; });
      settled = true;
    },

    touch(tap, eye, width, height, hit, s) {
      const touch = whatIsTouched(eye, width, height, tap.screenX, tap.screenY, tap.touch, hit, {
        look: now, regions: hiiReveal.value - 0.03, clouds: cloudAt.value, tails: TAILS, dwarf: presence >= 1, sceneClock: shared,
      });
      const from = standsAt(touch, hit);
      answers.answer(touch, hit);
      let into = s;
      if (touch.what === 'cloud') {
        fall(touch.cloud, TAPPED_FALL_SECONDS);
        into = CLOUDS[touch.cloud].s;
      } else if (RIPPLE[touch.what]) waves.tap('s' in touch ? touch.s : s, RIPPLE[touch.what]);
      else if (touch.what !== 'center' && touch.what !== 'nucleus' && touch.what !== 'sgrB2') landings.push({ wait: MOTES_LAND_AFTER, s });
      motes.tap(touch, from, into, { motion: now.motion, born: smooth(now.sgrB2), reach: prefersReducedMotion() ? 0.35 : 1 });
      const slot = glows.tap(from);
      tapFrom.value[slot].set(from.x, from.y, from.z, glows.strength[slot]);
      tapTint.value[slot].set(...GLOW[touch.what], 0);
      tapTo.value[slot].w = 0;
    },

    tap(from, s) {
      waves.tap(s);
      const slot = glows.tap(from);
      tapFrom.value[slot].set(from.x, from.y, from.z, glows.strength[slot]);
      tapTint.value[slot].set(1, 1, 1, 1);
      // Bound to the arm a little further in than where it was touched.
      tapTo.value[slot].set(...armPoint(s + 4), 0);
    },

    dispose() {
      for (const o of disposables) o.dispose();
    },
  };
}

/** Points on the arm's centerline, for finding the stretch nearest a tap. */
export const ARM_SAMPLES = Array.from({ length: 128 }, (_, i) => {
  const s = -10 + (120 * i) / 127;
  return { s, at: new THREE.Vector3(...armPoint(s)) };
});
