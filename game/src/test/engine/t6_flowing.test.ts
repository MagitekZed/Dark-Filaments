// T6: how stars move along the streams and round the middles of the small galaxies
// (scene/components/localGroup/flowing.ts). The shaders do it; here their arithmetic is done once more.
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { FASTER_IN_T6, KPC_PER_KMS, ROUND } from '../../scene/components/flow';
import { DWARF_STARS, DWARFS } from '../../scene/components/localGroup/dwarfs';
import { roundsIn, swarming, wayOf } from '../../scene/components/localGroup/flowing';
import { ROUND_STARS } from '../../scene/components/localGroup/smallRounds';
import { TIDAL_LINES, TIDAL_POINTS } from '../../scene/components/localGroup/tidalStreams';
import { seeded } from '../../scene/components/seeded';

const fract = (x: number) => x - Math.floor(x);
type Way = ReturnType<typeof wayOf>['uniforms'];
/** ON_ITS_WAY: the middle of the way where a star is by now, and which share of the way lies before that. */
function onItsWay({ uWay, uEnds }: Way, x0: number, rounds: number, round: number) {
  const { x, y, z, w } = uEnds.value, on = fract(x0 + Math.abs(rounds) * round), [from, to] = rounds < 0 ? [x, y] : [z, w], last = uWay.value.length / 4 - 1, place = (i: number) => new THREE.Vector4().fromArray(uWay.value, 4 * i);
  const share = rounds === 0 ? x0 : from + (to - from) * on, k = share * last, i = Math.min(last - 1, Math.floor(k));
  return { share, middle: place(i).lerp(place(i + 1), k - i) };
}
interface Star { at: THREE.Vector3; share: number; off: number }
/** All stars of a stream in kpc from the middle of its galaxy. */
function starsOf(name: string, round: number): Star[] {
  const { stars, way } = TIDAL_POINTS[TIDAL_LINES.findIndex((t) => t.name === name)].get(), p = stars.getAttribute('position'), go = stars.getAttribute('aGo');
  return Array.from({ length: p.count }, (_, i) => {
    const { share, middle: { x, y, z, w } } = onItsWay(way, go.getX(i), go.getY(i), round), off = new THREE.Vector3().fromBufferAttribute(p, i), up = new THREE.Vector3(x, y, z).normalize(), a = 2 * Math.PI * fract(go.getZ(i) * round);
    if (go.getZ(i)) off.addScaledVector(up, off.dot(up) * (Math.cos(a) - 1) + go.getW(i) * Math.sin(a));
    return { at: new THREE.Vector3(x, y, z).addScaledVector(off, w), share, off: off.length() };
  });
}
const mean = (all: number[]) => all.reduce((a, b) => a + b, 0) / all.length;
const NAMES = TIDAL_LINES.map((t) => t.name), SECOND = 1 / ROUND;

describe('the stars of the tidal streams', () => {
  it('keep every stream as it is: as close together everywhere, and as thick', () => {
    for (const name of NAMES) {
      const sixths = (round: number) => {
        const all = starsOf(name, round);
        return Array.from({ length: 6 }, (_, i) => all.filter((s) => Math.floor(s.share * 5.999) === i)).map((some) => ({ many: some.length / all.length, thick: mean(some.map((s) => s.off)) }));
      };
      const first = sixths(0);
      for (const round of [0.011, 0.17, 0.5, 0.83]) {
        sixths(round).forEach(({ many, thick }, i) => {
          expect(Math.abs(many / first[i].many - 1), `${name} ${i} at ${round}`).toBeLessThan(0.25);
          expect(Math.abs(thick / first[i].thick - 1), `${name} ${i} at ${round}`).toBeLessThan(0.15);
        });
      }
    }
  });

  it('are back where they began when the count starts over', () => {
    for (const work of TIDAL_POINTS) {
      const go = work.get().stars.getAttribute('aGo');
      for (let i = 0; i < go.count; i++) expect([go.getY(i) % 1, go.getZ(i) % 1].map(Math.abs)).toEqual([0, 0]);
    }
  });

  /** Of each star, but for those that set out anew: where on the stream it is, and in km/s how fast it goes and how fast
   *  outward from its galaxy. */
  const moving = (name: string) => {
    const before = starsOf(name, 0), after = starsOf(name, 5 * SECOND);
    return before.flatMap(({ at, share }, i) => (Math.abs(after[i].share - share) < 0.2 ? [{ share, speed: after[i].at.distanceTo(at) / 5 / KPC_PER_KMS, out: (after[i].at.length() - at.length()) / 5 / KPC_PER_KMS }] : []));
  };
  const outward = (name: string) => moving(name).map((s) => s.out);
  it('of the Giant Stream fall in to Andromeda at about 200 km/s, and past its middle out on our side', () => {
    const all = moving('Giant Stellar Stream'), falling = all.filter((s) => s.share > 0.35), past = all.filter((s) => s.share < 0.15);
    expect(falling.filter((s) => s.out < 0).length / falling.length).toBeGreaterThan(0.95);
    expect(past.filter((s) => s.out > 0).length / past.length).toBeGreaterThan(0.9);
    expect(mean(all.map((s) => s.speed))).toBeGreaterThan(170);
    expect(mean(all.map((s) => s.speed))).toBeLessThan(230);
  });
  it('go at their pace and no faster', () => {
    const kms: Record<string, number> = { 'Stream B': 150, 'Stream D': 150, 'Stream C, the richer part': 150, 'Stream C, the poorer part': 150, 'Stream A': 100, 'North-East Structure': 40, 'Triangulum Stream': 30 };
    for (const [name, speed] of Object.entries(kms)) expect(Math.abs(mean(moving(name).map((s) => s.speed)) / speed - 1), name).toBeLessThan(0.2);
  });
  it('of the Eastern Shelf go out and come back, half of them each way, and not along it', () => {
    const all = outward('Eastern Shelf'), going = all.filter((v) => v > 0).length / all.length;
    expect(going).toBeGreaterThan(0.45);
    expect(going).toBeLessThan(0.55);
    const later = starsOf('Eastern Shelf', 0.3);
    expect(starsOf('Eastern Shelf', 0).every((s, i) => later[i].share === s.share)).toBe(true);
  });
  it('of Triangulum leave it at both ends', () => {
    const all = outward('Triangulum Stream');
    expect(all.filter((v) => v > 0).length / all.length).toBeGreaterThan(0.9);
  });
});

