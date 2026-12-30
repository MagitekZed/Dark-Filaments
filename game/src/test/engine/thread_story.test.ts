// The trial of one thread between two voids (src/trial/story.ts): it comes to its end whatever is tapped when, nothing in
// it jumps, all that is farther than Shapley has gone before Shapley begins to, the dark sets out only when Shapley has gone, and each
// moment can be had as a still picture. Groups fall in one after the other, and a touch holds the dark back for as long as the panel says
// and no longer.

import { describe, expect, it, vi } from 'vitest';
import {
  ALL, asksForAgain, asksForDay, asksForStart, begin, darkFrom, darkOf, EMBER, everyOf, FALLS, GOES_OUT, LAST, lineAt, lineOf, lossOf, momentOf, musicOf, offers, on, RECOMMENDED, seen, settingsOf, shapleyOf, step,
  type Adjust, type Event, type Meanwhile, type Stage, type Story,
} from '../../trial/story';
import { CARDS, LINES, secondsOf, type LineName } from '../../trial/words';

// They work through all the lights or many whole evenings, and a busy or slow computer needs its time for that.
vi.setConfig({ testTimeout: 30_000 });

const FRAME = 1 / 60;
/** Goes on for so many seconds, or until something is so. */
function run(s: Story, seconds: number, { how = RECOMMENDED, until = () => false, each = () => {}, while: meanwhile }: { how?: Adjust; until?: (s: Story) => boolean; each?: (s: Story, before: Story) => void; while?: Meanwhile } = {}): Story {
  for (let t = 0; t < seconds && !until(s); t += FRAME) {
    const next = step(s, FRAME, how, meanwhile);
    each(next, s);
    s = next;
  }
  return s;
}
/** Each as soon as it is offered. */
function buyAll(s = begin()): Story {
  while (s.bought < ALL) s = on(run(s, 10, { until: offers }), 'buy');
  return s;
}
const at = (stage: Stage) => (s: Story) => s.stage === stage;

describe('the purchases', () => {
  it('draw their part out within some seconds, one after the other', () => {
    let s = begin();
    for (let i = 1; i <= ALL; i++) {
      s = run(on(s, 'buy'), 3.6);
      expect(s.pull).toBeGreaterThan(i - 0.15);
      expect(s.pull).toBeLessThanOrEqual(i);
    }
  });
  it('are seen one by one, also if somebody hurries: the next is there when half of the last has come', () => {
    let s = on(begin(), 'buy');
    expect(on(s, 'buy')).toBe(s);
    expect(offers(run(s, 1))).toBe(false);
    s = run(s, 5, { until: offers });
    expect(s.pull).toBeCloseTo(0.5, 1);
    expect(s.time).toBeGreaterThan(1.2);
    s = buyAll();
    expect(s.time).toBeGreaterThan(7);
    expect(run(s, 20, { until: at('calm') }).stage).toBe('calm');
  });
  it('are six and no more, and only at the beginning', () => {
    expect(on(buyAll(), 'buy').bought).toBe(ALL);
    const s = momentOf('rest', 1, RECOMMENDED)!;
    expect(on(s, 'buy')).toBe(s);
  });
  it('wait for whoever makes them', () => {
    expect(run(begin(), 300).stage).toBe('gather');
  });
});

