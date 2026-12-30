// localGroup/tidalStreams.ts — Tidal Streams: nine real streams of old stars, one for each level, eight
// around Andromeda and one around Triangulum, after the published map (PAndAS: McConnachie et al. 2018,
// arXiv 1810.08234, figure 12). The numbers are the middle lines of its outlined shapes, read off the
// figure by eye. Stream B has no outline there, because its edge is hard to tell. It is drawn from the
// two ends and the width its finders give (Ibata et al. 2007, arXiv 0704.1318; Chapman et al. 2008,
// arXiv 0808.0755).
//
// Not each is a small galaxy drawn out into a band: the Eastern Shelf is a shell of the galaxy that left the
// Giant Stream, the Triangulum Stream is made of Triangulum's own outer stars, and those of the North-East
// Structure were probably thrown out of Andromeda's own disc.
//
// Of the known ones these can be seen in the last view, on a phone and on a wide window. The Western
// Shelf would lie over Andromeda's gold, gold on gold.
//
// How far behind or in front of Andromeda they are is measured for the Giant Stream (McConnachie 2003,
// Conn 2016) and for C and D (Conn 2016). For Streams A and B, the shelf and the North-East Structure it
// is a sketch. Nothing here is drawn as a glow of its own: fine gold stars, and only so much light under
// them that they hold together.
//
// The stars go along their stream at their true pace (flowing.ts), the glow under them stays. Known is only
// that those of the Giant Stream fall in to Andromeda, past its middle and out on our side (Fardal 2013, arXiv
// 1307.3219), and that those of the Eastern Shelf come out of Andromeda, turn at its outer edge and fall back
// (Escala 2022, arXiv 2203.16675). Here they turn at its inner edge, too, where in truth they fall on through
// Andromeda. That B, C and D come in is concluded from how fast their stars come toward us and which end is
// nearer. Which way A, the North-East Structure and Triangulum's go is chosen.

import * as THREE from 'three';
import * as G from '../galaxy/galaxyShaders';
import { KPC } from '../galaxy/satellites';
import { PointTable } from '../pointTable';
import { gaussian, seeded } from '../seeded';
import { STEADY } from '../steady';
import { ON_ITS_WAY, roundsIn, wayOf, type Flow } from './flowing';
import { ANDROMEDA_SKY } from './members';
import { paint, put, slowly, val } from './paint';
import { ANDROMEDA_AT, skyAxes, TRIANGULUM_AT } from './places';
import type { Shared } from './shared';
import { TAP_BETWEEN } from './tapLight';
import { SEEN_PAST } from './veil';

/** Degrees east and north of Andromeda, kpc behind it, degrees wide. */
type Point = readonly [east: number, north: number, behind: number, wide: number];
interface Tidal {
  name: string;
  line: readonly Point[];
  /** Seconds in which its stars go all of it, at the pace of T5, and which way: back is from the last point to the
   *  first. Those of a shell go out from Andromeda and back in so many. */
  seconds: number;
  flow: Flow | 'shell';
  stars: number;
  bright: number;
  /** How rich in metals, and so how golden, its stars are. */
  rich: number;
  seed: number;
  aroundTriangulum?: boolean;
}
/** In the order in which they are bought. */
const TIDAL: readonly Tidal[] = [
  { name: 'Stream D', line: [[2.5, 1.5, -10, 0.3], [3.05, 0, 0, 0.35], [2.7, -1.5, 10, 0.35], [1.9, -2.7, 20, 0.3]], seconds: 310, flow: 'back', stars: 2300, bright: 1, rich: 0.35, seed: 3 },
  { name: 'Stream C, the richer part', line: [[2.7, 1.5, 0, 0.35], [3.5, 0.7, 5, 0.4], [3.95, -1.3, 15, 0.45], [3.75, -2.8, 28, 0.4], [3.1, -3.9, 40, 0.3]], seconds: 410, flow: 'back', stars: 2700, bright: 1.05, rich: 0.75, seed: 5 },
  { name: 'Eastern Shelf', line: [[1.15, 1.85, -26, 0.35], [1.75, 1.55, -30, 0.45], [2.0, 0.9, -30, 0.45], [1.8, 0.3, -26, 0.4], [1.4, -0.05, -20, 0.3]], seconds: 140, flow: 'shell', stars: 2600, bright: 1.1, rich: 0.9, seed: 7 },
  { name: 'Stream B', line: [[5.15, -2.1, 0, 0.45], [4.75, -2.9, 0, 0.55], [4.1, -3.9, 0, 0.55], [3.0, -5.0, 0, 0.45]], seconds: 220, flow: 'back', stars: 2600, bright: 1.05, rich: 0.55, seed: 9 },
  { name: 'Triangulum Stream', line: [[11.9, -12.5, 0, 0.45], [11.75, -11.6, 0, 0.5], [11.5, -10.9, 0, 0.45], [11.35, -10.05, 0, 0.3], [11.2, -9.2, 0, 0.45], [10.8, -8.5, 0, 0.55], [10.3, -8.0, 0, 0.45]], seconds: 830, flow: 'both', stars: 2800, bright: 1.05, rich: 0.5, seed: 11, aroundTriangulum: true },
  { name: 'North-East Structure', line: [[1.35, 2.3, -50, 0.45], [1.65, 2.7, -54, 0.6], [1.95, 3.05, -56, 0.5]], seconds: 240, flow: 'on', stars: 1900, bright: 1, rich: 0.6, seed: 13 },
  { name: 'Stream C, the poorer part', line: [[2.3, 1.9, 60, 0.35], [3.3, 1.2, 62, 0.4], [3.6, -0.6, 60, 0.5], [3.55, -2.3, 54, 0.5], [2.9, -3.6, 48, 0.4]], seconds: 390, flow: 'back', stars: 2300, bright: 0.95, rich: 0.2, seed: 15 },
  { name: 'Stream A', line: [[6.1, -3.0, 0, 0.3], [6.6, -4.3, 0, 0.45], [6.4, -5.7, 0, 0.5], [5.4, -7.1, 0, 0.35]], seconds: 420, flow: 'back', stars: 2100, bright: 0.95, rich: 0.15, seed: 17 },
  { name: 'Giant Stellar Stream', line: [[-0.55, 1.1, -32, 0.45], [-0.15, 0.1, -14, 0.5], [0.3, -1.3, 8, 0.6], [0.75, -2.6, 35, 0.85], [1.3, -3.9, 74, 1.1], [1.9, -5.4, 110, 1.3]], seconds: 580, flow: 'back', stars: 9000, bright: 1.3, rich: 1, seed: 19 },
];

