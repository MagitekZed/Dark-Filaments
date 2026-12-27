// scene/stage/sharpness.ts — how sharp the picture is drawn on a device that is too slow for all
// of it. PURE. Unit-tested in src/test/engine/sharpness.test.ts.
//
// Every phone shows the same things. If the frames stay too slow for a while the scenes are drawn
// smaller, step by step, and spread over the same window; nothing is left out. Only real frame
// times tell. They cannot tell why a phone is slow, so it is tried out: if the smallest picture
// comes no faster than a sharper one, the drawing was not what took the time (a phone saving its
// battery shows 30 frames a second, whatever they cost), and the sharpest one that comes as fast
// is taken. What takes the time may come and go (an open list, 30 frames now and 60 then), and each
// time it would be tried out anew. So each time that it brings nothing, the frames have to be slow for
// twice as long before the next time.
//
// Whether a sharper picture would do again cannot be seen either, because the screen sets the pace
// of a phone that is fast enough. So after a while one step is tried. Each time that goes wrong,
// the next try waits twice as long.

/** From one step to the next the picture has so much of its width in pixels, four fifths of the
 *  area. Too little to be seen as a jump. */
const LESS = 0.89;
/** Never less than this share of the full width, nor than so many pixels to a point of the window. */
const LEAST_SHARE = 0.5, LEAST_PIXELS = 0.7;

/** The last step for a screen drawn with so many pixels to a point. 0 is the full picture. */
export const lastStep = (pixels: number): number => Math.round(Math.log(Math.max(LEAST_SHARE, Math.min(1, LEAST_PIXELS / pixels))) / Math.log(LESS));
export const shareAt = (step: number): number => LESS ** step;

/** Milliseconds. 60 frames a second are 16.7. */
const TOO_SLOW = 20.5;
/** Longer than this is no frame: the page was hidden, or the computer slept. */
const GAP = 500;
/** What frames take is judged over so many milliseconds, and at least so many frames. */
const LOOK = 600, FEWEST = 12;
/** This part of them, the slowest, does not count: a list that opens is not a slow phone. */
const HICCUPS = 1 / 12;
/** After a change the buffers are new. */
const FRAMES_TO_SETTLE = 5;
/** So many looks in a row have to be too slow before the first step down. The next ones follow at once.
 *  Doubled each time that going down has brought nothing. */
const LOOKS_BEFORE_THE_FIRST = 5;
/** So many good ones, and a step up is no try any more. */
const LOOKS_TO_STAY = 3;
/** Frames that take this much longer are slower, and up to that they are as fast. */
const SLOWER = 1.15, AS_FAST = 1.1;
/** Between two steps when it goes back to a sharper picture that costs nothing. */
const CLIMB = 250;
/** How long the frames have to be good before a sharper picture is tried. Doubled each time they
 *  get too slow, so 30 seconds after the first time. */
const FIRST_WAIT = 15_000;

/** What they take on the whole. */
function typical(times: readonly number[]): number {
  const all = [...times].sort((a, b) => a - b).slice(0, times.length - Math.ceil(times.length * HICCUPS));
  return all.reduce((sum, ms) => sum + ms, 0) / all.length;
}

export interface Kept {
  step: number;
  /** What a frame takes here however small the picture is, if that is more than it should. Otherwise 0. */
  pace: number;
}

export interface Now {
  /** The last step there is on this screen. */
  last: number;
  /** Something is being built, or nothing is seen yet: this frame says nothing about the phone. */
  building: boolean;
  /** The view is on a way of its own. Then the picture gets no sharper. */
  moving: boolean;
}

export class Sharpness {
  step: number;
  pace: number;
  /** What a frame took over the last look. */
  took = 0;
  private times: number[] = [];
  private lookedFor = 0;
  private settling = FRAMES_TO_SETTLE;
  private slowLooks = 0;
  private patience = LOOKS_BEFORE_THE_FIRST;
  /** On the way down: what a frame took at each step. */
  private atStep: number[] = [];
  /** Where it goes back up to. */
  private upTo: number | null = null;
  private goodLooks = 0;
  private trying = false;
  private goodFor = 0;
  private wait = FIRST_WAIT;

