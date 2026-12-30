// picture/mist.ts — what the hand has taken of the mist: for every light a number of its own, 0 at the beginning. A tap lets some of
// what lies under it fall a part of its way already now (path.ts, uHand). Nothing brings it back.
//
//   The law      the first tap at a place takes its full share, and each after it the less, the less can still be taken there. So one
//                sees it at once wherever nobody has been, and a quarter always stays. Once all is bought the picture is the same for
//                everybody by itself: then everything has fallen anyway.
//   Quick taps   a tap takes all of its share only a second after the one before it, and else as much less.
//   The way      the finger reaches through the whole depth of the scene. Where each light is just now is worked out here, some
//                thousands in a frame, and what several quick taps have hit in one go.

import * as THREE from 'three';
import type { UnderFinger } from '../../scene/feedback/touch';
import type { Show } from '../scene';
import { FIRST, GOES_ALONG, sharesOf } from './path';
import { BOX, ROW, TIMES, type Lights } from './web';

/** So much of it can be taken; and before anything is bought, when the mist is thickest, only so much, or a place that is tapped often
 *  is a dark spot in it and not a void. */
export const MOST = 0.75, MOST_AT_FIRST = 0.55;
export const mostOf = (pull: number): number => MOST_AT_FIRST + (MOST - MOST_AT_FIRST) * Math.min(1, pull);
/** Of the reach of a tap: so far it takes its full share, and from there on less and less. */
const FULL = 0.1;
/** The mist gives way farther here and less far there, always at the same places. Without that a place that is tapped often is a round
 *  hole, and nothing in the web is round. By so much, as a power of e, and never more than FARTHEST
 *  times; the waves are about as long as a tap is wide. */
const UNEVEN = 0.5, FARTHEST = 2.4;
const uneven = (x: number, y: number): number => Math.min(FARTHEST, Math.exp(UNEVEN * (Math.sin(1.05 * x + 0.65 * y + 0.4) + Math.sin(0.5 * x - 1.25 * y + 2.1) + 0.6 * Math.sin(1.9 * x + 1.3 * y + 4) + 0.4 * Math.sin(1.4 * x - 2.6 * y + 1))));
/** Seconds until a tap takes its full share again, until all lights have been asked, and how fast each follows. */
const READY = 1, ASKED = 0.18, FOLLOWS = 4.4;
/** For a quick answer one light in so many is asked. */
const SOME = 97;
const DRAWN = 6, SCALE = BOX.span / 65535;

/** What a light has lost after a tap, if it had lost `had` before. */
export const taken = (had: number, share: number, most = MOST): number => Math.min(most, had + share * (1 - had / most) ** 2);
/** How much of its share a tap takes so far from its middle, 1 being its edge. */
export const softly = (off: number): number => (off <= FULL ? 1 : off >= 1 ? 0 : 0.5 + 0.5 * Math.cos((Math.PI * (off - FULL)) / (1 - FULL)));

interface Tap {
  /** From the scene to the window, in points; and how many of them a unit is at the distance 1. */
  m: THREE.Matrix4;
  unit: number;
  x: number;
  y: number;
  reach: number;
  share: number;
}

export class Mist {
  readonly texture: THREE.DataTexture;
  private readonly told: Uint8Array;
  /** What each light is to have, and has: it follows softly, by way of a third number. */
  private readonly wanted: Float32Array;
  private readonly between: Float32Array;
  private readonly has: Float32Array;
  /** The ball in which each light stays on all of its way: middle and radius. Most are far from any finger, and this says so at once. */
  private readonly around: Float32Array;
  /** Of how much each purchase draws a light, 255 in all. */
  private readonly shares: Uint8Array;
  /** Those that are still following, how many, and for each whether it is one of them. */
  private readonly moving: Uint32Array;
  private follow = 0;
  private readonly follows: Uint8Array;
  private ready = 1;
  private waiting: Tap[] = [];
  private asking: { taps: Tap[]; next: number } | null = null;
  private readonly lights: Lights;
  private readonly at = new Float32Array(3);

