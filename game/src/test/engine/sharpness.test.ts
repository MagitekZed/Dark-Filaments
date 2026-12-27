// How sharp the picture is drawn on a slow phone (scene/stage/sharpness.ts), tried on made-up phones.
import { describe, expect, it } from 'vitest';
import { lastStep, shareAt, Sharpness, type Kept, type Now } from '../../scene/stage/sharpness';

const LAST = lastStep(2), MINUTE = 60_000;

/** `cost`: milliseconds the picture takes at a share of its area. The screen shows a frame when it
 *  is due again, so a slower one waits for its turn, and now and then there is a hiccup. */
class Phone {
  readonly sharpness: Sharpness;
  /** Every change: when, and to which step. */
  readonly changes: Array<[at: number, step: number]> = [];
  time = 0;
  hz = 60;
  cost: (area: number) => number;
  private due = 0;
  constructor(cost: (area: number) => number, kept?: Kept) {
    this.cost = cost;
    this.sharpness = new Sharpness(kept);
  }
  run(ms: number, now: Partial<Now> = {}): this {
    for (const end = this.time + ms; this.time < end; ) {
      const beat = 1000 / this.hz, hiccup = Math.floor(this.time / 3000) !== Math.floor((this.time + beat) / 3000) ? 90 : 0;
      this.due += Math.max(beat, this.cost(shareAt(this.sharpness.step) ** 2) + hiccup);
      const next = Math.ceil((this.due - 1e-6) / beat) * beat, before = this.sharpness.step;
      if (this.due < next - beat) this.due = next;
      this.sharpness.frame(next - this.time, { last: LAST, building: false, moving: false, ...now });
      this.time = next;
      if (this.sharpness.step !== before) this.changes.push([this.time, this.sharpness.step]);
    }
    return this;
  }
  get step() {
    return this.sharpness.step;
  }
}
/** A picture that takes so long at full size, a fifth of it whatever its size. */
const drawing = (ms: number) => (area: number) => ms * (0.2 + 0.8 * area);

describe('the steps', () => {
  it('go down to half the width where the screen is fine, and not so far where it is not', () => {
    expect(shareAt(0)).toBe(1);
    expect(shareAt(LAST)).toBeCloseTo(0.5, 1);
    expect(shareAt(lastStep(1))).toBeCloseTo(0.7, 1);
    for (const pixels of [1, 1.25, 1.5, 2]) expect(pixels * shareAt(lastStep(pixels))).toBeGreaterThan(0.69);
  });
});

describe('a phone that is fast enough', () => {
  it('is left alone, whatever its screen, and one slow frame every few seconds is nothing', () => {
    for (const hz of [60, 90, 120]) {
      const phone = new Phone(drawing(6));
      phone.hz = hz;
      expect(phone.run(20 * MINUTE).changes).toEqual([]);
    }
  });
  it('need not show 120 frames a second only because its screen could', () => {
    const phone = new Phone(drawing(12));
    phone.hz = 120;
    expect(phone.run(20 * MINUTE).changes).toEqual([]);
  });
  it('is left alone when a list opens, while a tier is built, and after the page was hidden', () => {
    const phone = new Phone(drawing(6)).run(5000);
    phone.cost = () => 60;
    phone.run(1200);
    phone.cost = drawing(6);
    phone.run(3000);
    phone.cost = () => 45;
    phone.run(20_000, { building: true });
    phone.cost = drawing(6);
    phone.sharpness.frame(40_000, { last: LAST, building: false, moving: false });
    expect(phone.run(MINUTE).changes).toEqual([]);
  });
});

describe('a phone that is too slow', () => {
  it('gets as small a picture as it needs and no smaller, within seconds and step by step', () => {
    const phone = new Phone(drawing(26)).run(12_000);
    expect(phone.changes[0][0]).toBeGreaterThan(2500);
    expect(phone.changes.map(([, step]) => step)).toEqual(phone.changes.map((_, i) => i + 1));
    expect(phone.step).toBeGreaterThan(0);
    expect(phone.step).toBeLessThan(LAST);
    expect(drawing(26)(shareAt(phone.step) ** 2)).toBeLessThan(20.5);
    expect(drawing(26)(shareAt(phone.step - 1) ** 2)).toBeGreaterThan(17);
  });
  it('does not swing to and fro: over an hour it tries a sharper picture a few times, and never for long', () => {
    const phone = new Phone(drawing(26)).run(12_000), found = phone.step;
    phone.changes.length = 0;
    phone.run(60 * MINUTE);
    expect(phone.changes.length).toBeLessThanOrEqual(16);
    expect(phone.step).toBe(found);
    for (const [i, [at, step]] of phone.changes.entries()) {
      expect(Math.abs(step - found)).toBeLessThanOrEqual(1);
      if (step < found) expect(phone.changes[i + 1][0] - at).toBeLessThan(2500);
    }
  });
  it('gets the smallest picture if that is faster, even if it is still slow then', () => {
    const phone = new Phone(drawing(90)).run(MINUTE);
    expect(phone.step).toBe(LAST);
    const { length } = phone.changes;
    expect(phone.run(20 * MINUTE).changes.length - length).toBeLessThanOrEqual(12);
  });
  it('gets sharper again, one step at a time, when there is less to draw', () => {
    const phone = new Phone(drawing(40)).run(20_000);
    expect(phone.step).toBeGreaterThan(2);
    phone.cost = drawing(8);
    phone.sharpness.newScene();
    phone.changes.length = 0;
    expect(phone.run(3 * MINUTE).step).toBe(0);
    phone.changes.forEach(([at], i) => expect(at - (phone.changes[i - 1]?.[0] ?? phone.time - 3 * MINUTE)).toBeGreaterThan(10_000));
  });
  it('gets no sharper while the view is on its way', () => {
    const phone = new Phone(drawing(40)).run(20_000), found = phone.step;
    phone.cost = drawing(8);
    phone.run(5 * MINUTE, { moving: true });
    expect(phone.step).toBe(found);
  });
});