  constructor({ step, pace }: Kept = { step: 0, pace: 0 }) {
    this.step = step;
    this.pace = pace;
  }

  /** Another tier is on stage: what was found out about the last one may not hold. */
  newScene(): void {
    this.lookAgain();
    this.slowLooks = this.goodFor = 0;
    this.atStep = [];
    this.trying = false;
    this.wait = FIRST_WAIT;
    this.patience = LOOKS_BEFORE_THE_FIRST;
  }

  /** Asked once in every frame, with the milliseconds since the last one. Returns the step. */
  frame(ms: number, { last, building, moving }: Now): number {
    if (this.step > last) this.go(last);
    if (building || ms > GAP) {
      this.lookAgain();
      return this.step;
    }
    if (this.settling > 0) {
      this.settling--;
      return this.step;
    }
    this.times.push(ms);
    this.lookedFor += ms;
    if (this.upTo !== null) {
      if (this.lookedFor < CLIMB || moving) return this.step;
      this.go(this.step - 1);
      if (this.step <= this.upTo) this.upTo = null;
    } else if (this.lookedFor >= LOOK && this.times.length >= FEWEST) {
      this.took = typical(this.times);
      const { lookedFor } = this;
      this.times = [];
      this.lookedFor = 0;
      if (this.took > Math.max(TOO_SLOW, this.pace * SLOWER)) this.slow(last, moving);
      else this.good(lookedFor, moving);
    }
    return this.step;
  }

  /** Going down has brought nothing before: there is something else that takes time, now and then. */
  private get notTheDrawing(): boolean {
    return this.patience > LOOKS_BEFORE_THE_FIRST;
  }

  private slow(last: number, moving: boolean): void {
    this.goodLooks = 0;
    if (this.trying || !this.notTheDrawing) this.goodFor = 0;
    if (this.trying) {
      this.trying = false;
      this.wait *= 2;
      this.go(this.step + 1);
      return;
    }
    const first = !this.atStep.length;
    if (first && ++this.slowLooks < this.patience) return;
    this.slowLooks = 0;
    if (first && this.step < last) this.wait *= 2;
    this.atStep[this.step] = this.took;
    if (this.step < last) this.go(this.step + 1);
    else if (!moving) {
      // As small as it gets, and still too slow.
      const enough = this.atStep.findIndex((took) => took <= this.took * AS_FAST);
      this.pace = this.atStep[enough];
      if (enough < last && enough === this.atStep.findIndex((took) => took > 0)) this.inVain();
      this.atStep = [];
      if (enough < this.step) this.upTo = enough;
    }
  }

  private inVain(): void {
    this.patience *= 2;
    this.wait = FIRST_WAIT;
    this.goodFor = 0;
  }

  private good(ms: number, moving: boolean): void {
    this.slowLooks = 0;
    this.atStep = [];
    if (this.took * SLOWER < this.pace) this.pace = this.took > TOO_SLOW ? this.took : 0;
    if (++this.goodLooks >= LOOKS_TO_STAY && this.trying) {
      this.trying = false;
      // It may be less sharp than it could be for nothing, if what took the time went away on the way
      // down. Then it need not wait after each step, and once it is at the top it knows.
      if (this.notTheDrawing) this.goodFor = this.wait;
      if (this.notTheDrawing && this.step === 0) this.inVain();
    }
    this.goodFor += ms;
    if (this.step === 0 || moving || this.goodFor < this.wait) return;
    this.trying = true;
    this.goodFor = this.goodLooks = 0;
    this.go(this.step - 1);
  }

  private go(step: number): void {
    this.step = step;
    this.lookAgain();
  }

  private lookAgain(): void {
    this.times = [];
    this.lookedFor = 0;
    this.settling = FRAMES_TO_SETTLE;
  }
}