describe('the groups', () => {
  /** One card is bought, and then nobody does anything. When each sets out, and when each arrives. */
  const alone = (how: Adjust, seconds: number, act: (s: Story) => Story = (s) => s) => {
    const sets: number[] = [], lands: number[] = [];
    let s = on(begin(), 'buy');
    for (let t = 0; t < seconds; t += FRAME) {
      const next = step(act(s), FRAME, how);
      if (next.groups > s.groups) sets.push(t);
      if (next.landed) lands.push(t);
      s = next;
    }
    return { sets, lands };
  };
  it('begin eight seconds after the first purchase, and not before', () => {
    expect(run(begin(), 200).groups).toBe(0);
    expect(alone(RECOMMENDED, 20).sets[0]).toBeCloseTo(8, 1);
  });
  it('come one after the other, never two, as often as the panel says or as soon as there is room', () => {
    for (const group of [5, 15, 45, 120]) {
      const how = { ...RECOMMENDED, group }, { sets, lands } = alone(how, 500);
      expect(sets.length).toBeGreaterThan(3);
      sets.slice(1).forEach((t, i) => {
        expect(t - lands[i]).toBeGreaterThan(4.9);
        expect(t - sets[i]).toBeCloseTo(Math.max(everyOf(how), FALLS.seconds + 5), 0);
      });
    }
  });
  it('arrive by themselves if nobody catches them, in forty seconds and a little faster and faster', () => {
    const { sets, lands } = alone(RECOMMENDED, 60);
    expect(lands[0] - sets[0]).toBeCloseTo(FALLS.seconds, 0);
    let s = run(on(begin(), 'buy'), 9), was = 0;
    for (let i = 0; i < 10; i++) {
      const before = s.group!.way;
      s = run(s, 3.5);
      expect(s.group!.way - before).toBeGreaterThan(was);
      was = s.group!.way - before;
    }
  });
  it('are there two seconds after they are caught, wherever that was, and at once with less movement', () => {
    for (const t of [9, 20, 46.5]) {
      const caught = on(run(on(begin(), 'buy'), t), 'catch'), left = Math.min(2, FALLS.seconds + 8 - t);
      expect(run(caught, left - 0.1).group).not.toBeNull();
      expect(run(caught, left + 0.1).group).toBeNull();
      expect(run(caught, 0.2, { while: { less: true } }).group).toBeNull();
      // A second tap does not hold them up.
      expect(run(on(run(caught, left / 2), 'catch'), left / 2 + 0.1).group).toBeNull();
    }
  });
  it('do not come at all at 0', () => {
    expect(alone({ ...RECOMMENDED, group: 0 }, 300).sets).toEqual([]);
    expect(run(buyAll(run(begin(), 1)), 1, { how: { ...RECOMMENDED, group: 0 } }).bought).toBe(ALL);
  });
  it('are all where they belong before all comes to rest: one that is under way at the last purchase gets there at once', () => {
    let s = run(on(begin(), 'buy'), 25);
    s = run(buyAll(s), 0);
    expect(s.group!.way).toBeLessThan(0.8);
    const landed: Array<Story['landed']> = [];
    s = run(s, 20, { until: at('calm'), each: (now, was) => {
      if (now.landed) landed.push(now.landed);
      if (now.group && was.group) expect(now.group.way - was.group.way).toBeLessThan(0.05);
    } });
    // Nobody has caught it, so it arrives as a missed one.
    expect(landed).toMatchObject([{ n: 0, caught: false }]);
    expect(s.group?.n ?? LAST).toBe(LAST);
  });
  it('end the same for everybody: the last one comes to rest at the same place, however somebody has bought and tapped', () => {
    const ends = new Set<string>();
    for (let pause = 0; pause < 60; pause += 1.7) for (const catches of [false, true]) {
      let s = run(on(begin(), 'buy'), pause);
      if (catches) s = on(s, 'catch');
      s = run(buyAll(s), 60, { until: at('rest'), each: ({ stage, group }) => { if (stage === 'calm' && group) expect(group.n).toBe(LAST); } });
      const { n, bought, way, caught, hurries } = s.group!;
      ends.add(JSON.stringify([n, bought, way, caught, hurries]));
      // Touched, it stays there.
      const later = run(on(run(s, 3), 'catch'), 3);
      expect(later.group).toMatchObject({ way, caught: false });
      expect(later.landed).toBeNull();
    }
    expect([...ends]).toEqual([JSON.stringify([LAST, ALL, 1, false, null])]);
  });
  it('stop with the streams, the last one ever slower and not at once', () => {
    let was = 0.005;
    run(run(buyAll(), 20, { until: at('calm') }), 6.9, { each: (now, before) => {
      if (!before.group) return;
      const step = now.group!.way - before.group.way;
      expect(step).toBeGreaterThanOrEqual(0);
      expect(step).toBeLessThanOrEqual(was + 1e-9);
      expect(was - step).toBeLessThan(0.0005);
      was = step;
    } });
    expect(was).toBeLessThan(0.0005);
  });
  it('shine when they are touched, and quick taps only keep the last one shining', () => {
    const rest = momentOf('rest', 1, RECOMMENDED)!, light = (every: number) => {
      const seen: number[] = [];
      let s = rest;
      for (let i = 0; i < 120; i++) {
        s = step(i % every ? s : on(s, 'catch'), FRAME, RECOMMENDED);
        seen.push(s.group!.glow);
      }
      return seen;
    };
    expect(rest.group!.glow).toBe(0);
    for (const every of [6, 12, 20]) expect(Math.min(...light(every).slice(10))).toBe(1);
    // Touched once a second it comes and goes softly, and never jumps.
    light(60).forEach((now, i, all) => { if (i) expect(Math.abs(now - all[i - 1])).toBeLessThan(0.15); });
    expect(run(on(rest, 'catch'), 1.5).group!.glow).toBe(0);
  });
  it('stand there again when the snap is played again, from wherever that was asked for', () => {
    for (const s of [momentOf('after', 1, RECOMMENDED)!, momentOf('bought1', 12, RECOMMENDED)!]) {
      expect(run(on(s, 'snap again'), 2).group).toMatchObject({ n: LAST, bought: ALL, way: 1 });
      expect(run(on(s, 'snap again'), 2, { how: { ...RECOMMENDED, group: 0 } }).group).toBeNull();
    }
  });
});

