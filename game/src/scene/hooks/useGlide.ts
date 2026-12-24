// scene/hooks/useGlide.ts — a number that moves to its new value instead of jumping.

import { useRef } from 'react';
import { smootherstep } from '../transitions/nestedMove';

/** Slower frames than this do not carry it further (a hitch, a hidden tab). */
const MAX_DT = 0.1;

/** Call what it returns once a frame. `fresh`: it starts from nothing. */
export function useGlide(target: number, fresh: boolean, seconds = 2): (delta: number) => number {
  const glide = useRef({ from: fresh ? 0 : target, to: target, now: fresh ? 0 : target, age: 0 }).current;
  return (delta) => {
    if (glide.to !== target) {
      glide.from = glide.now;
      glide.to = target;
      glide.age = 0;
    }
    glide.age += Math.min(delta, MAX_DT);
    glide.now = glide.from + (glide.to - glide.from) * smootherstep(Math.min(1, glide.age / seconds));
    return glide.now;
  };
}
