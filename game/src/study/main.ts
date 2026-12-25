// study/main.ts — trial pictures for T6, drawn with the game's own galaxy, bloom and tone curve.
// Driven from outside through window.__study (scratch scripts), nothing here is part of the game.
//
// One unit is one unit of T5 (1.63 kpc) as our galaxy is drawn. All large galaxies are drawn
// `larger` times larger than life, so between them one unit stands for `larger` x 1.63 kpc.

import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LayerPass } from '../scene/stage/LayerPass';
import { createGalaxy } from '../scene/components/galaxy/createGalaxy';
import { createParts } from '../scene/components/galaxy/parts';
import { T5Shown } from '../scene/components/galaxy/t5Look';
import { GALAXY_VIEW_TILT } from '../scene/sceneParams';
import { ARM_IN_GALAXY } from '../scene/components/arm/armMath';
import { UPGRADES } from '../engine/data';
import { createFar, createHaze, createRounds, createStreams, type Round, type Stream } from './around';
import { createDisc, type Drawn } from './disc';
import { LARGE, type Member } from './members';
import { placeOf, skyAxes } from './places';
import { SMALL } from './table';
import * as WAYS from './ways'; // ways

const KPC = 1.63, V = THREE.Vector3;
const q = new URLSearchParams(location.search), W = +(q.get('w') ?? innerWidth), H = +(q.get('h') ?? innerHeight), DPR = +(q.get('dpr') ?? 1);
/** Andromeda's distance in kpc, if not today's: a first close passage, about four billion years on. */
const close = +(q.get('close') ?? 0);
const larger = close ? 1 : +(q.get('larger') ?? 8), smaller = +(q.get('small') ?? 1.5), few = q.get('few') === '1';
const U = KPC * larger;

const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
gl.toneMapping = THREE.ACESFilmicToneMapping;
gl.setPixelRatio(DPR); gl.setSize(W, H); document.body.append(gl.domElement);
const composer = new EffectComposer(gl), layers = new LayerPass(), bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.45, 0.6, 0.45);
composer.addPass(layers); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.setPixelRatio(DPR); composer.setSize(W, H);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 6000);
scene.background = new THREE.Color(0);
layers.draws.push({ scene, camera, part: 'all', weight: 1 });

// ── where things are drawn ──
/** What belongs to a large galaxy stands just outside it at the least: it is drawn so much larger. */
const outside = (away: THREE.Vector3, least: number) => away.clone().setLength(Math.hypot(away.length() / U, least));
const m31At = close ? placeOf(121.17, -21.57, 776).setLength(close / U) : placeOf(121.17, -21.57, 776).divideScalar(U);
interface Thing { name: string; at: THREE.Vector3; scale: number; group: THREE.Group; drawn?: Drawn; axis: THREE.Vector3; gain(k: number): void }
const things: Thing[] = [];
let count = 0;

function hang(m: Member): void {
  const spec = few ? { ...m.spec, stars: { ...m.spec.stars, old: m.spec.stars.old / 3, young: m.spec.stars.young / 3 } } : m.spec;
  const drawn = createDisc(spec), scale = (m.reach / KPC / 7) * (m.spec.name.match(/ic-10|ngc/) ? smaller : 1), at = m.spec.name === 'andromeda' ? m31At.clone().multiplyScalar(U) : placeOf(m.l, m.b, m.d), group = new THREE.Group();
  group.position.copy(m.host ? outside(at, 11.5) : at.divideScalar(U)); group.quaternion.copy(m.lie); group.scale.setScalar(scale); group.add(drawn.group);
  scene.add(group); count += drawn.count;
  things.push({ name: spec.name, at: group.position, scale, group, drawn, axis: new V(0, 1, 0).applyQuaternion(m.lie), gain: drawn.gain });
  drawn.setHeight((H * DPR * scale) / 2);
}
for (const m of LARGE) if (!close || !m.host) hang(m);

