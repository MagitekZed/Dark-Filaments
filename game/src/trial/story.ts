// trial/story.ts — what happens in the trial, and when. PURE: no clock and no page; who has them calls step().
//
//   gather   six purchases. Each draws its part out of the voids, within some seconds
//   calm     the streams come to rest
//   rest     until a third tap into a void, or a quiet quarter of a minute, or 25 seconds however it is tapped
//   line     what the voids are
//   warning  the thread pales and parts near its ends, until "Another day" or for as long as the panel says. Meanwhile all that is farther
//            from us than Shapley goes dark, the farthest first. If the day comes early, Shapley waits for the rest of it
//   snap     Shapley goes out light by light, a moment of stillness, the dark comes along the thread, and the line
//   after    it stays so. The snap again, all of it from the start, or the last light: each goes through black
//   ember    the last light, alone
//
// Every one of them ends by itself, except the first and the last two, which have their buttons. So nothing can get stuck.
//
// Beside it, while matter streams, a group falls into a knot now and then (Group). The last one comes to rest with all the rest, for
// everybody at the same place, however they have bought and tapped. From the warning on Shapley draws away from us, faster and faster until
// it has gone, and never back. And while the dark comes along the thread, a touch can hold it back for some seconds: then all of the story
// goes slower (pace).
//
// Unit-tested in src/test/engine/thread_story.test.ts.

import { flows, type Show } from './scene';
import { CARDS, secondsOf, type LineName } from './words';

export type Stage = 'gather' | 'calm' | 'rest' | 'line' | 'warning' | 'snap' | 'after' | 'ember';

/** What the owner can change in the panel. */
export interface Adjust {
  /** Seconds the warning lasts. */
  warning: number;
  /** Seconds from the moment Shapley begins to go until the dark sets out along the thread, and in which Shapley goes. The dark never
   *  sets out before it has gone. */
  waits: number;
  shapley: number;
  /** How far Shapley draws away: 1 is clearly too much, 0 not at all. */
  away: number;
  /** Seconds in which the dark comes. */
  takes: number;
  /** How much mist there is at the beginning, and how bright the thread is. */
  mist: number;
  thread: number;
  /** The first tap at a place takes this share of the mist there, and each after it less. 0: none does. */
  tap: number;
  /** Seconds from one group to the next (everyOf). 0: none comes. */
  group: number;
  /** A touch holds the dark back for so many seconds at most. */
  hold: number;
}
export const RECOMMENDED: Readonly<Adjust> = { warning: 20, waits: 6, shapley: 5, away: 0.5, takes: 12, mist: 0.75, thread: 1.2, tap: 0.2, group: 45, hold: 0 };

