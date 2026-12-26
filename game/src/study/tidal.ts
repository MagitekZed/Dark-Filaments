// study/tidal.ts — Andromeda's streams of old stars, after the published map (PAndAS: McConnachie
// et al. 2018, arXiv 1810.08234, figure 12). The numbers are the middle lines of its outlined
// shapes, read off the figure by eye: degrees east and north of Andromeda, and how wide.
//
// How far behind or in front of Andromeda (kpc): measured for the Giant Stream (McConnachie 2003,
// Conn 2016) and for C and D (794 to 862 and 758 to 868 kpc, Conn 2016). For Stream A and the
// shelves it is a sketch. Nothing here is drawn as a glow of its own: fine gold stars, and only
// so much light under them that they hold together.

import * as THREE from 'three';
import * as G from '../scene/components/galaxy/galaxyShaders';
import { gaussian, seeded } from '../scene/components/seeded';
import { additive, Dots } from './disc';
import { between, TAP_BETWEEN } from './tapLight';
import { SEEN_PAST, veils } from './veil';

const val = <T>(value: T) => ({ value });
type Point = readonly [east: number, north: number, behind: number, wide: number];
export interface Tidal { name: string; line: readonly Point[]; stars: number; bright: number; rich: number; seed: number; around?: 'triangulum' }
/** In the order they are bought. */
export const TIDAL: readonly Tidal[] = [
  { name: 'Stream D', line: [[2.5, 1.5, -10, 0.3], [3.05, 0, 0, 0.35], [2.7, -1.5, 10, 0.35], [1.9, -2.7, 20, 0.3]], stars: 2300, bright: 1, rich: 0.35, seed: 3 },
  { name: 'Stream C, the richer part', line: [[2.7, 1.5, 0, 0.35], [3.5, 0.7, 5, 0.4], [3.95, -1.3, 15, 0.45], [3.75, -2.8, 28, 0.4], [3.1, -3.9, 40, 0.3]], stars: 2700, bright: 1.05, rich: 0.75, seed: 5 },
  { name: 'Eastern Shelf', line: [[1.15, 1.85, -26, 0.35], [1.75, 1.55, -30, 0.45], [2.0, 0.9, -30, 0.45], [1.8, 0.3, -26, 0.4], [1.4, -0.05, -20, 0.3]], stars: 2600, bright: 1.1, rich: 0.9, seed: 7 },
  { name: 'Western Shelf', line: [[-0.35, 1.6, -40, 0.3], [-1.1, 1.45, -46, 0.4], [-1.75, 0.8, -48, 0.45], [-1.95, 0, -44, 0.4], [-1.75, -0.5, -40, 0.3]], stars: 2600, bright: 1.1, rich: 0.9, seed: 9 },
  { name: 'Triangulum Stream', line: [[11.9, -12.5, 0, 0.45], [11.75, -11.6, 0, 0.5], [11.5, -10.9, 0, 0.45], [11.35, -10.05, 0, 0.3], [11.2, -9.2, 0, 0.45], [10.8, -8.5, 0, 0.55], [10.3, -8.0, 0, 0.45]], stars: 2800, bright: 1.05, rich: 0.5, seed: 11, around: 'triangulum' },
  { name: 'North-East Structure', line: [[1.35, 2.3, -50, 0.45], [1.65, 2.7, -54, 0.6], [1.95, 3.05, -56, 0.5]], stars: 1900, bright: 1, rich: 0.6, seed: 13 },
  { name: 'Stream C, the poorer part', line: [[2.3, 1.9, 60, 0.35], [3.3, 1.2, 62, 0.4], [3.6, -0.6, 60, 0.5], [3.55, -2.3, 54, 0.5], [2.9, -3.6, 48, 0.4]], stars: 2300, bright: 0.95, rich: 0.2, seed: 15 },
  { name: 'Stream A', line: [[6.1, -3.0, 0, 0.3], [6.6, -4.3, 0, 0.45], [6.4, -5.7, 0, 0.5], [5.4, -7.1, 0, 0.35]], stars: 2100, bright: 0.95, rich: 0.15, seed: 17 },
  { name: 'Giant Stellar Stream', line: [[-0.55, 1.1, -32, 0.45], [-0.15, 0.1, -14, 0.5], [0.3, -1.3, 8, 0.6], [0.75, -2.6, 35, 0.85], [1.3, -3.9, 74, 1.1], [1.9, -5.4, 110, 1.3]], stars: 9000, bright: 1.3, rich: 1, seed: 19 },
];
const KPC_A_DEGREE = 13.54;
const VS = G.VS_POINT.replace('void main() { put(position, uGain); }', /* glsl */ `attribute float aAlong; uniform float uShown;
${TAP_BETWEEN}
${SEEN_PAST}
void main() { vec2 tap = tapBetween(position, 1.5 * sin(position.x * 1.7 + position.z)); put(position, uGain * (1.0 + 1.6 * tap.x + 2.4 * tap.y) * (0.85 + 0.15 * seenPast(position)) * (1.0 - smoothstep(uShown * 1.3 - 0.3, uShown * 1.3, aAlong))); }`);