describe('a way', () => {
  const at = (t: number) => new THREE.Vector4(10 * t, 0, 0, 1), dense = (t: number) => 0.2 + t;
  it('has every place where it is', () => {
    for (const flow of ['back', 'on', 'both'] as const) {
      const way = wayOf(at, flow, dense);
      for (const t of [0.001, 0.1, 0.49, 0.5, 0.77, 0.999]) {
        const [x, rounds] = way.go(t, 100);
        expect(way.middle(t).x, flow).toBeCloseTo(10 * t, 0);
        expect(onItsWay(way.uniforms, x, rounds, 0).middle.x, flow).toBeCloseTo(way.middle(t).x, 6);
      }
    }
  });
  it('is gone the way it says', () => {
    const after = (flow: 'back' | 'on' | 'both', t: number) => {
      const way = wayOf(at, flow), [x, rounds] = way.go(t, 100);
      return onItsWay(way.uniforms, x, rounds, 10 * SECOND).middle.x - 10 * t;
    };
    expect(after('on', 0.3)).toBeCloseTo(1, 1);
    expect(after('back', 0.3)).toBeCloseTo(-1, 1);
    // Half as long, in the same time.
    expect(after('both', 0.3)).toBeCloseTo(-0.5, 1);
    expect(after('both', 0.7)).toBeCloseTo(0.5, 1);
  });
});

describe('a swarm', () => {
  it('has each star as far out as it was, going round any way', () => {
    const rand = seeded(1), all = Array.from({ length: 3000 }, () => {
      const up = 2 * rand() - 1, turn = 2 * Math.PI * rand(), flat = Math.sqrt(1 - up * up), way = [up, flat * Math.cos(turn), flat * Math.sin(turn)] as const, far = 0.1 + 3 * rand(), [x, y, z, rounds] = swarming(rand, way, far, 200);
      const from = new THREE.Vector3(...way).multiplyScalar(far), to = new THREE.Vector3(x, y, z);
      expect(to.length()).toBeCloseTo(far, 5);
      expect(from.dot(to)).toBeCloseTo(0, 5);
      expect(Number.isInteger(rounds) && rounds > 0).toBe(true);
      return from.cross(to).normalize();
    });
    for (const k of ['x', 'y', 'z'] as const) {
      expect(Math.abs(mean(all.map((a) => a[k])))).toBeLessThan(0.04);
      expect(mean(all.map((a) => a[k] ** 2))).toBeCloseTo(1 / 3, 1);
    }
  });
  it('is what every small galaxy is, and none hurries', () => {
    const rounds = [...DWARF_STARS.map((w) => w.get().body), ROUND_STARS.get()].flatMap((g) => {
      const swarm = g.getAttribute('aSwarm');
      expect(swarm.count).toBe(g.getAttribute('position').count);
      return Array.from({ length: swarm.count }, (_, i) => swarm.getW(i));
    });
    expect(rounds.every((n) => Number.isInteger(n))).toBe(true);
    // The quickest stars, in the crowded middles, still take 25 seconds.
    expect(ROUND / FASTER_IN_T6 / Math.max(...rounds)).toBeGreaterThan(25);
    expect(DWARFS.every((d) => roundsIn(d.round) <= 36)).toBe(true);
  });
});