describe('a phone on which less sharpness brings nothing', () => {
  const saving = () => {
    const phone = new Phone(drawing(9));
    phone.hz = 30;
    return phone;
  };
  it('is sharp again within twelve seconds if it saves its battery with 30 frames a second, and stays so', () => {
    const phone = saving().run(12_000);
    expect(phone.step).toBe(0);
    expect(phone.changes.length).toBe(2 * LAST);
    expect(phone.run(60 * MINUTE).changes.length).toBe(2 * LAST);
  });
  it('is not asked again in the same tab', () => {
    const { step, pace } = saving().run(12_000).sharpness, again = new Phone(drawing(9), { step, pace });
    again.hz = 30;
    expect(pace).toBeCloseTo(33.3, 0);
    expect(again.run(10 * MINUTE).changes).toEqual([]);
  });
  it('is watched as before once it no longer saves, and once it gets slower yet', () => {
    const phone = saving().run(12_000);
    phone.hz = 60;
    phone.run(5000);
    expect(phone.sharpness.pace).toBe(0);
    phone.cost = drawing(26);
    expect(phone.run(12_000).step).toBeGreaterThan(0);

    const slower = saving().run(12_000);
    slower.cost = drawing(60);
    slower.run(15_000);
    expect(slower.step).toBeGreaterThan(0);
    expect(slower.step).toBeLessThan(LAST);
  });
  it('is sharp too if something else than the drawing takes the time', () => {
    expect(new Phone(() => 28).run(15_000).step).toBe(0);
  });
  it.each<[string, (seconds: number) => boolean]>([
    ['an open list', (s) => s % 35 > 20], ['a list that is open for a short time', (s) => s % 35 > 27], ['30 frames and 60 in turn', (s) => s % 60 > 30], ['the same, more quickly', (s) => s % 20 > 10],
  ])('does not try it out for ever if what takes the time comes and goes: %s', (_, there) => {
    const phone: Phone = new Phone((area) => (there(phone.time / 1000) ? 33.4 : 8 * area));
    phone.run(15 * MINUTE);
    expect(phone.changes.length).toBeGreaterThan(0);
    expect(phone.changes.length).toBeLessThan(6 * 2 * LAST);
    // By then it is left alone, and sharp.
    phone.changes.length = 0;
    phone.run(60 * MINUTE);
    expect(phone.changes.length).toBeLessThanOrEqual(2 * LAST);
    expect(phone.step).toBe(0);
  });
  it('does not take a swinging processor for a slow picture for ever', () => {
    const phone: Phone = new Phone(() => 31 + 9 * Math.sin((phone.time / 40_000) * 2 * Math.PI));
    phone.run(60 * MINUTE);
    expect(phone.changes.length).toBeLessThan(8 * 2 * LAST);
    expect(phone.step).toBe(0);
  });
  it('gets a smaller picture all the same once that is what helps', () => {
    const phone: Phone = new Phone(() => (phone.time % 60_000 > 30_000 ? 33.4 : 8));
    phone.run(5 * MINUTE);
    phone.cost = drawing(30);
    expect(phone.run(2 * MINUTE).step).toBeGreaterThan(0);
  });
  it('waits for the end of a move before it says so', () => {
    const phone = saving().run(20_000, { moving: true });
    expect(phone.step).toBe(LAST);
    expect(phone.run(5000).step).toBe(0);
  });
});

it('goes on in the same tab from the step that was found, on a coarser screen from the last one there is', () => {
  const sharpness = new Sharpness({ step: 5, pace: 0 });
  expect(sharpness.frame(16.7, { last: LAST, building: false, moving: false })).toBe(5);
  expect(sharpness.frame(16.7, { last: lastStep(1), building: false, moving: false })).toBe(lastStep(1));
});
