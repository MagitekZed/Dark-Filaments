// localGroup/tapSends.ts — which motes a tap in T6 throws, and which the other galaxies send to it: one
// table for whatever can be touched. PURE. The ways they go: feedback/throws.ts. What is touched:
// tapFind.ts. Who answers, and when: tapping.ts.
//
// Gas goes up and comes back, and where it lands a star lights. In the dark it first draws together into one
// drop, and that falls to the nearest great galaxy. What another galaxy sends sets out at the edge of the
// gas around it, not among its stars, and comes in the color of its home.
//
// How many they are, how large, how far they fly and how long: the owner has tried it out and chosen it (2026-12-30).
//
// Unit-tested in src/test/engine/t6_tap.test.ts.

import { Vector3 } from 'three';
import { wayAt, type Sent } from '../../feedback/handful';
import { between, type Rgb } from '../../feedback/mote';
import {
  acrossThePicture, beside, circling, drawnOut, FAINT, FALLS_FAR, flung, fromAround, landing, many, mote, NEWBORN, OLD_STAR, outAndBack, REDDENED, ROUND, spread,
  type Axes, type Back, type Curve, type Hand, type Look, type Span,
} from '../../feedback/throws';
import { least, type UnderFinger } from '../../feedback/touch';
import { EDGE } from './discPoints';
import { DWARFS, LONG } from './dwarfs';
import { dustAt } from './tapDust';
import { RING, toScene, type Large, type TapWorld, type Touched } from './tapFind';

/** One tap, as tapping.ts found it. */
export interface Tap extends Pick<Hand, 'eye' | 'hand' | 'window'> {
  world: TapWorld;
  touched: Touched;
  under: UnderFinger<never>;
  /** It hides what is under it. */
  finger: boolean;
  /** How many motes the hand holds. */
  many: number;
  /** What is touched was not bought yet, and is only a pale galaxy. */
  pale: boolean;
}
/** Where what the others send comes down: around a place, in a plane, so far from it in hands. */
export interface Goal {
  at: Vector3;
  plane: Axes;
  around: Span;
  /** The great galaxy it is in, if none was touched. */
  of?: Large;
}
interface Thrown {
  motes: Sent[];
  goal: Goal;
  /** In Andromeda's gold: the star that flares once the gas has fallen on it. */
  nova?: { at: Vector3; wait: number };
}

/** How many motes a tap throws if nobody is in a hurry. */
export const HANDFUL = 11;

// ── the table ───────────────────────────────────────────────────────────────
//
// Lengths in hands, times in seconds.

const IN_BLUE_ARMS: Rgb = [2.2, 0.19, 0.47];
/** Gas over the gold of old stars, where amber would be lost, and so would small ones. */
const OVER_GOLD: Rgb = [1.9, 0.42, 0.1], LARGE: Span = [0.0595, 0.091];
/** Dark red ones over the light of the ring have to be larger, too. */
const IN_DUST: Span = [0.049, 0.077];
/** Of a galaxy that is still pale. */
const PALE_GAS: Rgb = [0.55, 0.7, 0.95];
const IN_DISC: Back = { thrown: [1.125, 2.1], lift: [0.35, 0.8], far: [0.75, 1.785], outward: 2 / 3, seconds: [1.725, 3.3] };
/** Steeply up: a small fountain. */
const ON_PINK: Back = { ...IN_DISC, thrown: [1.2, 2.1], lift: [0.9, 0.99], outward: 6 / 7, seconds: [1.95, 3.3] };
/** Hardly larger than the thumb: they go out beyond its rim and fall back in. */
const IN_OURS: Back = { ...IN_DISC, thrown: [1.5, 2.1], far: [0.225, 0.75], seconds: [1.5, 2.85] };
const IN_CLOUD: Back = { ...IN_OURS, thrown: [1.2, 1.95], far: [0.15, 0.6] };
const OF_SMALL = { thrown: [0.675, 1.725], lift: [-0.5, 0.5] } as const;
/** Being pulled apart, with two tails; and how far out along them, in units. */
const TORN: Record<string, number> = { 'NGC 147': 4.2, 'Antlia II': 5.2 };
const TORN_OFF: { far: Span; loose: number; seconds: Span } = { far: [0.6, 2.1], loose: 0.525, seconds: [1.8, 3.3] };
/** The drop in the dark: how far from the finger, and how far beside that place, in hands; when it begins to
 *  be seen and in how long; how much larger it is than a mote if a full handful falls into it; how soon it
 *  begins to fall, and how many of the places round the rim (ROUND_IT) beside the nearest one it lands.
 *  Without chance in it the drops of quick taps would be a string of pearls. */