  constructor(lights: Lights) {
    const { many } = lights;
    this.lights = lights;
    this.told = new Uint8Array(ROW * Math.ceil(many / ROW));
    this.texture = new THREE.DataTexture(this.told, ROW, this.told.length / ROW, THREE.RedFormat, THREE.UnsignedByteType);
    this.texture.needsUpdate = true;
    [this.wanted, this.between, this.has] = Array.from({ length: 3 }, () => new Float32Array(many));
    this.around = new Float32Array(4 * many);
    this.shares = new Uint8Array(DRAWN * many);
    this.moving = new Uint32Array(many);
    this.follows = new Uint8Array(many);
  }
  /** Slow work, done once: what draws each light, and where it can be. */
  async learn(pause: () => Promise<void>): Promise<void> {
    const { many, places } = this.lights, { around } = this, of = new Float64Array(DRAWN);
    for (let i = 0; i < many; i++) {
      if (i % 20000 === 19999) await pause();
      let far = 0;
      for (let j = 0; j < 3; j++) {
        const k = 16 * i + j, least = Math.min(places[k], places[k + 4], places[k + 8], places[k + 12]), most = Math.max(places[k], places[k + 4], places[k + 8], places[k + 12]);
        around[4 * i + j] = ((least + most) / 2) * SCALE + BOX.from;
        far += (most - least) ** 2;
      }
      // The curve may swing a little beyond the four places.
      around[4 * i + 3] = 0.55 * Math.sqrt(far) * SCALE;
      sharesOf(places[16 * i] * SCALE + BOX.from, places[16 * i + 1] * SCALE + BOX.from, places[16 * i + 2] * SCALE + BOX.from, of);
      for (let j = 0; j < DRAWN; j++) this.shares[DRAWN * i + j] = Math.round(255 * of[j]);
    }
  }

  /** Where a light is, as the shaders have it (now() in path.ts), except that it does not swarm in its knot. How far it has fallen by
   *  what was bought. */
  private find(i: number, { pull, streams, time, less }: Show): number {
    const { places, more } = this.lights, { shares, at } = this, [B, C] = TIMES;
    let fell = 0;
    for (let j = 0; j < DRAWN; j++) fell += shares[DRAWN * i + j] * Math.min(1, Math.max(0, pull - j));
    fell = Math.min(1, fell / 255);
    let t = FIRST + (1 - FIRST) * (less ? fell : fell + GOES_ALONG * (1 - more[4 * i + 3] / 255) * (1 - fell) * this.has[i]) ** 0.8;
    if (streams && !less) {
      const turn = time / (13 + (8 * more[4 * i]) / 255) + more[4 * i + 1] / 255;
      t *= 1 - 0.16 * streams * (1 - turn + Math.floor(turn));
    }
    // The same curve, but first how much each of the four places counts on it, and that only once for all three directions.
    const from = t < B ? 0 : t < C ? B : C, len = (t < B ? B : t < C ? C : 1) - from, u = (t - from) / len, u2 = u * u, u3 = u2 * u;
    const here = 2 * u3 - 3 * u2 + 1, next = 1 - here, leaves = (u3 - 2 * u2 + u) * len, comes = (u3 - u2) * len;
    const ab = (t < B ? 1.25 * leaves + 0.5 * comes : t < C ? 0.5 * leaves : 0) / B;
    const bc = (t < B ? 0.5 * comes - 0.25 * leaves : t < C ? 0.5 * (leaves + comes) : 0.5 * leaves - 0.25 * comes) / (C - B);
    const cd = (t < B ? 0 : t < C ? 0.5 * comes : 0.5 * leaves + 1.25 * comes) / (1 - C);
    const a = (t < B ? here : 0) - ab, b = (t < B ? next : t < C ? here : 0) + ab - bc, c = (t < B ? 0 : t < C ? next : here) + bc - cd, d = (t < C ? 0 : next) + cd;
    for (let j = 0, k = 16 * i; j < 3; j++, k++) at[j] = (a * places[k] + b * places[k + 4] + c * places[k + 8] + d * places[k + 12]) * SCALE + BOX.from;
    return fell;
  }
  /** Whether a light could ever be within reach of a tap. */
  private near(i: number, { m: { elements: e }, unit, x, y, reach }: Tap): boolean {
    const { around } = this, px = around[4 * i], py = around[4 * i + 1], pz = around[4 * i + 2], w = e[3] * px + e[7] * py + e[11] * pz + e[15];
    const dx = e[0] * px + e[4] * py + e[8] * pz + e[12] - x * w, dy = e[1] * px + e[5] * py + e[9] * pz + e[13] - y * w, far = FARTHEST * reach * w + around[4 * i + 3] * unit;
    return dx * dx + dy * dy < far * far;
  }
  /** How much of a full share a tap takes of what is at `this.at`. */
  private hit({ m: { elements: e }, x, y, reach }: Tap): number {
    const [px, py, pz] = this.at, w = e[3] * px + e[7] * py + e[11] * pz + e[15];
    if (w < 4) return 0;
    const dx = (e[0] * px + e[4] * py + e[8] * pz + e[12]) / w - x, dy = (e[1] * px + e[5] * py + e[9] * pz + e[13]) / w - y, off = dx * dx + dy * dy;
    return off < (FARTHEST * reach) ** 2 ? softly(Math.sqrt(off) / reach / uneven(px, py)) : 0;
  }

