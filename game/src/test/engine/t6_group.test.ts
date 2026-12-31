// T6 as a whole (scene/components/localGroup/createGroup.ts), without a graphics card: that it is built and
// thrown away again, what is drawn before what, what a tap touches and who answers it, and that each
// line of the narrator finds its thing in the picture.
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { groupPrewarm, LocalGroup } from '../../scene/components/localGroup/createGroup';
import { seeded } from '../../scene/components/seeded';
import { DWARFS_AT } from '../../scene/components/localGroup/dwarfs';
import { CARDS, ORDER, type Levels } from '../../scene/components/localGroup/groupLook';
import { ANDROMEDA } from '../../scene/components/localGroup/members';
import { arrival, lookFrom, restEye } from '../../scene/components/localGroup/onStage';
import { ANDROMEDA_AT, TRIANGULUM_AT } from '../../scene/components/localGroup/places';
import { whatIsTouched, type Lens } from '../../scene/components/localGroup/tapFind';
import type { Place } from '../../scene/moves/moveState';
import { ARRIVE, arrive, cross, CROSS, rest, type View } from '../../scene/moves/ways';
import { GALAXY_VIEW_TILT } from '../../scene/sceneParams';
import { places } from '../../scene/places/localGroup';
import { lookThrough, whereabouts } from '../../scene/whereabouts';
import { storeApi } from '../../store';

const W = 1280, H = 720, DT = 1 / 60;
const IN_THE_RING = new THREE.Vector3(0.45 * (ANDROMEDA.reach / 1.63), 0, 0).applyQuaternion(ANDROMEDA.lie).add(ANDROMEDA_AT);
const clock = new THREE.Clock(false);
const everything: Levels = { ...CARDS };
const lensAt = (place: Place, width = W, height = H): Lens => {
  const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 6000);
  lookFrom(camera, rest(place, width / height));
  return { camera, width, height };
};
const onScreen = (p: THREE.Vector3, { camera, width, height }: Lens): [number, number] => {
  const { x, y } = p.clone().project(camera);
  return [((x + 1) / 2) * width, ((1 - y) / 2) * height];
};

/** The pictures the thin gas has drawn beforehand. */
let fields = 0;
let lost = false;
const gl = { getRenderTarget: () => null, setRenderTarget: () => {}, render: () => void fields++, properties: { has: () => !lost } } as unknown as THREE.WebGLRenderer;

for (const _ of groupPrewarm());
const group = new LocalGroup(), { tapping } = group;
const step = (levels: Levels, lens: Lens, seconds: number, still = false) => {
  for (let t = 0; t < seconds; t += DT) group.step({ levels, dt: DT, sceneClock: 300, still, lens, bufferHeight: H, pixelRatio: 1, moving: false });
};
const drawnFrom = (camera: THREE.PerspectiveCamera) => {
  group.before(gl, camera, H, 1);
  group.after();
};
const turnOf = (name: string) => (group.root.getObjectByName(name) as THREE.Group).renderOrder;

