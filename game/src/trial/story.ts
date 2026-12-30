// trial/story.ts — what happens in the trial, and when. PURE: no clock and no page; who has them calls step().
//
//   gather   six purchases. Each draws its part out of the voids, within some seconds
//   calm     the streams come to rest
//   rest     until a third tap into a void, or a quiet quarter of a minute, or 25 seconds however it is tapped
//   line     what the voids are
//   warning  the thread pales and parts near its ends, until "Another day" or for as long as the panel says
//   snap     Shapley goes out light by light, a moment of stillness, the dark comes along the thread, and the line
//   after    it stays so. The snap again, or all of it from the start: each goes through black
//
// Every one of them ends by itself, except the first and the last, which have their buttons. So nothing can get stuck.
//
// Unit-tested in src/test/engine/thread_story.test.ts.

import { flows } from './scene';
import { CARDS, secondsOf, type LineName } from './words';

export type Stage = 'gather' | 'calm' | 'rest' | 'line' | 'warning' | 'snap' | 'after';

/** What the owner can change in the panel. */
export interface Adjust {
  /** Seconds the warning lasts. */
  warning: number;
  /** Seconds from the moment Shapley begins to go until the dark sets out along the thread, and in which Shapley goes. The dark never
   *  sets out before it has gone. */
  waits: number;
  shapley: number;
  /** Seconds in which the dark comes. */
  takes: number;
  /** How much mist there is at the beginning, and how bright the thread is. */
  mist: number;
  thread: number;
}
export const RECOMMENDED: Readonly<Adjust> = { warning: 20, waits: 6, shapley: 5, takes: 12, mist: 0.75, thread: 1.2 };

export interface Story {
  stage: Stage;
  /** Seconds in this stage. */
  t: number;
  /** Seconds in all. Never goes back. */
  time: number;
  bought: number;
  /** Follows `bought`, and how fast. */
  pull: number;
  speed: number;
  streams: number;
  warning: number;
  /** Taps into a void that have left their small light, since the streams have become that weak; and seconds since the last touch. */
  voids: number;
  quiet: number;
  /** Seconds since the snap began, or -1. */
  snap: number;
  /** Only the snap is played again. */
  short: boolean;
  /** On the way back: to where, and for how long it has been getting dark. */
  back: { to: 'start' | 'snap'; t: number } | null;
  /** Seconds since the picture has begun to come up again. */
  up: number;
}
export type Event = 'buy' | 'tap' | 'void' | 'day' | 'snap again' | 'start again';

export const ALL = CARDS.length;
/** How soon the pull follows a purchase: half of it after a second and a half, all but a hundredth after six. */
const FOLLOWS = 1.1, THERE = 0.02;
/** The next card comes within reach when so much of the last purchase has arrived: one is to see what one has bought. */
const ARRIVED = 0.5;
const CALMS = 7;
const VOIDS = 3, VOIDS_LIGHT = 1.5, QUIET = 15, REST_AT_MOST = 25;
const PALES = 6;
/** Before the snap that is played again. */
const LEAD = 4;
/** So many seconds into the snap Shapley begins to go out; and so many after the dark the line comes. */
export const GOES_OUT = 1;
const LINE_AFTER = 2;
/** In black and out of it. */
const DARKENS = 0.8, LIGHTENS = 1.4;
/** After a line. */
const PAUSE = 1;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

export const begin = (): Story => ({ stage: 'gather', t: 0, time: 0, bought: 0, pull: 0, speed: 0, streams: 1, warning: 0, voids: 0, quiet: 0, snap: -1, short: false, back: null, up: LIGHTENS });
const beforeTheSnap = (): Story => ({ ...begin(), stage: 'warning', bought: ALL, pull: ALL, streams: 0, warning: 1, short: true });

const goTo = (s: Story, stage: Stage): Story => ({ ...s, stage, t: 0 });

/** When the dark sets out, and when the line about it begins. */
export const darkFrom = ({ waits, shapley }: Adjust): number => GOES_OUT + Math.max(waits, shapley);
export const lineAt = (how: Adjust): number => darkFrom(how) + how.takes + LINE_AFTER;

/** Something was pressed or tapped. What does not fit just now changes nothing. */
export function on(s: Story, event: Event): Story {
  if (s.back) return s;
  if (event === 'snap again' || event === 'start again') return { ...s, back: { to: event === 'snap again' ? 'snap' : 'start', t: 0 } };
  if (event === 'buy') return offers(s) ? { ...s, bought: s.bought + 1 } : s;
  if (event === 'day') return s.stage === 'warning' ? { ...goTo(s, 'snap'), snap: 0 } : s;
  const voids = s.voids + (event === 'void' && (s.stage === 'rest' || (s.stage === 'calm' && !flows(s.streams))) ? 1 : 0);
  // The last of them has a moment for its light. Then the line comes, whatever is tapped meanwhile.
  return { ...s, quiet: 0, voids, t: s.stage === 'rest' && voids === VOIDS && s.voids < VOIDS ? Math.max(s.t, REST_AT_MOST - VOIDS_LIGHT) : s.t };
}
/** Whether the next card is within reach. */
export const offers = ({ stage, bought, pull, back }: Story): boolean => stage === 'gather' && bought < ALL && pull > bought - ARRIVED && !back;