/** At Andromeda's distance; and at Triangulum's, which stands so many degrees east and north of it. */
const KPC_A_DEGREE = 13.54, KPC_A_DEGREE_THERE = 14.99, TRIANGULUM_IS = [11.35, -10.08] as const;
const sky = skyAxes(ANDROMEDA_SKY);
/** From the middle of its galaxy, in kpc. */
function trulyAt({ aroundTriangulum }: Tidal, east: number, north: number, behind: number): THREE.Vector3 {
  const k = aroundTriangulum ? KPC_A_DEGREE_THERE : KPC_A_DEGREE, [e, n] = aroundTriangulum ? TRIANGULUM_IS : [0, 0];
  return new THREE.Vector3().addScaledVector(sky.east, (east - e) * k).addScaledVector(sky.north, (north - n) * k).addScaledVector(sky.away, behind);
}
/** The galaxies are drawn eight times too large, so what lies around them is moved outward, each in its
 *  true direction; what is farther out in truth is farther out here: x times the distance to the power of y, but
 *  not more than z times the distance. The shader does the same, or a stream would change as it flows. */
const outward = ({ aroundTriangulum }: Tidal) => (aroundTriangulum ? new THREE.Vector3(2.6, 0.36, 1 / KPC) : new THREE.Vector3(1.45, 0.46, 1e6));
const hostOf = ({ aroundTriangulum }: Tidal) => (aroundTriangulum ? TRIANGULUM_AT : ANDROMEDA_AT);
function drawnFrom(s: Tidal, east: number, north: number, behind: number): THREE.Vector3 {
  const p = trulyAt(s, east, north, behind), { x, y, z } = outward(s);
  return p.multiplyScalar(Math.min(z, x * Math.max(0.01, p.length()) ** (y - 1))).add(hostOf(s));
}
const curveOf = (s: Tidal) => new THREE.CatmullRomCurve3(s.line.map(([e, n, b]) => new THREE.Vector3(e, n, b)), false, 'centripetal');

/** For taps and for the narrator's lines: a few places along each. */
export const TIDAL_LINES = TIDAL.map((s) => {
  const curve = curveOf(s);
  return { name: s.name, line: [0, 0.25, 0.5, 0.75, 1].map((t) => drawnFrom(s, ...curve.getPoint(t).toArray())) };
});

// ── their stars ─────────────────────────────────────────────────────────────