describe('the picture of T6', () => {
  afterEach(() => { arrival.at = null; });

  it('works out how the thin gas lies only while a layer of it comes', () => {
    const lens = lensAt('P1'), { camera } = lens;
    step({}, lens, 0.1);
    drawnFrom(camera);
    fields = 0;
    for (let i = 0; i < 5; i++) drawnFrom(camera);
    // Not even as it drifts on: there is none yet.
    step({}, lens, 10);
    drawnFrom(camera);
    expect(fields).toBe(0);
    for (let i = 0; i < 5; i++) {
      step({ 'Circumgalactic Medium': 1 }, lens, DT);
      drawnFrom(camera);
    }
    expect(fields).toBe(5);
    step(everything, lens, 60);
    drawnFrom(camera);
    fields = 0;
    step(everything, lens, 1);
    drawnFrom(camera);
    expect(fields).toBe(0);
    // Unless the graphics card was taken away meanwhile.
    lost = true;
    drawnFrom(camera);
    lost = false;
    expect(fields).toBe(2);
  });

  it('leaves nothing slow to build once it was prepared', () => {
    expect(groupPrewarm().next().done).toBe(true);
  });

  it('draws the large ones from the farthest to the nearest, wherever the eye is', () => {
    const lens = lensAt('P1');
    step({}, lens, DT);
    drawnFrom(lens.camera);
    expect(turnOf('triangulum')).toBeLessThan(turnOf('andromeda'));
    expect(turnOf('large-cloud')).toBeLessThan(turnOf('andromeda'));
    // Ours goes behind Andromeda in the crossing, and is always behind it.
    for (const t of [0, 8, 12, 14, 24]) {
      lookFrom(lens.camera, cross(t, W / H));
      drawnFrom(lens.camera);
      expect(turnOf('tier-body'), `${t}`).toBeLessThan(turnOf('andromeda'));
    }
  });

  it("turns Andromeda's layers round as the eye comes over its disc, and stands it upright in between", () => {
    const andromeda = group.root.getObjectByName('andromeda')!, camera = lensAt('P1').camera, order = () => andromeda.children.map((o) => o.renderOrder), standing = () => andromeda.children.filter((o) => (o as THREE.Mesh).isMesh && o.visible).length;
    drawnFrom(camera);
    const [below, flat] = [order(), standing()];
    lookFrom(camera, rest('P2', W / H));
    drawnFrom(camera);
    expect(order()).not.toEqual(below);
    expect(standing()).toBe(flat);
    let most = 0;
    for (let t = 12; t < 16; t += 0.1) {
      lookFrom(camera, cross(t, W / H));
      drawnFrom(camera);
      most = Math.max(most, standing());
    }
    expect(most).toBe(flat + 2);
  });

  it('leaves out a disc only while nothing of it is in the window', () => {
    const { discs } = group, outside: Record<string, number> = {}, p = new THREE.Vector3();
    for (const [width, height] of [[1280, 720], [412, 915], [768, 1024], [915, 412]]) {
      const { camera } = lensAt('P1', width, height), aspect = width / height, look = (view: View, when: string) => {
        lookFrom(camera, view);
        drawnFrom(camera);
        for (const [name, disc] of discs) {
          if (disc.group.visible) continue;
          outside[when] = (outside[when] ?? 0) + 1;
          let inside = 0;
          disc.group.traverse((o) => {
            const at = (o as THREE.Points).isPoints && (o as THREE.Points).geometry.getAttribute('position');
            for (let i = 0; at && i < at.count; i += 25) {
              const { x, y, z } = o.localToWorld(p.fromBufferAttribute(at, i)).project(camera);
              if (Math.max(Math.abs(x), Math.abs(y)) < 1 && z < 1) inside++;
            }
          });
          expect(inside, `${name} at ${when}, ${width} x ${height}`).toBe(0);
        }
      };
      for (const place of ['P1', 'P2'] as const) for (const seconds of [0, 28, 42, 85, 127]) look(rest(place, aspect, seconds), place);
      for (let t = 0; t <= ARRIVE.seconds; t += 2) look(arrive(t, aspect), `arrival ${t}`);
      for (let t = 0; t <= CROSS.seconds; t += 2) look(cross(t, aspect), `crossing ${t}`);
    }
    // Mostly the two pale ones.
    expect(outside.P1).toBeGreaterThan(20);
    expect(outside.P2).toBeGreaterThan(20);
  });

  it("begins the arrival with nothing in it but what T5 shows", () => {
    const { camera } = lensAt('P1'), gain = (name: string) => ((group.root.getObjectByName(name)!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    arrival.at = 0;
    expect(group.before(gl, camera, H, 1).onlyT5).toBe(1);
    expect(gain('large-cloud').uGain.value).toBe(0);
    expect(gain('small-rounds').uGain.value).toBe(0);
    expect(gain('small-rounds').uBright.value).toEqual([0, 0, 0, 0, 0]);
    expect(gain('satellite-galaxies').uOutside.value).toBe(1);
    arrival.at = null;
    expect(group.before(gl, camera, H, 1).onlyT5).toBe(0);
    expect(gain('large-cloud').uGain.value).toBe(1);
    expect(gain('satellite-galaxies').uOutside.value).toBe(0);
  });

  it("shows T5's small galaxies in full light only as far as they were bought", () => {
    const lens = lensAt('P1'), bright = () => ((group.root.getObjectByName('small-rounds')!.children[0] as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uBright.value as number[];
    step({ 'Satellite Galaxies': 2 }, lens, DT);
    drawnFrom(lens.camera);
    expect(bright().map((b) => b === 1)).toEqual([true, true, false, false, false]);
    for (const b of bright().slice(2)) expect(b).toBeGreaterThan(0);
  });
});

describe('a tap in T6', () => {
  const touched = (p: THREE.Vector3, place: Place, levels: Levels = everything) => {
    const lens = lensAt(place), [x, y] = onScreen(p, lens);
    return whatIsTouched(group.world(), lens, x, y, false, levels);
  };
  const named = (name: string) => tapping.ones.find((one) => one.name === name)!;
  const calm = () => step({}, lensAt('P1'), 14);

  it('finds what is there', () => {
    const lens = lensAt('P1');
    step(everything, lens, DT);
    drawnFrom(lens.camera);
    expect(touched(ANDROMEDA_AT, 'P1').what).toBe('middle');
    expect(touched(new THREE.Vector3(), 'P1').what).toBe('ours');
    expect(touched(DWARFS_AT[0], 'P1').what).toBe('small');
    expect(['ring', 'dust']).toContain(touched(IN_THE_RING, 'P1').what);
    expect(touched(TRIANGULUM_AT, 'P2').what).toBe('middle');
    expect(whatIsTouched(group.world(), lens, W - 5, H - 5, false, {}).what).toBe('gas');
  });

  it('is answered by one galaxy more with each level of Local Group Coupling, and by all with the last', () => {
    const many = Array.from({ length: 10 }, (_, level) => {
      tapping.own({ 'Local Group Coupling': level });
      return tapping.answering(ANDROMEDA_AT, named('andromeda')).length;
    });
    expect(many).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 12]);
    tapping.own({});
    expect(tapping.answering(ANDROMEDA_AT, named('andromeda'))[0].name).toBe('triangulum');
  });

  it('lights the place at once and is over soon', () => {
    calm();
    const lens = lensAt('P1'), [x, y] = onScreen(IN_THE_RING, lens), levels = { 'Local Group Coupling': 9 };
    step(levels, lens, DT);
    tapping.touch(x, y, false, lens);
    step(levels, lens, 0.12);
    expect(Math.max(...named('andromeda').places.map((p) => p.value))).toBeGreaterThan(0.5);
    step(levels, lens, 10);
    for (const one of tapping.ones) expect(one.places.some((p) => p.value > 0.01 || p.again.value > 0.01) || one.all.value > 0.01, one.name).toBe(false);
    expect(tapping.motes.alive).toBe(0);
  });

  it('sends a faint wave a little way through its galaxy and into the dark, and that is over within a second', () => {
    calm();
    const lens = lensAt('P1'), levels = { 'Local Group Coupling': 9 }, { uGoneLight } = (group.root.getObjectByName('Stream')!.children[0] as THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>).material.uniforms;
    for (const [at, name] of [[IN_THE_RING, 'andromeda'], [new THREE.Vector3(), 'milky-way']] as const) {
      step(levels, lens, 9);
      tapping.touch(...onScreen(at, lens), false, lens);
      let runs = 0, dark = 0;
      for (let i = 0; i < 60; i++) {
        step(levels, lens, DT);
        if (named(name).fronts.some((f) => f?.own)) runs += DT;
        dark = Math.max(dark, uGoneLight.value as number);
      }
      expect(runs, name).toBeGreaterThan(0.15);
      expect(runs, name).toBeLessThan(0.3);
      expect(dark, name).toBeGreaterThan(0.1);
      expect(dark, name).toBeLessThan(0.2);
      expect(uGoneLight.value).toBe(0);
    }
  });

  it('shows the wave in ours, too, and leaves nothing of it behind', () => {
    calm();
    const lens = lensAt('P1'), waves = ((group.root.getObjectByName('disc-light') as THREE.Mesh).material as THREE.ShaderMaterial).uniforms.uWave.value as THREE.Vector4[];
    step({}, lens, DT);
    tapping.touch(...onScreen(new THREE.Vector3(), lens), false, lens);
    step({}, lens, 0.1);
    expect(waves[0].w).toBeGreaterThan(0.1);
    step({}, lens, 14);
    expect(waves.every(({ w }) => w === 0)).toBe(true);
  });

  it('gets its answers back only once Andromeda is ours', () => {
    const again = (levels: Levels) => {
      calm();
      const lens = lensAt('P2'), [x, y] = onScreen(ANDROMEDA_AT, lens);
      step(levels, lens, DT);
      tapping.touch(x, y, false, lens);
      let most = 0;
      for (let i = 0; i < 12; i++) {
        step(levels, lens, 0.5);
        most = Math.max(most, ...named('andromeda').places.map((p) => p.again.value));
      }
      return most;
    };
    expect(again({ 'Local Group Coupling': 9 })).toBe(0);
    expect(again({ 'Local Group Coupling': 9, Andromeda: 1 })).toBeGreaterThan(0.25);
  });

  it('sends no wave with less movement: all that answer shine a little, together', () => {
    calm();
    const lens = lensAt('P1'), [x, y] = onScreen(ANDROMEDA_AT, lens), levels = { 'Local Group Coupling': 9 };
    step(levels, lens, DT, true);
    tapping.touch(x, y, false, lens);
    step(levels, lens, 0.5, true);
    for (const one of tapping.ones) expect(one.fronts.some(Boolean), one.name).toBe(false);
    expect(named('milky-way').all.value).toBeGreaterThan(0.1);
    expect(named('milky-way').all.value).toBeLessThan(0.3);
  });

  it('shares one amount of light, however fast one taps', () => {
    calm();
    const lens = lensAt('P1'), levels = { 'Local Group Coupling': 9 }, { uTapPlace } = group.discs.get('andromeda')!.tap;
    let most = 0;
    for (let i = 0; i < 240; i++) {
      const [x, y] = onScreen(new THREE.Vector3(2 + (i % 5), 0, 3 - (i % 7)).applyQuaternion(ANDROMEDA.lie).add(ANDROMEDA_AT), lens);
      tapping.touch(x, y, true, lens);
      step(levels, lens, 0.025);
      if (i > 40) most = Math.max(most, uTapPlace.value.reduce((sum, v) => sum + v.z, 0));
    }
    expect(most).toBeLessThan(2);
  });
});

describe('the gas under the finger', () => {
  it('never goes out at once, however fast one taps all over the picture', () => {
    const lens = lensAt('P2'), air: THREE.ShaderMaterial[] = [], random = seeded(3);
    group.root.traverse((o) => {
      const material = (o as THREE.Mesh).material as THREE.ShaderMaterial | undefined;
      if (material?.uniforms?.uShift && material.uniforms.uLight) air.push(material);
    });
    expect(air).toHaveLength(3);
    const meshes = air.map((material) => group.root.getObjectsByProperty('material', material)[0]), light = () => meshes.map((o, i) => (o.visible ? (air[i].uniforms.uLight.value as number) : 0));
    let before = light(), most = 0, brightest = 0;
    for (let i = 0; i < 6 * 60; i++) {
      for (let n = 0; n < (i % 3 ? 1 : 0); n++) tapping.touch(random() * W, (0.1 + 0.9 * random()) * H, false, lens);
      step(everything, lens, DT);
      const now = light();
      now.forEach((k, j) => { most = Math.max(most, before[j] - k); brightest = Math.max(brightest, k); });
      before = now;
    }
    expect(brightest).toBeGreaterThan(0.3);
    expect(most).toBeLessThan(0.12);
  });
});

describe("the narrator's lines in T6", () => {
  afterEach(() => {
    lookThrough(null);
    restEye('P1');
  });

  it.each([['wide', 1280, 720], ['phone', 412, 915]])('find their things in the view they are spoken in, %s', (_, width, height) => {
    for (const card of ORDER) {
      if (card === 'Andromeda') continue; // it has a place of its own
      const place = ORDER.indexOf(card) > ORDER.indexOf('Andromeda') ? 'P2' : 'P1';
      restEye(place);
      lookThrough({ tier: 6, camera: lensAt(place, width, height).camera, clock, places });
      const { thing, later, heart } = whereabouts(card, width, height);
      expect(heart.length).toBeGreaterThan(20);
      // A phone has no room beside Andromeda.
      if (width < height && ['Circumgalactic Medium', 'Classical Novae'].includes(card)) expect(thing).toEqual([]);
      else expect(thing.some(({ x, y }) => x > 0 && x < width && y > 0 && y < height), card).toBe(true);
      // The view hardly moves while a line stands. NGC 604 goes round with its galaxy.
      later.forEach(({ x, y }, i) => expect(Math.hypot(x - thing[i % thing.length].x, y - thing[i % thing.length].y), card).toBeLessThan(card === 'NGC 604' ? 160 : 40));
    }
  });

  it('keep off Triangulum once it is open, but for that about the cloud in it', () => {
    restEye('P2');
    lookThrough({ tier: 6, camera: lensAt('P2', 412, 915).camera, clock, places });
    const { snapshot } = storeApi.getState(), many = (of: string) => whereabouts(of, 412, 915).heart.length;
    const closed = many('Tidal Streams');
    storeApi.setState({ snapshot: { levels: { Triangulum: 1 } } as never });
    expect(many('Tidal Streams')).toBeGreaterThan(many('NGC 604'));
    expect(many('NGC 604')).toBeGreaterThan(closed);
    storeApi.setState({ snapshot });
  });

  it.each([['P1', 1280, 720], ['P1', 412, 915], ['P1', 915, 412], ['P2', 1280, 720], ['P2', 412, 915], ['P2', 667, 375]] as const)('never stand on ours, nor on the bright middle of Andromeda, %s %i x %i', (place, width, height) => {
    const lens = lensAt(place, width, height);
    restEye(place);
    lookThrough({ tier: 6, camera: lens.camera, clock, places });
    for (const of of ['quiet', ...ORDER]) {
      const kept = whereabouts(of, width, height).kept!, covers = (p: THREE.Vector3) => {
        const [x, y] = onScreen(p, lens);
        return kept.some((c) => Math.hypot(c.x - x, c.y - y) < c.r);
      };
      // Also out in its disc, and not far beyond it.
      for (const [far, there] of [[0, true], [2.5, true], [4.5, true], [9, false]] as const) {
        const p = new THREE.Vector3(far, 0, 0).applyEuler(new THREE.Euler(...GALAXY_VIEW_TILT));
        expect(covers(p), `${of} ${far}`).toBe(there);
      }
      expect(covers(ANDROMEDA_AT), of).toBe(of !== 'Dwarf Galaxies');
    }
  });

  it('have a narrow place beside ours on a phone, but for that about NGC 604', () => {
    restEye('P2');
    lookThrough({ tier: 6, camera: lensAt('P2', 412, 915).camera, clock, places });
    const { snapshot } = storeApi.getState(), narrow = (of: string) => whereabouts(of, 412, 915).narrow;
    expect(narrow('Tidal Streams')).toBe(false);
    storeApi.setState({ snapshot: { levels: { Andromeda: 1 } } as never });
    expect(narrow('Tidal Streams')).toBe(true);
    expect(narrow('NGC 604')).toBe(false);
    storeApi.setState({ snapshot });
  });

  it('hang where they can on a phone held sideways, if they speak of the whole of Andromeda', () => {
    lookThrough({ tier: 6, camera: lensAt('P1', 915, 412).camera, clock, places });
    for (const of of ORDER.slice(0, 3)) expect(whereabouts(of, 915, 412).thing, of).toEqual([]);
    expect(whereabouts('Magellanic Clouds', 915, 412).thing).toHaveLength(2);
  });

  it('find their things at once where a turned phone shows them, though the camera has not been told yet', () => {
    const asked = (cameraOf: [number, number]) => {
      lookThrough({ tier: 6, camera: lensAt('P1', ...cameraOf).camera, clock, places });
      return whereabouts('Magellanic Clouds', 915, 412).thing;
    };
    asked([412, 915]).forEach((c, i) => expect(Math.hypot(c.x - asked([915, 412])[i].x, c.y - asked([915, 412])[i].y)).toBeLessThan(0.01));
  });

  it('keep off the small galaxies that were bought', () => {
    lookThrough({ tier: 6, camera: lensAt('P1').camera, clock, places });
    const { snapshot } = storeApi.getState(), many = (level: number) => {
      storeApi.setState({ snapshot: { levels: { 'Dwarf Galaxies': level } } as never });
      return whereabouts('Magellanic Stream', W, H).heart.length;
    };
    // Now, and at three moments while the line stands.
    expect(many(6) - many(0)).toBe(6 * 4);
    storeApi.setState({ snapshot });
  });
});

it('is thrown away without a trace', () => {
  let thrown = 0;
  const other = new LocalGroup();
  other.root.traverse((o) => {
    const { material } = o as THREE.Mesh;
    if (material) (material as THREE.Material).addEventListener('dispose', () => { thrown++; });
  });
  other.dispose();
  expect(thrown).toBeGreaterThan(100);
});