/** A handful of galaxies that falls into a knot together. Which way it goes the picture knows (picture/groups.ts). */
export interface Group {
  /** Which one it is, from 0 on, or LAST; and how many cards had been bought when it set out. Its way hangs on both. */
  n: number;
  bought: number;
  /** Seconds since it set out. */
  age: number;
  /** 0 to 1: how far it has come. */
  way: number;
  caught: boolean;
  /** It goes fast, because it was caught, or because the last card has been bought: from here on its way, since `t` seconds, and in so many
   *  it is there. */
  hurries: { from: number; t: number; seconds: number } | null;
  /** Seconds since it was touched, or -1; and how much more it shines by that, 0 to 1. Quick taps only keep it so. */
  lit: number;
  glow: number;
}
/** The one that never arrives: matter stops streaming, and there it stands. */
export const LAST = -1;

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
  /** 0 to 1: how much of what is farther than Shapley has gone; and whether "Another day" was pressed. */
  far: number;
  day: boolean;
  /** 0 to 1: how much of its way Shapley has drawn away, and of that in a second. */
  away: number;
  drifts: number;
  /** Taps into a void that have left their small light, since the streams have become that weak; and seconds since the last touch. */
  voids: number;
  quiet: number;
  /** Seconds since the snap began, or -1. */
  snap: number;
  /** Only the snap is played again. */
  short: boolean;
  /** The one that is falling in, how many have set out, and the one that has arrived in this very moment. */
  group: Group | null;
  groups: number;
  landed: Group | null;
  /** Seconds since the last one set out (or before that, since the first purchase), and since the last one arrived. */
  since: number;
  idle: number;
  /** How firmly a touch holds the dark, 0 to 1; how many seconds it has held it back so far; and how fast the story goes by that, 1 as ever. */
  grip: number;
  held: number;
  pace: number;
  /** The last light: 1 at first. */
  ember: number;
  /** On the way back: to where, and for how long it has been getting dark. */
  back: { to: 'start' | 'snap' | 'ember'; t: number } | null;
  /** Seconds since the picture has begun to come up again. */
  up: number;
}
/** 'catch': a tap on the group. */
export type Event = 'buy' | 'tap' | 'void' | 'catch' | 'day' | 'snap again' | 'start again' | 'last light';
/** What goes on while time goes by: whether somebody touches the picture (fingers.ts), and whether there is to be less movement. */
export interface Meanwhile {
  touched?: boolean;
  less?: boolean;
}

export const ALL = CARDS.length;
/** How soon the pull follows a purchase: half of it after a second and a half, all but a hundredth after six. */
const FOLLOWS = 1.1, THERE = 0.02;
/** The next card comes within reach when so much of the last purchase has arrived: one is to see what one has bought. */
const ARRIVED = 0.5;
const CALMS = 7;
const VOIDS = 3, VOIDS_LIGHT = 1.5, QUIET = 15, REST_AT_MOST = 25;
const PALES = 6;
/** What is farther than Shapley goes within so much of the warning, so that there is a quiet moment left; but never within fewer seconds than
 *  this. Once "Another day" is pressed what is left of it goes faster, and ever faster: at first as if all of it took so many seconds, at its
 *  end as if it took so few. Most of the light goes in the middle of the way, and hardly any at its end. */
const FAR = { part: 0.85, least: 3.5, hurried: [18, 3] } as const;
/** So much of its way Shapley draws away already during the warning, and never within fewer seconds; and no farther than this, whatever the
 *  panel does meanwhile. */
const DRAWS = { hint: 0.15, least: 15, most: 1.04 } as const;
/** Before the snap that is played again. */
const LEAD = 4;
/** So many seconds into the snap Shapley begins to go out; and so many after the dark the line comes. */
export const GOES_OUT = 1;
const LINE_AFTER = 2;
/** The first group sets out so long after the first purchase. None comes more often than this, nor so soon after the one before it has
 *  arrived. */
const FIRST_GROUP = 8, OFTEN = 15, RESTS = 5;
/** Seconds of its way, and it gets a little faster on it. Once caught it takes only so long, with less movement next to nothing; and if it
 *  is still under way when the last card is bought, so long. */
export const FALLS = { seconds: 40, pow: 1.4, caught: 2, atOnce: 0.15, atLast: 2.5 } as const;
/** Touched it shines more, all of it within so many seconds; one that is not caught by that only for so long, and then it goes back. */
const SHINES = { comes: 0.15, stays: 0.5, goes: 0.8 } as const;
/** A touch holds back a tenth of the pace for each second that is left to it, at most so much of it, and grips and lets go within so long. */
const HOLDS = { each: 0.1, most: 0.85, grips: 0.3, lets: 0.5 } as const;
/** The last light loses half of itself in so many seconds, and never gets weaker than this. */
export const EMBER = { half: 9, least: 0.03 } as const;
/** In black and out of it. */
const DARKENS = 0.8, LIGHTENS = 1.4;
/** After a line. */
const PAUSE = 1;

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