describe('the rest', () => {
  const resting = momentOf('rest', 0, RECOMMENDED)!;
  it('begins once the streams have come to rest', () => {
    expect(resting.streams).toBe(0);
    expect(momentOf('calm', 3, RECOMMENDED)!.streams).toBeGreaterThan(0.2);
  });
  it('ends after the third tap into a void', () => {
    let s = resting;
    for (let i = 0; i < 2; i++) s = run(on(s, 'void'), 2);
    expect(s.stage).toBe('rest');
    expect(run(on(s, 'void'), 2).stage).toBe('line');
  });
  it('ends after a quiet quarter of a minute, counted from the last touch', () => {
    expect(run(resting, 14.9).stage).toBe('rest');
    expect(run(resting, 15.1).stage).toBe('line');
    expect(run(on(run(resting, 10), 'tap'), 14.9).stage).toBe('rest');
  });
  it('ends also if somebody taps on and on, whatever is tapped', () => {
    for (const what of ['tap', 'void'] as const) {
      let s = resting;
      for (let i = 0; i < 46 * 5 && s.stage === 'rest'; i++) s = run(on(s, what), 0.2);
      expect(s.stage).toBe('line');
    }
  });
  it('counts every tap that leaves a small light, and none made before', () => {
    const taps = (t: number, many: number) => {
      let s = momentOf('calm', t, RECOMMENDED)!;
      for (let i = 0; i < many; i++) s = on(s, 'void');
      return run(s, 20, { until: at('rest') });
    };
    expect(run(taps(1, 5), 5).stage).toBe('rest');
    expect(run(on(taps(5, 2), 'void'), 2).stage).toBe('line');
    expect(run(taps(5, 3), 2).stage).toBe('line');
  });
});

describe('the warning', () => {
  it('begins when the line has gone, and lasts as long as the panel says', () => {
    for (const warning of [4, 20, 60]) {
      const how = { ...RECOMMENDED, warning }, s = momentOf('warning', 0, how)!;
      expect(lineOf(s, how)).toBeNull();
      expect(run(s, warning - 0.1, { how }).stage).toBe('warning');
      expect(run(s, warning - 0.1, { how }).warning).toBe(1);
      expect(run(s, warning + 0.1, { how }).stage).toBe('snap');
    }
  });
  it('ends with the button, which is there once the thread has paled', () => {
    expect(asksForDay(momentOf('warning', 1, RECOMMENDED)!)).toBe(false);
    const s = momentOf('warning', 7, RECOMMENDED)!, pressed = on(s, 'day');
    expect(asksForDay(s)).toBe(true);
    expect(asksForDay(pressed)).toBe(false);
    // Shapley waits until all that is farther has gone, and no longer.
    expect(pressed).toMatchObject({ stage: 'warning', day: true });
    expect(run(pressed, 4.5, { until: at('snap') }).stage).toBe('snap');
    expect(run(on(momentOf('warning', 19, RECOMMENDED)!, 'day'), 0.1).stage).toBe('snap');
  });
});

