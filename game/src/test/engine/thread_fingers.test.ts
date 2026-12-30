// Who rests on the picture of the trial (src/trial/fingers.ts): nobody rests for ever, whatever a browser forgets to say.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Fingers = typeof import('../../trial/fingers');
const FRAME = 1 / 60;
let fingers: Fingers, stop: () => void, page: EventTarget, now: number;
const finger = (pointerId: number, clientX = 100, clientY = 300) => ({ pointerId, clientX, clientY });
/** What the browser tells the window. */
const says = (kind: string, of: object = {}) => void page.dispatchEvent(Object.assign(new Event(kind), of));
const wait = (seconds: number) => {
  now += 1000 * seconds;
  for (let t = 0; t < seconds; t += FRAME) fingers.waited(FRAME);
};

beforeEach(async () => {
  vi.resetModules();
  page = new EventTarget();
  now = 5000;
  vi.stubGlobal('window', page);
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  fingers = await import('../../trial/fingers');
  stop = fingers.watchFingers();
});
afterEach(() => {
  stop();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('a finger', () => {
  it('is nowhere at first', () => {
    expect([fingers.touchesNow(), fingers.restsAt()]).toEqual([false, null]);
  });
  it('counts as long as it rests, however long, and one second more', () => {
    fingers.comesDown(finger(7));
    wait(100);
    expect(fingers.touchesNow()).toBe(true);
    says('pointerup', finger(7));
    wait(0.9);
    expect(fingers.touchesNow()).toBe(true);
    wait(0.2);
    expect(fingers.touchesNow()).toBe(false);
  });
  it('that taps once a second is as good as one that rests', () => {
    for (let i = 0; i < 5; i++) {
      fingers.comesDown(finger(i));
      wait(0.05);
      says('pointerup', finger(i));
      wait(0.9);
      expect(fingers.touchesNow()).toBe(true);
    }
  });
  it('does not rest for ever if it is cancelled, or if the window is left', () => {
    for (const [kind, of] of [['pointercancel', finger(7)], ['blur', {}]] as const) {
      fingers.comesDown(finger(7));
      says(kind, of);
      expect(fingers.restsAt()).toBeNull();
      wait(1.1);
      expect(fingers.touchesNow()).toBe(false);
    }
  });
  it('is where it has wandered to, and the first of two counts until it goes', () => {
    fingers.comesDown(finger(1));
    fingers.comesDown(finger(2, 300, 600));
    says('pointermove', finger(1, 120, 320));
    expect(fingers.restsAt()).toEqual({ id: 1, x: 120, y: 320 });
    says('pointerup', finger(1));
    expect(fingers.restsAt()).toEqual({ id: 2, x: 300, y: 600 });
    says('pointerup', finger(2));
    expect(fingers.restsAt()).toBeNull();
  });
  it('that only passes over the picture, as a mouse does, is none', () => {
    says('pointermove', finger(1));
    says('pointerup', finger(1));
    expect([fingers.touchesNow(), fingers.restsAt()]).toEqual([false, null]);
  });
  it('has rested, and not tapped, after more than half a second', () => {
    fingers.comesDown(finger(1));
    wait(0.4);
    expect(fingers.rested(finger(1))).toBe(false);
    wait(0.4);
    expect(fingers.rested(finger(1))).toBe(true);
    expect(fingers.rested(finger(9))).toBe(false);
  });
});
