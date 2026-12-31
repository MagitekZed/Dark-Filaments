// T6: how its galaxies turn (scene/components/localGroup/turning.ts), and that what lies in a disc goes round with it.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { FASTER_IN_T6, KPC_PER_KMS, ROUND } from '../../scene/components/flow';
import { groupPrewarm, LocalGroup } from '../../scene/components/localGroup/createGroup';
import { EDGE } from '../../scene/components/localGroup/discPoints';
import { CARDS, type Levels } from '../../scene/components/localGroup/groupLook';
import { ANDROMEDA, ANDROMEDA_SKY, LARGE_CLOUD, NGC604, PALE_ONES, TRIANGULUM } from '../../scene/components/localGroup/members';
import { lookFrom, restEye } from '../../scene/components/localGroup/onStage';
import { inDiscOf, skyAxes, type Sky } from '../../scene/components/localGroup/places';
import type { Lens } from '../../scene/components/localGroup/tapFind';
import { lieAt, oldWay, rateOf, turned, turnedIn, type Turns } from '../../scene/components/localGroup/turning';
import { rest } from '../../scene/moves/ways';
import { HALF } from '../../scene/stage/drawing';
import { places } from '../../scene/places/localGroup';
import { lookThrough, whereabouts } from '../../scene/whereabouts';

const DT = 1 / 60, W = 1280, H = 720, everything: Levels = { ...CARDS };
const gl = { getRenderTarget: () => null, setRenderTarget: () => {}, render: () => {}, properties: { has: () => true } } as unknown as THREE.WebGLRenderer;
const camera = new THREE.PerspectiveCamera(50, W / H, 0.1, 6000), lens: Lens = { camera, width: W, height: H };
lookFrom(camera, rest('P2', W / H));

for (const _ of groupPrewarm());
const group = new LocalGroup(), { tapping } = group, { motes } = tapping;
const step = (seconds: number, still = false) => {
  for (let i = Math.round(seconds / DT); i > 0; i--) group.step({ levels: everything, dt: DT, sceneClock: 300, still, lens, bufferHeight: H, pixelRatio: 1, moving: false });
  group.before(gl, camera, H, 1);
  group.after();
};
const pixel = (p: THREE.Vector3): [number, number] => {
  const { x, y } = p.clone().project(camera);
  return [((x + 1) / 2) * W, ((1 - y) / 2) * H];
};
const frameOf = (name: string) => group.root.getObjectByName(name)!;
afterEach(() => {
  restEye('P1');
  lookThrough(null);
});

describe('the galaxies of T6 turn', () => {
  /** Measured on the sky: whether from north through east, and toward which side (degrees from north through east) the
   *  end lies that comes toward us. */
  const MEASURED: ReadonlyArray<[Turns, Sky, THREE.Quaternion, { counterclockwise?: boolean; comes: number }]> = [
    ['andromeda', ANDROMEDA_SKY, ANDROMEDA.lie, { counterclockwise: true, comes: 218 }],
    ['triangulum', { ra: 23.4621, dec: 30.6599 }, TRIANGULUM.lie, { counterclockwise: false, comes: 22.5 }],
    ['large-cloud', { ra: 80.05, dec: -69.3 }, LARGE_CLOUD.lie, { counterclockwise: false, comes: 148 }],
    ['ic-10', { ra: 5.072, dec: 59.304 }, PALE_ONES[0].lie, { comes: 240 }],
    ['ngc-6822', { ra: 296.241, dec: -14.803 }, PALE_ONES[1].lie, { comes: 298 }],
  ];
  it.each(MEASURED)('in their true sense: %s', (_, sky, lie, { counterclockwise, comes }) => {
    const { away, north, east } = skyAxes(sky), DEG = 180 / Math.PI, seen = (p: THREE.Vector3) => Math.atan2(p.dot(east), p.dot(north)) * DEG;
    let round = 0, soonest = Infinity, side = 0;
    for (let i = 0; i < 360; i++) {
      const p = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), i / 57.3), now = p.clone().applyQuaternion(lie), then = p.clone().applyQuaternion(lieAt(lie, 0.01));
      round += ((seen(then) - seen(now) + 540) % 360) - 180;
      const goes = then.dot(away) - now.dot(away);
      if (goes < soonest) [soonest, side] = [goes, seen(now)];
    }
    if (counterclockwise !== undefined) expect(round > 0).toBe(counterclockwise);
    expect(Math.abs(((side - comes + 540) % 360) - 180)).toBeLessThan(3);
  });

  it('each in its own time, the Small Cloud not at all', () => {
    const seconds = (name: Turns) => (2 * Math.PI) / (FASTER_IN_T6 * rateOf(name));
    expect(['andromeda', 'triangulum', 'large-cloud', 'ic-10', 'ngc-6822'].map((name) => Math.round(seconds(name as Turns)))).toEqual([202, 135, 164, 92, 144]);
    expect(rateOf('small-cloud')).toBe(0);
  });

  it('about their middles, which stay, with less movement, too; only what flows stands still then', () => {
    const frame = frameOf('triangulum'), at = frame.position.clone(), axis = () => new THREE.Vector3(0, 1, 0).applyQuaternion(frame.quaternion), before = axis();
    const { uRound } = ((frameOf('andromeda').children.find((o) => (o as THREE.Points).isPoints) as THREE.Points).material as THREE.ShaderMaterial).uniforms, was = uRound.value;
    step(2);
    const flowed = uRound.value, far = turned.triangulum;
    // What flows goes as much faster as the discs do.
    expect(flowed - was).toBeCloseTo((2 * FASTER_IN_T6) / ROUND, 9);
    step(3, true);
    expect(turned.triangulum - far).toBeCloseTo(3 * FASTER_IN_T6 * rateOf('triangulum'), 6);
    expect(uRound.value).toBe(flowed);
    expect(frame.position).toEqual(at);
    expect(axis().distanceTo(before)).toBeLessThan(1e-9);
  });

  it('from where they stand in our sky today, in every visit', () => {
    step(1);
    const other = new LocalGroup();
    expect(Object.values(turned).every((turn) => turn === 0)).toBe(true);
    expect(other.root.getObjectByName('andromeda')!.quaternion.angleTo(ANDROMEDA.lie)).toBeLessThan(1e-6);
    other.dispose();
  });
});