describe('the snap', () => {
  it('has the numbers the owner has found', () => {
    expect(RECOMMENDED).toEqual({ warning: 20, waits: 8, shapley: 6, away: 0.6, takes: 12, mist: 0.75, thread: 1.2, tap: 0.2, group: 45, hold: 0 });
    expect(settingsOf(RECOMMENDED)).toBe('Thread: warning 20, wait 8, shapley 6, away 60, dark 12, mist 75, light 120, tap 20, group 45, hold 0');
  });
  it('goes second by second as in the plan', () => {
    const snap = (t: number) => momentOf('snap', t, RECOMMENDED)!;
    expect(musicOf(snap(0), RECOMMENDED)).toBe(0);
    expect([0.9, 4, 7.1].map((t) => Math.round(100 * shapleyOf(snap(t), RECOMMENDED)))).toEqual([100, 50, 0]);
    expect([8.9, 15, 21.1].map((t) => Math.round(100 * darkOf(snap(t), RECOMMENDED)))).toEqual([0, 50, 100]);
    expect(lineOf(snap(22.9), RECOMMENDED)).toBeNull();
    expect(lineOf(snap(23.1), RECOMMENDED)?.name).toBe('reach');
  });
  it('follows the panel', () => {
    const how = { ...RECOMMENDED, waits: 7, takes: 20 };
    expect(darkOf(momentOf('snap', GOES_OUT + 17, how)!, how)).toBeCloseTo(0.5, 1);
    expect(lineAt(how)).toBe(30);
  });
  it('lets nothing be left of Shapley when the dark sets out, whatever the panel says', () => {
    for (const shapley of [0.5, 5, 12]) for (const waits of [0, 6, 10]) {
      const how = { ...RECOMMENDED, shapley, waits };
      let went = 0;
      run(momentOf('snap', 0, how)!, lineAt(how), { how, each: (now, before) => {
        const left = shapleyOf(now, how), was = shapleyOf(before, how);
        if (darkOf(now, how) > 0) expect(left).toBe(0);
        expect(left).toBeLessThanOrEqual(was);
        // No frame takes more of it than its share: at the shortest there are still thirty of them.
        expect(was - left).toBeLessThan(1.1 * (FRAME / shapley));
        if (left < was) went += FRAME;
      } });
      expect(went).toBeCloseTo(shapley, 1);
      expect(darkFrom(how)).toBe(GOES_OUT + Math.max(shapley, waits));
    }
  });
  it('lets the music come back only as the line goes, and with less of it', () => {
    const lineGoes = lineAt(RECOMMENDED) + secondsOf('reach').leaves;
    expect(musicOf(momentOf('snap', lineGoes - 0.1, RECOMMENDED)!, RECOMMENDED)).toBe(0);
    const after = run(momentOf('after', 10, RECOMMENDED)!, 30);
    expect(musicOf(after, RECOMMENDED)).toBeGreaterThan(0.3);
    expect(musicOf(after, RECOMMENDED)).toBeLessThan(0.8);
    expect(after.stage).toBe('after');
    expect(asksForAgain(after)).toBe(true);
  });
});

