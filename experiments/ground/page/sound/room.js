// room.js: the one room the ground stands in, calculated number by number. It knows no browser: stage.js gives it what goes in and takes what comes out.
//
//   four doors ─┬─ lines of the left ───┬─ passes ─ colour ─ out
//               └─ lines of the right ──┘
//                     back into the lines
//
//   It is not a recording of an echo that every sound is folded with (seven seconds long, that was most of the work before), but a net of delays that hand
//   on to one another and lose a little each time, the light first.
//   A pass answers every height equally loud and only spreads it in time, so that the echo is dense soon.
//   What the lines of a side give goes back into them less a share of their sum. That is a turn and no gain: nothing is lost and nothing added but by
//   the filter in each line, which takes as much away as belongs to its length. So all of it dies away evenly, at every height, and it cannot build
//   up. A part goes over to the other side each time.
//   Some lines are drawn back and forth by a quarter of a millisecond, very slowly: so no height stands in it and rings.
//
// HOW LOUD A TONE IS. Every echo answers some heights much more than others. What this one answers can be written down (answer), and it has four doors,
// two on each side. So for each tone it is worked out once how it has to come in (enter), through one door more and through another less, to come back
// as strongly as every other tone, from where it stands, and neither with nor against itself.

/** Seconds, left and right in turn. Among many such ladders one in which the tones that the score uses most stay longest and come back evenly. */
const LINES = [0.05803, 0.05589, 0.07166, 0.08042, 0.09117, 0.10459, 0.14017, 0.13143, 0.16758, 0.18896, 0.23191, 0.22814, 0.3523, 0.32795, 0.38628, 0.52149];
const PASSES = [0.0313, 0.0143, 0.0071], PASS = 0.6;
/** Which lines move, by how many seconds, and how many seconds one round takes. */
const MOVED = [[5, 10], [8, 13]], MOVES = 0.00025, ROUNDS = [11.3, 17.9];
/** So many numbers at once. No line and no pass is shorter. */
export const BLOCK = 64;
/** Below this (-130 dB) the room is empty. */
const NOTHING = 1e-13;
/** The door of a line: 0 and 1 lead to the left, 2 and 3 to the right. */
const doorOf = (line) => (line & 1) * 2 + ((line >> 1) & 1);

const prime = (n) => { const is = (k) => { for (let i = 2; i * i <= k; i++) if (k % i === 0) return false; return true; }; let k = Math.max(BLOCK + 1, Math.round(n)); while (!is(k)) k++; return k; };

// The rows of numbers. Each is a small function of its own, for then a browser makes the fastest of it.

/** What comes out of a line that stands still, through its filter: into `out`, and added to `all`. */
function hear(inside, base, n, at, step, few, f, [b0, b1, a1], out, all) {
  let x1 = few[f], y1 = few[f + 1]; for (let i = 0; i < BLOCK; i++) { const v = inside[base + at]; if (++at === n) at = 0; y1 = b0 * v + b1 * x1 - a1 * y1; x1 = v; out[i] = y1; all[i] += y1; } few[f] = x1; few[f + 1] = y1;
}
/** The same for one that is moved: between two numbers, from the two on each side. */
function hearBetween(inside, base, n, at, step, few, f, [b0, b1, a1], out, all) {
  let x1 = few[f], y1 = few[f + 1];
  for (let i = 0; i < BLOCK; i++) {
    const j = at | 0, f = at - j, a = inside[base + (j === 0 ? n - 1 : j - 1)], b = inside[base + j], c = inside[base + (j + 1 >= n ? j + 1 - n : j + 1)], d = inside[base + (j + 2 >= n ? j + 2 - n : j + 2)];
    const v = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); at += step; if (at >= n) at -= n; y1 = b0 * v + b1 * x1 - a1 * y1; x1 = v; out[i] = y1; all[i] += y1;
  }
  few[f] = x1; few[f + 1] = y1;
}
/** What goes into a line: what it gave, what goes back, and what comes in at its door. */
function tell(inside, base, n, at, out, all, door, from) { for (let i = 0; i < BLOCK; i++) { inside[base + at] = out[i] + all[i] + door[from + i]; if (++at === n) at = 0; } return at; }
function pass(inside, base, n, at, x, from) { for (let i = from; i < from + BLOCK; i++) { const w = inside[base + at], v = x[i] - PASS * w; inside[base + at] = v; x[i] = w + PASS * v; if (++at === n) at = 0; } return at; }
function colour(few, f, p, q, x, from) { let a = few[f], b = few[f + 1]; for (let i = from; i < from + BLOCK; i++) { a += (x[i] - a) * p; b += (a - b) * q; x[i] = a - b; } few[f] = a; few[f + 1] = b; }

