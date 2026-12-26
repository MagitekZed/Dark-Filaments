// study/tapping.ts — the tap of T6 (Gather): finds what is touched, lights it, and sends its
// light on to the other galaxies, which answer, the nearest first. After Andromeda is bought the
// answers come back. How it looks: tapLight.ts. The rules with all numbers: t6/tap/tap.md.
//
// Light, never movement. All that runs is a brightening of what is there. However fast the taps,
// each galaxy has one amount of light for all of them, and a new light leaves at most every
// `gap` seconds: the newest place waits for its turn.

import * as THREE from 'three';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { noiseTexture } from '../scene/components/arm/armTextures';
import { HELD, lit, slotFor, SPENT, stepLit, UnderFinger, type Lit } from '../scene/feedback/touch';
import { additive, EDGE, type Drawn, type DiscSpec } from './disc';
import { between, FRONTS, GONE, PLACE, PLACES, smallTap, SPOTS } from './tapLight';

const V = THREE.Vector3, { smoothstep } = THREE.MathUtils;
const val = <T>(value: T) => ({ value });

/** Everything that can be tuned. Units are those of the scene (13 kpc between the galaxies). */
export const TAP = {
  /** The touched place: how fast it lights (1 / s), and in how long it dims to a third. */
  rises: 22, fades: 0.85,
  /** Seconds between two lights that leave. */
  gap: 0.4,
  /** How far light has come after t seconds: through the touched galaxy, and across the dark. It
   *  starts calmly and gets faster, so that far away it crosses the picture no slower than near. */
  own: [7, 2] as [number, number], gone: [7, 6] as [number, number],
  /** How fast an answer runs through a large galaxy. */
  answer: 10,
  /** A front in a large galaxy: soft before, longer behind, a little darker after it. */
  deep: [1.2, 2.0, 0] as [number, number, number],
  /** How strongly smooth light, young light and points answer a front. */
  how: [0.06, 0.5, 1.9] as [number, number, number],
  /** How far it runs in the touched galaxy before it has dimmed away. */
  reach: 21,
  /** As it spreads it thins out: half as bright after so many units. */
  thins: 11,
  /** Of a tap's own front, how bright the answer of each is. */
  andromeda: 0.9, triangulum: 0.9,
  /** Fronts in one galaxy, fronts between them, and touched places: what all may have together. */
  together: 1.0, togetherGone: 1.0, togetherPlaces: 1.7,
  /** And all of it over the whole picture: the light of each times how much of the picture it
   *  runs through. So a galaxy that fills half the window never lights half the window. */
  picture: 0.15,
  /** The gas between: how much a front makes it shine. */
  gas: 1.0,
  /** How long an answer of a small galaxy or of ours takes to come up and to go. */
  swell: [0.16, 1.15] as [number, number],
  /** The second light at the touched place: when (times the way to the farthest that answered),
   *  how bright, how softly. */
  back: { after: 1.55, light: 1.5, up: 0.35, down: 1.0 },
  /** Ours answers with T5's own wave, so many times stronger, and at once with all of it. */
  ours: 2.3,
  nova: 1,
};

/** A light that comes up softly and goes slowly, and never jumps, however often it is hit. */
class Swell {
  value = 0; private goal = 0;
  private readonly up?: number; private readonly down?: number;
  constructor(up?: number, down?: number) { this.up = up; this.down = down; }
  hit(much: number): void { this.goal = Math.max(this.goal, much); }
  step(dt: number, up = this.up ?? TAP.swell[0], down = this.down ?? TAP.swell[1]): void {
    this.value += (this.goal - this.value) * (1 - Math.exp(-dt / up));
    this.goal *= Math.exp(-dt / down);
    if (this.goal < 0.002 && this.value < 0.002) this.goal = this.value = 0;
  }
}

interface Front { x: number; z: number; age: number; peak: number; own: boolean }
interface Place extends Lit { x: number; z: number; what: number; again: Swell }
/** A galaxy that can answer. */
interface One {
  name: string; at: THREE.Vector3;
  /** Its own frame, and scene units to one of its own. */
  frame?: THREE.Object3D; scale: number; drawn?: Drawn; ours?: boolean;
  /** One of the three great spirals: light runs through it. */
  big: boolean;
  /** Which of the small round ones it is, and to whom it belongs. */
  small: number; host: string;
  /** How much of the window it covers. */
  covers: number;
  all: Swell; core: Lit; fronts: Array<Front | null>; places: Place[]; since: number; share: number;
}
interface Gone { from: THREE.Vector3; age: number; peak: number }
interface Spot extends Lit { at: THREE.Vector3; age: number; again: Swell; gas: boolean }