describe('what is farther than Shapley', () => {
  const WARNINGS = [0, 4, 13, 20, 60], DAYS = [0, 0.5, 3, 7.8, 15, Infinity];
  /** All of the warning and the snap, with "Another day" pressed after so many seconds. */
  const snaps = (how: Adjust, day: number, each: (now: Story, before: Story) => void) => {
    let s = run(momentOf('warning', 0, how)!, Math.min(day, how.warning + 5), { how, until: at('snap'), each });
    if (s.stage === 'warning') s = on(s, 'day');
    return run(s, 12 + GOES_OUT + how.shapley, { how, until: (now) => shapleyOf(now, how) === 0, each });
  };
  it('has gone, all of it, before Shapley begins to go, whatever the panel says and however early the day is pressed', () => {
    for (const warning of WARNINGS) for (const day of DAYS) for (const shapley of [0.5, 5, 12]) {
      const how = { ...RECOMMENDED, warning, shapley };
      const end = snaps(how, day, (now, before) => {
        if (shapleyOf(now, how) < 1 || now.stage === 'snap') expect(now.far).toBe(1);
        // Never back, and not in one jump: at the very least in three seconds.
        expect(now.far).toBeGreaterThanOrEqual(before.far);
        expect(now.far - before.far).toBeLessThan(FRAME / 3);
      });
      expect(shapleyOf(end, how)).toBe(0);
    }
  });
  it('is all there until the warning, and goes over most of it', () => {
    expect(momentOf('line', 10, RECOMMENDED)!.far).toBe(0);
    expect(momentOf('warning', 8.5, RECOMMENDED)!.far).toBeCloseTo(0.5, 2);
    expect(momentOf('warning', 16, RECOMMENDED)!.far).toBeLessThan(1);
    expect(momentOf('warning', 17.1, RECOMMENDED)!.far).toBe(1);
  });
  it('goes faster once the day is pressed, but not like a lamp: at first hardly twice as fast, and Shapley waits some seconds for it', () => {
    const s = on(momentOf('warning', 8, RECOMMENDED)!, 'day'), before = momentOf('warning', 7.5, RECOMMENDED)!;
    expect(run(s, 0.5).far - s.far).toBeLessThan(2 * (s.far - before.far));
    expect(run(s, 3, { until: at('snap') }).stage).toBe('warning');
    // The later it is pressed, the less is left to wait for.
    expect(run(on(momentOf('warning', 14, RECOMMENDED)!, 'day'), 1, { until: at('snap') }).stage).toBe('snap');
  });
  it('and all the rest of the loss is told to the picture; with less movement Shapley stays where it is', () => {
    const s = momentOf('snap', 3, RECOMMENDED)!;
    expect(lossOf(s, RECOMMENDED, false)).toEqual({ warning: 1, snap: s.snap, shapley: shapleyOf(s, RECOMMENDED), dark: 0, far: 1, away: 0.6 * s.away });
    expect(lossOf(s, RECOMMENDED, true)).toEqual({ ...lossOf(s, RECOMMENDED, false), away: 0 });
    expect(lossOf(momentOf('warning', 8, RECOMMENDED)!, RECOMMENDED, false).far).toBeCloseTo(8 / 17, 2);
  });
  it('has gone already when the snap is played again, and is there again from the start', () => {
    const over = momentOf('after', 1, RECOMMENDED)!;
    expect(run(on(over, 'snap again'), 1).far).toBe(1);
    expect(run(on(over, 'start again'), 1)).toMatchObject({ far: 0, away: 0, day: false });
  });
  it('is followed by Shapley, which draws away ever faster and never back', () => {
    for (const warning of WARNINGS) for (const day of DAYS) for (const shapley of [0.5, 5, 12]) {
      const how = { ...RECOMMENDED, warning, shapley };
      let was = 0;
      const end = snaps(how, day, (now, before) => {
        const step = now.away - before.away;
        if (shapleyOf(now, how) > 0) expect(step).toBeGreaterThanOrEqual(was - 1e-9);
        // No jolt: it never gets much faster from one frame to the next.
        expect(step - was).toBeLessThan((4 * FRAME ** 2) / (GOES_OUT + shapley) ** 2 + 1e-9);
        was = Math.max(step, 0);
      });
      expect(end.away).toBeGreaterThan(0.8);
      expect(end.away).toBeLessThan(1.05);
    }
    // Nor does it go farther if somebody gives it more time while it goes.
    for (const t of [1.5, 3, 5]) expect(run(momentOf('snap', t, { ...RECOMMENDED, shapley: 1 })!, 20, { how: { ...RECOMMENDED, shapley: 12 } }).away).toBeLessThan(1.05);
    expect(momentOf('warning', 19.9, RECOMMENDED)!.away).toBeCloseTo(0.15, 2);
    // What has gone does not go on.
    expect(momentOf('after', 5, RECOMMENDED)!.away).toBeCloseTo(momentOf('snap', 7, RECOMMENDED)!.away, 2);
  });
  it('and the snap that is played again begin with Shapley where the warning has left it', () => {
    const s = run(on(momentOf('after', 1, RECOMMENDED)!, 'snap again'), 3);
    expect(s.stage).toBe('warning');
    expect(s.away).toBeCloseTo(0.15, 5);
  });
});