/** `dt` seconds later. */
export function step(s: Story, dt: number, how: Adjust): Story {
  let next: Story = { ...s, t: s.t + dt, time: s.time + dt, quiet: s.quiet + dt, up: s.up + dt };
  if (s.back) {
    const t = s.back.t + dt;
    if (t < DARKENS) next.back = { ...s.back, t };
    // Under black, where nobody sees it jump.
    else return { ...(s.back.to === 'snap' ? beforeTheSnap() : begin()), time: next.time, up: 0 };
  }
  // As a weight on a spring that never swings over: from wherever it is, however many are bought at once.
  const off = s.pull - s.bought, push = (s.speed + FOLLOWS * off) * dt, less = Math.exp(-FOLLOWS * dt);
  next.pull = s.bought + (off + push) * less;
  next.speed = (s.speed - FOLLOWS * push) * less;
  if (next.snap >= 0) next.snap += dt;

  const { stage, t } = next;
  if (stage === 'gather' && next.bought === ALL && next.pull > ALL - THERE) next = goTo(next, 'calm');
  else if (stage === 'calm') {
    next.streams = 1 - smooth(t / CALMS);
    if (t >= CALMS) next = { ...goTo(next, 'rest'), quiet: 0, t: next.voids >= VOIDS ? REST_AT_MOST - VOIDS_LIGHT : 0 };
  } else if (stage === 'rest') {
    if (next.quiet >= QUIET || t >= REST_AT_MOST) next = goTo(next, 'line');
  } else if (stage === 'line') {
    if (t >= secondsOf('voids').gone + PAUSE) next = goTo(next, 'warning');
  } else if (stage === 'warning') {
    if (!next.short) next.warning = smooth(t / pales(how));
    if (t >= (next.short ? LEAD : how.warning)) next = { ...goTo(next, 'snap'), snap: 0 };
  } else if (stage === 'snap') {
    // "Another day" may have come before it had paled.
    next.warning = Math.min(1, next.warning + dt / GOES_OUT);
    if (next.snap >= lineAt(how) + secondsOf('reach').gone) next = goTo(next, 'after');
  }
  return next;
}
const pales = (how: Adjust): number => Math.max(0.1, Math.min(PALES, 0.6 * how.warning));

// ── what follows from it ────────────────────────────────────────────────────

/** How much of the picture is seen: all of it, except on the way back. */
export const seen = ({ back, up }: Story): number => (back ? 1 - smooth(back.t / DARKENS) : smooth(up / LIGHTENS));

/** How much of `takes` seconds has gone since `from`. 0.1: the address may say 0. */
const part = (snap: number, from: number, takes: number) => (snap < 0 ? 0 : clamp((snap - from) / Math.max(0.1, takes)));
export const shapleyOf = ({ snap }: Story, how: Adjust): number => 1 - part(snap, GOES_OUT, how.shapley);
export const darkOf = ({ snap }: Story, how: Adjust): number => part(snap, darkFrom(how), how.takes);

/** The line on the screen, for how long, and in how many seconds it fades. 0: it stands. */
export function lineOf({ stage, t, snap, back }: Story, how: Adjust): { name: LineName; since: number; fades: number } | null {
  const name = stage === 'line' ? 'voids' : 'reach', since = stage === 'line' ? t : stage === 'snap' ? snap - lineAt(how) : -1, { leaves, gone } = secondsOf(name);
  return since < 0 || since >= gone ? null : { name, since, fades: back ? DARKENS : since >= leaves ? gone - leaves : 0 };
}

/** Of the music. After the snap there is less of it: it comes back as the line goes. */
const THIN = 0.62, RETURNS = 7;
export function musicOf(s: Story, how: Adjust): number {
  const { snap } = s, all = snap < 0 ? 1 : THIN * smooth((snap - lineAt(how) - secondsOf('reach').leaves) / RETURNS);
  return all * seen(s); // on the way back it goes and comes with the picture
}

/** Which buttons there are. */
export const asksForDay = ({ stage, warning, short, back }: Story): boolean => stage === 'warning' && warning >= 1 && !short && !back;
export const asksForAgain = ({ stage, back }: Story): boolean => stage === 'after' && !back;

// ── any moment of it, for a still picture ───────────────────────────────────

const STAGES: readonly Stage[] = ['calm', 'rest', 'line', 'warning', 'snap', 'after'];
const TICK = 1 / 60;
/** `at`: a stage, or `bought0` to `bought6`: that many are bought, the last of them just now. Then `t` seconds more.
 *  `each` hears of every moment within so many seconds before the end. null: there is no such place. */
export function momentOf(at: string, t: number, how: Adjust, each?: (s: Story) => void, before = 0): Story | null {
  let s = begin();
  const go = (seconds: number, tell = 0) => {
    for (let left = seconds; left > 1e-6; left -= TICK) {
      s = step(s, Math.min(TICK, left), how);
      if (left <= tell) each?.(s);
    }
  };
  const count = /^bought([0-9])$/.exec(at)?.[1];
  if (count === undefined && !STAGES.includes(at as Stage)) return null;
  const many = Math.min(ALL, Number(count ?? ALL));
  for (let i = 1; i <= many; i++) {
    s = on(s, 'buy');
    if (i < many) while (s.pull < i - THERE) go(TICK);
  }
  if (count === undefined) while (s.stage !== at) go(TICK);
  go(t, before);
  return s;
}