/** \`m31\`, \`m33\`: where the two stand; \`units\`: units in one kpc at the size the large galaxies are drawn. */
export function createTidal(m31: THREE.Vector3, m33: THREE.Vector3, sky31: { away: THREE.Vector3; north: THREE.Vector3; east: THREE.Vector3 }, units: number) {
  const group = new THREE.Group(), halfH = val(1), p = new THREE.Vector3(), OLD = ['#ffd9a0', '#ffc67c', '#ffe9cc', '#f6a95e'], POOR = ['#ffe6c4', '#ffeeda', '#ffd6a2', '#fff4e6'];
  // The galaxies are drawn eight times too large, so what lies around them is moved outward, each
  // in its true direction; what is farther out in truth is farther out here.
  const out = (kpc: number) => 1.45 * kpc ** 0.46;
  const place = (s: Tidal, [e, n, b]: readonly [number, number, number]) => {
    if (s.around) { p.set(0, 0, 0).addScaledVector(sky31.east, (e - 11.35) * 14.99).addScaledVector(sky31.north, (n + 10.08) * 14.99).addScaledVector(sky31.away, b); const far = p.length(); return p.setLength(Math.min(far * units, 2.6 * Math.max(0.01, far) ** 0.36)).add(m33).clone(); }
    p.set(0, 0, 0).addScaledVector(sky31.east, e * KPC_A_DEGREE).addScaledVector(sky31.north, n * KPC_A_DEGREE).addScaledVector(sky31.away, b); return p.setLength(out(p.length())).add(m31).clone();
  };
  let count = 0;
  const all = TIDAL.map((s) => {
    const rand = seeded(700 + s.seed), curve = new THREE.CatmullRomCurve3(s.line.map(([e, n, b]) => new THREE.Vector3(e, n, b)), false, 'centripetal'), stars = new Dots(), soft = new Dots(), t1: number[] = [], t2: number[] = [], c = new THREE.Vector3();
    const wide = (t: number) => { const k = t * (s.line.length - 1), i = Math.min(s.line.length - 2, Math.floor(k)); return s.line[i][3] + (s.line[i + 1][3] - s.line[i][3]) * (k - i); };
    // Knots and thin places along it, and a narrow heart inside a wide loose body.
    const dense = (t: number) => (0.55 + 0.3 * Math.sin(t * 23 + s.seed) * Math.sin(t * 9.1 + s.seed * 2) + 0.15 * Math.sin(t * 51 + s.seed)) * Math.min(1, 9 * t + 0.25) * Math.min(1, 6 * (1 - t) + 0.12);
    const pick = (many: number, spread: number, add: (q: THREE.Vector3, t: number) => void) => { for (let i = 0; i < many; i++) { const t = rand(); if (rand() > dense(t)) continue; curve.getPoint(t, c); const w = 0.5 * wide(t) * spread * (rand() < 0.62 ? 0.42 : 1); add(place(s, [c.x + gaussian(rand) * w, c.y + gaussian(rand) * w, c.z + gaussian(rand) * w * KPC_A_DEGREE]), t); } };
    pick(s.stars * 2.6, 1, (q, t) => { const hue = rand() < s.rich ? OLD : POOR; stars.add(q.x, q.y, q.z, hue[Math.floor(rand() * 4)], s.bright * (0.24 + 0.6 * rand() ** 3 + 1.5 * rand() ** 18), 0.021 + 0.018 * rand() ** 8); t1.push(t); });
    pick(150, 0.55, (q, t) => { soft.add(q.x, q.y, q.z, s.rich > 0.5 ? '#ffc27a' : '#ffdcae', 0.0022 * s.bright, 1.3); t2.push(t); });
    const g = new THREE.Group(), gain = val(1), shown = val(1); g.name = s.name;
    for (const [d, t, fs, min] of [[soft, t2, G.FS_GLOW, 2], [stars, t1, G.FS_STAR, 2]] as const) { const geo = d.geometry(); geo.setAttribute('aAlong', new THREE.Float32BufferAttribute(t as number[], 1)); const o = new THREE.Points(geo, additive(VS, fs, { uHalfH: halfH, uGain: gain, uMinPx: val(min), uShown: shown, ...between, ...veils })); o.frustumCulled = false; g.add(o); count += d.size.length; }
    group.add(g);
    return { name: s.name, group: g, middle: place(s, [...curve.getPoint(0.5).toArray()] as [number, number, number]), line: [0, 0.25, 0.5, 0.75, 1].map((t) => place(s, [...curve.getPoint(t).toArray()] as [number, number, number])), gain: (k: number) => { gain.value = k; }, show: (k: number) => { shown.value = k; g.visible = k > 0; } };
  });
  return { group, all, count, setHeight: (h: number) => { halfH.value = h; }, gain: (k: number) => all.forEach((s) => s.gain(k)), show: (levels: number) => all.forEach((s, i) => s.show(Math.min(1, Math.max(0, levels - i)))) };
}