export interface TapWorld {
  scene: THREE.Scene; camera: THREE.PerspectiveCamera; /** In CSS pixels, and pixels to one of them. Read anew each time. */ window: { width: number; height: number; pixels: number };
  large: ReadonlyArray<{ name: string; at: THREE.Vector3; scale: number; group: THREE.Object3D; drawn?: Drawn }>;
  /** Ours, in the frame that turns, and the uniforms T5's own tap writes. */
  ours: { frame: THREE.Object3D; root: THREE.Object3D; light: Record<'uWave' | 'uWaveFront' | 'uPlace' | 'uAnswers', THREE.IUniform> };
  small: ReadonlyArray<{ name: string; at: THREE.Vector3; size: number; host: string; /** If it is not drawn with all the others (smallTap). */ light?: (k: number) => void }>;
  /** What lies along a line, or in one place: streams, and clouds of hydrogen. There from level `nth` + 1 of its card on. */
  strands: ReadonlyArray<{ name: string; path: THREE.Vector3[]; wide: [number, number]; card: string; nth: number; gas?: boolean }>;
  /** Large galaxies far behind that are not ours: they brighten, and nothing answers them. */
  strangers: ReadonlyArray<{ name: string; at: THREE.Vector3; size: number; light(k: number): void }>;
}
export interface Touched { what: string; name: string; at: THREE.Vector3; who: number; x: number; z: number; r: number }
export type Levels = Record<string, number>;

// ── where Andromeda's dust is: FS_DUST in disc.ts, on this side ──
const noise = (() => { let d: Uint8Array | null = null, w = 0; return (u: number, v: number, ch: number) => {
  if (!d) { const i = noiseTexture().image as { data: Uint8Array; width: number }; d = i.data; w = i.width; }
  const x = (u - Math.floor(u)) * w - 0.5, y = (v - Math.floor(v)) * w - 0.5, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
  const at = (a: number, b: number) => d![(((b + w) % w) * w + ((a + w) % w)) * 4 + ch] / 255;
  return (at(i, j) * (1 - f) + at(i + 1, j) * f) * (1 - g) + (at(i, j + 1) * (1 - f) + at(i + 1, j + 1) * f) * g;
}; })();
export function dustAt(s: DiscSpec, x: number, z: number): number {
  const r = Math.hypot(x, z) / EDGE, a = Math.atan2(z, x), L = Math.log(Math.max(r, 0.004)), sx = (s.seed * 0.377) % 1, sy = (s.seed * 0.613) % 1, up = (v: number, p: number, q: number) => smoothstep(v, p, q), cot = 1 / Math.tan((s.arms.pitch * Math.PI) / 180);
  const cloudR = noise(x * 0.21 + sx, z * 0.21 + sy, 0), cloudB = noise(x * 0.21 + sx, z * 0.21 + sy, 2), small = (c: number) => noise(x * 0.72 + sy, z * 0.72 + sx, c);
  const spiral = (l: number, c: number, turns: number, along: number, by: number, ch: number) => noise(((a - l * c) / 6.283185) * turns + sx + by, l * along + sy + by, ch);
  const swirl = (ch: number) => spiral(L + (cloudB - 0.5) * 0.1, s.floc.cot, s.floc.turns + 1, 1, 0.6, ch), thread = spiral(L + (cloudR - 0.5) * 0.14, s.floc.cot * 0.85, s.floc.turns * 2, 2.6, 0.11, 3);
  const reach = up(r, s.arms.from, s.arms.from + 0.1) * (1 - up(r, s.arms.to - 0.35, s.arms.to)), ph = s.arms.many * (a - cot * L - s.arms.phase) + s.arms.stray * ((cloudR - 0.5) * 2.6 + 0.6 * Math.sin(L * 5 + sx * 40));
  let tau = Math.exp(s.arms.narrow * 2.6 * (Math.cos(ph - 0.55 + (small(2) - 0.5) * 0.8) - 1)) * (0.25 + 1.2 * small(1)) * up(swirl(0) + 0.2, 0.15, 0.6) * reach * s.dust.arm * 1.7;
  for (const g of s.rings) { const q = (r - g.at + 0.55 * g.wide - 0.018 * Math.sin(a + 2) - 0.03 * (small(2) - 0.5)) / (g.wide * 0.55); tau += Math.exp(-q * q) * Math.min(1, g.light) * s.dust.ring * (0.2 + 1.3 * up(swirl(1) * 0.6 + small(1) * 0.4, 0.3, 0.8)); }
  const web = up(swirl(1), 0.55, 1) * (0.35 + 0.9 * cloudR) + up(thread, 0.5, 1.05) * up(swirl(0), 0.35, 0.8) * 0.7;
  return tau + web * s.dust.web * (0.45 + 0.55 * up(r, 0.18, 0.36)) * up(r, 0.05, 0.2) * (1 - up(r, 0.55, 0.95));
}

