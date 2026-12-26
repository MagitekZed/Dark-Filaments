// T6: where the galaxies stand (scene/components/localGroup/places.ts).
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { SATELLITES } from '../../scene/components/galaxy/satellites';
import { EDGE } from '../../scene/components/localGroup/discPoints';
import { DWARFS, DWARFS_AT } from '../../scene/components/localGroup/dwarfs';
import { GIANTS } from '../../scene/components/localGroup/giants';
import { LARGE_CLOUD_AT, SMALL_CLOUD_AT } from '../../scene/components/localGroup/magellanicStream';
import { ANDROMEDA, LARGE_CLOUD, SMALL_CLOUD, TRIANGULUM } from '../../scene/components/localGroup/members';
import { ANDROMEDA_AT, BETWEEN, drawnAt, placeOf, TRIANGULUM_AT } from '../../scene/components/localGroup/places';
import { SMALL, smallOne } from '../../scene/components/localGroup/smallOnes';
import { FROM_T5, ROUNDS } from '../../scene/components/localGroup/smallRounds';
import * as ways from '../../scene/moves/ways';

const degrees = (a: THREE.Vector3, b: THREE.Vector3) => a.angleTo(b) * THREE.MathUtils.RAD2DEG;

describe('the places in T6', () => {
  it("are in T5's frame: its small galaxies lie the same way from us", () => {
    SATELLITES.forEach((s, i) => expect(degrees(placeOf(FROM_T5[i].from), new THREE.Vector3(...s.toward)), s.name).toBeLessThan(0.5));
  });

  it('are the ones the way of the eye is laid around', () => {
    const axis = new THREE.Vector3(0, 1, 0).applyQuaternion(ANDROMEDA.lie);
    ANDROMEDA_AT.toArray().forEach((x, i) => expect(ways.ANDROMEDA[i]).toBeCloseTo(x, 3));
    axis.toArray().forEach((x, i) => expect(ways.ANDROMEDA_AXIS[i]).toBeCloseTo(x, 4));
    expect(ways.ANDROMEDA_REACH).toBeCloseTo(ANDROMEDA.reach / 1.63, 1);
  });

  it('between the large ones are true: 2.5 million light-years to Andromeda, and Triangulum beside it', () => {
    const lightYears = (units: number) => units * BETWEEN * 3261.6;
    expect(lightYears(ANDROMEDA_AT.length())).toBeGreaterThan(2.5e6);
    expect(lightYears(ANDROMEDA_AT.length())).toBeLessThan(2.6e6);
    expect(lightYears(ANDROMEDA_AT.distanceTo(TRIANGULUM_AT))).toBeLessThan(0.8e6);
  });

  it('keep what belongs to a large galaxy in its true direction and order, outside the disc as it is drawn', () => {
    const hosts = { ours: [new THREE.Vector3(), new THREE.Vector3(), 8], andromeda: [placeOf(ANDROMEDA.from), ANDROMEDA_AT, 13], triangulum: [placeOf(TRIANGULUM.from), TRIANGULUM_AT, 5.5] } as const;
    for (const [host, [sun, at, disc]] of Object.entries(hosts)) {
      const all = SMALL.filter((s) => s.host === host).map(({ name, from }) => ({ name, is: placeOf(from).sub(sun), drawn: drawnAt(from, host as 'ours').sub(at) })).sort((a, b) => a.is.length() - b.is.length());
      all.forEach(({ name, is, drawn }, i) => {
        expect(degrees(is, drawn), name).toBeLessThan(1e-3);
        expect(drawn.length(), name).toBeGreaterThan(disc);
        if (i) expect(drawn.length(), name).toBeGreaterThanOrEqual(all[i - 1].drawn.length());
      });
    }
  });

  it('hold for the Clouds and the eight one buys, too', () => {
    expect(degrees(LARGE_CLOUD_AT, placeOf(LARGE_CLOUD.from))).toBeLessThan(1e-3);
    expect(degrees(SMALL_CLOUD_AT, placeOf(SMALL_CLOUD.from))).toBeLessThan(1e-3);
    expect(SMALL_CLOUD_AT.length() / LARGE_CLOUD_AT.length()).toBeCloseTo(placeOf(SMALL_CLOUD.from).length() / placeOf(LARGE_CLOUD.from).length(), 1);
    DWARFS.forEach(({ name, half }, i) => {
      const { host } = smallOne(name), at = host === 'ours' ? new THREE.Vector3() : host === 'andromeda' ? ANDROMEDA_AT : TRIANGULUM_AT;
      expect(DWARFS_AT[i].distanceTo(at), name).toBeGreaterThan(EDGE + half);
    });
  });

  it('have every small one once, bought or not', () => {
    expect([...ROUNDS.map((r) => SMALL[r.who].name), ...DWARFS.map((d) => d.name)].sort()).toEqual(SMALL.map((s) => s.name).sort());
  });

  it('put the four far galaxies about twelve million light-years away', () => {
    for (const { name, at } of GIANTS) {
      const far = (at.length() * BETWEEN * 3261.6) / 1e6;
      expect(far, name).toBeGreaterThan(11);
      expect(far, name).toBeLessThan(15.5);
    }
  });
});
