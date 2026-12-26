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
import { satelliteAt, SATELLITES } from '../scene/components/galaxy/satellites';
import { T5Shown } from '../scene/components/galaxy/t5Look';
import { GALAXY_VIEW_TILT } from '../scene/sceneParams';
import { ARM_IN_GALAXY } from '../scene/components/arm/armMath';
import { UPGRADES } from '../engine/data';
import { createFar, createHaze, createRounds, createStreams, type Round, type Stream } from './around';
import { createCloud } from './clouds';
import { createDisc, type Drawn } from './disc';
import { createDwarfs, DWARFS } from './dwarfs';
import { createGiants } from './giants';
import { createHydrogen } from './hydrogen';
import { drawingOf, everything, type State } from './levels';
import { CLOUDS, LARGE, NGC604, type Member } from './members';
import { createNebula } from './nebula';
import { createNovae } from './novae';
import { placeOf, skyAxes } from './places';
import { createStrands, type Strand } from './strands';
import { SMALL } from './table';
import { createTapping, type Levels } from './tapping'; // tap
import { play } from './tapTrial'; // tap
import { createTidal } from './tidal';
import { seenPast, veils } from './veil';
import * as WAYS from '../scene/moves/ways'; // ways

const KPC = 1.63, V = THREE.Vector3;
const q = new URLSearchParams(location.search);
let W = +(q.get('w') ?? (innerWidth || 1)), H = +(q.get('h') ?? (innerHeight || 1)), DPR = +(q.get('dpr') ?? 1);
/** The trial page (trial.ts) shows this in real time; the study keeps each picture so that scripts can take it. */
const trial = document.documentElement.dataset.page === 'trial';
/** Andromeda's distance in kpc, if not today's: a first close passage, about four billion years on. */
const close = +(q.get('close') ?? 0);
const larger = close ? 1 : +(q.get('larger') ?? 8), smaller = +(q.get('small') ?? 1.5), few = q.get('few') === '1';
const U = KPC * larger;

const gl = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: !trial, powerPreference: 'high-performance' });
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
}
for (const m of LARGE) if (!close || !m.host) hang(m);
/** The two Clouds are no discs: clouds.ts. The Small one stands as much farther out than the Large one as in truth. */
if (!close) for (const m of CLOUDS) {
  const drawn = createCloud(m.spec), scale = (m.reach / KPC / 7) * m.larger, group = new THREE.Group();
  group.position.copy(outside(placeOf(m.l, m.b, m.d), m.least)); group.quaternion.copy(m.lie); group.scale.setScalar(scale); group.add(drawn.group); scene.add(group); count += drawn.count;
  things.push({ name: m.spec.name, at: group.position, scale, group, drawn, axis: new V(0, 1, 0).applyQuaternion(m.lie), gain: drawn.gain });
}
const thing = (name: string) => things.find((t) => t.name === name);
// The great pink cloud in Triangulum, and the stars that flare in Andromeda.
const ngc604 = createNebula(NGC604.size, 4, thing('triangulum')?.drawn?.tap), novae = createNovae(); // tap
ngc604.mesh.position.set(NGC604.x, 0, NGC604.z); ngc604.mesh.renderOrder = ngc604.mesh.userData.order = 6.5; thing('triangulum')?.group.add(ngc604.mesh);
thing('triangulum')?.drawn?.pinks.push({ x: NGC604.x, z: NGC604.z, size: 1.1, card: 'NGC 604' }); // tap
thing('andromeda')?.group.add(novae.points);