const DROP = { off: 0.5, beside: 0.25, wait: 0.825, comes: 0.75, larger: 1.127, pow: 1.7, lands: 2.5 }, IN_DROP: Rgb = [0.7, 0.95, 1.4];
/** A nova: how far beside a finger, and after how long it flares. */
const NOVA = { off: 0.675, wait: 0.975 };

/** What all of the hand's own have in common. */
const LOOK: Look = { size: [0.035, 0.0665], trail: 0.13, most: 6, drifts: 0.825, swings: 0.675, above: 0.375, fastest: 3.8, across: [2.533, 0.28] };
/** In ours and in the Clouds, which are hardly larger than the thumb. */
const FINE: Span = [0.0245, 0.0385];
/** Out to here gas lands in ours, in units, and in a Cloud, of its radius. */
const IN = { ours: 5.2, cloud: 0.55 };
/** Half as wide as an arm or the ring, in units of a disc. */
const WIDE = 0.3;
/** How far out in a great disc the dark lets its gas fall, of its radius; so many places round it are tried. */
const RIM = 0.7, ROUND_IT = 48;

/** Everything one tap throws, and where the others send theirs. */
export function handful({ world, touched, under, finger, eye, hand, window, many: n, pale }: Tap): Thrown {
  const { what, who, at, x, z } = touched, gas = (tint: Rgb) => ({ tint: pale ? PALE_GAS : tint }), one = ['small', 'stranger'].includes(what) ? undefined : world.large[who], place = what === 'ours' ? toScene(one!, x, z) : at;
  const from = under.ray.closestPointToPoint(place, new Vector3()), disc = one ? axesOf(one, under.ray.origin) : eye;
  const t: Hand = { from, see: (p) => under.see(p), disc, eye, hand, window, ...LOOK };
  const goal = (around: Span, plane = disc): Goal => ({ at: place, plane, around }), OPEN: Span = [0.36, 0.62];
  switch (what) {
    case 'ring': return { motes: outAndBack(t, n, IN_DISC, winding(one!, x, z), { tint: IN_BLUE_ARMS }), goal: goal(OPEN) };
    case 'arm': return { motes: outAndBack(t, n, IN_DISC, winding(one!, x, z, one!.drawn?.spec?.arms.pitch), gas(IN_BLUE_ARMS)), goal: goal(OPEN) };
    case 'pink': return { motes: outAndBack(t, n, ON_PINK, winding(one!, x, z, one!.drawn?.spec?.arms.pitch), { tint: IN_BLUE_ARMS }), goal: goal(OPEN) };
    case 'dust': {
      // It follows the ring, and outside of that the arms.
      const r = Math.hypot(x, z) / EDGE, lane = winding(one!, x, z, r > RING[0] && r < RING[1] ? 0 : one!.drawn?.spec?.arms.pitch), first = Math.random();
      return { motes: fromAround({ ...t, size: IN_DUST }, n, { ring: [1.125, 1.95], seconds: [0.9, 1.8] }, (i) => intoTheDust(one!, lane, landing(t, lane, spread([0.6, 1.575], i, first), i % 2 ? 1 : -1)), { tint: REDDENED }), goal: goal(OPEN) };
    }
    case 'star': {
      // With a finger it stands beside it, toward the middle, where one sees it.
      const inward: Curve = (s) => place.clone().lerp(one!.at, Math.min(1, s / place.distanceTo(one!.at))), nova = finger ? inward(landing(t, inward, NOVA.off, 1)) : place;
      return { motes: fromAround({ ...t, from: nova, size: LARGE }, n, { ring: [0.825, 1.5], seconds: [0.75, 1.2] }, () => nova, { tint: OVER_GOLD, flash: 0, star: 0 }), goal: goal(OPEN), nova: { at: nova, wait: NOVA.wait } };
    }
    case 'middle': {
      // Triangulum's is small and hardly gold.
      const gold = one!.name === 'andromeda';
      return { motes: fromAround({ ...t, size: gold ? LARGE : LOOK.size }, n, { ring: [1.2, 2.1], seconds: [1.2, 2.55] }, () => beside(one!.at, 0.4), { ...gas(gold ? OVER_GOLD : OLD_STAR), flash: 0, star: 0 }), goal: goal(OPEN) };
    }
    case 'ours': return { motes: overTheRim({ ...t, size: FINE }, n, IN_OURS, one!.at, IN.ours, FAINT), goal: goal([0.1, 0.45]) };
    case 'cloud': return { motes: overTheRim({ ...t, size: FINE }, n, IN_CLOUD, at, IN.cloud * one!.scale * EDGE, gas(NEWBORN).tint), goal: goal([0.1, 0.4]) };
    case 'small': {
      const { name } = world.small[who], long = LONG[DWARFS.findIndex((d) => d.name === name)], most = TORN[name];
      const motes = most
        ? drawnOut(t, n, (s) => at.clone().addScaledVector(long, s), { ...TORN_OFF, most }, gas(OLD_STAR))
        : many(n, (part) => {
          const thrown = flung(t, part, OF_SMALL.thrown, OF_SMALL.lift, eye);
          return mote(t, { thrown, drift: circling(t, thrown, eye[2]), land: beside(at, 0.3), seconds: between(1.65, 3.0), ...gas(OLD_STAR), flash: 0, star: 0 });
        });
      return { motes, goal: goal([0, 0.28]) };
    }
    case 'stream': {
      const { path, card } = world.strands.find((s) => s.path.includes(at))!;
      return { motes: drawnOut(t, n, along(path, at), { ...TORN_OFF, most: LOOK.most }, { tint: card === 'Tidal Streams' ? OLD_STAR : FAINT }), goal: goal([0, 0.35]) };
    }
    case 'hydrogen': {
      const [near] = world.large.filter(({ great, drawn }) => great && drawn).sort((a, b) => a.at.distanceTo(at) - b.at.distanceTo(at));
      return intoADrop(t, n, under, [near]);
    }
    default: return intoADrop({ ...t, from: what === 'stranger' ? inTheDark(world, under) : from }, n, under, world.large.filter(({ great }) => great));
  }
}

