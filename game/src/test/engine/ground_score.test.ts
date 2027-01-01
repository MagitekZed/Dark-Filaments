// What the plan promises of the ground (Design Documents/sound-plan.md), as far as it can be counted without a sound: with the
// owner's sliders, from T1 to T6 (sound/ground/score.ts). That it is the music they chose: ground_parity.test.ts.

import { describe, expect, it } from 'vitest';
import { compose, friends, levelAt, OWNERS_TASTE, type Tone } from '../../sound/ground/score';

/** The beginning and the end of each tier (sound/ground/course.ts), and the most tones that are clearly there at once. */
const PLACES: ReadonlyArray<readonly [tier: string, course: number, most: number]> = [
  ['T1', 0, 7], ['T1', 0.8, 7], ['T2', 1, 8], ['T2', 1.8, 8], ['T3', 2, 9], ['T3', 2.8, 9], ['T4', 3, 10], ['T4', 3.8, 10], ['T5', 4, 11], ['T5', 4.9, 11],
  ['T6', 5.5, 12], ['T6', 5.9, 12], ['after Andromeda', 6, 12],
];
const VISITS = 45, QUARTER = 900;
/** Clearly there: a fifth of its strength. To be heard: over -46 LUFS. */
const CLEAR = 0.2, HEARD = 10 ** -4.6;

function visitOf(n: number, course: number, seconds = QUARTER): Tone[] {
  const score = compose(`u${n % 9}`, course, { visit: 1000 + 977 * n });
  score.jump(course, 0, 1);
  return score.until(seconds).tones;
}
/** For every second how much of the ground is to be heard, and how many tones are clearly there. A breath does not count. */
function heardIn(tones: readonly Tone[], seconds = QUARTER) {
  const power = new Array<number>(seconds + 1).fill(0), many = new Array<number>(seconds + 1).fill(0);
  for (const e of tones) if (e.layer !== 'air') for (let t = Math.ceil(e.at); t <= Math.min(seconds, e.ends); t++) {
    const level = levelAt(e, t);
    power[t] += 10 ** (e.db / 10) * level ** 2;
    if (level > CLEAR) many[t]++;
  }
  return { begins: power.findIndex((p) => p >= HEARD), many, power };
}
/** Seconds of each silence of five seconds and more between two tones. */
function silencesIn({ power, begins }: ReturnType<typeof heardIn>): number[] {
  const all: number[] = [];
  let run = 0;
  for (const p of power.slice(begins)) {
    if (p < HEARD) run++;
    else {
      if (run >= 5) all.push(run);
      run = 0;
    }
  }
  return all;
}
const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);

describe.each(PLACES)('%s, at %s on the course', (_, course, most) => {
  const visits = Array.from({ length: VISITS }, (__, n) => visitOf(n, course)), heard = visits.map((tones) => heardIn(tones));

  it('two tones come at once, and one hears them within six seconds', () => {
    for (const [first, second] of visits) {
      expect(first.at).toBeLessThan(3);
      expect(second.at).toBeLessThan(6);
    }
    expect(Math.max(...heard.map(({ begins }) => begins))).toBeLessThanOrEqual(6);
    expect(Math.min(...heard.map(({ begins }) => begins))).toBeGreaterThanOrEqual(0);
  });

  it('has real silences, and none is longer than a minute and a half', () => {
    const each = heard.map(silencesIn), all = each.flat();
    expect(Math.max(...all)).toBeLessThanOrEqual(90);
    // Four to eight in a quarter of an hour, of a quarter of a minute, more of them at the beginning.
    expect(all.length / VISITS).toBeGreaterThan(3.5);
    expect(all.length / VISITS).toBeLessThan(8.5);
    expect(sum(all) / all.length).toBeGreaterThan(12);
    expect(sum(all) / all.length).toBeLessThan(23);
    expect(sum(all) / VISITS / QUARTER).toBeLessThan(0.2);
  });

  it('never has more tones at once than the plan says', () => {
    expect(Math.max(...heard.flatMap(({ many }) => many))).toBeLessThanOrEqual(most);
  });

  it('holds no half tone, no tritone and nothing close in the depth for a second, and only notes of C minor', () => {
    const until = (e: Tone) => e.at + e.swell + e.stand + e.fade * (e.rings ? 1 - Math.cbrt(CLEAR) : 0.71), from = (e: Tone) => e.at + 0.29 * e.swell;
    for (const tones of visits) {
      const held = tones.filter((e) => e.layer !== 'air');
      held.forEach((a, i) => {
        expect(['C', 'D', 'Eb', 'F', 'G', 'Ab', 'Bb']).toContain(a.pitch.slice(0, -1));
        for (const b of held.slice(i + 1)) {
          if (b.at > a.ends) break;
          if (a.midi !== b.midi && !friends(a.midi, b.midi)) expect(Math.min(until(a), until(b)) - Math.max(from(a), from(b))).toBeLessThan(1);
        }
      });
    }
  });

  it('holds no tone much longer than a minute', () => {
    expect(Math.max(...visits.flat().filter((e) => e.layer !== 'air').map((e) => e.ends - e.at))).toBeLessThan(75);
  });
});