/** Frame by frame until so much has come of the dark, and how many seconds that took. */
function theDark(how: Adjust, touched: (t: number) => boolean): { seconds: number; slowest: number } {
  let s = momentOf('snap', darkFrom(how), how)!, seconds = 0, slowest = 1;
  for (; darkOf(s, how) < 1 && seconds < 100; seconds += FRAME) {
    s = step(s, FRAME, how, { touched: touched(seconds) });
    slowest = Math.min(slowest, s.pace);
  }
  return { seconds, slowest };
}
describe('a touch that holds the dark back', () => {
  const how = (hold: number): Adjust => ({ ...RECOMMENDED, hold });
  it('is not there at first', () => expect(RECOMMENDED.hold).toBe(0));
  it('gives it the seconds that were worked out', () => {
    expect([5, 10, 20, 30].map((hold) => Math.round(theDark(how(hold), () => true).seconds))).toEqual([16, 21, 30, 40]);
    expect(Math.round(theDark(how(10), (t) => t < 3).seconds)).toBe(15);
  });
  it('never adds more than the panel says, and never stops the dark', () => {
    for (const hold of [1, 5, 10, 20, 30]) for (const takes of [1, 12, 30]) for (const touched of [() => true, (t: number) => t % 1 < 0.5, (t: number) => t > 4]) {
      const { seconds, slowest } = theDark({ ...how(hold), takes }, touched);
      expect(seconds).toBeLessThan(takes + hold + 0.1);
      expect(slowest).toBeGreaterThanOrEqual(0.15 - 1e-9);
    }
  });
  it('changes nothing at 0, and nothing before the dark sets out or once it has come', () => {
    const go = (s: Story, seconds: number, hold: number, touched: boolean) => run(s, seconds, { how: how(hold), while: { touched } });
    expect(go(momentOf('snap', 0, how(0))!, 45, 0, true)).toEqual(go(momentOf('snap', 0, how(0))!, 45, 0, false));
    const before = momentOf('warning', 15, how(20))!, dark = momentOf('snap', darkFrom(how(20)) + 12.1, how(20))!;
    expect(go(before, 5 + darkFrom(how(20)) - 0.1, 20, true)).toEqual(go(before, 5 + darkFrom(how(20)) - 0.1, 20, false));
    expect(go(dark, 5, 20, true)).toEqual(go(dark, 5, 20, false));
  });
  it('lets go within half a second, and what was held stays held', () => {
    const at = momentOf('snap', darkFrom(how(10)), how(10))!, held = run(at, 3, { how: how(10), while: { touched: true } }), free = run(held, 0.55, { how: how(10) });
    expect(held.pace).toBeLessThan(0.3);
    expect(free.pace).toBe(1);
    expect(run(free, 2, { how: how(10) }).pace).toBe(1);
    // Again only what is left of it.
    expect(run(free, 0.5, { how: how(10), while: { touched: true } }).pace).toBeGreaterThan(held.pace);
  });
  it('lets go softly also when the dark arrives', () => {
    for (const from of [0, 9, 11, 11.8]) {
      let s = momentOf('snap', darkFrom(how(20)) + from, how(20))!;
      s = run(s, 60, { how: how(20), while: { touched: true }, until: (now) => now.snap > darkFrom(how(20)) + 13, each: (now, was) => expect(Math.abs(now.pace - was.pace)).toBeLessThan(0.06) });
      expect(s.pace).toBe(1);
    }
  });
  it('is there again, all of it, when the snap is played again', () => {
    const held = run(momentOf('snap', darkFrom(how(10)), how(10))!, 8, { how: how(10), while: { touched: true } });
    expect(held.held).toBeGreaterThan(5);
    expect(run(on(held, 'snap again'), 2, { how: how(10) })).toMatchObject({ stage: 'warning', held: 0, pace: 1 });
  });
  it('leaves the line two seconds after the dark', () => {
    const s = run(momentOf('snap', darkFrom(how(10)), how(10))!, 60, { how: how(10), while: { touched: true }, until: (now) => darkOf(now, how(10)) >= 1 });
    expect(lineOf(run(s, 1.9, { how: how(10), while: { touched: true } }), how(10))).toBeNull();
    expect(lineOf(run(s, 2.1, { how: how(10), while: { touched: true } }), how(10))?.name).toBe('reach');
  });
});

describe('the last light', () => {
  const last = momentOf('ember', 0, RECOMMENDED)!;
  it('loses half of itself in nine seconds, and never all of it', () => {
    expect(run(last, 9).ember).toBeCloseTo(0.5, 2);
    expect(run(last, 18).ember).toBeCloseTo(0.25, 2);
    expect(run(last, 400).ember).toBe(EMBER.least);
  });
  it('loses nothing while a finger rests, and goes on from there', () => {
    const held = run(run(last, 9), 60, { while: { touched: true } });
    expect(held.ember).toBeCloseTo(0.5, 2);
    expect(run(held, 9).ember).toBeCloseTo(0.25, 2);
  });
  it('is only there when it is asked for, and leads back to the start', () => {
    expect(asksForStart(last)).toBe(true);
    expect(asksForAgain(last)).toBe(false);
    expect(run(last, 600).stage).toBe('ember');
    expect(run(on(last, 'start again'), 3)).toMatchObject({ stage: 'gather', bought: 0, ember: 1 });
  });
});