// ── the ways ────────────────────────────────────────────────────────────────

/** The plane of a disc, and out of it toward the side the eye is on. */
export function axesOf({ frame, at }: Large, eye: Vector3): Axes {
  frame.updateWorldMatrix(true, false);
  const [x, y, z] = [0, 1, 2].map((i) => new Vector3().setFromMatrixColumn(frame.matrixWorld, i).normalize());
  return [x, z, y.dot(eye.clone().sub(at)) < 0 ? y.negate() : y];
}

/** Along the arm there, or without a pitch (in degrees) round the ring. */
function winding(one: Large, x: number, z: number, pitch = 0): Curve {
  const r = Math.max(0.3, Math.hypot(x, z)), a = Math.atan2(z, x), out = Math.sin((pitch * Math.PI) / 180), round = Math.cos((pitch * Math.PI) / 180);
  return (s, across = 0) => {
    const far = s / one.scale, there = Math.min(0.93 * EDGE, Math.max(0.3, r + far * out + across * WIDE)), turn = a + (far * round) / r;
    return toScene(one, there * Math.cos(turn), there * Math.sin(turn));
  };
}
/** So far across a lane its dust is looked for, in half-widths of an arm. */
const ACROSS = [0, -0.5, 0.5, -1, 1, -1.5, 1.5];
/** Somewhere along a lane, where the dust is thickest across it. */
const intoTheDust = ({ drawn, frame }: Large, lane: Curve, s: number): Vector3 => least(ACROSS.map((across) => lane(s, across)), (at) => {
  const { x, z } = frame.worldToLocal(at.clone());
  return -dustAt(drawn!.spec!, x, z);
});
/** Straight on in a plane, `turn` of the way round, but not beyond so far from the middle. */
const straight = (from: Vector3, [a, b]: Axes, turn: number, middle = from, rim = Infinity): Curve => (s) =>
  from.clone().addScaledVector(a, s * Math.cos(turn * ROUND)).addScaledVector(b, s * Math.sin(turn * ROUND)).sub(middle).clampLength(0, rim).add(middle);
/** Along a row of places, about evenly spaced. */
function along(path: readonly Vector3[], at: Vector3): Curve {
  const begin = path.indexOf(at), last = path.length - 1, step = path.reduce((sum, p, i) => sum + (i ? p.distanceTo(path[i - 1]) : 0), 0) / last;
  return (s) => {
    const i = Math.min(last, Math.max(0, begin + s / step)), k = Math.min(last - 1, Math.floor(i));
    return path[k].clone().lerp(path[k + 1], i - k);
  };
}