  /** A tap. How much of what could ever be taken there still can be, 0 to 1. */
  tap(under: UnderFinger<never>, reach: number, show: Show): number {
    const { eye, width, height } = show, { sx: x, sy: y } = under.see(under.ray.at(30, new THREE.Vector3())), m = new THREE.Matrix4().makeScale(width / 2, -height / 2, 1).setPosition(width / 2, height / 2, 0);
    // The window has no depth, and w stays what it is.
    const tap: Tap = { m: m.multiply(new THREE.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)), unit: (eye.projectionMatrix.elements[5] * height) / 2, x, y, reach, share: show.tap * this.ready };
    this.ready = 0;
    this.waiting.push(tap);
    const most = mostOf(show.pull);
    let all = 0, left = 0;
    for (let i = 0; i < this.lights.many; i += SOME) {
      if (!this.near(i, tap)) continue;
      const fell = this.find(i, show), hit = this.hit(tap);
      all += hit * most;
      left += hit * (most - this.wanted[i]) * (1 - fell);
    }
    return all ? left / all : 0;
  }

  /** @param all in this very moment, for a still picture */
  step(dt: number, show: Show, all = false): void {
    this.ready = Math.min(1, this.ready + dt / READY);
    if (!this.asking && this.waiting.length) [this.asking, this.waiting] = [{ taps: this.waiting, next: 0 }, []];
    const { asking, wanted, between, has, told, moving, follows, lights: { many } } = this;
    if (asking) {
      const most = mostOf(show.pull);
      const to = all ? many : Math.min(many, asking.next + Math.ceil((many * dt) / ASKED));
      for (let i = asking.next; i < to; i++) {
        let found = false;
        for (const tap of asking.taps) {
          if (!this.near(i, tap)) continue;
          if (!found && this.find(i, show) > 0.99) break;
          found = true;
          const hit = this.hit(tap);
          if (!hit) continue;
          wanted[i] = taken(wanted[i], tap.share * hit, most);
          if (!follows[i]) moving[this.follow++] = i;
          follows[i] = 1;
        }
      }
      asking.next = to;
      if (to === many) this.asking = null;
    }
    if (!this.follow) return;
    const k = all ? 1 : 1 - Math.exp(-FOLLOWS * dt);
    let still = 0;
    for (let n = 0; n < this.follow; n++) {
      const i = moving[n];
      between[i] += (wanted[i] - between[i]) * k;
      has[i] += (between[i] - has[i]) * k;
      told[i] = Math.round(255 * has[i]);
      if (wanted[i] - has[i] > 5e-4) moving[still++] = i;
      else follows[i] = 0;
    }
    this.follow = still;
    this.texture.needsUpdate = true;
  }

  /** As at the beginning. */
  mend(): void {
    for (const list of [this.told, this.wanted, this.between, this.has, this.follows]) list.fill(0);
    [this.follow, this.ready, this.waiting, this.asking] = [0, 1, [], null];
    this.texture.needsUpdate = true;
  }
}