/** `rate`: numbers a second. `slow`, `fast`: how fast the deep and the light die, in nepers a second (1: 8.7 dB), `turn`: Hz between them. `light`, `deep`: Hz above
 *  and below which the echo is softer from the start. `spin`: degrees, how much goes over to the other side each time; `cross`: how much of one ear the
 *  other hears. `near`, `far`: of a tone beside us and of one far away, what is heard directly and what as echo. */
export function createRoom(rate, { slow = 0.9, fast = 1.6, turn = 800, light = 2200, deep = 76, spin = 60, cross = 0.4, near = [0.9, 0.44], far = [0.35, 0.94], lines = LINES, moves = MOVES } = {}) {
  const N = lines.length, turned = (spin * Math.PI) / 180, back = -(1 + Math.cos(turned)) / (N / 2), over = Math.tan(turned / 2), long = lines.map((s) => prime(s * rate)), passes = PASSES.map((s) => prime(s * rate));
  // What a line loses on its way: a filter of the first order between `g0` (deep) and `g1` (light).
  const k = Math.tan((Math.PI * turn) / rate), loses = long.map((n) => { const g0 = Math.exp((-slow * n) / rate), g1 = Math.exp((-fast * n) / rate); return [(g0 * k + g1) / (1 + k), (g0 * k - g1) / (1 + k), (k - 1) / (1 + k)]; });
  // The colour: the light is taken, the depth is taken.
  const p = 1 - Math.exp((-2 * Math.PI * light) / rate), q = 1 - Math.exp((-2 * Math.PI * deep) / rate);
  const mover = (i) => MOVED.findIndex((m) => m.includes(i)), SPARE = Math.ceil(moves * rate) + 2;

  // ─── What is in it: all in one row, so that it can be kept and put back ───
  const size = long.map((n) => n + BLOCK + 2 * SPARE); let filled = 0; const place = (n) => (filled += n) - n;
  const lineAt = size.map(place), passAt = [0, 1].map(() => passes.map(place)), inside = new Float32Array(filled);
  /** The filters: two numbers for each line, two for the colour of each side. Then where in its row each line and pass is, how much is in the room, and the time. */
  const few = new Float64Array(3 * N + 4 + passes.length + 2), COLOUR = 2 * N, AT = 2 * N + 4, FULL = AT + N + passes.length, TIME = FULL + 1;

  const y = lines.map(() => new Float32Array(BLOCK)), sum = [new Float32Array(BLOCK), new Float32Array(BLOCK)];

  /** BLOCK numbers go in at each of the four doors, and as many come out on both sides. Says whether there is anything. */
  function run(doors, outL, outR, from) {
    let full = 0;
    for (const x of doors) for (let i = from; i < from + BLOCK; i++) full += x[i] * x[i];
    if (full === 0 && few[FULL] < NOTHING) { if (few[FULL] !== 0) empty(); outL.fill(0, from, from + BLOCK); outR.fill(0, from, from + BLOCK); few[TIME] += BLOCK; return false; }
    const A = sum[0], B = sum[1]; A.fill(0); B.fill(0);
    for (let l = 0; l < N; l++) {
      const m = mover(l); let at = few[AT + l] - long[l], step = 1;
      if (m >= 0) { const w = (2 * Math.PI) / (ROUNDS[m] * rate), here = moves * rate * Math.sin(w * few[TIME]), next = moves * rate * Math.sin(w * (few[TIME] + BLOCK)); at -= here; step += (here - next) / BLOCK; }
      if (at < 0) at += size[l];
      (m < 0 ? hear : hearBetween)(inside, lineAt[l], size[l], at, step, few, 2 * l, loses[l], y[l], l & 1 ? B : A);
    }
    for (let i = 0; i < BLOCK; i++) { const a = A[i], b = B[i]; outL[from + i] = a + cross * b; outR[from + i] = b + cross * a; full += a * a + b * b; A[i] = back * (a - over * b); B[i] = back * (b + over * a); }
    for (let l = 0; l < N; l++) few[AT + l] = tell(inside, lineAt[l], size[l], few[AT + l], y[l], l & 1 ? B : A, doors[doorOf(l)], from);
    for (let j = 0; j < passes.length; j++) { pass(inside, passAt[0][j], passes[j], few[AT + N + j], outL, from); few[AT + N + j] = pass(inside, passAt[1][j], passes[j], few[AT + N + j], outR, from); }
    colour(few, COLOUR, p, q, outL, from); colour(few, COLOUR + 2, p, q, outR, from);
    // Slowly: a moment between two waves is not empty.
    few[FULL] = Math.max(full / BLOCK, few[FULL] * 0.98); few[TIME] += BLOCK;
    return true;
  }
  function empty() { inside.fill(0); few.fill(0, 0, AT); few[FULL] = 0; }

  // ─── What it answers ───

  const C = (r, i) => ({ r, i }), one = C(1, 0), mul = (a, b) => C(a.r * b.r - a.i * b.i, a.r * b.i + a.i * b.r), add = (a, b, s = 1) => C(a.r + s * b.r, a.i + s * b.i), div = (a, b) => { const n = b.r * b.r + b.i * b.i; return C((a.r * b.r + a.i * b.i) / n, (a.i * b.r - a.r * b.i) / n); };
  /** What comes back of a held tone of this height, as complex numbers: for each door [left, right]. `at`: where in their rounds the lines are. */
  function answer(hz, at = [0, 0]) {
    const w = (2 * Math.PI * hz) / rate, z = (n) => C(Math.cos(w * n), -Math.sin(w * n)), z1 = z(1), Q = [C(0, 0), C(0, 0), C(0, 0), C(0, 0)];
    long.forEach((n, i) => { const m = mover(i), [b0, b1, a1] = loses[i], t = mul(div(add(C(b0, 0), z1, b1), add(one, z1, a1)), z(n + (m < 0 ? 0 : rate * moves * Math.sin(at[m])))), d = doorOf(i); Q[d] = add(Q[d], div(t, add(one, t, -1))); });
    // For one side: sum = (what its lines give) + Q times what goes back, and that is `back` times (own sum -/+ `over` times the other).
    const L = add(Q[0], Q[1]), R = add(Q[2], Q[3]), A = add(one, L, -back), B = add(one, R, -back), det = add(mul(A, B), mul(L, R), (back * over) ** 2);
    const low = (c) => div(C(c, 0), add(one, z1, c - 1)); let c = mul(low(p), add(one, low(q), -1)); for (const n of passes) c = mul(c, div(add(C(PASS, 0), z(n)), add(one, z(n), PASS))); c = div(c, det);
    const ofLeft = mul(B, c), toRight = mul(C(back * over, 0), mul(R, c)), ofRight = mul(A, c), toLeft = mul(C(-back * over, 0), mul(L, c));
    return Q.map((g, d) => { const l = mul(g, d < 2 ? ofLeft : toLeft), r = mul(g, d < 2 ? toRight : ofRight); return [add(l, r, cross), add(r, l, cross)]; });
  }

  /** What a tone may be: [cents beside its height, how much of it]. A line in the middle and a cloud around it, the higher the more cloud; and breath, without a line. */
  const cloud = (hz, line = 0.85 / (1 + (hz / 760) ** 2)) => { const rest = 1 - line; return [[0, 1 - rest], ...[-4, -2.4, -1.2, 1.2, 2.4, 4].map((c, i) => [c, rest * [0.1, 0.17, 0.23, 0.23, 0.17, 0.1][i]])]; }, BREATH = [-55, -40, -27, -16, -7, 0, 7, 16, 27, 40, 55].map((c) => [c, 1 / 11]), TIMES = [[0, 1.9], [1.6, 5.1], [3.1, 0.3], [4.7, 3.5]], BESIDE = 0.03;
  /** All that a tone of this height may be, and what comes back of it from each door: [how much, left real, left imaginary, right real, right imaginary], four numbers each. And the
   *  mean strength of a door. */
  const wholes = new Map(), most = 200, put = (map, key, is) => { if (map.size >= most) map.clear(); map.set(key, is); };
  function whole(hz, breath, line) {
    const key = `${hz.toFixed(2)} ${breath} ${line?.toFixed(1)}`; let is = wholes.get(key);
    if (!is) {
      const flat = (h) => [h.map((x) => x[0].r), h.map((x) => x[0].i), h.map((x) => x[1].r), h.map((x) => x[1].i)]; is = { some: [], beside: [], mean: 0 };
      for (const at of TIMES) { const a = flat(answer(hz, at)), b = flat(answer(hz + BESIDE, at)); is.beside.push([a, b.map((x, i) => x.map((v, d) => (v - a[i][d]) / (2 * Math.PI * BESIDE)))]); }
      for (const [cents, much] of breath ? BREATH : cloud(hz, line)) for (const at of TIMES) { const h = answer(hz * 2 ** (cents / 1200), at), m = much / TIMES.length; is.some.push([m, ...flat(h)]); for (const [x, y] of h) is.mean += (m * (x.r * x.r + x.i * x.i + y.r * y.r + y.i * y.i)) / 4; }
      put(wholes, key, is);
    }
    return is;
  }
  const known = new Map();
  /** How strongly a tone that is to be heard at `l` and `r` has to come in at each door, so that its echo has the strength `l` and `r`, a quarter of a wave beside the tone. */
  function enter(hz, l, r, breath, line) {
    const key = `${hz.toFixed(2)} ${(l / (l + r)).toFixed(2)} ${breath} ${line?.toFixed(1)}`; if (known.has(key)) return known.get(key);
    const { some, beside, mean } = whole(hz, breath, line), all = l * l + r * r;
    /** How good a way in is: it puts the echo in its place, tone and echo stand still while the tone wanders, they are not in step, both ears hear the same, it stays for about a
     *  second when the tone has gone, and it needs little strength. */
    function judge(s) {
      let L = 0, R = 0, square = 0, meets = 0, apart = 0, cross = 0, own = 0;
      for (const [much, lr, li, rr, ri] of some) {
        const a = s[0] * lr[0] + s[1] * lr[1] + s[2] * lr[2] + s[3] * lr[3], b = s[0] * li[0] + s[1] * li[1] + s[2] * li[2] + s[3] * li[3], c = s[0] * rr[0] + s[1] * rr[1] + s[2] * rr[2] + s[3] * rr[3], d = s[0] * ri[0] + s[1] * ri[1] + s[2] * ri[2] + s[3] * ri[3], x = a * a + b * b, y = c * c + d * d, m = l * a + r * c;
        L += much * x; R += much * y; square += much * (x + y) * (x + y); meets += much * m; own += much * m * m; cross += much * m * (x + y); apart += much * (a * c + b * d);
      }
      const power = (L + R) / all, strong = (((s[0] * s[0] + s[1] * s[1] + s[2] * s[2] + s[3] * s[3]) / all) * mean) / power, step = breath ? 0 : meets / all / Math.sqrt(power), off = Math.abs(10 * Math.log10((R * l * l + 1e-9 * L) / (L * r * r + 1e-9 * R))), near = breath ? 0 : 1 / Math.sqrt(power),
        // How much the tone and its echo together, one as strong as the other, change while the tone wanders.
        whole = all * (2 + 2 * step), uneven = Math.sqrt(Math.max(0, (square / power / power + 4 * near * near * own + (4 * near * cross) / power) - (all + 2 * all * step) ** 2)) / whole, same = breath ? 1 : apart / Math.sqrt(L * R + 1e-30);
      // How long it stays, in seconds: the faster an echo turns with the height, the longer ago is what one hears of it.
      let turns = 0, is = 0; for (const [a, b] of beside) for (let i = 0; i < 4; i++) { const x = a[i], y = b[i]; is += (s[0] * x[0] + s[1] * x[1] + s[2] * x[2] + s[3] * x[3]) ** 2; turns += (s[0] * y[0] + s[1] * y[1] + s[2] * y[2] + s[3] * y[3]) ** 2; }
      const stays = Math.sqrt(turns / is);
      return { cost: 1.5 * off + 5 * Math.max(0, -Math.log2(stays)) + 10 * uneven + 5 * step * step + 4 * Math.log2(1 + strong) + 1.5 * (1 - same), power, step, off, uneven, strong, same, stays };
    }
    let best = null;
    for (const from of [[1, 0.3, 1, 0.3], [0.3, 1, -1, 0.3], [1, -1, 0.3, 1]]) { // From three beginnings always the next better one, in ever smaller steps.
      let s = from, is = judge(s);
      for (let step = 0.6; step > 0.1; step /= 2) for (let better = true, turns = 0; better && turns < 12; turns++) { better = false; for (let d = 0; d < 4; d++) for (const way of [step, -step]) { const next = s.slice(); next[d] += way; const x = judge(next); if (x.cost < is.cost - 1e-3) { s = next; is = x; better = true; break; } } }
      if (!best || is.cost < best.cost) best = { ...is, doors: s.map((v) => v / Math.sqrt(is.power)) };
    }
    put(known, key, best); return best;
  }

  return {
    run, answer, enter, empty, near, far, long,
    /** What of a tone goes past the room (`dry`) and how much comes in at each door (`wet`), so that at every height it is as loud as is asked for, by itself and together
     *  with its echo, and the echo is where the tone is. `pan`: -1 to 1, as in voice.js. `breath`: it has no line in it. `line`: how much of it is one, if that is known. */
    send({ hz, pan = 0, dry, wet, breath = false, line }) {
      const turn = (Math.abs(pan) * Math.PI) / 2, leaves = Math.cos(turn), goes = 1 + Math.sin(turn), [l, r] = pan > 0 ? [leaves, goes] : [goes, leaves], { doors, step } = enter(hz, l, r, breath, line), m = dry * Math.abs(step);
      // Together with the tone itself it shall be as strong as if the two did not know of one another.
      const much = (Math.sqrt(m * m + wet * wet) - m) * (step < 0 ? -1 : 1); return { dry, wet: doors.map((v) => v * much) };
    },
    /** All that is in it, to come back to later. `into`: one that is not needed any more. */
    keep(into) { const is = into ?? { inside: new Float32Array(inside.length), few: new Float64Array(few.length) }; is.inside.set(inside); is.few.set(few); return is; },
    back(is) { inside.set(is.inside); few.set(is.few); },
  };
}