it('goes back through black, to the start, to shortly before the snap, or to the last light', () => {
  const over = momentOf('after', 1, RECOMMENDED)!;
  for (const [event, stage] of [['start again', 'gather'], ['snap again', 'warning'], ['last light', 'ember']] as const) {
    let darkest = 1;
    const s = run(on(over, event), 3, { each: (now, before) => {
      if (now.pull !== before.pull || shapleyOf(now, RECOMMENDED) !== shapleyOf(before, RECOMMENDED)) darkest = Math.min(darkest, seen(now));
    } });
    expect(darkest).toBeLessThan(0.01);
    expect(s).toMatchObject({ stage, snap: -1, back: null });
    expect(seen(s)).toBe(1);
    expect(s.time).toBeGreaterThan(over.time);
  }
  const s = run(on(over, 'snap again'), 10, { until: at('snap') });
  expect(s).toMatchObject({ stage: 'snap', pull: ALL, warning: 1 });
});

it('never jumps', () => {
  const s = run(buyAll(), 200, { each: (now, before) => {
    for (const of of ['pull', 'streams', 'warning', 'far', 'away'] as const) expect(Math.abs(now[of] - before[of])).toBeLessThan(0.06);
    for (const of of [shapleyOf, darkOf]) expect(Math.abs(of(now, RECOMMENDED) - of(before, RECOMMENDED))).toBeLessThan(0.01);
  } });
  expect(s.stage).toBe('after');
});

it('comes to its end whatever is pressed when', () => {
  const EVENTS: Event[] = ['buy', 'tap', 'void', 'catch', 'day', 'snap again', 'start again', 'last light'];
  for (let seed = 1; seed <= 12; seed++) {
    let n = seed * 7919;
    const chance = () => (n = (n * 16807) % 2147483647) / 2147483647;
    let s = begin();
    for (let i = 0; i < 400; i++) s = run(on(s, EVENTS[Math.floor(chance() * (chance() < 0.1 ? 8 : 5))]), chance());
    s = run(s, 2);
    if (s.stage === 'ember') s = run(on(s, 'start again'), 3);
    if (s.stage === 'gather') s = buyAll(s);
    for (let i = 0; i < 1200 && s.stage !== 'after'; i++) s = run(on(s, chance() < 0.5 ? 'tap' : 'void'), 0.3);
    expect(s.stage).toBe('after');
  }
});

it('has a still picture of every moment, and none of what does not exist', () => {
  expect(momentOf('bought0', 0, RECOMMENDED)).toMatchObject({ bought: 0, pull: 0 });
  expect(momentOf('bought4', 1.5, RECOMMENDED)!.pull).toBeCloseTo(3.5, 1);
  for (const stage of ['calm', 'rest', 'line', 'warning', 'snap', 'after']) expect(momentOf(stage, 0.5, RECOMMENDED)?.stage).toBe(stage);
  expect(momentOf('ember', 20, RECOMMENDED)).toMatchObject({ stage: 'ember', pull: ALL });
  expect(momentOf('nowhere', 1, RECOMMENDED)).toBeNull();
  const heard: Story[] = [], last = momentOf('snap', 5, RECOMMENDED, (s) => heard.push(s), 3)!;
  expect(heard.at(-1)).toEqual(last);
  expect(last.time - heard[0].time).toBeCloseTo(3, 1);
});

describe('the words', () => {
  it('never shout, and never say you', () => {
    for (const text of [...Object.values(LINES), ...CARDS.flatMap(({ name, says }) => [name, says])]) expect(text).not.toMatch(/!|\byou/i);
  });
  it('stand long enough to be read twice', () => {
    for (const line of Object.keys(LINES) as LineName[]) {
      const { lit, leaves, gone } = secondsOf(line);
      expect(leaves - lit).toBeGreaterThan(8);
      expect(gone).toBeGreaterThan(leaves);
    }
  });
});
