// scene/hooks/useGlide.ts — a number that moves to its new value instead of jumping.

import { useRef } from 'react';

/** Slower frames than this do not carry it further (a hitch, a hidden tab). */
const MAX_DT = 0.1;

export interface Glide {
  now: number;
  speed: number;
}

/** Carries it on by dt: off gently, and gently in, nearly all of the way in `seconds`. If the
 *  target moves on before that, it goes on from where it is at the speed it has, so that
 *  several levels bought in a hurry each carry it further. */
export function glideTo(g: Glide, target: number, seconds: number, dt: number): void {
  const pace = 6 / seconds, away = g.now - target, push = (g.speed + pace * away) * dt, left = Math.exp(-pace * dt);
  g.now = target + (away + push) * left;
  g.speed = (g.speed - pace * push) * left;
  if (Math.abs(g.now - target) < 1e-4 && Math.abs(g.speed) < 1e-4) [g.now, g.speed] = [target, 0];
}

/** Call what it returns once a frame. `fresh`: it starts from nothing. */
export function useGlide(target: number, fresh: boolean, seconds = 2): (delta: number) => number {
  const glide = useRef<Glide>({ now: fresh ? 0 : target, speed: 0 }).current;
  return (delta) => {
    glideTo(glide, target, seconds, Math.min(delta, MAX_DT));
    return glide.now;
  };
}