export const begin = (): Story => ({
  stage: 'gather', t: 0, time: 0, bought: 0, pull: 0, speed: 0, streams: 1, warning: 0, far: 0, day: false, away: 0, drifts: 0, voids: 0, quiet: 0, snap: -1, short: false,
  group: null, groups: 0, landed: null, since: 0, idle: 0, grip: 0, held: 0, pace: 1, ember: 1, back: null, up: LIGHTENS,
});
const atRest = (): Story => ({ ...begin(), bought: ALL, pull: ALL, streams: 0 });
const setsOut = (n: number, bought: number): Group => ({ n, bought, age: 0, way: 0, caught: false, hurries: null, lit: -1, glow: 0 });
/** Where each way back leads. The last group still stands there before the snap. */
const LEADS: Record<NonNullable<Story['back']>['to'], (how: Adjust) => Story> = {
  start: begin,
  snap: (how) => ({ ...atRest(), stage: 'warning', warning: 1, far: 1, away: DRAWS.hint, short: true, group: everyOf(how) ? { ...setsOut(LAST, ALL), age: CALMS, way: 1 } : null }),
  ember: () => ({ ...atRest(), stage: 'ember' }),
};
const BACK: Partial<Record<Event, keyof typeof LEADS>> = { 'start again': 'start', 'snap again': 'snap', 'last light': 'ember' };

const goTo = (s: Story, stage: Stage): Story => ({ ...s, stage, t: 0 });

/** When the dark sets out, and when the line about it begins. */
export const darkFrom = ({ waits, shapley }: Adjust): number => GOES_OUT + Math.max(waits, shapley);
export const lineAt = (how: Adjust): number => darkFrom(how) + how.takes + LINE_AFTER;
/** How often a group truly comes. 0: never. */
export const everyOf = ({ group }: Pick<Adjust, 'group'>): number => (group > 0 ? Math.max(OFTEN, group) : 0);

/** Something was pressed or tapped. What does not fit just now changes nothing. */
export function on(s: Story, event: Event): Story {
  if (s.back) return s;
  const to = BACK[event];
  if (to) return { ...s, back: { to, t: 0 } };
  const { group: g } = s;
  const hurry = (seconds: number): Group['hurries'] => g && (g.hurries ?? { from: g.way, t: 0, seconds: Math.min(seconds, FALLS.seconds - g.age) });
  if (event === 'buy') {
    if (!offers(s)) return s;
    const bought = s.bought + 1;
    // Whatever is still under way gets there before all comes to rest.
    return { ...s, bought, since: s.bought ? s.since : 0, group: g && bought === ALL ? { ...g, hurries: hurry(FALLS.atLast) } : g };
  }
  if (event === 'day') return s.stage === 'warning' ? { ...s, day: true } : s;
  const voids = s.voids + (event === 'void' && (s.stage === 'rest' || (s.stage === 'calm' && !flows(s.streams))) ? 1 : 0);
  // The last one shines for a moment and stays where it is.
  const group = event !== 'catch' || !g || g.caught ? g : { ...g, lit: 0, ...(g.n !== LAST && { caught: true, hurries: hurry(FALLS.caught) }) };
  // The last tap of them has a moment for its light. Then the line comes, whatever is tapped meanwhile.
  return { ...s, quiet: 0, group, voids, t: s.stage === 'rest' && voids === VOIDS && s.voids < VOIDS ? Math.max(s.t, REST_AT_MOST - VOIDS_LIGHT) : s.t };
}
/** Whether the next card is within reach. */
export const offers = ({ stage, bought, pull, back }: Story): boolean => stage === 'gather' && bought < ALL && pull > bought - ARRIVED && !back;