describe('the same calls', () => {
  const steps = [[60, 4.1], [200, 4.9], [420, 5.5], [600, 6]] as const;
  /** Asked every so many seconds. The calls come at the same times. */
  function play(every: number): Tone[] {
    const score = compose('a universe', 4, { visit: 3 }), all: Tone[] = [];
    score.jump(4, 0, 1);
    for (let t = 0, i = 0; t < QUARTER; t += every) {
      if (i < steps.length && steps[i][0] === t) score.course(steps[i++][1], t);
      all.push(...score.until(t + every).tones);
    }
    return all;
  }
  it('give the same music, however often the score is asked', () => {
    expect(play(20)).toEqual(play(20));
    expect(play(0.5)).toEqual(play(20));
    expect(play(5)).toEqual(play(20));
  });
  it('give another one in another visit, and in another universe', () => {
    const music = (seed: string, visit: number) => compose(seed, 4, { visit }).until(300).tones.map((e) => e.pitch).join(' ');
    expect(new Set([music('a', 1), music('a', 2), music('b', 1)]).size).toBe(3);
  });
});

describe('a visit', () => {
  it('begins in weather of its own, which goes on through a jump', () => {
    const at = (visit: number, sameWeather = false) => {
      const score = compose('a universe', 4, { visit, sameWeather }), before = score.inside().weather(0);
      score.jump(4, 0, 1);
      expect(score.inside().weather(0) === before).toBe(!sameWeather);
      return score.inside().weather(0);
    };
    const all = Array.from({ length: 60 }, (_, n) => at(n));
    expect(Math.min(...all)).toBeLessThan(-0.8);
    expect(Math.max(...all)).toBeGreaterThan(0.8);
    // For comparing places by ear all begin alike.
    expect(new Set([1, 2, 3].map((n) => at(n, true).toFixed(9))).size).toBe(1);
  });
  it('swells by 1.4 dB up and down, or by as much as is asked for from then on, and is the same music', () => {
    const tones = (swells: number | undefined, then?: number) => {
      const score = compose('a universe', 4, { visit: 2, swells });
      score.jump(4, 0, 1);
      const first = score.until(600).tones;
      if (then !== undefined) score.swell(then);
      return { weather: score.inside().weather, all: [...first, ...score.until(3000).tones] };
    };
    const without = tones(0).all, { all, weather } = tones(undefined), turned = tones(undefined, 3).all;
    expect(Math.max(...all.map((e) => Math.abs(weather(e.at))))).toBeGreaterThan(0.8);
    all.forEach((e, i) => {
      expect({ ...e, db: 0 }).toEqual({ ...without[i], db: 0 });
      expect(e.db - without[i].db).toBeCloseTo(1.4 * weather(e.at), 9);
      expect(turned[i].db - without[i].db).toBeCloseTo((e.at < 600 ? 1.4 : 3) * weather(e.at), 9);
    });
  });
  it('has the taste of the owner if nothing else is said', () => {
    const music = (options: Parameters<typeof compose>[2]) => compose('a universe', 6, options).until(300).tones;
    expect(music({})).toEqual(music({ taste: OWNERS_TASTE }));
    expect(music({})).not.toEqual(music({ taste: {} }));
  });
  it('may last a day, and the score remembers no more than after an hour', () => {
    const score = compose('a universe', 6);
    for (let t = 0; t < 24 * 3600; t += 10) score.until(t);
    expect(score.inside().most).toBeLessThan(200);
  });
});