describe('the old stars', () => {
  /** As goneRound() has it. */
  const rounds = ({ x: most, y: speed, z: bend, w: arms }: THREE.Vector4, r: number) => Math.floor(Math.min(most, speed / Math.hypot(r, bend) - arms) + 0.5);
  it.each([['andromeda', ANDROMEDA, 14.6, 1.2, 220], ['triangulum', TRIANGULUM, 4.7, 1.8, 112]] as const)('of %s run ahead of the arms inside and fall back outside', (_, { spec, reach }, together, bend, speed) => {
    const way = oldWay({ value: 0 }, { name: spec.name, reach, lop: spec.lop }).uOldWay.value, unit = reach / EDGE, all = Array.from({ length: 60 }, (_, i) => rounds(way, (i + 1) / 10));
    all.forEach((n, i) => { if (i) expect(n).toBeLessThanOrEqual(all[i - 1]); });
    expect(rounds(way, together / unit)).toBe(0);
    expect(rounds(way, (0.7 * together) / unit)).toBeGreaterThan(0);
    expect(rounds(way, 0.95 * EDGE)).toBeLessThan(0);
    // As fast as measured, wherever they are not held back.
    const r = 3, kpc = r * unit, true_ = speed / Math.hypot(kpc, bend), here = (rounds(way, r) * 2 * Math.PI) / ROUND + rateOf(spec.name as Turns);
    expect(here / (true_ * KPC_PER_KMS)).toBeCloseTo(1, 1);
    // Nobody goes round in less than a minute.
    expect((2 * Math.PI) / (FASTER_IN_T6 * ((all[0] * 2 * Math.PI) / ROUND + rateOf(spec.name as Turns)))).toBeGreaterThan(64);
  });
  it('know where the pixels are, as does whatever else keeps its light steady', () => {
    let many = 0;
    group.root.traverse((o) => {
      const { vertexShader, uniforms } = ((o as THREE.Points).material ?? {}) as THREE.ShaderMaterial;
      if (!vertexShader?.includes('steady();')) return;
      many++;
      expect(uniforms.uHalf).toBe(HALF);
    });
    expect(many).toBeGreaterThan(40);
  });
  it('of what has no arms go round with it', () => expect(oldWay({ value: 0 }, { name: 'ic-10', reach: 2.1, lop: [0, 0] }).uOldWay.value.w).toBe(0));
});