/** `seconds` later. While a touch holds the dark back, less time than that goes by in the story. */
export function step(s: Story, seconds: number, how: Adjust, { touched = false, less: calm = false }: Meanwhile = {}): Story {
  // Also when the dark arrives, it lets go only softly.
  const comes = !s.back && s.snap >= darkFrom(how) && darkOf(s, how) < 1, grip = clamp(s.grip + (touched && comes ? seconds / HOLDS.grips : -seconds / HOLDS.lets));
  const pace = 1 - grip * Math.min(HOLDS.most, HOLDS.each * Math.max(0, how.hold - s.held)), dt = seconds * pace;
  let next: Story = {
    ...s, t: s.t + dt, time: s.time + dt, quiet: s.quiet + dt, up: s.up + dt, since: s.since + dt, idle: s.idle + dt, landed: null, grip, pace, held: s.held + seconds - dt,
  };
  if (s.back) {
    const t = s.back.t + dt;
    if (t < DARKENS) next.back = { ...s.back, t };
    // Under black, where nobody sees it jump.
    else return { ...LEADS[s.back.to](how), time: next.time, up: 0 };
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
    const [slow, fast] = FAR.hurried;
    next.far = clamp(s.far + dt / Math.min(s.day ? slow + (fast - slow) * s.far : Infinity, Math.max(FAR.least, FAR.part * how.warning)));
    if (next.far === 1 && (s.day || t >= (next.short ? LEAD : how.warning))) next = { ...goTo(next, 'snap'), snap: 0 };
  } else if (stage === 'snap') {
    // "Another day" may have come before it had paled.
    next.warning = Math.min(1, next.warning + dt / GOES_OUT);
    if (next.snap >= lineAt(how) + secondsOf('reach').gone) next = goTo(next, 'after');
  } else if (stage === 'ember' && !touched) next.ember = Math.max(EMBER.least, next.ember * 0.5 ** (dt / EMBER.half));
  return falling(drawsAway(next, dt, how), dt, how, calm);
}
/** Faster and faster, so that it is as far as it gets when Shapley has gone. */
function drawsAway(s: Story, dt: number, how: Adjust): Story {
  const { stage, t, snap, short } = s, lasts = GOES_OUT + how.shapley, warns = stage === 'warning' && !short;
  if (!warns && !(stage === 'snap' && snap < lasts)) return { ...s, drifts: 0 };
  const drifts = Math.max(s.drifts, warns ? (DRAWS.hint * 2 * t) / Math.max(DRAWS.least, how.warning) ** 2 : ((1 - DRAWS.hint) * 2 * snap) / lasts ** 2);
  return { ...s, drifts, away: Math.min(DRAWS.most, s.away + drifts * dt) };
}
/** The group goes on, or the next one sets out. */
function falling(s: Story, dt: number, how: Adjust, less: boolean): Story {
  const { stage, bought, group: g, groups, since, idle } = s;
  if (g) {
    const { n, caught } = g, age = g.age + dt, lit = g.lit < 0 ? -1 : g.lit + dt, hurries = g.hurries && { ...g.hurries, t: g.hurries.t + dt };
    const glow = clamp(g.glow + (caught || (lit >= 0 && lit < SHINES.stays) ? dt / SHINES.comes : -dt / SHINES.goes));
    const way = n === LAST ? comesToRest(stage === 'calm' ? s.t / CALMS : 1)
      : hurries ? hurries.from + (1 - hurries.from) * clamp(hurries.t / (less && caught ? FALLS.atOnce : hurries.seconds)) ** 2 : clamp(age / FALLS.seconds) ** FALLS.pow;
    const group: Group = { ...g, age, way, hurries, lit, glow };
    return way < 1 || n === LAST ? { ...s, group } : { ...s, group: null, landed: group, idle: 0 };
  }
  if (!everyOf(how)) return s;
  // The last one sets out as the streams begin to rest, so its way is the same for everybody.
  if (stage === 'calm') return { ...s, group: setsOut(LAST, bought) };
  const comes = stage === 'gather' && bought > 0 && bought < ALL && (groups ? since >= everyOf(how) && idle >= RESTS : since >= FIRST_GROUP);
  return comes ? { ...s, group: setsOut(groups, bought), groups: groups + 1, since: 0 } : s;
}
/** How much of its way the last one has gone after this part of the calm: it slows as the streams do. */
const comesToRest = (part: number): number => 2 * part - 2 * part ** 3 + part ** 4;
const pales = (how: Adjust): number => Math.max(0.1, Math.min(PALES, 0.6 * how.warning));