// ── ours, exactly as T5 has it ──
const parts = createParts(), ours = createGalaxy(parts.light), shown = new T5Shown(), full = Object.fromEntries(UPGRADES.filter((u) => u.tier === 5).map((u) => [u.name, u.maxLevels]));
const us = new THREE.Group(), axis = new THREE.Group(), body = new THREE.Group();
axis.rotation.set(...GALAXY_VIEW_TILT); body.rotation.y = Math.PI - ARM_IN_GALAXY.angle - 0.2 + +(q.get('turn') ?? 0);
body.add(ours.group, ...parts.those('disc')); axis.add(body, ...parts.those('axis')); us.add(axis); scene.add(us);
const halo = parts.those('sky').filter((o) => o.name === 'stellar-halo'); if (halo.length) us.add(...halo);
things.push({ name: 'milky-way', at: us.position, scale: 1, group: us, axis: new V(0, 1, 0).applyEuler(axis.rotation), gain: () => {} });
const partShown = { rotation: 1, gas: 1, halo: 1, fountain: 1, bubbles: 1, corona: 1 } as Record<string, number>;
let clock = 40;
function turnUs(dt: number): void {
  clock += dt; body.rotation.y += dt * 0.04;
  shown.step(Object.fromEntries(Object.entries(full).map(([k, v]) => [k, v])), dt);
  const look = shown.look;
  for (const k of Object.keys(partShown)) if (!partShown[k]) (look as Record<string, { now: number; settled: number }>)[k] = { now: 0, settled: 0 };
  const disc = { bar: 1, ring: 1, sgrA: 1, nucleus: 0, globular: 1, sgrB2: 1 };
  parts.update({ dt, seconds: dt, sceneClock: clock, look, disc, still: false, outside: 1, turn: body.rotation.y, bufferHeight: H * DPR, pixelRatio: DPR });
  ours.update({ dt, sceneClock: clock, look: disc, bufferHeight: H * DPR });
}
shown.step(full, 0.01);
us.traverse((o) => { o.userData.was = o.renderOrder; });

