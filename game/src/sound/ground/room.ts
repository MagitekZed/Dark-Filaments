// sound/ground/room.ts — the one room the ground stands in, calculated number by number. PURE: it knows no browser.
// calculate.ts gives it what goes in and takes what comes out.
//
//   four doors ─┬─ lines of the left ───┬─ passes ─ colour ─ out
//               └─ lines of the right ──┘
//                     back into the lines
//
//   It is no recording of an echo that every sound is folded with, but a net of delays that hand on to one another and
//   lose a little each time, the light first.
//   A pass answers every height equally loud and only spreads it in time, so that the echo is dense soon.
//   What the lines of a side give goes back into them less a share of their sum. That is a turn and no gain: nothing is
//   lost and nothing added but by the filter in each line, which takes as much away as belongs to its length. So all of
//   it dies away evenly, at every height, and it cannot build up. A part goes over to the other side each time.
//   Some lines are drawn back and forth by a quarter of a millisecond, very slowly: so no height stands in it and rings.
//
// HOW LOUD A TONE IS. Every echo answers some heights much more than others. What this one answers can be written down
// (answer), and it has four doors, two on each side. So for each tone it is worked out once how it has to come in
// (enter), through one door more and through another less, to come back as strongly as every other tone, from where it
// stands, and neither with nor against itself.

/** So many numbers at once. No line and no pass is shorter. */
export const BLOCK = 64;

/** Seconds, left and right in turn. Among many such ladders one in which the tones that the score uses most stay longest
 *  and come back evenly. */
const LINES = [0.05803, 0.05589, 0.07166, 0.08042, 0.09117, 0.10459, 0.14017, 0.13143, 0.16758, 0.18896, 0.23191, 0.22814, 0.3523, 0.32795, 0.38628, 0.52149];
const PASSES = [0.0313, 0.0143, 0.0071], PASS = 0.6;
/** Which lines move, by how many seconds, and how many seconds one round takes. */
const MOVED = [[5, 10], [8, 13]], MOVES = 0.00025, ROUNDS = [11.3, 17.9];
/** How fast the deep and the light die, in nepers a second (1: 8.7 dB), and the Hz between them. */
const SLOW = 0.9, FAST = 1.6, TURN = 800;
/** Hz above and below which the echo is softer from the start. */
const LIGHT = 2200, DEEP = 76;
/** How much goes over to the other side each time, in degrees, and how much of one ear the other hears. */
const SPIN = (60 * Math.PI) / 180, CROSS = 0.4;
/** Of a tone beside us and of one far away: what is heard directly, and what as echo. */
const NEAR = [0.9, 0.44], FAR = [0.35, 0.94];
/** Below this (-130 dB) the room is empty. */
const NOTHING = 1e-13;

/** The door of a line: 0 and 1 lead to the left, 2 and 3 to the right. */
const doorOf = (line: number) => (line & 1) * 2 + ((line >> 1) & 1);
const moverOf = (line: number) => MOVED.findIndex((all) => all.includes(line));

/** The next prime number: lines whose lengths have nothing in common never meet. */
function primeFrom(n: number): number {
  const isPrime = (k: number) => {
    for (let i = 2; i * i <= k; i++) if (k % i === 0) return false;
    return true;
  };
  let k = Math.max(BLOCK + 1, Math.round(n));
  while (!isPrime(k)) k++;
  return k;
}

// ─── The rows of numbers. Each is a small function of its own, for then a browser makes the fastest of it ───

type Row = Float32Array;
/** What a filter keeps, and where in a row. */
type Few = Float64Array;
type Loses = readonly [number, number, number];

