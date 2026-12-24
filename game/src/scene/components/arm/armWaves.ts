// arm/armWaves.ts — everything that travels along the arm. PURE.
//
// Ripples are two crests leaving a point `s0` both ways along the arm. At arm
// distance s a ripple's strength is
//     amplitude * exp(-((|s - s0| - reach) / width)^2)
// which the shaders evaluate per point (waveAt in armShaders.ts). Taps make
// ripples, and so does infalling gas when it lands.
//
// The Spiral Density Wave is separate: broad crests that run INWARD only (the
// direction such a wave carries itself inside corotation), with the arm's parts
// answering in order behind each one: dust, then pink, then blue. That order is
// what makes it a density wave rather than a light chaser.
//
// Unit-tested in src/test/engine/arm_waves.test.ts.

export const TAP_RIPPLES = 6;
export const RIPPLE_SLOTS = TAP_RIPPLES + 2; // + two landings
export const CREST_SLOTS = 2;

const TAP_SPEED = 34;
const TAP_LIFE = 2.4;
const TAP_ATTACK = 0.12;
const TAP_AMPLITUDE = 0.9;
// At most one new ripple per gap. Six slots x 0.4 s = one ripple's life, so fast
// tapping never cuts a ripple off mid-flight; extra taps strengthen the newest
// one instead.
const TAP_GAP = 0.4;
const TAP_BOOST = 0.15;
const TAP_AMPLITUDE_MAX = 1.05;

const LAND_LIFE = 1.5;
const LAND_REACH = 12;
const LAND_AMPLITUDE = 0.35;

const CREST_SPEED = 20;
// Off both ends, so a crest is never seen appearing or vanishing. The inner end
// needs the most room: the blue light answers 18 units behind a crest and takes 28
// more to settle.
const CREST_FROM = -80;
const CREST_TO = 200;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

interface Ripple {
  s0: number;
  age: number;
  peak: number;
}

export interface WaveInput {
  /** 0..1 from armLook: how strong the density wave is. 0 = not owned. */
  wave: number;
  waveGap: number;
  /** 0..1 from armLook: Proper Motion carries a tap further. */
  motion: number;
}

export class ArmWaves {
  private readonly ripples: Array<Ripple | null> = Array.from({ length: RIPPLE_SLOTS }, () => null);
  private sinceTap = Infinity;
  private newest = TAP_RIPPLES - 1;
  private readonly crestAt: Array<number | null> = Array.from({ length: CREST_SLOTS }, () => null);
  private untilCrest = 0;

  /** (s0, reach, width, amplitude) per ripple, ready for a vec4 array. */
  readonly ripple = new Float32Array(RIPPLE_SLOTS * 4);
  /** (s, amplitude) per density-wave crest. */
  readonly crest = new Float32Array(CREST_SLOTS * 2);
  /** Fraction the arm is drawn in across its width: each tap adds a little. */
  tight = 0;
  private tightGoal = 0;

  /** @param strength 1, or less where what was touched has an answer of its own */
  tap(s: number, strength = 1): void {
    this.tightGoal = Math.min(0.04, this.tightGoal + 0.008);
    const latest = this.ripples[this.newest];
    if (latest && this.sinceTap < TAP_GAP) {
      latest.peak = Math.max(latest.peak, Math.min(TAP_AMPLITUDE_MAX * strength, latest.peak + TAP_BOOST));
      return;
    }
    this.newest = (this.newest + 1) % TAP_RIPPLES;
    this.ripples[this.newest] = { s0: s, age: 0, peak: TAP_AMPLITUDE * strength };
    this.sinceTap = 0;
  }

  /** Infalling gas meets the arm: a soft, short ripple, or none if both landing
   *  slots are still settling. */
  land(s: number): void {
    const free = [TAP_RIPPLES, TAP_RIPPLES + 1].find((i) => !this.ripples[i]);
    if (free !== undefined) this.ripples[free] = { s0: s, age: 0, peak: LAND_AMPLITUDE };
  }

  update(dt: number, { wave, waveGap, motion }: WaveInput): void {
    this.sinceTap += dt;
    const decay = 0.6 + 0.45 * motion;

    for (let i = 0; i < RIPPLE_SLOTS; i++) {
      const landing = i >= TAP_RIPPLES;
      const life = landing ? LAND_LIFE : TAP_LIFE;
      const r = this.ripples[i];
      if (r) r.age += dt;
      if (r && r.age >= life) this.ripples[i] = null;
      const live = this.ripples[i];
      const o = i * 4;
      if (!live) {
        this.ripple[o + 2] = 1; // a width of 0 would divide by zero in the shader
        this.ripple[o + 3] = 0;
        continue;
      }
      const { s0, age, peak } = live;
      this.ripple[o] = s0;
      if (landing) {
        this.ripple[o + 1] = (LAND_REACH * age) / LAND_LIFE;
        this.ripple[o + 2] = 4;
        this.ripple[o + 3] = peak * smooth(age / 0.25) * (1 - smooth(age / LAND_LIFE));
      } else {
        this.ripple[o + 1] = TAP_SPEED * age;
        this.ripple[o + 2] = 5 + (4 * age) / TAP_LIFE;
        this.ripple[o + 3] =
          peak * Math.min(1, age / TAP_ATTACK) * Math.exp(-age / decay) * (1 - smooth((age - 1.8) / 0.6));
      }
    }

    // Crests keep their place when a level is bought; only the wait for the next
    // one shortens, so buying never makes one jump.
    if (wave > 0) {
      this.untilCrest -= dt / waveGap;
      if (this.untilCrest <= 0) {
        const free = this.crestAt.indexOf(null);
        if (free >= 0) {
          this.crestAt[free] = CREST_FROM;
          this.untilCrest = 1;
        }
      }
    }
    for (let i = 0; i < CREST_SLOTS; i++) {
      const at = this.crestAt[i];
      if (at === null) {
        this.crest[i * 2 + 1] = 0;
        continue;
      }
      const next = at + CREST_SPEED * dt;
      this.crestAt[i] = wave > 0 && next < CREST_TO ? next : null;
      this.crest[i * 2] = next;
      this.crest[i * 2 + 1] = this.crestAt[i] === null ? 0 : 0.22 + 0.36 * wave;
    }

    this.tightGoal *= Math.exp(-dt / 1.2);
    this.tight += (this.tightGoal - this.tight) * (1 - Math.exp(-dt / 0.12));
  }
}
