// The trial of one thread between two voids (src/trial/story.ts): it comes to its end whatever is tapped when, nothing in
// it jumps, the dark sets out only when Shapley has gone, and each moment can be had as a still picture.

import { describe, expect, it } from 'vitest';
import {
  ALL, asksForAgain, asksForDay, begin, darkFrom, darkOf, GOES_OUT, lineAt, lineOf, momentOf, musicOf, offers, on, RECOMMENDED, seen, shapleyOf, step,
  type Adjust, type Event, type Stage, type Story,
} from '../../trial/story';
import { CARDS, LINES, secondsOf, type LineName } from '../../trial/words';

const FRAME = 1 / 60;
/** Goes on for so many seconds, or until something is so. */
function run(s: Story, seconds: number, { how = RECOMMENDED, until = () => false, each = () => {} }: { how?: Adjust; until?: (s: Story) => boolean; each?: (s: Story, before: Story) => void } = {}): Story {
  for (let t = 0; t < seconds && !until(s); t += FRAME) {
    const next = step(s, FRAME, how);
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
    const s = momentOf('warning', 7, RECOMMENDED)!;
    expect(asksForDay(s)).toBe(true);
    expect(on(s, 'day')).toMatchObject({ stage: 'snap', snap: 0 });
  });
});

describe('the snap', () => {
  it('has the pace and the light the owner has found', () => {
    expect(RECOMMENDED).toEqual({ warning: 20, waits: 6, shapley: 5, takes: 12, mist: 0.75, thread: 1.2 });
  });
  it('goes second by second as in the plan', () => {
    const snap = (t: number) => momentOf('snap', t, RECOMMENDED)!;
    expect(musicOf(snap(0), RECOMMENDED)).toBe(0);
    expect([0.9, 3.5, 6.1].map((t) => Math.round(100 * shapleyOf(snap(t), RECOMMENDED)))).toEqual([100, 50, 0]);
    expect([6.9, 13, 19.1].map((t) => Math.round(100 * darkOf(snap(t), RECOMMENDED)))).toEqual([0, 50, 100]);
    expect(lineOf(snap(20.9), RECOMMENDED)).toBeNull();
    expect(lineOf(snap(21.1), RECOMMENDED)?.name).toBe('reach');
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

it('goes back through black, to the start or to shortly before the snap', () => {
  const over = momentOf('after', 1, RECOMMENDED)!;
  for (const [event, stage] of [['start again', 'gather'], ['snap again', 'warning']] as const) {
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
    for (const of of ['pull', 'streams', 'warning'] as const) expect(Math.abs(now[of] - before[of])).toBeLessThan(0.06);
    for (const of of [shapleyOf, darkOf]) expect(Math.abs(of(now, RECOMMENDED) - of(before, RECOMMENDED))).toBeLessThan(0.01);
  } });
  expect(s.stage).toBe('after');
});

it('comes to its end whatever is pressed when', () => {
  const EVENTS: Event[] = ['buy', 'tap', 'void', 'day', 'snap again', 'start again'];
  for (let seed = 1; seed <= 12; seed++) {
    let n = seed * 7919;
    const chance = () => (n = (n * 16807) % 2147483647) / 2147483647;
    let s = begin();
    for (let i = 0; i < 400; i++) s = run(on(s, EVENTS[Math.floor(chance() * (chance() < 0.1 ? 6 : 4))]), chance());
    s = run(s, 2);
    if (s.stage === 'gather') s = buyAll(s);
    for (let i = 0; i < 1200 && s.stage !== 'after'; i++) s = run(on(s, chance() < 0.5 ? 'tap' : 'void'), 0.3);
    expect(s.stage).toBe('after');
  }
});

it('has a still picture of every moment, and none of what does not exist', () => {
  expect(momentOf('bought0', 0, RECOMMENDED)).toMatchObject({ bought: 0, pull: 0 });
  expect(momentOf('bought4', 1.5, RECOMMENDED)!.pull).toBeCloseTo(3.5, 1);
  for (const stage of ['calm', 'rest', 'line', 'warning', 'snap', 'after']) expect(momentOf(stage, 0.5, RECOMMENDED)?.stage).toBe(stage);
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