// ── ours, exactly as T5 has it ──
const parts = createParts(), ours = createGalaxy(parts.light), shown = new T5Shown(), full = Object.fromEntries(UPGRADES.filter((u) => u.tier === 5).map((u) => [u.name, u.maxLevels]));
const us = new THREE.Group(), axis = new THREE.Group(), body = new THREE.Group();
axis.rotation.set(...GALAXY_VIEW_TILT); body.rotation.y = Math.PI - ARM_IN_GALAXY.angle - 0.2 + +(q.get('turn') ?? 0);
body.add(ours.group, ...parts.those('disc')); axis.add(body, ...parts.those('axis')); us.add(axis); scene.add(us);
// What T5 shows and T6 does not: only for the first seconds of the arrival, with a light of its own.
const t5Light = { value: 0 }, onlyT5 = parts.those('sky').filter((o) => o.name !== 'stellar-halo');
for (const o of onlyT5) { o.traverse((m) => { const u = ((m as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms; if (u?.uOutside) u.uOutside = t5Light; }); o.visible = false; us.add(o); }
/** The hot halo reckons its light by itself, so it is dimmed after that. */
const haloLight = onlyT5.flatMap((o) => { const all: THREE.IUniform[] = []; if (o.name === 'hot-coronal-halo') o.traverse((m) => { const u = ((m as THREE.Mesh).material as THREE.ShaderMaterial | undefined)?.uniforms.uGain; if (u) all.push(u); }); return all; });
const halo = parts.those('sky').filter((o) => o.name === 'stellar-halo'); if (halo.length) us.add(...halo);
things.push({ name: 'milky-way', at: us.position, scale: 1, group: us, axis: new V(0, 1, 0).applyEuler(axis.rotation), gain: () => {} });
const partShown = { rotation: 1, gas: 1, halo: 1, fountain: 1, bubbles: 1, corona: 1 } as Record<string, number>;
let clock = 40, calm = false;
let burning = 0;
function turnUs(dt: number): void {
  clock += dt; body.rotation.y += dt * 0.04;
  shown.step(Object.fromEntries(Object.entries(full).map(([k, v]) => [k, v])), dt);
  const look = shown.look;
  for (const k of Object.keys(partShown)) if (!partShown[k]) (look as Record<string, { now: number; settled: number }>)[k] = { now: 0, settled: 0 };
  const disc = { bar: 1, ring: 1, sgrA: 1, nucleus: 0, globular: 1, sgrB2: 1 };
  parts.update({ dt, seconds: dt, sceneClock: clock, look, disc, still: calm, outside: 1, turn: body.rotation.y, bufferHeight: H * DPR, pixelRatio: DPR });
  for (const u of haloLight) u.value *= t5Light.value;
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
  return { who: SMALL.findIndex((row) => row[0] === name), at: place(l, b, d, group), long, size: Math.max(0.14, (half / KPC) * smaller), ratio, light: name === 'Messier 32' ? 1.5 : 0.02 + 0.07 * Math.max(0, dense - 5) ** 1.5, dense: name === 'Messier 32' ? 3 : 1.6, color: kind === 'young' ? '#c4d2ff' : kind === 'mixed' ? '#fff0e0' : large ? '#ffd8a4' : '#ffe0bc', stars: Math.round(large ? 900 : Math.min(420, 40 + 90 * Math.max(0, Math.log10(stars) - 4.5))) };
});
// What T5 already has stands there in full light; the eight one buys here are drawn by dwarfs.ts; all
// others are only faint patches.
const KNOWN = ['Sagittarius Dwarf', 'Ursa Minor Dwarf', 'Carina Dwarf', 'Canes Venatici I', 'Leo I'], BOUGHT = DWARFS.map((d) => d.row);
// During the arrival these five go from where T5 draws them to where they are (`slide`).
const inT5 = new Map(SATELLITES.map((s) => [{ 'Ursa Minor': 'Ursa Minor Dwarf', Carina: 'Carina Dwarf' }[s.name as string] ?? s.name, satelliteAt(s)]));
const KNOWN5 = [...inT5.keys()];
const known = rounds.filter((_, i) => KNOWN.includes(SMALL[i][0])), ways5 = known.map((r) => inT5.get(SMALL[r.who][0])!.clone().sub(r.at)), sizes5 = known.map((r) => Math.min(1, (0.75 * (SATELLITES[KNOWN5.indexOf(SMALL[r.who][0])]?.size[0] ?? r.size)) / r.size));
const small = createRounds(known); scene.add(small.group); count += small.count;
const others = createRounds(rounds.filter((_, i) => !KNOWN.includes(SMALL[i][0]) && !BOUGHT.includes(SMALL[i][0])).map((r) => (r.color === '#c4d2ff' ? { ...r, light: r.light * 0.3, stars: Math.round(r.stars / 2) } : { ...r, stars: Math.round(r.stars / 5) }))); scene.add(others.group); count += others.count;
const dwarfs = createDwarfs(SMALL, ([, l, b, d, , , , , group], least) => (group === 'ours' ? outside(placeOf(l, b, d), least) : group === 'triangulum' ? m33At.clone().add(outside(placeOf(l, b, d).sub(placeOf(133.61, -31.33, 859)), least)) : m31At.clone().add(outside(placeOf(l, b, d).sub(placeOf(121.17, -21.57, 776)), least)))); scene.add(dwarfs.group); count += dwarfs.count;
const giants = createGiants(U); scene.add(giants.group);

// ── streams ──
const sky31 = skyAxes({ ra: 10.6847, dec: 41.269 }), tidal = createTidal(m31At, m33At, sky31, 1 / KPC); scene.add(tidal.group); count += tidal.count;
const lmcAt = thing('large-cloud')?.at ?? new V(), smcAt = thing('small-cloud')?.at ?? new V();
// Gas torn out of the Clouds. The way of the Stream after its published coordinate system (Nidever
// 2010), of the Leading Arm after its three known pieces; how far away both are is hardly known.
const on = (way: ReadonlyArray<readonly [number, number, number]>) => way.map(([l, b, far]) => placeOf(l, b, 50).setLength(far * 1.17)); // as far out as the Clouds
const MAGELLANIC: Strand[][] = [
  [{ path: [lmcAt.clone().lerp(smcAt, 0.1), lmcAt.clone().lerp(smcAt, 0.4).multiplyScalar(0.965), lmcAt.clone().lerp(smcAt, 0.7).multiplyScalar(0.96), smcAt.clone()], wide: [1.05, 0.9], light: 0.13, color: '#a4c0f0', threads: 1, apart: [0, 0], wind: 0, breaks: 0, many: 9, stars: 90, seed: 5 }],
  [{ path: [lmcAt.clone().lerp(smcAt, 0.6), ...on([[301, -60, 14.6], [315, -73, 15.2], [29, -82, 16], [70, -73, 17], [81, -62, 18.2], [88, -48, 19.6], [92, -37, 21], [95, -25, 22.6]])], wide: [0.85, 1.25], light: 0.09, color: '#9ab6e2', threads: 2, apart: [0.55, 1.35], wind: 1.6, breaks: 1, many: 34, seed: 2 }],
  [{ path: [lmcAt.clone().lerp(smcAt, 0.2), ...on([[292, -26, 12.4], [303, -16, 13], [306, -2, 13.6], [298, 9, 14.2], [285, 18, 14.8], [268, 24, 15.6], [254, 26, 16.4]])], wide: [0.8, 1.0], light: 0.115, color: '#a2bde6', threads: 1, apart: [0, 0], wind: 0, breaks: 1.25, many: 26, seed: 8 }],
];
const magellanic = close ? [] : MAGELLANIC.map((all) => { const s = createStrands(all); s.group.renderOrder = 6; scene.add(s.group); s.setHeight((H * DPR) / 2); return s; });
const STREAMS: Record<string, Stream[]> = {};
// The clouds of hydrogen toward Triangulum (Wolfe 2013: more than halfway, in single clouds). Along
// the true line; where each one stands beside it is a sketch, chosen so that none hides behind a disc. The first
// ones stand in free sky in the first view, or nobody would see what the first levels bring.
const toward = m33At.clone().sub(m31At), sideways = toward.clone().cross(sky31.away).normalize(), upward = toward.clone().cross(sideways).normalize();
const WISPS = ([[0.8, -2, -0.25, 1.4, 0.5, 1.4, 2.3], [0.74, 1.74, -0.16, 1.6, 0.5, 0.5], [0.74, 4.1, -0.74, 1.6, 0.55, 0.2], [0.74, -3.82, 0.3, 1.5, 0.5, 2.6], [0.5, -0.24, -3.41, 1.7, 0.5, 1.1], [0.5, -2.43, -2.96, 1.45, 0.55, 1.9], [0.53, 4.01, -0.43, 1.75, 0.5, 2.4, 2], [0.47, -0.72, -2.6, 1.6, 0.5, 2.9, 1.3], [0.47, -4, -0.96, 1.4, 0.55, 0.8]] as ReadonlyArray<readonly [t: number, a: number, b: number, size: number, ratio: number, turn: number, more?: number]>)
  .map(([t, a, b, size, ratio, turn, more = 1]) => ({ at: m31At.clone().addScaledVector(toward, t).addScaledVector(sideways, a).addScaledVector(upward, b), size, ratio, turn, light: 0.155 * more }));
const hydrogen = createHydrogen(WISPS); hydrogen.mesh.renderOrder = 29; if (!close) scene.add(hydrogen.mesh);
if (close) {
  // What each tears out of the other: a bridge on the near side, a tail on the far side, in the plane of each disc.
  const torn = (at: THREE.Vector3, axis: THREE.Vector3, other: THREE.Vector3, r: number, seed: number): Stream[] => {
    const x = other.clone().sub(at); x.addScaledVector(axis, -x.dot(axis)).normalize(); const z = axis.clone().cross(x), p = (a: number, k: number, up = 0) => at.clone().addScaledVector(x, Math.cos(a) * k * r).addScaledVector(z, Math.sin(a) * k * r).addScaledVector(axis, up * r);
    const arm = (from: number, much: number, lift: number) => [p(from, 0.8), p(from + 0.5, 1.02, 0.02 * lift), p(from + 0.95, 1.35, 0.1 * lift), p(from + 1.25, 1.85 * much, 0.25 * lift), p(from + 1.42, 2.6 * much, 0.45 * lift)];
    return [
      { path: arm(-1.25, 1, 1), wide: [r * 0.06, r * 0.11], stars: 9000, color: ['#a8c0ff', '#cfe0ff', '#ffe6cc'], glow: 0.016, star: 0.62, seed }, { path: arm(-1.25, 1, 1), wide: [r * 0.02, r * 0.05], stars: 2600, color: ['#9fc0ff', '#ffffff', '#ff7fa6'], glow: 0.012, star: 0.9, seed: seed + 1 },
      { path: arm(Math.PI - 1.25, 1.15, -1), wide: [r * 0.06, r * 0.13], stars: 9000, color: ['#a8c0ff', '#cfe0ff', '#ffe6cc'], glow: 0.014, star: 0.6, seed: seed + 2 }, { path: arm(Math.PI - 1.25, 1.15, -1), wide: [r * 0.02, r * 0.05], stars: 2200, color: ['#9fc0ff', '#ffffff', '#ff7fa6'], glow: 0.01, star: 0.85, seed: seed + 3 },
    ];
  };
  const a31 = things.find((t) => t.name === 'andromeda')!.axis, usAxis = new V(0, 1, 0).applyEuler(axis.rotation);
  STREAMS.torn = [...torn(m31At, a31, new V(), 12.5, 21), ...torn(new V(), usAxis, m31At, 6.6, 31)];
}
const streams = Object.fromEntries(Object.entries(STREAMS).map(([k, all]) => { const s = createStreams(all); scene.add(s.group); count += s.count; return [k, s]; }));

// ── thin gas, and what is far behind ──
const hazes = [
  { name: 'haze-m31', at: m31At, ...createHaze(26, 0.24, '#5c6884', 3, [7, 12.6, 14.2, 15.8, 17.6, 19.9, 22.6], [1.15, 0.9, 0.95, 0.95, 0.9, 0.85]) },
  { name: 'haze-us', at: new V(), ...createHaze(26, 0.3, '#5c6884', 7, [2, 8.5, 11, 13.8, 16.8, 20, 23.5], [0.8, 0.85, 0.8, 0.72, 0.64, 0.56]) },
];
for (const h of hazes) { h.mesh.position.copy(h.at); scene.add(h.mesh); }
const far = createFar(5200, 2400); scene.add(far.points); count += far.count;

// ── tap: begin (tapping.ts) ──
const window_ = { width: W, height: H, pixels: DPR };
const tapping = createTapping({
  scene, camera, window: window_, large: things, ours: { frame: body, root: us, light: parts.light.uniforms },
  small: SMALL.map(([name, , , , , , , , host], i) => { const own = dwarfs.all[BOUGHT.indexOf(name)]; return own ? { name, at: own.at, size: own.reach, host, light: own.light } : { name, at: rounds[i].at, size: rounds[i].size, host }; }),
  strands: [
    ...tidal.all.map((s, nth) => ({ name: s.name, path: new THREE.CatmullRomCurve3(s.line).getPoints(40), wide: [0.7, 1.0] as [number, number], card: 'Tidal Streams', nth })),
    ...MAGELLANIC.map(([s], nth) => ({ name: ['Bridge', 'Stream', 'Leading Arm'][nth], path: new THREE.CatmullRomCurve3(s.path).getPoints(40), wide: s.wide, card: 'Magellanic Stream', nth })),
    ...WISPS.map((w, nth) => ({ name: 'hydrogen', path: [w.at], wide: [0.7 * w.size, 0.7 * w.size] as [number, number], card: 'Local Group Coupling', nth, gas: true })),
  ],
  strangers: giants.all.map((g) => ({ name: g.name, at: g.at, size: 0.6 * g.reach, light: g.light })),
});
tapping.own({}, BOUGHT);
// ── tap: end ──

// ── the picture ──
/** With `levels`, what is drawn follows from what is bought (levels.ts); without it, everything is there. `slide`: how far
 *  the five small galaxies of T5 are from where T5 draws them (0) to where T6 has them (1), as the arrival moves them. */
export interface Look { levels?: State['levels']; eye: [number, number, number]; to: [number, number, number]; up?: [number, number, number]; fov: number; gains?: Record<string, number>; hide?: string[]; bloom?: [number, number, number]; exposure?: number; slide?: number; /** 1: what only T5 shows is there, too (its own five small galaxies, the hot halo, the bent light). */ t5?: number }
/** So much more light than their numbers in members.ts, so that the last picture passes T4 on every window. On a wide
 *  one less of Andromeda is in the picture, so there it is a little more. */
const MORE: Record<string, readonly [tall: number, wide: number]> = { andromeda: [1.07, 1.15], triangulum: [1.08, 1.16] };
const wideness = () => Math.min(1, Math.max(0, Math.log(W / H / 0.45) / Math.log(1.78 / 0.45)));
let triangulumOpen = 1;
let look: Look = { eye: [0, 3.6, -19.7], to: [0, 0.6, 0], fov: 38 };
const FLIP: Record<string, [number, number]> = { 'bulge-and-bar-below': [2, 5], 'bulge-and-bar-above': [5, 2], 'old-stars-below': [2.1, 5.1], 'old-stars-above': [5.1, 2.1], 'arm-stars-below': [3, 6], 'arm-stars-above': [6, 3] };
const PART_FLIP: Record<number, number> = { 0.4: 6.8, 6.8: 0.4, 0.5: 6.9, 6.9: 0.5, 3.5: 6.6, 6.6: 3.5, 6.7: 0.55 };
function order(): void {
  ['andromeda', 'triangulum'].forEach((n, i) => { const t = thing(n), open = n === 'andromeda' ? 0.93 : 0.6 * triangulumOpen; if (!t) return; veils.uVeilAt.value[i].copy(t.at); veils.uVeilAxis.value[i].copy(t.axis); veils.uVeilFar.value[i].set(7 * t.scale, t.group.visible ? open : 0); });
  // A small bright galaxy shines through the thin disc in front of it, weaker: each is bought, and has to be seen.
  for (const d of dwarfs.all) d.seen(0.62 + 0.38 * seenPast(d.at, camera.position));
  const ranks: Array<[number, (rank: number) => void]> = [];
  for (const t of things) {
    const away = camera.position.clone().sub(t.at).normalize().dot(t.axis), above = away > 0;
    t.drawn?.face(above, Math.abs(away));
    ranks.push([camera.position.distanceTo(t.at), (rank) => t.group.traverse((o) => {
      if ((o as THREE.Group).isGroup) o.renderOrder = rank;
      else if (t.drawn) o.renderOrder = o.userData.order as number;
      else { const was = o.userData.was as number, f = FLIP[o.name]; o.renderOrder = f ? f[above ? 0 : 1] : above ? was : PART_FLIP[was] ?? was; }
    })]);
  }
  ranks.sort((a, b) => b[0] - a[0]).forEach(([, set], i) => set(10 + i));
  // What is small comes last and is dimmed one by one; the giants are far behind everything.
  small.group.renderOrder = others.group.renderOrder = dwarfs.group.renderOrder = 30; giants.group.renderOrder = 1; tidal.group.renderOrder = 31; for (const g of [others.group, dwarfs.group, giants.group, tidal.group]) g.traverse((o) => { if ((o as THREE.Group).isGroup) o.renderOrder = g.renderOrder; });
  for (const s of Object.values(streams)) s.group.renderOrder = 6;
}
/** The window or the sharpness is another one. */
function resize(w: number, h: number, dpr: number): void {
  [W, H, DPR] = [w, h, dpr]; Object.assign(window_, { width: W, height: H, pixels: DPR });
  gl.setPixelRatio(DPR); gl.setSize(W, H); composer.setPixelRatio(DPR); composer.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix();
}
function apply(next: Look): void {
  look = next;
  const pixels = H * DPR;
  for (const t of things) t.drawn?.setHeight((pixels * t.scale) / 2);
  novae.setHeight((pixels * (thing('andromeda')?.scale ?? 1)) / 2);
  t5Light.value = look.t5 ?? 0; for (const o of onlyT5) o.visible = t5Light.value > 0;
  const back = 1 - (look.slide ?? 1); ways5.forEach((v, i) => small.moved[i].set(v.x * back, v.y * back, v.z * back, 1 + (sizes5[i] - 1) * back));
  camera.position.set(...look.eye); camera.up.set(...(look.up ?? [0, 1, 0])); camera.fov = look.fov; camera.lookAt(...look.to); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const g = look.gains ?? {}, hidden = new Set(look.hide ?? []);
  partShown.bubbles = hidden.has('bubbles') ? 0 : 1;
  for (const t of things) { t.gain((g[t.name] ?? 1) * (MORE[t.name] ? MORE[t.name][0] + (MORE[t.name][1] - MORE[t.name][0]) * wideness() : 1)); t.group.visible = !hidden.has(t.name); }
  for (const [k, s] of Object.entries(streams)) { s.gain(g[k] ?? 1); s.group.visible = !hidden.has(k); s.setHeight(pixels / 2); }
  const d = drawingOf(look.levels ? { levels: look.levels } : everything()), without = (name: string) => (hidden.has(name) ? 0 : g[name] ?? 1);
  for (const h of hazes) { h.own(h.name === 'haze-m31' ? d.gas.andromeda : d.gas.ours); h.gain((g[h.name] ?? g.haze ?? 1) * 0.107); if (hidden.has(h.name) || hidden.has('haze')) h.mesh.visible = false; }
  thing('large-cloud')?.drawn?.open(d.clouds); thing('small-cloud')?.drawn?.open(d.clouds); thing('triangulum')?.drawn?.open((triangulumOpen = d.triangulum)); for (const n of ['ic-10', 'ngc-6822']) { const t = thing(n); t?.drawn?.open(0); t?.gain((g[n] ?? 1) * 0.55); }
  ngc604.show(d.ngc604 * d.triangulum, without('ngc604')); hydrogen.own(d.hydrogen); hydrogen.gain(without('hydrogen'));
  d.dwarfs.forEach((k, i) => dwarfs.all[i].show(k, without('dwarfs'))); dwarfs.setHeight(pixels / 2, DPR);
  d.giants.forEach((k, i) => giants.all[i].show(k, without('giants'))); giants.setHeight(pixels / 2, DPR);
  magellanic.forEach((s, i) => { s.setHeight(pixels / 2); s.show(d.magellanic[i]); s.gain(without('magellanic')); });
  tidal.setHeight(pixels / 2); tidal.show(d.tidal); tidal.gain(without('tidal'));
  burning = hidden.has('novae') ? 0 : d.novae;
  others.gain((g.small ?? 1) * 0.32); others.setHeight(pixels / 2); others.group.visible = !hidden.has('small');
  small.gain(g.known ?? g.small ?? 1); small.setHeight(pixels / 2); small.group.visible = !hidden.has('small');
  far.gain(g.far ?? 1); far.setHeight(pixels / 2); far.points.position.copy(camera.position); far.points.visible = !hidden.has('far');
  [bloom.strength, bloom.radius, bloom.threshold] = look.bloom ?? [0.45, 0.6, 0.45];
  gl.toneMappingExposure = look.exposure ?? 1;
  order();
}
const draw = (dt = 0) => { turnUs(dt); novae.at(clock, burning); tapping.step(dt); /* tap */ composer.render(dt); };
for (let i = 0; i < 40; i++) turnUs(1);
apply(look); draw();
const px = new Uint8Array(4), context = gl.getContext();
/** Where something round is on the screen, in pixels of the page. */
function circle(p: readonly number[], reach: number) { const v = new V(p[0], p[1], p[2]), depth = -v.clone().applyMatrix4(camera.matrixWorldInverse).z; v.project(camera); return { x: ((v.x + 1) / 2) * W, y: ((1 - v.y) / 2) * H, r: depth > 0.1 ? (reach * camera.projectionMatrix.elements[5] * H) / 2 / depth : 0 }; }
export const study = {
  U, count, canvas: gl.domElement, circle, get size() { return { width: W, height: H, pixels: DPR }; },
  /** Less movement: nothing flows, and a tap is answered with light alone. */
  calm(on: boolean) { calm = on; tapping.still = on; },
  /** A new nova flares at once. */
  flare(i: number) { novae.begin(i, clock); }, things: Object.fromEntries(things.map((t) => [t.name, { at: t.at.toArray(), scale: t.scale, axis: t.axis.toArray(), long: new V(1, 0, 0).applyQuaternion(t.group.getWorldQuaternion(new THREE.Quaternion())).toArray() }])), rounds: rounds.map((r) => r.at.toArray()),
  /** Everything the cards of T6 put into the picture, with its place and size, for the taps and for lines that stand beside it. */
  places: { dwarfs: dwarfs.all.map((d) => ({ name: d.name, at: d.at.toArray(), size: d.reach })), giants: giants.all.map((d) => ({ name: d.name, at: d.at.toArray(), size: d.reach })), tidal: tidal.all.map((s) => ({ name: s.name, line: s.line.map((p) => p.toArray()) })), hydrogen: WISPS.map((w) => ({ at: w.at.toArray(), size: w.size })), magellanic: MAGELLANIC.map((m) => m[0].path.map((p) => p.toArray())), ngc604: ngc604.mesh.getWorldPosition(new V()).toArray(), clouds: [lmcAt.toArray(), smcAt.toArray()] },
  get clock() { return clock; }, setClock(t: number) { clock = t; },
  set(next: Look) { apply(next); draw(); },
  draw, resize,
  tap: tapping, own(levels: Levels, dwarfs: string[] = []) { tapping.own(levels, dwarfs); }, // tap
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
export const ways = {
  ...WAYS,
  /** One frame of a film: the view, what is lit, and so many seconds later. `without`: streams to leave out. */
  frame(next: Look, dt = 0, without: string[] = []) { apply(next); for (const k of without) if (streams[k]) streams[k].group.visible = false; draw(dt); },
  /** The picture over the phone's list, as scene/stage/room.ts moves it: a point p of the full one at scale * p + (x, y). */
  room(scale = 1, x = 0, y = 0) { if (scale === 1 && !x && !y) camera.clearViewOffset(); else camera.setViewOffset(W, H, -x / scale, -y / scale, W / scale, H / scale); },
};
(window as unknown as { __ways: typeof ways }).__ways = ways;
// ── ways: end ──
if (q.get('play') === '1') play(gl.domElement, tapping, draw); // tap