/** What comes out of a line that stands still, through its filter: into `out`, and added to `all`. */
function hear(inside: Row, base: number, n: number, at: number, _step: number, few: Few, f: number, [b0, b1, a1]: Loses, out: Row, all: Row): void {
  let x1 = few[f], y1 = few[f + 1];
  for (let i = 0; i < BLOCK; i++) {
    const v = inside[base + at];
    if (++at === n) at = 0;
    y1 = b0 * v + b1 * x1 - a1 * y1;
    x1 = v;
    out[i] = y1;
    all[i] += y1;
  }
  few[f] = x1;
  few[f + 1] = y1;
}
/** The same for one that is moved: between two numbers, from the two on each side. */
function hearBetween(inside: Row, base: number, n: number, at: number, step: number, few: Few, f: number, [b0, b1, a1]: Loses, out: Row, all: Row): void {
  let x1 = few[f], y1 = few[f + 1];
  for (let i = 0; i < BLOCK; i++) {
    const j = at | 0, u = at - j, a = inside[base + (j === 0 ? n - 1 : j - 1)], b = inside[base + j], c = inside[base + (j + 1 >= n ? j + 1 - n : j + 1)], d = inside[base + (j + 2 >= n ? j + 2 - n : j + 2)];
    const v = b + 0.5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
    at += step;
    if (at >= n) at -= n;
    y1 = b0 * v + b1 * x1 - a1 * y1;
    x1 = v;
    out[i] = y1;
    all[i] += y1;
  }
  few[f] = x1;
  few[f + 1] = y1;
}
/** What goes into a line: what it gave, what goes back, and what comes in at its door. */
function tell(inside: Row, base: number, n: number, at: number, out: Row, all: Row, door: Row, from: number): number {
  for (let i = 0; i < BLOCK; i++) {
    inside[base + at] = out[i] + all[i] + door[from + i];
    if (++at === n) at = 0;
  }
  return at;
}
function pass(inside: Row, base: number, n: number, at: number, x: Row, from: number): number {
  for (let i = from; i < from + BLOCK; i++) {
    const w = inside[base + at], v = x[i] - PASS * w;
    inside[base + at] = v;
    x[i] = w + PASS * v;
    if (++at === n) at = 0;
  }
  return at;
}
function colour(few: Few, f: number, p: number, q: number, x: Row, from: number): void {
  let a = few[f], b = few[f + 1];
  for (let i = from; i < from + BLOCK; i++) {
    a += (x[i] - a) * p;
    b += (a - b) * q;
    x[i] = a - b;
  }
  few[f] = a;
  few[f + 1] = b;
}

// ─── Complex numbers, for what the room answers ───

interface Complex { r: number; i: number }
const C = (r: number, i: number): Complex => ({ r, i });
const ONE = C(1, 0);
const mul = (a: Complex, b: Complex) => C(a.r * b.r - a.i * b.i, a.r * b.i + a.i * b.r);
const add = (a: Complex, b: Complex, s = 1) => C(a.r + s * b.r, a.i + s * b.i);
const div = (a: Complex, b: Complex) => {
  const n = b.r * b.r + b.i * b.i;
  return C((a.r * b.r + a.i * b.i) / n, (a.i * b.r - a.r * b.i) / n);
};

/** What a tone may be: [cents beside its height, how much of it]. A line in the middle and a cloud around it, the higher
 *  the more cloud. */
function cloud(hz: number): Array<[number, number]> {
  const rest = 1 - 0.85 / (1 + (hz / 760) ** 2), shares = [0.1, 0.17, 0.23, 0.23, 0.17, 0.1];
  return [[0, 1 - rest], ...[-4, -2.4, -1.2, 1.2, 2.4, 4].map((c, i): [number, number] => [c, rest * shares[i]])];
}
/** And breath, which has no line. */
const BREATH = [-55, -40, -27, -16, -7, 0, 7, 16, 27, 40, 55].map((c): [number, number] => [c, 1 / 11]);
/** Four moments in the rounds of the lines that move. */
const TIMES = [[0, 1.9], [1.6, 5.1], [3.1, 0.3], [4.7, 3.5]];
/** Hz to the side, to see how fast an answer turns with the height. */
const BESIDE = 0.03;

/** For each door: the left ear, real and imaginary, and the right one. */
type Answer = [number[], number[], number[], number[]];
interface Whole { some: Array<[number, ...Answer]>; beside: Array<[Answer, Answer]>; mean: number }
interface Way { cost: number; power: number; step: number }

/** All that is in a room at one moment. */
export interface Inside { inside: Row; few: Few }
/** How a tone goes into it: how much of it past the room, and how much at each door. */
export interface Send { dry: number; wet: number[] }

export interface Room {
  /** BLOCK numbers go in at each of the four doors, from number `from` of the rows on, and as many come out on both
   *  sides. Says whether there is anything. */
  run(doors: readonly Row[], outL: Row, outR: Row, from: number): boolean;
  empty(): void;
  /** What of a tone goes past the room and how much comes in at each door, so that at every height it is as loud as is
   *  asked for, by itself and together with its echo, and the echo is where the tone is. `far`: 0 beside us, 1 nearly
   *  only echo. `breath`: it has no line in it. */
  send(tone: { hz: number; pan: number; far: number; breath: boolean }): Send;
  /** All that is in it, to come back to later. `into`: one that is not needed any more. */
  keep(into?: Inside): Inside;
  back(is: Inside): void;
}