/** Each its own way, and back in where it left. */
function overTheRim(t: Hand, n: number, how: Back, middle: Vector3, rim: number, tint: Rgb): Sent[] {
  const { from, disc: [a, b, up] } = t, start = from.clone().sub(middle).projectOnPlane(up).clampLength(0, rim).add(middle), first = Math.random();
  return many(n, (part, i) => {
    const line = straight(start, [a, b, up], part, middle, rim), land = line(landing(t, line, spread(how.far, i, first), 1)), thrown = flung(t, part, how.thrown, how.lift, [a, b, up]);
    return mote(t, { thrown, drift: circling(t, thrown, up), land, slide: land.clone().sub(from).multiplyScalar(0.6), seconds: between(...how.seconds), tint });
  });
}

/** Where a line of sight passes nearest to a large galaxy. */
function inTheDark({ large }: TapWorld, { ray }: UnderFinger<never>): Vector3 {
  const { at } = least(large, ({ at, scale }) => Math.sqrt(ray.distanceSqToPoint(at)) / scale);
  return ray.closestPointToPoint(at, new Vector3());
}
/** The thin gas draws together beside the finger, and the drop, the last of the motes, falls to one of those
 *  galaxies. */
function intoADrop(t: Hand, n: number, under: UnderFinger<never>, all: readonly Large[]): Thrown {
  const rims = all.flatMap((of) => Array.from({ length: ROUND_IT }, (_, i) => ({ of, at: toScene(of, RIM * EDGE * Math.cos((i / ROUND_IT) * ROUND), RIM * EDGE * Math.sin((i / ROUND_IT) * ROUND)) })));
  const nearest = least(rims, (p) => t.see(p.at).away), { of } = nearest, round = rims.filter((p) => p.of === of);
  const { at } = round[(round.indexOf(nearest) + Math.round(between(-DROP.lands, DROP.lands)) + ROUND_IT) % ROUND_IT], there = t.see(at), here = t.see(t.from), [right, up] = t.eye;
  const off = Math.min(DROP.off * t.hand, 0.5 * there.away) / (Math.max(1, there.away) * here.unit), aside = () => (between(-1, 1) * DROP.beside * t.hand) / here.unit;
  const drop = t.from.clone().addScaledVector(right, (there.sx - here.sx) * off + aside()).addScaledVector(up, (here.sy - there.sy) * off + aside());
  const motes = fromAround(t, n - 1, { ring: [0.9, 1.95], seconds: [0.9, 1.575], plane: t.eye }, () => beside(drop, 4 / here.unit), { tint: FAINT, flash: 1 / 3, star: 0 });
  const falls = mote(t, { ...FALLS_FAR, pow: DROP.pow, from: drop, land: at, near: here.unit / there.unit, tint: IN_DROP, wait: DROP.wait, comes: DROP.comes, seconds: DROP.comes + Math.min(4.8, 1.2 + there.away / 93.3) }, acrossThePicture(t));
  return { motes: [...motes, { ...falls, size: DROP.larger * Math.cbrt(n / HANDFUL) * falls.size }], goal: { at, plane: axesOf(of, under.ray.origin), around: [0.1, 0.4], of } };
}

// ── the gathering ───────────────────────────────────────────────────────────

/** How far out the gas around each reaches, in units, and the color of its light. */
const HOMES: Record<string, { out: number; tint: Rgb }> = {
  andromeda: { out: 11, tint: OLD_STAR }, 'milky-way': { out: 5, tint: [0.7, 0.85, 1.2] }, triangulum: { out: 4.6, tint: [0.42, 0.7, 1.35] },
  'large-cloud': { out: 1.2, tint: [1.2, 0.52, 0.78] }, 'small-cloud': { out: 1, tint: [0.55, 0.77, 1.3] },
};
const SMALL_HOME = { out: 0.4, tint: OLD_STAR };
/** The first one sets out so long after the tap, each next one so much later, and so do those in one
 *  thread. */
const SETS_OUT = { first: 0.2, next: 0.07, inFile: 0.2 };
/** How long they take: by the way in the scene, by the way on the screen (of the window's longer side a
 *  second), and at most. */
const TAKES = { least: 0.8, unit: 0.0208, begins: 0.4, across: 0.25, most: 3.04 };
/** Of its way, how far aside it is flung, and in hands at least, or one from close by would only stand there;
 *  and how much of that, if it would leave the window otherwise. */
const BOW: Span = [0.12, 0.22], BOW_LEAST = 0.35, STAYS = [1, 0.4, 0, -0.4, -1];
/** A mote from another galaxy. Its star keeps the color of its home, so that one can see who answered. */
const FROM_AFAR = { pow: 1.8, k: 0.9, trail: 0.16, comes: 0.3, flash: 1, star: 1.5, keepsColor: true }, AFAR_SIZE: Span = [0.0385, 0.056];
/** They cross the picture faster than what the hand itself throws (Look in feedback/throws.ts). */
const AFAR_ACROSS = [4.75, 0.525] as const;
/** Each lands at the one of so many places picked by chance that is farthest from the others: apart, but in no
 *  order one could see. */