// ── what follows from it ────────────────────────────────────────────────────

/** How much of the picture is seen: all of it, except on the way back. */
export const seen = ({ back, up }: Story): number => (back ? 1 - smooth(back.t / DARKENS) : smooth(up / LIGHTENS));

/** How much of `takes` seconds has gone since `from`. 0.1: the address may say 0. */
const part = (snap: number, from: number, takes: number) => (snap < 0 ? 0 : clamp((snap - from) / Math.max(0.1, takes)));
export const shapleyOf = ({ snap }: Story, how: Adjust): number => 1 - part(snap, GOES_OUT, how.shapley);
export const darkOf = ({ snap }: Story, how: Adjust): number => part(snap, darkFrom(how), how.takes);
/** What the picture is told of the loss. With less movement Shapley stays where it is. */
export const lossOf = (s: Story, how: Adjust, less: boolean): Pick<Show, 'warning' | 'snap' | 'shapley' | 'dark' | 'far' | 'away'> => ({
  warning: s.warning, snap: s.snap, shapley: shapleyOf(s, how), dark: darkOf(s, how), far: s.far, away: less ? 0 : how.away * s.away,
});
/** The line in which the owner sends back what they have found. */
export function settingsOf(how: Adjust): string {
  const { warning, waits, shapley, away, takes, mist, thread, tap, hold } = how, share = (n: number) => Math.round(100 * n);
  return `Thread: warning ${warning}, wait ${waits}, shapley ${shapley}, away ${share(away)}, dark ${takes}, mist ${share(mist)}, light ${share(thread)}, tap ${share(tap)}, group ${everyOf(how)}, hold ${hold}`;
}

/** The line on the screen, for how long, and in how many seconds it fades. 0: it stands. */
export function lineOf({ stage, t, snap, back }: Story, how: Adjust): { name: LineName; since: number; fades: number } | null {
  const name = stage === 'line' ? 'voids' : 'reach', since = stage === 'line' ? t : stage === 'snap' ? snap - lineAt(how) : -1, { leaves, gone } = secondsOf(name);
  return since < 0 || since >= gone ? null : { name, since, fades: back ? DARKENS : since >= leaves ? gone - leaves : 0 };
}

/** Of the music. After the snap there is less of it: it comes back as the line goes. */
const THIN = 0.62, RETURNS = 7;
export function musicOf(s: Story, how: Adjust): number {
  const { snap, stage } = s, all = stage === 'ember' ? THIN : snap < 0 ? 1 : THIN * smooth((snap - lineAt(how) - secondsOf('reach').leaves) / RETURNS);
  return all * seen(s); // on the way back it goes and comes with the picture
}

/** Which buttons there are. */
export const asksForDay = ({ stage, warning, short, day, back }: Story): boolean => stage === 'warning' && warning >= 1 && !short && !day && !back;
export const asksForAgain = ({ stage, back }: Story): boolean => stage === 'after' && !back;
export const asksForStart = ({ stage, back }: Story): boolean => (stage === 'after' || stage === 'ember') && !back;

// ── any moment of it, for a still picture ───────────────────────────────────

const STAGES: readonly Stage[] = ['calm', 'rest', 'line', 'warning', 'snap', 'after'];
const TICK = 1 / 60;
/** `at`: a stage, or `bought0` to `bought6`: that many are bought, the last of them just now. Then `t` seconds more, and nobody touches anything.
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
  if (at === 'ember') {
    s = LEADS.ember(how);
    go(t, before);
    return s;
  }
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