// ── the small round ones ──
const m33At = placeOf(133.61, -31.33, 859).divideScalar(U);
const place = (l: number, b: number, d: number, group: string) => {
  const at = placeOf(l, b, d);
  if (group === 'ours') return outside(at, 9.5);
  if (group === 'andromeda') return m31At.clone().add(outside(at.sub(placeOf(121.17, -21.57, 776)), 13.5));
  if (group === 'triangulum') return m33At.clone().add(outside(at.sub(placeOf(133.61, -31.33, 859)), 7));
  return at.divideScalar(U);
};
const rand = (() => { let s = 5; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const rounds: Round[] = SMALL.map(([name, l, b, d, half, ratio, stars, kind, group]) => {
  const long = new V(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), dense = Math.log10(stars / half ** 2), large = stars > 2e8;
  return { at: place(l, b, d, group), long, size: Math.max(0.14, (half / KPC) * smaller), ratio, light: name === 'Messier 32' ? 1.5 : 0.02 + 0.07 * Math.max(0, dense - 5) ** 1.5, dense: name === 'Messier 32' ? 3 : 1.6, color: kind === 'young' ? '#c4d2ff' : kind === 'mixed' ? '#fff0e0' : large ? '#ffd8a4' : '#ffe0bc', stars: Math.round(large ? 900 : Math.min(420, 40 + 90 * Math.max(0, Math.log10(stars) - 4.5))) };
});
const small = createRounds(rounds); scene.add(small.group); count += small.count;

// ── streams ──
const sky31 = skyAxes({ ra: 10.6847, dec: 41.269 }), HALO = larger / 2.6;
/** Degrees east and north of Andromeda, and kpc behind it. Its halo is drawn 2.6 times larger than
 *  life, the galaxy itself `larger` times: else it would reach past us. */
const by31 = (east: number, north: number, behind: number) => m31At.clone().addScaledVector(sky31.east, (east * 13.5) / U * (larger / HALO)).addScaledVector(sky31.north, (north * 13.5) / U * (larger / HALO)).addScaledVector(sky31.away, behind / U * (larger / HALO));
const lmcAt = things.find((t) => t.name === 'large-cloud')?.at ?? new V(), smcAt = things.find((t) => t.name === 'small-cloud')?.at ?? new V();
const OLD = ['#ffd6a6', '#ffe6cc', '#f0b070'], BLUE = ['#a8bce8', '#c4d4ff', '#dfe8ff'];
/** The Magellanic Stream: gas torn from the Clouds, over the south pole and on toward Andromeda. */
const stream = ([[302.8, -44.3, 62], [318, -62, 66], [345, -76, 75], [40, -79, 88], [72, -66, 105], [84, -52, 125], [90, -40, 145], [95, -30, 165]] as const).map(([l, b, d]) => outside(placeOf(l, b, d), 11.5 + (d - 62) * 0.055));
const STREAMS: Record<string, Stream[]> = {
  andromeda: [
    { path: [by31(0.3, -0.6, 5), by31(0.9, -1.9, 28), by31(1.6, -3.6, 62), by31(2.4, -5.4, 105)], wide: [0.35, 1.1], stars: 5200, color: OLD, glow: 0.03, star: 0.5, seed: 3 },
    { path: [by31(-1.2, 1.0, -10), by31(-2.9, 2.8, 0), by31(-4.6, 4.6, 8), by31(-5.6, 7.0, 15)], wide: [0.3, 0.6], stars: 1800, color: OLD, glow: 0.011, star: 0.45, seed: 5 },
    { path: [by31(2.2, 1.6, 0), by31(4.0, 0.2, -15), by31(4.6, -2.0, -25), by31(3.4, -3.8, -20)], wide: [0.3, 0.6], stars: 1900, color: OLD, glow: 0.012, star: 0.45, seed: 7 },
    { path: [by31(-1.6, -1.9, 10), by31(-3.2, -3.4, 12), by31(-4.6, -4.4, 10)], wide: [0.4, 0.8], stars: 1500, color: OLD, glow: 0.011, star: 0.42, seed: 9 },
  ],
  magellanic: [
    { path: stream, wide: [0.3, 1.3], stars: 0, color: BLUE, glow: 0.02, star: 0, seed: 11 },
    { path: stream.map((p, i) => p.clone().addScaledVector(new V(0.4, -0.5, 0.7), 0.7 + 0.25 * i)), wide: [0.2, 0.8], stars: 0, color: BLUE, glow: 0.018, star: 0, seed: 12 },
    { path: [lmcAt.clone(), lmcAt.clone().lerp(smcAt, 0.35).addScalar(-0.35), lmcAt.clone().lerp(smcAt, 0.7).addScalar(-0.3), smcAt.clone()], wide: [0.5, 0.4], stars: 700, color: BLUE, glow: 0.035, star: 0.4, seed: 13 },
  ],
  /** The thin hydrogen between Andromeda and Triangulum: clouds, not a rope. */
  bridge: [{ path: [m31At.clone().lerp(m33At, 0.25), m31At.clone().lerp(m33At, 0.5).add(new V(0.8, -0.6, 0.4)), m31At.clone().lerp(m33At, 0.8)], wide: [1.6, 0.9], stars: 0, color: BLUE, glow: 0.03, star: 0, seed: 15 }],
};
if (close) {
  // What each tears out of the other: a bridge on the near side, a tail on the far side, in the plane of each disc.
  const tidal = (at: THREE.Vector3, axis: THREE.Vector3, other: THREE.Vector3, r: number, seed: number): Stream[] => {
    const x = other.clone().sub(at); x.addScaledVector(axis, -x.dot(axis)).normalize(); const z = axis.clone().cross(x), p = (a: number, k: number, up = 0) => at.clone().addScaledVector(x, Math.cos(a) * k * r).addScaledVector(z, Math.sin(a) * k * r).addScaledVector(axis, up * r);
    const arm = (from: number, much: number, lift: number) => [p(from, 0.8), p(from + 0.5, 1.02, 0.02 * lift), p(from + 0.95, 1.35, 0.1 * lift), p(from + 1.25, 1.85 * much, 0.25 * lift), p(from + 1.42, 2.6 * much, 0.45 * lift)];
    return [
      { path: arm(-1.25, 1, 1), wide: [r * 0.06, r * 0.11], stars: 9000, color: ['#a8c0ff', '#cfe0ff', '#ffe6cc'], glow: 0.016, star: 0.62, seed }, { path: arm(-1.25, 1, 1), wide: [r * 0.02, r * 0.05], stars: 2600, color: ['#9fc0ff', '#ffffff', '#ff7fa6'], glow: 0.012, star: 0.9, seed: seed + 1 },
      { path: arm(Math.PI - 1.25, 1.15, -1), wide: [r * 0.06, r * 0.13], stars: 9000, color: ['#a8c0ff', '#cfe0ff', '#ffe6cc'], glow: 0.014, star: 0.6, seed: seed + 2 }, { path: arm(Math.PI - 1.25, 1.15, -1), wide: [r * 0.02, r * 0.05], stars: 2200, color: ['#9fc0ff', '#ffffff', '#ff7fa6'], glow: 0.01, star: 0.85, seed: seed + 3 },
    ];
  };
  const a31 = things.find((t) => t.name === 'andromeda')!.axis, usAxis = new V(0, 1, 0).applyEuler(axis.rotation);
  STREAMS.tidal = [...tidal(m31At, a31, new V(), 12.5, 21), ...tidal(new V(), usAxis, m31At, 6.6, 31)];
  STREAMS.magellanic = []; STREAMS.bridge = []; STREAMS.andromeda = [];
}
const streams = Object.fromEntries(Object.entries(STREAMS).map(([k, all]) => { const s = createStreams(all); scene.add(s.group); count += s.count; return [k, s]; }));

// ── thin gas, and what is far behind ──
const hazes = [
  { name: 'haze-m31', at: m31At, ...createHaze(560 / U, 0.24, '#454c62', 3) },
  { name: 'haze-us', at: new V(), ...createHaze(300 / U, 0.3, '#454c62', 7) },
];
for (const h of hazes) { h.mesh.position.copy(h.at); scene.add(h.mesh); }
const far = createFar(5200, 2400); scene.add(far.points); count += far.count;

// ── the picture ──
export interface Look { eye: [number, number, number]; to: [number, number, number]; up?: [number, number, number]; fov: number; gains?: Record<string, number>; hide?: string[]; bloom?: [number, number, number]; exposure?: number; /** A tap: where, how far its light has come, how bright the touched place still is. */ tap?: { at: [number, number, number]; gone: number; glow: number; front: number } }
let look: Look = { eye: [0, 3.6, -19.7], to: [0, 0.6, 0], fov: 38 };
const FLIP: Record<string, [number, number]> = { 'bulge-and-bar-below': [2, 5], 'bulge-and-bar-above': [5, 2], 'old-stars-below': [2.1, 5.1], 'old-stars-above': [5.1, 2.1], 'arm-stars-below': [3, 6], 'arm-stars-above': [6, 3] };
const PART_FLIP: Record<number, number> = { 0.4: 6.8, 6.8: 0.4, 0.5: 6.9, 6.9: 0.5, 3.5: 6.6, 6.6: 3.5, 6.7: 0.55 };
function order(): void {
  const ranks: Array<[number, (rank: number) => void]> = [];
  for (const t of things) {
    const above = camera.position.clone().sub(t.at).dot(t.axis) > 0;
    t.drawn?.face(above);
    ranks.push([camera.position.distanceTo(t.at), (rank) => t.group.traverse((o) => {
      if ((o as THREE.Group).isGroup) o.renderOrder = rank;
      else if (t.drawn) o.renderOrder = o.userData.order as number;
      else { const was = o.userData.was as number, f = FLIP[o.name]; o.renderOrder = f ? f[above ? 0 : 1] : above ? was : PART_FLIP[was] ?? was; }
    })]);
  }
  ranks.sort((a, b) => b[0] - a[0]).forEach(([, set], i) => set(10 + i));
  small.group.renderOrder = 5; for (const s of Object.values(streams)) s.group.renderOrder = 6;
}
function apply(next: Look): void {
  look = next;
  camera.position.set(...look.eye); camera.up.set(...(look.up ?? [0, 1, 0])); camera.fov = look.fov; camera.lookAt(...look.to); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const g = look.gains ?? {}, hidden = new Set(look.hide ?? []);
  partShown.bubbles = hidden.has('bubbles') ? 0 : 1;
  for (const t of things) { t.gain(g[t.name] ?? 1); t.group.visible = !hidden.has(t.name); }
  for (const [k, s] of Object.entries(streams)) { s.gain(g[k] ?? 1); s.group.visible = !hidden.has(k); s.setHeight((H * DPR) / 2); }
  for (const h of hazes) { h.gain(g[h.name] ?? g.haze ?? 1); h.mesh.visible = !hidden.has(h.name) && !hidden.has('haze'); }
  small.gain(g.small ?? 1); small.setHeight((H * DPR) / 2); small.group.visible = !hidden.has('small');
  far.gain(g.far ?? 1); far.setHeight((H * DPR) / 2); far.points.position.copy(camera.position); far.points.visible = !hidden.has('far');
  [bloom.strength, bloom.radius, bloom.threshold] = look.bloom ?? [0.45, 0.6, 0.45];
  gl.toneMappingExposure = look.exposure ?? 1;
  for (const t of things) if (t.drawn) {
    const to = new V(...(look.tap?.at ?? [0, 0, 0])); t.group.updateMatrixWorld(); t.group.worldToLocal(to);
    t.drawn.from.value.set(to.x, to.y, to.z, look.tap ? look.tap.gone / t.scale : -99); t.drawn.front.value.set(5 / t.scale, (look.tap?.front ?? 0) * (t.name === 'andromeda' ? 0.55 : 1.7), look.tap?.glow ?? 0);
  }
  for (const h of hazes) { h.from.value.set(...(look.tap?.at ?? [0, 0, 0]), look.tap?.gone ?? -99); h.lit.value = look.tap ? 1.6 * look.tap.front : 0; }
  order();
}
const draw = (dt = 0) => { turnUs(dt); composer.render(dt); };
for (let i = 0; i < 40; i++) turnUs(1);
apply(look); draw();
const px = new Uint8Array(4), context = gl.getContext();
const study = {
  U, count, things: Object.fromEntries(things.map((t) => [t.name, { at: t.at.toArray(), scale: t.scale, axis: t.axis.toArray(), long: new V(1, 0, 0).applyQuaternion(t.group.getWorldQuaternion(new THREE.Quaternion())).toArray() }])), rounds: rounds.map((r) => r.at.toArray()),
  set(next: Look) { apply(next); draw(); },
  /** Lets our own galaxy answer as it does in T5, and so many seconds go by. */
  touchUs(x: number, y: number, seconds: number) { parts.touch({ screenX: x, screenY: y, touch: false } as Parameters<typeof parts.touch>[0], camera, W, H); for (let i = 0; i < seconds * 30; i++) turnUs(1 / 30); composer.render(); },
  draw,
  shot(type = 'image/jpeg') { return gl.domElement.toDataURL(type, 0.93); },
  data(w = 0) { const c = document.createElement('canvas'); c.width = w || gl.domElement.width; c.height = Math.round((c.width * gl.domElement.height) / gl.domElement.width); const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(gl.domElement, 0, 0, c.width, c.height); return x.getImageData(0, 0, c.width, c.height).data; },
  /** Milliseconds a frame, waiting for the graphics card. */
  time(n = 120) { const wait = () => context.readPixels(0, 0, 1, 1, context.RGBA, context.UNSIGNED_BYTE, px); for (let i = 0; i < 15; i++) draw(1 / 60); wait(); const t = Date.now(); for (let i = 0; i < n; i++) { draw(1 / 60); wait(); } return (Date.now() - t) / n; },
  info() { let layers = 0, points = 0; scene.traverseVisible((o) => { const g = (o as THREE.Points).geometry; if (!g) return; layers++; if ((o as THREE.Points).isPoints) points += g.getAttribute('position').count; }); return { layers, points }; },
  /** Where a place is on the picture, 0 to 1 from the top left, and how far away. */
  where(p: [number, number, number]) { const v = new V(...p), away = v.distanceTo(camera.position); v.project(camera); return [(v.x + 1) / 2, (1 - v.y) / 2, away, v.z < 1 ? 1 : 0]; },
};
(window as unknown as { __study: typeof study }).__study = study;

// ── ways: begin (the resting views and the two moves, ways.ts) ──
const ways = {
  ...WAYS,
  /** One frame of a film: the view, what is lit, and so many seconds later. `without`: streams to leave out. */
  frame(next: Look, dt = 0, without: string[] = []) { apply(next); for (const k of without) if (streams[k]) streams[k].group.visible = false; draw(dt); },
  /** The picture over the phone's list, as scene/stage/room.ts moves it: a point p of the full one at scale * p + (x, y). */
  room(scale = 1, x = 0, y = 0) { if (scale === 1 && !x && !y) camera.clearViewOffset(); else camera.setViewOffset(W, H, -x / scale, -y / scale, W / scale, H / scale); },
};
(window as unknown as { __ways: typeof ways }).__ways = ways;
// ── ways: end ──