const TRIES = 5;

export interface Sender {
  name: string;
  at: Vector3;
  /** How many it sends, in file. */
  many: number;
  /** It was not bought yet, and is only a pale spot. */
  pale: boolean;
}
/** What each of them sends, in their order, to where the tap was. */
export function gather(senders: readonly Sender[], { at, plane, around }: Goal, { see, eye, hand, window }: Pick<Hand, 'see' | 'eye' | 'hand' | 'window'>): Array<{ name: string; wait: number; motes: Sent[] }> {
  const { width, height } = window;
  const there = see(at), t = { see: (p: Vector3) => ({ ...see(p), away: Math.hypot(see(p).sx - there.sx, see(p).sy - there.sy) }), hand, window, most: LOOK.most };
  const taken: Array<ReturnType<typeof see>> = [], free = () => {
    const all = Array.from({ length: TRIES }, () => {
      const line = straight(at, plane, Math.random()), land = line(landing(t, line, Math.sqrt(between(around[0] ** 2, around[1] ** 2)), 1));
      return { land, lands: see(land) };
    });
    const best = least(all, ({ lands }) => -Math.min(...taken.map((o) => Math.hypot(o.sx - lands.sx, o.sy - lands.sy))));
    taken.push(best.lands);
    return best;
  };
  return senders.map(({ name, at: home, many, pale }, i) => {
    const { out, tint: own } = HOMES[name] ?? SMALL_HOME, tint = pale ? PALE_GAS : own, way = at.clone().sub(home), far = way.length(), wait = SETS_OUT.first + SETS_OUT.next * i;
    const edge = home.clone().addScaledVector(way, Math.min(out, 0.6 * far) / far), leaves = see(edge);
    // It bends toward the middle of the window, or some would leave the picture.
    const bow = way.clone().cross(eye[2]).normalize(), half = edge.clone().lerp(at, 0.5), missed = (p: Vector3) => Math.hypot(see(p).sx - width / 2, see(p).sy - height / 2);
    if (missed(half.clone().add(bow)) > missed(half)) bow.negate();
    // Near the eye by what one sees of the way, or it would shoot past.
    bow.multiplyScalar(Math.max(between(...BOW) * Math.min(edge.distanceTo(at), Math.hypot(leaves.sx - there.sx, leaves.sy - there.sy) / leaves.unit), (BOW_LEAST * hand) / leaves.unit));
    const begins = { ...FROM_AFAR, from: edge, land: at, seconds: 2.5, near: leaves.unit / there.unit, tint, size: 0 };
    bow.multiplyScalar(least(STAYS, (k) => onScreen({ ...begins, thrown: bow.clone().multiplyScalar(k) }, see, window).outside));
    const motes = Array.from({ length: many }, (_, k): Sent => {
      const { land, lands } = free(), from = beside(edge, 0.3);
      const seconds = Math.min(TAKES.most, Math.max(TAKES.least + TAKES.unit * from.distanceTo(land), TAKES.begins + Math.hypot(leaves.sx - lands.sx, leaves.sy - lands.sy) / (TAKES.across * Math.max(width, height))));
      const made: Sent = { ...FROM_AFAR, from, thrown: bow, land, seconds, wait: wait + k * SETS_OUT.inFile, near: leaves.unit / lands.unit, tint, size: (between(...AFAR_SIZE) * hand) / Math.max(lands.unit, Math.sqrt(leaves.unit * lands.unit)) };
      made.seconds *= Math.max(1, onScreen(made, see, window).fastest / acrossThePicture({ hand, window, across: AFAR_ACROSS }));
      return made;
    });
    return { name, wait, motes };
  });
}
const PARTS = 16;
/** Of the way of a mote as it is seen: how many of its parts are outside the window, and how fast it is at its
 *  fastest, in pixels a second. */
function onScreen(m: Sent, see: Hand['see'], { width, height }: { width: number; height: number }): { outside: number; fastest: number } {
  const all = Array.from({ length: PARTS + 1 }, (_, i) => see(wayAt(m, (i / PARTS) * m.seconds)));
  return {
    outside: all.filter(({ sx, sy }) => sx < 0 || sx > width || sy < 0 || sy > height).length,
    fastest: Math.max(...all.slice(1).map(({ sx, sy }, i) => (Math.hypot(sx - all[i].sx, sy - all[i].sy) * PARTS) / m.seconds)),
  };
}