/** `rate`: numbers a second. */
export function createRoom(rate: number): Room {
  const N = LINES.length, back = -(1 + Math.cos(SPIN)) / (N / 2), over = Math.tan(SPIN / 2);
  const long = LINES.map((s) => primeFrom(s * rate)), passes = PASSES.map((s) => primeFrom(s * rate));
  // What a line loses on its way: a filter of the first order between `g0` (deep) and `g1` (light).
  const k = Math.tan((Math.PI * TURN) / rate);
  const loses = long.map((n): Loses => {
    const g0 = Math.exp((-SLOW * n) / rate), g1 = Math.exp((-FAST * n) / rate);
    return [(g0 * k + g1) / (1 + k), (g0 * k - g1) / (1 + k), (k - 1) / (1 + k)];
  });
  // The colour: the light is taken, the depth is taken.
  const p = 1 - Math.exp((-2 * Math.PI * LIGHT) / rate), q = 1 - Math.exp((-2 * Math.PI * DEEP) / rate);

  // ─── What is in it: all in one row, so that it can be kept and put back ───
  const spare = Math.ceil(MOVES * rate) + 2, size = long.map((n) => n + BLOCK + 2 * spare);
  let filled = 0;
  const place = (n: number) => (filled += n) - n;
  const lineAt = size.map(place), passAt = [0, 1].map(() => passes.map(place)), inside = new Float32Array(filled);
  /** The filters: two numbers for each line, two for the colour of each side. Then where in its row each line and pass
   *  is, how much is in the room, and the time. */
  const COLOUR = 2 * N, AT = COLOUR + 4, FULL = AT + N + passes.length, TIME = FULL + 1, few = new Float64Array(TIME + 1);
  const y = LINES.map(() => new Float32Array(BLOCK)), sum = [new Float32Array(BLOCK), new Float32Array(BLOCK)];
  const movers = LINES.map((_, l) => moverOf(l));

  function empty(): void {
    inside.fill(0);
    few.fill(0, 0, AT);
    few[FULL] = 0;
  }
  function run(doors: readonly Row[], outL: Row, outR: Row, from: number): boolean {
    let full = 0;
    for (const x of doors) for (let i = from; i < from + BLOCK; i++) full += x[i] * x[i];
    if (full === 0 && few[FULL] < NOTHING) {
      if (few[FULL] !== 0) empty();
      outL.fill(0, from, from + BLOCK);
      outR.fill(0, from, from + BLOCK);
      few[TIME] += BLOCK;
      return false;
    }
    const [A, B] = sum;
    A.fill(0);
    B.fill(0);
    for (let l = 0; l < N; l++) {
      const m = movers[l];
      let at = few[AT + l] - long[l], step = 1;
      if (m >= 0) {
        const w = (2 * Math.PI) / (ROUNDS[m] * rate), here = MOVES * rate * Math.sin(w * few[TIME]), next = MOVES * rate * Math.sin(w * (few[TIME] + BLOCK));
        at -= here;
        step += (here - next) / BLOCK;
      }
      if (at < 0) at += size[l];
      (m < 0 ? hear : hearBetween)(inside, lineAt[l], size[l], at, step, few, 2 * l, loses[l], y[l], l & 1 ? B : A);
    }
    for (let i = 0; i < BLOCK; i++) {
      const a = A[i], b = B[i];
      outL[from + i] = a + CROSS * b;
      outR[from + i] = b + CROSS * a;
      full += a * a + b * b;
      A[i] = back * (a - over * b);
      B[i] = back * (b + over * a);
    }
    for (let l = 0; l < N; l++) few[AT + l] = tell(inside, lineAt[l], size[l], few[AT + l], y[l], l & 1 ? B : A, doors[doorOf(l)], from);
    for (let j = 0; j < passes.length; j++) {
      pass(inside, passAt[0][j], passes[j], few[AT + N + j], outL, from);
      few[AT + N + j] = pass(inside, passAt[1][j], passes[j], few[AT + N + j], outR, from);
    }
    colour(few, COLOUR, p, q, outL, from);
    colour(few, COLOUR + 2, p, q, outR, from);
    // Slowly: a moment between two waves is not empty.
    few[FULL] = Math.max(full / BLOCK, few[FULL] * 0.98);
    few[TIME] += BLOCK;
    return true;
  }

  // ─── What it answers ───

  /** What comes back of a held tone of this height: for each door [left, right]. `at`: where in their rounds the lines are. */
  function answer(hz: number, at: readonly number[]): Array<[Complex, Complex]> {
    const w = (2 * Math.PI * hz) / rate, z = (n: number) => C(Math.cos(w * n), -Math.sin(w * n)), z1 = z(1), Q = [C(0, 0), C(0, 0), C(0, 0), C(0, 0)];
    long.forEach((n, i) => {
      const m = movers[i], [b0, b1, a1] = loses[i], t = mul(div(add(C(b0, 0), z1, b1), add(ONE, z1, a1)), z(n + (m < 0 ? 0 : rate * MOVES * Math.sin(at[m])))), d = doorOf(i);
      Q[d] = add(Q[d], div(t, add(ONE, t, -1)));
    });
    // For one side: sum = (what its lines give) + Q times what goes back, and that is `back` times (own sum -/+ `over` times the other).
    const L = add(Q[0], Q[1]), R = add(Q[2], Q[3]), A = add(ONE, L, -back), B = add(ONE, R, -back), det = add(mul(A, B), mul(L, R), (back * over) ** 2);
    const low = (c: number) => div(C(c, 0), add(ONE, z1, c - 1));
    let c = mul(low(p), add(ONE, low(q), -1));
    for (const n of passes) c = mul(c, div(add(C(PASS, 0), z(n)), add(ONE, z(n), PASS)));
    c = div(c, det);
    const ofLeft = mul(B, c), toRight = mul(C(back * over, 0), mul(R, c)), ofRight = mul(A, c), toLeft = mul(C(-back * over, 0), mul(L, c));
    return Q.map((g, d) => {
      const l = mul(g, d < 2 ? ofLeft : toLeft), r = mul(g, d < 2 ? toRight : ofRight);
      return [add(l, r, CROSS), add(r, l, CROSS)];
    });
  }

  /** Nothing in here grows for ever: a tone that has been worked out is remembered, but only so many. */
  const MOST = 200;
  function remember<T>(map: Map<string, T>, key: string, is: T): T {
    if (map.size >= MOST) map.clear();
    map.set(key, is);
    return is;
  }

  /** All that a tone of this height may be, and what comes back of it from each door. And the mean strength of a door. */
  const wholes = new Map<string, Whole>();
  function wholeOf(hz: number, breath: boolean): Whole {
    const key = `${hz.toFixed(2)} ${breath}`, known = wholes.get(key);
    if (known) return known;
    const flat = (h: Array<[Complex, Complex]>): Answer => [h.map((x) => x[0].r), h.map((x) => x[0].i), h.map((x) => x[1].r), h.map((x) => x[1].i)];
    const is: Whole = { some: [], beside: [], mean: 0 };
    for (const at of TIMES) {
      const a = flat(answer(hz, at)), b = flat(answer(hz + BESIDE, at));
      is.beside.push([a, b.map((x, i) => x.map((v, d) => (v - a[i][d]) / (2 * Math.PI * BESIDE))) as Answer]);
    }
    for (const [cents, much] of breath ? BREATH : cloud(hz)) for (const at of TIMES) {
      const h = answer(hz * 2 ** (cents / 1200), at), m = much / TIMES.length;
      is.some.push([m, ...flat(h)]);
      for (const [x, y] of h) is.mean += (m * (x.r * x.r + x.i * x.i + y.r * y.r + y.i * y.i)) / 4;
    }
    return remember(wholes, key, is);
  }

  const ways = new Map<string, { doors: number[]; step: number }>();
  /** How strongly a tone that is to be heard at `l` and `r` has to come in at each door, so that its echo has the strength
   *  `l` and `r`, a quarter of a wave beside the tone. */
  function enter(hz: number, l: number, r: number, breath: boolean): { doors: number[]; step: number } {
    const key = `${hz.toFixed(2)} ${(l / (l + r)).toFixed(2)} ${breath}`, known = ways.get(key);
    if (known) return known;
    const { some, beside, mean } = wholeOf(hz, breath), all = l * l + r * r;
    /** How good a way in is: it puts the echo in its place, tone and echo stand still while the tone wanders, they are not
     *  in step, both ears hear the same, it stays for about a second when the tone has gone, and it needs little strength. */
    function judge(s: readonly number[]): Way {
      let L = 0, R = 0, square = 0, meets = 0, apart = 0, cross = 0, own = 0;
      for (const [much, lr, li, rr, ri] of some) {
        const a = s[0] * lr[0] + s[1] * lr[1] + s[2] * lr[2] + s[3] * lr[3], b = s[0] * li[0] + s[1] * li[1] + s[2] * li[2] + s[3] * li[3], c = s[0] * rr[0] + s[1] * rr[1] + s[2] * rr[2] + s[3] * rr[3], d = s[0] * ri[0] + s[1] * ri[1] + s[2] * ri[2] + s[3] * ri[3];
        const x = a * a + b * b, y = c * c + d * d, m = l * a + r * c;
        L += much * x;
        R += much * y;
        square += much * (x + y) * (x + y);
        meets += much * m;
        own += much * m * m;
        cross += much * m * (x + y);
        apart += much * (a * c + b * d);
      }
      const power = (L + R) / all, strong = (((s[0] * s[0] + s[1] * s[1] + s[2] * s[2] + s[3] * s[3]) / all) * mean) / power, step = breath ? 0 : meets / all / Math.sqrt(power);
      const off = Math.abs(10 * Math.log10((R * l * l + 1e-9 * L) / (L * r * r + 1e-9 * R))), near = breath ? 0 : 1 / Math.sqrt(power);
      // How much the tone and its echo together, one as strong as the other, change while the tone wanders.
      const whole = all * (2 + 2 * step), uneven = Math.sqrt(Math.max(0, (square / power / power + 4 * near * near * own + (4 * near * cross) / power) - (all + 2 * all * step) ** 2)) / whole, same = breath ? 1 : apart / Math.sqrt(L * R + 1e-30);
      // How long it stays, in seconds: the faster an echo turns with the height, the longer ago is what one hears of it.
      let turns = 0, is = 0;
      for (const [a, b] of beside) for (let i = 0; i < 4; i++) {
        const x = a[i], y = b[i];
        is += (s[0] * x[0] + s[1] * x[1] + s[2] * x[2] + s[3] * x[3]) ** 2;
        turns += (s[0] * y[0] + s[1] * y[1] + s[2] * y[2] + s[3] * y[3]) ** 2;
      }
      const stays = Math.sqrt(turns / is);
      return { cost: 1.5 * off + 5 * Math.max(0, -Math.log2(stays)) + 10 * uneven + 5 * step * step + 4 * Math.log2(1 + strong) + 1.5 * (1 - same), power, step };
    }
    let best: (Way & { s: number[] }) | null = null;
    // From three beginnings always the next better one, in ever smaller steps.
    for (const from of [[1, 0.3, 1, 0.3], [0.3, 1, -1, 0.3], [1, -1, 0.3, 1]]) {
      let s = from, is = judge(s);
      for (let step = 0.6; step > 0.1; step /= 2) for (let better = true, turns = 0; better && turns < 12; turns++) {
        better = false;
        for (let d = 0; d < 4; d++) for (const way of [step, -step]) {
          const next = s.slice();
          next[d] += way;
          const x = judge(next);
          if (x.cost < is.cost - 1e-3) {
            s = next;
            is = x;
            better = true;
            break;
          }
        }
      }
      if (!best || is.cost < best.cost) best = { ...is, s };
    }
    const { s, power, step } = best!;
    return remember(ways, key, { doors: s.map((v) => v / Math.sqrt(power)), step });
  }

  return {
    run, empty,
    send({ hz, pan, far, breath }) {
      const c = Math.cos((far * Math.PI) / 2), f = Math.sin((far * Math.PI) / 2), dry = c * NEAR[0] + f * FAR[0], wet = c * NEAR[1] + f * FAR[1];
      const turn = (Math.abs(pan) * Math.PI) / 2, leaves = Math.cos(turn), goes = 1 + Math.sin(turn), [l, r] = pan > 0 ? [leaves, goes] : [goes, leaves], { doors, step } = enter(hz, l, r, breath), m = dry * Math.abs(step);
      // Together with the tone itself it shall be as strong as if the two did not know of one another.
      const much = (Math.sqrt(m * m + wet * wet) - m) * (step < 0 ? -1 : 1);
      return { dry, wet: doors.map((v) => v * much) };
    },
    keep(into) {
      const is = into ?? { inside: new Float32Array(inside.length), few: new Float64Array(few.length) };
      is.inside.set(inside);
      is.few.set(few);
      return is;
    },
    back(is) {
      inside.set(is.inside);
      few.set(is.few);
    },
  };
}