const OLD = ['#ffd9a0', '#ffc67c', '#ffe9cc', '#f6a95e'], POOR = ['#ffe6c4', '#ffeeda', '#ffd6a2', '#fff4e6'];
const AT_A_TIME = 1500;
interface StreamPoints {
  stars: THREE.BufferGeometry;
  soft: THREE.BufferGeometry;
  way: ReturnType<typeof wayOf>['uniforms'];
}
function* pointsOf(s: Tidal): Generator<void, StreamPoints> {
  const rand = seeded(700 + s.seed), curve = curveOf(s), c = new THREE.Vector3();
  const wide = (t: number) => {
    const k = t * (s.line.length - 1), i = Math.min(s.line.length - 2, Math.floor(k));
    return THREE.MathUtils.lerp(s.line[i][3], s.line[i + 1][3], k - i);
  };
  // Knots and thin places along it, and a narrow heart inside a wide loose body.
  const dense = (t: number) => (0.55 + 0.3 * Math.sin(t * 23 + s.seed) * Math.sin(t * 9.1 + s.seed * 2) + 0.15 * Math.sin(t * 51 + s.seed)) * Math.min(1, 9 * t + 0.25) * Math.min(1, 6 * (1 - t) + 0.12);
  const table = new PointTable(), soft = new PointTable(), going: number[] = [], lying: number[] = [];
  const shell = s.flow === 'shell', own = seeded(1700 + s.seed); // the places are drawn from `rand` alone, or every star would stand elsewhere
  const way = wayOf((t) => {
    curve.getPoint(t, c);
    const { x, y, z } = trulyAt(s, c.x, c.y, c.z);
    return new THREE.Vector4(x, y, z, 0.5 * wide(t) * KPC_A_DEGREE);
  }, s.flow === 'shell' ? 'on' : s.flow, dense);
  /** Somewhere in it, or nowhere if it is thin there: how far off its middle, in widths. */
  const somewhere = (spread: number): { p: THREE.Vector3; t: number; loose: number } | null => {
    const t = rand();
    if (rand() > dense(t)) return null;
    curve.getPoint(t, c);
    const loose = spread * (rand() < 0.62 ? 0.42 : 1), w = 0.5 * wide(t) * loose, { x, y, z, w: across } = way.middle(t);
    return { p: trulyAt(s, c.x + gaussian(rand) * w, c.y + gaussian(rand) * w, c.z + gaussian(rand) * w * KPC_A_DEGREE).sub(new THREE.Vector3(x, y, z)).divideScalar(across), t, loose };
  };
  for (let i = 0; i < s.stars * 2.6; i++) {
    const at = somewhere(1);
    if (at) {
      const hue = rand() < s.rich ? OLD : POOR;
      table.add(at.p, hue[Math.floor(rand() * 4)], s.bright * (0.24 + 0.6 * rand() ** 3 + 1.5 * rand() ** 18), 0.021 + 0.018 * rand() ** 8);
      // A star of a shell stays at its place along the edge and swings across it, no two in the same time.
      if (shell) going.push(way.share(at.t), 0, roundsIn(s.seconds * (0.6 + 0.8 * own())), at.loose * gaussian(own));
      else going.push(...way.go(at.t, s.seconds * (0.9 + 0.2 * own())), 0, 0);
    }
    if (i % AT_A_TIME === AT_A_TIME - 1) yield;
  }
  for (let i = 0; i < 150; i++) {
    const at = somewhere(0.55);
    if (!at) continue;
    soft.add(at.p, s.rich > 0.5 ? '#ffc27a' : '#ffdcae', 0.0022 * s.bright, 1.3);
    lying.push(way.share(at.t), 0, 0, 0);
  }
  const whole = (t: PointTable, go: number[]) => t.geometry().setAttribute('aGo', new THREE.Float32BufferAttribute(go, 4));
  return { stars: whole(table, going), soft: whole(soft, lying), way: way.uniforms };
}
export const TIDAL_POINTS = TIDAL.map((s) => slowly(() => pointsOf(s)));

const VERTEX = G.VS_POINT.replace('void main() { put(position, uGain); }', /* glsl */ `uniform float uShown, uStill;
uniform vec3 uHost, uOutward;
${ON_ITS_WAY}
${STEADY}
${TAP_BETWEEN}
${SEEN_PAST}
void main() {
  vec2 how;
  vec4 way = onItsWay(how);
  vec3 p = way.xyz + position * way.w;
  if (aGo.z > 0.0) {
    // In a shell: as from the side of a circle, so that the edge stays as thick as it is.
    vec3 up = normalize(way.xyz);
    float a = 6.283185 * fract(aGo.z * uRound);
    p += up * way.w * (dot(position, up) * (cos(a) - 1.0) + aGo.w * sin(a));
  }
  p = uHost + p * min(uOutward.z, uOutward.x * pow(max(0.01, length(p)), uOutward.y - 1.0));
  vec2 tap = tapAlong(p);
  // It comes from its one end to the other.
  float there = mix(1.0 - smoothstep(uShown * 1.3 - 0.3, uShown * 1.3, how.x), uShown, uStill);
  put(p, uGain * (1.0 + 1.6 * tap.x + 2.4 * tap.y) * (0.85 + 0.15 * seenPast(p)) * there * how.y);
  steady();
}`);

export function createTidalStreams(into: THREE.Object3D, order: number, shared: Shared) {
  const uHalfH = val(1), uGain = val(1);
  const streams = TIDAL.map((s, i) => {
    const group = new THREE.Group(), uShown = val(0), { stars, soft, way } = TIDAL_POINTS[i].get();
    group.name = s.name;
    group.renderOrder = order;
    into.add(group);
    for (const [g, fragment] of [[soft, G.FS_GLOW], [stars, G.FS_STAR]] as const) put(group, new THREE.Points(g, paint(VERTEX, fragment, { ...shared, ...way, uHost: val(hostOf(s)), uOutward: val(outward(s)), uHalfH, uGain, uMinPx: val(2), uShown })));
    return { group, uShown };
  });
  return {
    show(each: readonly number[], light: number) {
      uGain.value = light;
      streams.forEach(({ group, uShown }, i) => {
        uShown.value = each[i];
        group.visible = each[i] > 0;
      });
    },
    sized(half: number) {
      uHalfH.value = half;
    },
  };
}