// ── what is touched ──
/** Of Andromeda's radius: its golden middle, its gold disc of old stars, its ring. */
const MIDDLE = 0.13, GOLD = 0.345, RING = [0.365, 0.52] as const, DUSTY = 0.95;
/** Smaller pink regions than this cannot be touched by themselves: on a phone there would be
 *  nothing else. */
const PINK = 0.68;
/** Of a disc's radius, how far out it is there to be touched. */
const OUT = 0.93;

export function createTapping(w: TapWorld) {
  let still = false, clock = 0, sinceGone = Infinity, waiting: Touched | null = null, levels: Levels = {}, shareGone = 1, sharePlaces = 1, shareSpots = 1;
  const later: Array<{ at: number; go: () => void }> = [], gone: Array<Gone | null> = Array.from({ length: GONE }, () => null);
  const place = (): Place => ({ ...lit(), x: 0, z: 0, what: 0, again: new Swell(TAP.back.up, TAP.back.down) });
  const one = (o: Partial<One> & { name: string; at: THREE.Vector3 }): One => ({ scale: 1, big: false, small: -1, host: '', covers: 0, all: new Swell(), core: lit(), fronts: Array.from({ length: FRONTS }, () => null), places: Array.from({ length: PLACES }, place), since: 99, share: 1, ...o });
  const all: One[] = [...w.large.map((l) => one({ name: l.name, at: l.at, scale: l.scale, drawn: l.drawn, frame: l.drawn ? l.group : w.ours.frame, ours: !l.drawn, big: !l.drawn || l.name === 'andromeda' || l.name === 'triangulum' })), ...w.small.map((s, i) => one({ name: s.name, at: s.at, small: i, host: s.host }))];
  const spots: Spot[] = Array.from({ length: SPOTS }, () => ({ ...lit(), at: new V(), age: 0, again: new Swell(TAP.back.up, TAP.back.down), gas: true }));
  const strangers = w.strangers.map(() => lit()), smallLit = w.small.map(() => lit());
  const named = (n: string) => all.findIndex((o) => o.name === n);

  // Ours: T5's own waves, stronger.
  const oursMore = val(TAP.ours);
  w.ours.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined; if (!m?.uniforms?.uWave) return;
    for (const k of ['vertexShader', 'fragmentShader'] as const) if (!m[k].includes('uTapOurs')) m[k] = m[k].replace('uniform vec4 uWave[', 'uniform float uTapOurs;\nuniform vec4 uWave[').replace('return min(light, 1.0);', 'return min(light, 1.0) * uTapOurs;');
    m.uniforms.uTapOurs = oursMore; m.needsUpdate = true; });

  // ── the only lights a tap brings itself: novae, and the thin gas under the finger ──
  const NOVAE = 6, novae = Array.from({ length: NOVAE }, () => ({ at: new V(), age: 99, big: 1 })), nova = new THREE.BufferGeometry(), at3 = new Float32Array(NOVAE * 3), col3 = new Float32Array(NOVAE * 3), size1 = new Float32Array(NOVAE);
  nova.setAttribute('position', new THREE.BufferAttribute(at3, 3)); nova.setAttribute('aCol', new THREE.BufferAttribute(col3, 3)); nova.setAttribute('aSize', new THREE.BufferAttribute(size1, 1));
  const stars = new THREE.Points(nova, additive(G.VS_POINT, `varying vec3 vC; void main() { vec2 c = gl_PointCoord - 0.5; float d = dot(c, c) * 4.0; if (d > 1.0) discard; gl_FragColor = vec4(vC * (5.0 * exp(-d * 260.0) + 0.55 * exp(-d * 45.0) + 0.09 * (exp(-d * 6.0) - 0.0025)), 1.0); }`, { uHalfH: val((w.window.height * w.window.pixels) / 2), uGain: val(1), uMinPx: val(2) }));
  stars.frustumCulled = false; stars.renderOrder = 60; w.scene.add(stars);
  const air = spots.map((_, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), additive(`varying vec2 vAt; uniform float uSize; void main() { vAt = position.xy; vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mv.xy += vAt * uSize; gl_Position = projectionMatrix * mv; }`,
    `varying vec2 vAt; uniform sampler2D uNoise; uniform vec2 uShift; uniform float uLight; void main() { float r = dot(vAt, vAt); if (r > 1.0) discard; vec4 wide = texture2D(uNoise, vAt * 0.13 + uShift); vec2 bend = wide.rb - 0.5; float edge = 1.0 - r;
      r *= 0.35 + 3.2 * smoothstep(0.2, 0.8, wide.b); vec4 n = texture2D(uNoise, vAt * 0.24 + bend * 0.25 + uShift), m = texture2D(uNoise, vAt * 0.6 + bend * 0.4 + uShift.yx);
      float torn = 0.08 + 1.1 * smoothstep(0.3, 0.85, n.r * 0.65 + n.b * 0.2 + m.b * 0.15); gl_FragColor = vec4(vec3(0.058, 0.069, 0.105) * uLight * torn * exp(-3.0 * r) * edge * edge, 1.0); }`,
    { uNoise: val(noiseTexture()), uSize: val(1), uShift: val(new THREE.Vector2(i * 0.31, i * 0.17)), uLight: val(0) })); m.frustumCulled = false; m.renderOrder = 4; m.visible = false; w.scene.add(m); return m; });

  /** Which piece of the gas is there: always the same at the same place, and thick in its middle. */
  const thick = (at: THREE.Vector3) => { let best = new THREE.Vector2(), most = -1; for (let i = 0; i < 24; i++) { const u = at.x * 0.137 + at.z * 0.071 + i * 0.173, v = at.y * 0.119 - at.z * 0.093 + i * 0.311, k = noise(u, v, 0) * 0.75 + noise(u, v, 2) * 0.25 - noise(u, v, 2) * 0.6; if (k > most) [best, most] = [new THREE.Vector2(u % 1, v % 1), k]; } return best; };

  // ── finding it ──
  /** Where a ray meets a galaxy's disc, in that galaxy's own frame. */
  const inDisc = (o: One, ray: THREE.Ray): THREE.Vector3 | null => { o.frame!.updateWorldMatrix(true, false); const r = ray.clone().applyMatrix4(o.frame!.matrixWorld.clone().invert()), far = -r.origin.y / r.direction.y; return far > 0 && Number.isFinite(far) ? r.at(far, new V()) : null; };
  const toScene = (o: One, x: number, z: number) => new V(x, 0, z).applyMatrix4(o.frame!.matrixWorld);
  const has = (n: string) => (levels[n] ?? 0) > 0;

  function find(x: number, y: number, finger: boolean): Touched {
    const under = new UnderFinger<Touched>(w.camera, w.window.width, w.window.height, x, y, finger), ray = under.ray;
    // The discs under the finger, the nearest first.
    const discs = all.map((o, who) => ({ o, who })).filter(({ o }) => o.big).map(({ o, who }) => { const p = inDisc(o, ray), r = p ? Math.hypot(p.x, p.z) / EDGE : 9; return { o, who, p, r, depth: p ? under.see(toScene(o, p.x, p.z)).depth : Infinity }; }).filter((d) => d.r < OUT).sort((a, b) => a.depth - b.depth);
    const front = discs[0];
    const hidden = (at: THREE.Vector3) => { const d = under.see(at).depth; return !!front && front.depth < d && front.r < 0.72; };
    const touched = (what: string, name: string, at: THREE.Vector3, who: number, px = 0, pz = 0, r = 0): Touched => ({ what, name, at, who, x: px, z: pz, r });
    // One galaxy each, however small on the screen.
    all.forEach((o, who) => {
      if (o.small >= 0) { if (!hidden(o.at)) under.consider(touched('small', o.name, o.at, who), under.see(o.at), Math.min(1.5, 1.8 * w.small[o.small].size)); }
      else if (!o.big) { if (!hidden(o.at)) under.consider(touched('cloud', o.name, o.at, who), under.see(o.at), 0.5 * o.scale * EDGE); }
      else if (o.ours && !hidden(o.at)) { const p = inDisc(o, ray), r = p ? Math.hypot(p.x, p.z) : 9, k = p && r > 5.5 ? 5.5 / r : 1; under.consider(touched('ours', o.name, o.at, who, p ? p.x * k : 0, p ? p.z * k : 0), under.see(o.at), 4.2); }
      if (o.name === 'triangulum' && has('Triangulum')) for (const k of o.drawn!.pinks) if (k.size > PINK && (!k.card || has(k.card))) { const s = under.see(toScene(o, k.x, k.z)); if (s.away < 0.16 * k.size * o.scale * s.unit + 0.6 * under.slack) under.consider(touched('pink', o.name, toScene(o, k.x, k.z), who, k.x, k.z), s, 0.2 * k.size * o.scale); }
    });
    w.strangers.forEach((s, i) => { if (!hidden(s.at)) under.consider(touched('stranger', s.name, s.at, i), under.see(s.at), s.size); });
    const best = under.best();
    if (best) return best;
    if (front) {
      const { o, who, p, r } = front, spec = o.drawn?.spec, at = toScene(o, p!.x, p!.z);
      let what = o.ours ? 'ours' : 'arm';
      if (o.name === 'andromeda') what = r < MIDDLE ? 'middle' : dustAt(spec!, p!.x, p!.z) > DUSTY ? 'dust' : r < GOLD ? 'star' : r > RING[0] && r < RING[1] ? 'ring' : 'arm';
      else if (o.name === 'triangulum' && r < 0.1) what = 'middle';
      return touched(what, o.name, at, who, p!.x, p!.z, r);
    }
    // A stream: the nearest piece of it on the screen.
    let least = Infinity, stream: Touched | null = null;
    for (const s of w.strands) if ((levels[s.card] ?? 0) > s.nth) s.path.forEach((p, i) => { const seen = under.see(p), wide = s.wide[0] + ((s.wide[1] - s.wide[0]) * i) / s.path.length, miss = seen.away - 1.1 * wide * seen.unit; if (miss < under.slack && miss < least) { least = miss; stream = touched(s.gas ? 'hydrogen' : 'stream', s.name, p.clone(), -1); } });
    if (stream) return stream;
    // The dark, with its gas: where the finger's line of sight passes nearest to a large galaxy.
    let best2: { p: THREE.Vector3; d: number } | null = null;
    for (const o of all) if (o.small < 0) { const p = ray.closestPointToPoint(o.at, new V()), d = p.distanceTo(o.at) / (o.scale * EDGE); if (!best2 || d < best2.d) best2 = { p, d }; }
    return touched('gas', '', best2!.p, -1);
  }

  // ── what answers ──
  const HOSTS: Record<string, string> = { ours: 'milky-way', andromeda: 'andromeda', triangulum: 'triangulum' };
  /** Those that can answer at all, in the order in which the levels of Local Group Coupling add
   *  them: the large ones, the Clouds, then the eight small ones. They answer before they are bought, too, as the
   *  pale spots they still are, so that every level is seen. */
  function able(): One[] {
    const large = ['andromeda', 'milky-way', 'triangulum'].map((n) => all[named(n)]), clouds = ['large-cloud', 'small-cloud'].map((n) => all[named(n)]);
    return [...large, ...clouds, ...bought.map((n) => all[named(n)])].filter(Boolean);
  }
  let bought: string[] = [];
  function answering(from: THREE.Vector3, but: One | null, everyone = false): One[] {
    const level = levels['Local Group Coupling'] ?? 0, near = (a: One, b: One) => a.at.distanceTo(from) - b.at.distanceTo(from), others = able().filter((o) => o !== but);
    const host = but && but.small >= 0 ? others.filter((o) => o.name === HOSTS[but.host]) : [], rest = others.filter((o) => !host.includes(o));
    const large = rest.filter((o) => o.big).sort(near), then = rest.filter((o) => !large.includes(o));
    const list = [...host, ...large, ...then];
    return (everyone || level >= 9 ? list : list.slice(0, 1 + level)).sort(near);
  }
  const secondsFor = (d: number) => { const [v, a] = TAP.gone; return (-v + Math.sqrt(v * v + 4 * a * Math.max(0, d))) / (2 * a); };

  function light(o: One, x: number, z: number, own: boolean, peak: number): void {
    const free = o.fronts.indexOf(null);
    if (free >= 0) o.fronts[free] = { x, z, age: 0, peak, own };
    else o.all.hit(0.3 * peak);
    o.since = 0;
  }
  /** A galaxy answers light that comes from there. */
  function answer(o: One, from: THREE.Vector3, much: number): void {
    if (!o.big) return o.all.hit(much);
    if (still) return o.all.hit(0.75 * much * (o.name === 'andromeda' ? TAP.andromeda : 1));
    const p = o.frame!.worldToLocal(from.clone()); p.y = 0; p.setLength(EDGE * 0.92);
    // Soon after another one it only shines on.
    if (o.since < 0.9) return o.all.hit(0.32 * much);
    light(o, p.x, p.z, false, much * (o.name === 'andromeda' ? TAP.andromeda : o.name === 'triangulum' ? TAP.triangulum : 1));
  }

  /** Light leaves a place: across the dark, to those that answer, and perhaps back. */
  function send(from: THREE.Vector3, who: One | null, much: number, everyone: boolean, again?: (seconds: number) => void): void {
    const to = answering(from, who, everyone);
    if (still) { for (const o of to) answer(o, from, much); return; }
    const free = gone.indexOf(null); if (free >= 0) gone[free] = { from: from.clone(), age: 0, peak: much };
    for (const o of to) { const far = o.at.distanceTo(from), rim = o.big ? 0.7 * o.scale * EDGE : 0; later.push({ at: clock + Math.max(0.35, secondsFor(far - rim)), go: () => answer(o, from, much) }); }
    if (again && has('Andromeda') && to.length) { const far = Math.max(...to.map((o) => o.at.distanceTo(from))); again(TAP.back.after * secondsFor(far)); }
  }
  /** The second, soft light at a touched place: the answers are back. */
  const comesBack = (where: { again: Swell }) => (seconds: number) => void later.push({ at: clock + seconds, go: () => where.again.hit(TAP.back.light) });

  /** Lights the touched thing at once. Answers with what the answers come back to. */
  function lights(t: Touched): { again: Swell } {
    const o = t.who >= 0 && t.what !== 'stranger' ? all[t.who] : null;
    if (t.what === 'small') { smallLit[o!.small].held = HELD; return { again: o!.all }; }
    if (t.what === 'cloud') { const p = placeIn(o!, o!.drawn!.heart?.x ?? 0, o!.drawn!.heart?.z ?? 0, PLACE.pink); o!.core.held = HELD; return p; }
    if (!o) { const { slot, fresh } = slotFor(spots, (i) => spots[i].at.distanceTo(t.at), 1.6, (s) => s.value > SPENT || s.held > 0 || s.again.value > SPENT); const s = spots[slot]; if (fresh) { s.at.copy(t.at); s.age = 0; s.value = 0; (air[slot].material as THREE.ShaderMaterial).uniforms.uShift.value.copy(thick(t.at)); s.again = new Swell(TAP.back.up, TAP.back.down); } s.held = HELD; s.gas = t.what !== 'stream'; return s; }
    if (t.what === 'middle') o.core.held = HELD;
    if (t.what === 'star') { const n = novae.reduce((a, b) => (b.age > a.age ? b : a)); if (!novae.some((m) => m.age < 0.5 && m.at.distanceTo(t.at) < 1)) { n.at.copy(t.at); n.age = 0; n.big = 0.85 + 0.3 * ((t.x * 7.3) % 1); } }
    return placeIn(o, t.x, t.z, o.ours ? 1 : t.what === 'middle' ? PLACE.middle : t.what === 'star' ? PLACE.old : t.what === 'pink' ? PLACE.pink : t.what === 'dust' ? PLACE.dust : PLACE.young);
  }
  function placeIn(o: One, x: number, z: number, what: number): Place {
    const busy = (p: Place) => p.value * sharePlaces > 0.16 || p.held > 0 || p.again.value > 0.1;
    const { slot, fresh } = slotFor(o.places, (i) => Math.hypot(o.places[i].x - x, o.places[i].z - z), 0.7, busy), p = o.places[slot];
    if (fresh) Object.assign(p, { x, z, what, value: 0, again: new Swell(TAP.back.up, TAP.back.down) });
    p.held = HELD; return p;
  }

  function leave(t: Touched, where: { again: Swell }): void {
    const o = t.who >= 0 ? all[t.who] : null; sinceGone = 0; waiting = null;
    if (o?.big && !still) light(o, t.x, t.z, true, o.name === 'triangulum' || o.ours ? 0.75 : 1);
    send(o ? toSceneOr(o, t) : t.at, o, 1, false, comesBack(where));
  }
  const toSceneOr = (o: One, t: Touched) => (o.big ? toScene(o, t.x, t.z) : o.at);
  let waitingAt: { again: Swell } | null = null;

  function touch(x: number, y: number, finger = false): Touched {
    const t = find(x, y, finger);
    if (t.what === 'stranger') { strangers[t.who].held = HELD; return t; }
    const where = lights(t);
    if (sinceGone >= TAP.gap) leave(t, where); else { waiting = t; waitingAt = where; }
    return t;
  }

  /** Something was bought: it comes in its own light, and all others answer it once. */
  function bought_(name: string): void { const o = all[named(name)]; if (!o) return; o.all.hit(1); if (o.big && !still) light(o, 0, 0, true, 0.8); send(o.at, o, 0.9, true); }

  /** How much of the window each large galaxy covers, from a few points of its disc. */
  let looked = 99, sharePicture = 1; const dot = new V(), side = new V();
  function look(): void {
    looked = 0; w.camera.updateMatrixWorld();
    for (const o of all) if (o.big) {
      o.frame!.updateWorldMatrix(true, false); const R = 0.72 * EDGE, seen = (x: number, z: number) => { dot.set(x, 0, z).applyMatrix4(o.frame!.matrixWorld).project(w.camera); return dot; };
      let inside = 0; for (let i = 0; i < 40; i++) { const r = R * Math.sqrt((i + 0.5) / 40), a = i * 2.4, p = seen(r * Math.cos(a), r * Math.sin(a)); if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1 && p.z < 1) inside++; }
      side.copy(seen(0, 0)); const ax = seen(1, 0).clone().sub(side), az = seen(0, 1).clone().sub(side);
      o.covers = Math.min(1, (inside / 40) * (Math.PI * R * R * Math.abs(ax.x * az.y - ax.y * az.x)) / 4);
    }
  }
  const share = (was: number, sum: number, most: number, dt: number) => was + (Math.min(1, most / Math.max(sum, 1e-6)) - was) * Math.min(1, 14 * dt);
  const col = new THREE.Color(), HOT = new THREE.Color('#dfe9ff'), WARM = new THREE.Color('#ffcf8a'), RED = new THREE.Color('#ff7a5c');

  function step(dt: number): void {
    clock += dt; sinceGone += dt;
    if (waiting && waitingAt && sinceGone >= TAP.gap) leave(waiting, waitingAt);
    for (let i = later.length - 1; i >= 0; i--) if (later[i].at <= clock) later.splice(i, 1)[0].go();
    if ((looked += dt) > 0.5) look();
    let picture = 0;
    // Between the galaxies.
    let sum = 0; const bright: number[] = [];
    gone.forEach((g, i) => { if (!g) { bright[i] = 0; return; } g.age += dt; const far = TAP.gone[0] * g.age + TAP.gone[1] * g.age ** 2; if (far > 95) { gone[i] = null; bright[i] = 0; return; } between.uGoneFrom.value[i].set(g.from.x, g.from.y, g.from.z, far); bright[i] = g.peak * smoothstep(far, 1.5, 9) * (1 - smoothstep(far, 45, 92)); sum += bright[i]; });
    shareGone = share(shareGone, sum, TAP.togetherGone, dt); picture += 0.12 * sum * shareGone; bright.forEach((b, i) => { between.uGoneLight.value[i] = b * shareGone * sharePicture * TAP.gas; });
    // Places in the galaxies.
    let places = 0; for (const o of all) for (const p of o.places) { stepLit(p, dt, still ? 1.2 : TAP.fades, still ? 7 : TAP.rises); p.again.step(dt); places += p.value; }
    sharePlaces = share(sharePlaces, places, TAP.togetherPlaces, dt);
    all.forEach((o) => {
      o.since += dt; o.all.step(dt); stepLit(o.core, dt, TAP.fades, still ? 7 : 14);
      if (o.small >= 0) { stepLit(smallLit[o.small], dt, TAP.fades, still ? 7 : TAP.rises); const k = Math.min(1, Math.max(smallLit[o.small].value, 0.8 * o.all.value)); smallTap.value[o.small >> 2].setComponent(o.small & 3, k); w.small[o.small].light?.(k); return; }
      const lit_ = (p: Place) => Math.min(1, p.value * sharePlaces + p.again.value * (1 - p.value));
      let on = o.all.value > 0 || o.core.value > 0.002, sumF = 0; const f = o.fronts.map((n, i) => {
        if (!n) return null; n.age += dt; const far = n.own ? TAP.own[0] * n.age + TAP.own[1] * n.age ** 2 : (o.ours ? 9 : TAP.answer) * n.age, reach = n.own ? (o.ours ? 13 : TAP.reach) : o.ours ? 17 : 2 * o.scale * EDGE + 4;
        if (far >= reach) { o.fronts[i] = null; return null; }
        const k = n.peak * smoothstep(n.age, 0, n.own ? 0.16 : 0.45) * ((1 - (far / reach) ** 2.2) ** 1.2 / (n.own ? 1 + (far / TAP.thins) ** 2 : 1)); sumF += k; return { n, far: far / o.scale, k }; });
      o.share = share(o.share, sumF, TAP.together, dt); picture += o.covers * (0.5 * o.all.value + o.share * f.reduce((s, q) => s + (q ? q.k * Math.min(1, (q.far * o.scale) / 7) : 0), 0)); if (sumF > 0) on = true; if (o.places.some((p) => p.value > 0.002 || p.again.value > 0.002)) on = true;
      if (o.ours) {
        const { uWave, uWaveFront, uPlace, uAnswers } = w.ours.light, waves = uWave.value as THREE.Vector4[], pl = uPlace.value as THREE.Vector4[]; oursMore.value = TAP.ours;
        (uWaveFront.value as THREE.Vector3).set(still ? 7 : 1.2, still ? 7 : 4.5, 0);
        waves.forEach((v, i) => { const q = f[i]; if (i === waves.length - 1 && o.all.value > 0) v.set(0, 0, still ? 3 : 4.6, 0.8 * o.all.value); else if (q) v.set(q.n.x, q.n.z, q.far, q.k * o.share); else v.w = 0; });
        pl.forEach((v, i) => { const p = o.places[i]; if (p) v.set(p.x, p.z, lit_(p), 1); else v.z = 0; }); uAnswers.value = on ? 1 : 0; return;
      }
      const u = o.drawn!.tap; u.uTapOn.value = on ? 1 : 0; u.uTapAll.value = Math.max(o.all.value * (o.covers ? sharePicture : 1), 1.5 * o.core.value * (o.big ? 0 : 1)); if (!on) { u.uTapHow.value.w = 0; return; }
      u.uTapDeep.value.set(TAP.deep[0] / o.scale, TAP.deep[1] / o.scale, TAP.deep[2]); u.uTapHow.value.set(TAP.how[0], TAP.how[1], TAP.how[2], o.core.value);
      u.uTapFront.value.forEach((v, i) => { const q = f[i]; if (q) v.set(q.n.x, q.n.z, q.far, q.k * o.share * sharePicture); else v.w = 0; });
      u.uTapPlace.value.forEach((v, i) => { const p = o.places[i]; v.set(p.x, p.z, lit_(p), p.what); });
    });
    sharePicture = share(sharePicture, picture, TAP.picture, dt);
    // Places between them.
    let sumS = 0; for (const s of spots) { stepLit(s, dt, 1.0, still ? 7 : TAP.rises); s.again.step(dt); s.age += dt; sumS += s.value; } shareSpots = share(shareSpots, sumS, 1.4, dt);
    spots.forEach((s, i) => { const k = Math.min(1, s.value * shareSpots + s.again.value * (1 - s.value)); between.uSpot.value[i].set(s.at.x, s.at.y, s.at.z, k); const m = air[i], u = (m.material as THREE.ShaderMaterial).uniforms; m.visible = s.gas && k > 0.004; m.position.copy(s.at); u.uLight.value = k; const depth = Math.max(4, -s.at.clone().applyMatrix4(w.camera.matrixWorldInverse).z), unit = (w.camera.projectionMatrix.elements[5] * w.window.height) / 2 / depth; u.uSize.value = ((0.32 * Math.min(w.window.width, w.window.height)) / unit) * (still ? 1.1 : 0.85 + 0.35 * (1 - Math.exp(-s.age / 0.9))); });
    strangers.forEach((s, i) => { stepLit(s, dt, 1.1, still ? 7 : TAP.rises); w.strangers[i].light(s.value); });
    (stars.material as THREE.ShaderMaterial).uniforms.uHalfH.value = (w.window.height * w.window.pixels) / 2;
    novae.forEach((n, i) => { n.age += dt; const up = still ? smoothstep(n.age, 0, 0.4) : 1 - Math.exp(-n.age * 24), k = n.age > 6 ? 0 : up * Math.exp(-n.age / 1.5) * n.big * TAP.nova; col.copy(HOT).lerp(WARM, smoothstep(n.age, 0.25, 1.4)).lerp(RED, smoothstep(n.age, 1.4, 3.6)); n.at.toArray(at3, 3 * i); col.multiplyScalar(k * 1.6).toArray(col3, 3 * i); size1[i] = k > 0.004 ? 2.1 : 0; });
    for (const k of ['position', 'aCol', 'aSize']) nova.getAttribute(k).needsUpdate = true;
  }

  return {
    find, touch, step, bought: bought_,
    /** For scripts: what of their light all have just now, and how much each covers. */
    get now() { return { sharePicture, shareGone, sharePlaces, covers: Object.fromEntries(all.filter((o) => o.covers).map((o) => [o.name, +o.covers.toFixed(3)])) }; },
    /** Which upgrades are owned, and which small galaxies the levels of Dwarf Galaxies are. */
    own(l: Levels, dwarfs: readonly string[]) { levels = l; bought = [...dwarfs]; },
    set still(on: boolean) { still = on; }, get still() { return still; },
    /** Nothing lit and nothing on its way: for scripts. */
    clear() { later.length = 0; waiting = null; sinceGone = Infinity; gone.fill(null); for (const o of all) { o.fronts.fill(null); o.all = new Swell(); o.core = lit(); o.since = 99; o.places = Array.from({ length: PLACES }, place); } smallLit.forEach((l) => { l.value = l.held = 0; }); strangers.forEach((l) => { l.value = l.held = 0; }); spots.forEach((s) => Object.assign(s, lit(), { again: new Swell(TAP.back.up, TAP.back.down) })); novae.forEach((n) => { n.age = 99; }); step(0); },
    /** For scripts: who would answer a tap there, and after how many seconds. */
    plan: (x: number, y: number) => { const t = find(x, y, true), o = t.who >= 0 && t.what !== 'stranger' ? all[t.who] : null, from = o ? toSceneOr(o, t) : t.at; return { what: `${t.what} ${t.name}`, who: answering(from, o).map((q) => [q.name, +secondsFor(q.at.distanceTo(from)).toFixed(2)]) }; },
    numbers: TAP, able: () => able().map((o) => o.name), who: () => all.map((o) => [o.name, o.at.toArray()] as const),
  };
}
export type Tapping = ReturnType<typeof createTapping>;
