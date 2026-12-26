// moves/moves.ts — draws the two moves of T6: the arrival from T5, and the crossing over
// Andromeda. The way of the eye is ways.ts, what happens when moveTimes.ts.
//
// The scene of T6 has everything in it that is seen on the way, T5's own picture too
// (components/localGroup/onStage.ts). So one scene and one camera go the whole way.
//
//   After a tier-up T5 stays on stage until the view rests beside Andromeda, though it is not
//   drawn any more: our galaxy goes on turning as it turns there, and the move sets out from
//   where T5's camera is, which goes on swaying.
//   While Settings is open a move stands still, as it does while the page is hidden.
//   Asked for later (moveState.ts), there is no T5. The arrival then comes out of the dark, and
//   the crossing sets out from where the view of T6 rests.
//
// Unit-tested in src/test/engine/moves.test.ts.

import type * as THREE from 'three';
import { storeApi } from '../../store';
import { arrival, eye, lookFrom, restEye, restingView, takeEye, viewOf } from '../components/localGroup/onStage';
import type { LayerHandle } from '../stage/layerHandle';
import { WarmUp } from '../stage/warmUp';
import { begin, end, goOn, onTheWay, useMove, wanted, type MoveName } from './moveState';
import { stillAt, timesOf } from './moveTimes';
import { restingPlace } from './owed';
import { ARRIVE, arrive, cross, glide } from './ways';

// A slow frame advances the move by at most this much: it slows, never skips.
const MAX_STEP = 1 / 20;
/** Before a move that is asked for begins, the scene has been on stage for so many seconds: by then
 *  its shaders are there, and before the crossing one has seen where one is. */
const ON_STAGE: Record<MoveName, number> = { arrival: 0.2, crossing: 1.5 };
/** Seconds for the picture to go dark before such an arrival, and to come out of the dark. */
const DARKENS = 0.6, LIGHTS_UP = 1.2;
/** So much of a move passes in one frame, in seconds. */
const stepOf = (delta: number) => (storeApi.getState().activeModal ? 0 : Math.min(delta, MAX_STEP));

/** What is to be drawn in this frame of the way from T5. */
interface Seen {
  /** T6, or still T5. */
  t6: boolean;
  /** Of T6, when it is not seen yet: whether it is drawn all the same, to get it ready. */
  unseen?: boolean;
  /** How bright the picture is, 0 to 1. */
  light: number;
  /** How far the view has come from T5 to T6, 0 to 1. */
  over: number;
  /** No move is on, nor about to begin. */
  rests: boolean;
}

export class Moves {
  /** T6's, while it is on stage. */
  private layer: LayerHandle | null = null;
  private warmUp: WarmUp | null = null;
  /** The one that is being drawn. */
  private now: MoveName | null = null;
  private onStage = 0;
  private light = 1;

  /** The tier-up from T5. Until T6 is ready T5 goes on as it is. Once the view rests T5 may go. */
  fromT5(t5: LayerHandle, t6: LayerHandle, gl: THREE.WebGLRenderer, into: THREE.WebGLRenderTarget, delta: number): Seen {
    if (this.layer !== t6) {
      this.leave();
      this.layer = t6;
      this.light = 1;
      this.warmUp = new WarmUp(gl, into, t6);
    }
    if (this.warmUp) {
      const next = this.warmUp.next();
      // Unseen, it is what it will be in its first moment.
      arrival.at = 0;
      lookFrom(t6.camera, viewOf(t5.camera));
      if (next !== 'ready') return { t6: false, unseen: next === 'draw unseen', light: 1, over: 0, rests: false };
      this.warmUp = null;
      wanted.move = null;
      this.start('arrival');
    } else if (this.now) this.go(stepOf(delta));
    const { shows, light } = this.look(t6.camera, t5.camera);
    return { t6: true, light, over: this.now ? glide(shows / ARRIVE.seconds, 0.5, 0.5) : 1, rests: !this.now };
  }

  /** T6 alone is on stage, at rest or on a move of its own. Returns how bright the picture is. */
  inT6(t6: LayerHandle, delta: number): number {
    const dt = stepOf(delta), fresh = this.layer !== t6;
    if (fresh) {
      this.leave();
      this.layer = t6;
    }
    this.onStage += dt;
    const asked = storeApi.getState().snapshot && !this.now ? wanted.move : null, dark = asked === 'arrival';
    if (fresh) this.light = dark ? 0 : 1;
    else this.light = dark ? Math.max(0, this.light - dt / DARKENS) : Math.min(1, this.light + dt / LIGHTS_UP);
    const before = this.now;
    if (before) this.go(dt);
    else if (asked && dt && this.onStage > ON_STAGE[asked] && !(dark && this.light > 0)) this.start(asked);
    // At rest the scene holds its camera itself (RestingEye).
    const { light } = before || this.now ? this.look(t6.camera) : { light: 1 };
    return light * glide(this.light, 0.5, 0.5);
  }

  /** T6 is not on stage, or not any more. */
  leave(): void {
    if (!this.layer) return;
    if (this.now) {
      end();
      this.rest();
    }
    arrival.at = null;
    this.layer = this.warmUp = null;
    this.onStage = 0;
  }

  private start(move: MoveName): void {
    this.now = move;
    takeEye();
    begin(move);
  }

  private go(dt: number): void {
    goOn(dt);
    // It is over, or something else has ended it: another universe is there.
    if (useMove.getState().move !== this.now) this.rest();
  }

  private rest(): void {
    this.now = arrival.at = null;
    if (eye.taken) restEye(restingPlace());
  }

  /** Puts the camera where the move has come to. On the frame after its last one, where it rests. */
  private look(camera: THREE.PerspectiveCamera, ofT5?: THREE.PerspectiveCamera): { shows: number; light: number } {
    const { now } = this, { t, still } = onTheWay, { aspect } = camera, seen = now && still ? stillAt(now, t) : { shows: t, light: 1 };
    if (now === 'arrival') {
      arrival.at = seen.shows;
      lookFrom(camera, arrive(seen.shows, aspect, ofT5 && viewOf(ofT5)));
      return seen;
    }
    // The view rests before the screen is back.
    if (now === 'crossing' && eye.taken && t >= timesOf(now, still).rests) restEye('P2');
    // It swings on as it sets out.
    lookFrom(camera, now && eye.taken ? cross(seen.shows, aspect, restingView(aspect, seen.shows)) : restingView(aspect));
    return seen;
  }
}