describe('what lies in a disc', () => {
  const land = (i: number) => new THREE.Vector3().fromArray(motes.land, 3 * i), alive = () => Array.from(motes.age.keys()).filter((i) => motes.age[i] <= motes.time[4 * i] + motes.time[4 * i + 1]);
  const NGC206 = ANDROMEDA.spec.named![0];
  it.each([['andromeda', NGC206.x, NGC206.z, 'the arm'], ['andromeda', 1.6, 0.4, 'the gold'], ['triangulum', NGC604.x, NGC604.z, 'NGC 604']] as const)('carries the motes along that land there: %s %d %d, %s', (name, x, z, _) => {
    step(12);
    const frame = frameOf(name);
    frame.updateWorldMatrix(true, false);
    const [px, py] = pixel(new THREE.Vector3(x, 0, z).applyMatrix4(frame.matrixWorld));
    tapping.touch(Math.min(W - 6, Math.max(6, px)), Math.min(H - 6, Math.max(6, py)), false, lens);
    const own = alive(), before = own.map((i) => frame.worldToLocal(land(i))), scene = own.map(land);
    expect(own.length).toBeGreaterThan(14);
    step(0.45);
    own.forEach((i, k) => {
      expect(frame.worldToLocal(land(i)).distanceTo(before[k])).toBeLessThan(1e-3);
      if (Math.hypot(before[k].x, before[k].z) > 1) expect(land(i).distanceTo(scene[k])).toBeGreaterThan(0.01);
    });
  });
  it('carries along what the others send, however late it comes', () => {
    step(12);
    const frame = frameOf('triangulum'), [x, y] = pixel(new THREE.Vector3(NGC604.x, 0, NGC604.z).applyMatrix4(frame.matrixWorld));
    tapping.touch(x, y, false, lens);
    // Waits for its turn, and is thrown a second later.
    step(0.3);
    const local = frame.worldToLocal(new THREE.Vector3(NGC604.x, 0, NGC604.z).applyMatrix4(frame.matrixWorld)), [x2, y2] = pixel(frame.localToWorld(local.clone()));
    tapping.touch(x2, y2, false, lens);
    step(1.2);
    const theirs = alive().filter((i) => motes.time[4 * i + 3] === 1);
    expect(theirs.length).toBeGreaterThan(10);
    for (const i of theirs) {
      const at = frame.worldToLocal(land(i));
      expect(Math.abs(at.y)).toBeLessThan(0.02);
      expect(Math.hypot(at.x - NGC604.x, at.z - NGC604.z)).toBeLessThan(3);
    }
  });
  it('has the picture of a nebula turned as far as itself', () => {
    const { uSeenTurn } = group.discs.get('triangulum')!.tap, { vertexShader, uniforms } = (group.root.getObjectsByProperty('type', 'Mesh') as THREE.Mesh[]).map((o) => o.material as THREE.ShaderMaterial).find((m) => m.uniforms.uSeenTurn === uSeenTurn && m.uniforms.uGrown)!;
    expect(vertexShader).toContain('uSeenTurn.x * corner.x');
    expect(uniforms.uAt.value.toArray()).toEqual([NGC604.x, NGC604.z]);
    const frame = frameOf('triangulum'), heart = new THREE.Vector3(NGC604.x, 0, NGC604.z);
    const around = () => Array.from({ length: 24 }, (_, i) => {
      const [x, y] = pixel(frame.localToWorld(heart.clone().add(new THREE.Vector3(Math.cos(i / 3.82), 0, Math.sin(i / 3.82))))), [a, b] = pixel(frame.localToWorld(heart.clone()));
      return Math.atan2(b - y, x - a);
    });
    turned.triangulum = 0;
    step(DT);
    const at0 = around();
    turned.triangulum = 0.6;
    step(DT);
    const turn = around().map((a, i) => ((a - at0[i] + 3 * Math.PI) % (2 * Math.PI)) - Math.PI).reduce((sum, a) => sum + a, 0) / 24;
    expect(Math.atan2(uSeenTurn.value.y, uSeenTurn.value.x)).toBeCloseTo(turn, 1);
  });
});

it('the line about NGC 604 knows where that will be', () => {
  restEye('P2');
  turned.triangulum = 1.2;
  lookThrough({ tier: 6, camera, clock: new THREE.Clock(false), places });
  const { thing, later } = whereabouts('NGC 604', W, H), seen = (seconds: number) => {
    const eye = new THREE.PerspectiveCamera(50, W / H, 0.1, 6000);
    lookFrom(eye, rest('P2', W / H, seconds));
    const { x, y } = new THREE.Vector3(NGC604.x, 0, NGC604.z).applyQuaternion(lieAt(TRIANGULUM.lie, turnedIn('triangulum', seconds))).multiplyScalar(frameOf('triangulum').scale.x).add(frameOf('triangulum').position).project(eye);
    return [((x + 1) / 2) * W, ((1 - y) / 2) * H];
  };
  [...thing, ...later].forEach(({ x, y }, i) => {
    const [a, b] = seen(4 * i);
    expect(Math.hypot(x - a, y - b)).toBeLessThan(0.5);
  });
  expect(Math.hypot(later[2].x - thing[0].x, later[2].y - thing[0].y)).toBeGreaterThan(20);
});

it('NGC 604 stands 3.5 kpc out on the northern arm', () => {
  const [x, z] = inDiscOf({ ra: 23.4621, dec: 30.6599 }, TRIANGULUM.lie, 9.1, 7.5, TRIANGULUM.from.d);
  expect(Math.hypot(x, z)).toBeCloseTo(3.5, 1);
});
