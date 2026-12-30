// make/gravity.mjs — matter spread evenly in a box with small random waves, and how it falls together.
//
// The waves are random except at some places, where they are told how much lies there (Hoffman & Ribak 1991): a heavy knot
// here, a void there. From then on nothing but gravity: a particle-mesh simulation in an expanding universe without dark
// energy, in the time a (0 to 1), in which matter that nothing hinders moves evenly:
//     x' = u,   u' = -3/(2a) (u + grad phi),   laplace phi = delta / a
// Gas that meets gas does not pass through it. Where it is dense, matter takes on the speed of what is around it, so the
// threads stay thin instead of growing fat with matter that swings to and fro in them.

import { Fft } from './fft.mjs';

export function seeded(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const wrap = (i, n) => ((i % n) + n) % n;

/** How strong the waves of a length are (k2 = (2 pi / length)²): most at `long`, fewer above, hardly any below `cut`. */
export const powerOf = ({ slope, cut, long }, k2) => (k2 ? (Math.sqrt(k2) / (1 + (k2 * long * long) / 39.5) ** ((1 - slope) / 2)) * Math.exp(-k2 * cut * cut) : 0);

/** Waves on a mesh of n³ in a box of side L: delta at a = 1 if it went on growing as at the start.
 *  told: [{ at: [x, y, z] in the box, is, over, along? }]: smoothed over `over` it `is` so much there. With `along`, a
 *  direction, it is not how much lies there, but how far it will drift that way. */
export function waves({ n, L, seed, shape, strength, told }) {
  const all = n ** 3, re = new Float32Array(all), im = new Float32Array(all), fft = new Fft(n), chance = seeded(seed);
  // Waves by their number and not by their cell, so that a finer mesh has the same large ones.
  const most = n / 2 - 1, k0 = (2 * Math.PI) / L, { cut } = shape, power = (k2) => strength * powerOf(shape, k2);
  const at = (x, y, z) => wrap(x, n) + n * (wrap(y, n) + n * wrap(z, n));
  // From the middle outward, shell after shell of cubes.
  for (let s = 1; s <= Math.min(most, Math.ceil(3.2 / (cut * k0))); s++) {
    for (let z = 0; z <= s; z++) for (let y = -s; y <= s; y++) for (let x = -s; x <= s; x++) {
      if (Math.max(z, Math.abs(y), Math.abs(x)) !== s || (z === 0 && (y < 0 || (y === 0 && x <= 0)))) continue;
      const u = Math.sqrt(-2 * Math.log(Math.max(1e-9, chance()))), v = 2 * Math.PI * chance();
      const p = Math.sqrt(power(k0 * k0 * (x * x + y * y + z * z)) / 2) * all, i = at(x, y, z), j = at(-x, -y, -z);
      re[i] = re[j] = u * Math.cos(v) * p;
      im[i] = u * Math.sin(v) * p;
      im[j] = -im[i];
    }
  }
  if (told?.length) tell({ n, L, re, im, all, k0, power, told, at, cut });
  return { re, im, fft };
}

function tell({ L, re, im, all, k0, power, told, at, cut }) {
  const m = told.length, far = Math.min(24, Math.ceil(3 / (Math.max(cut, 0.5) * k0))), side = 2 * far + 1;
  const tables = told.map(({ at: p }) => p.map((c) => { const t = new Float64Array(2 * side); for (let i = -far; i <= far; i++) { t[2 * (i + far)] = Math.cos(k0 * i * c); t[2 * (i + far) + 1] = Math.sin(k0 * i * c); } return t; }));
  const C = Array.from({ length: m }, () => new Float64Array(m)), has = new Float64Array(m), wr = new Float64Array(m), wi = new Float64Array(m);
  const modes = (each) => {
    for (let z = -far; z <= far; z++) for (let y = -far; y <= far; y++) for (let x = -far; x <= far; x++) {
      const k2 = k0 * k0 * (x * x + y * y + z * z), P = power(k2);
      if (P <= 0) continue;
      for (let c = 0; c < m; c++) {
        const [X, Y, Z] = tables[c], a = X[2 * (x + far)], b = X[2 * (x + far) + 1], d = Y[2 * (y + far)], e = Y[2 * (y + far) + 1], f = Z[2 * (z + far)], g = Z[2 * (z + far) + 1];
        const s = a * d - b * e, t = a * e + b * d, w = Math.exp((-k2 * told[c].over ** 2) / 2);
        const r = w * (s * f - t * g), i = w * (s * g + t * f), { along } = told[c], h = along && (along[0] * x + along[1] * y + along[2] * z) / ((x * x + y * y + z * z) * k0);
        wr[c] = along ? -i * h : r; wi[c] = along ? r * h : i;
      }
      each(at(x, y, z), P);
    }
  };
  modes((i, P) => {
    for (let c = 0; c < m; c++) {
      has[c] += (re[i] * wr[c] - im[i] * wi[c]) / all;
      for (let d = 0; d <= c; d++) C[c][d] += P * (wr[c] * wr[d] + wi[c] * wi[d]);
    }
  });
  for (let c = 0; c < m; c++) for (let d = 0; d < c; d++) C[d][c] = C[c][d];
  const spread = C.map((row, c) => Math.sqrt(row[c])), want = told.map(({ is }, c) => is - has[c]);
  // A little less than word for word, or two that lie close together make huge waves between them.
  for (let c = 0; c < m; c++) C[c][c] *= 1.02;
  const w = solve(C, want);
  modes((i, P) => {
    let a = 0, b = 0;
    for (let c = 0; c < m; c++) { a += w[c] * wr[c]; b -= w[c] * wi[c]; }
    re[i] += P * a * all; im[i] += P * b * all;
  });
  void L; void spread;
}

function solve(A, b) {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
  }
  return M.map((row, i) => row[n] / row[i]);
}

/** Lets it fall. `side`³ particles that weigh, and `extra` (x, y, z in turn) that only go along.
 *  until which a, and keep: at which their places are wanted. Returns for each of these { all, extra } (Float32Array, in the box). */
export function fall({ n, L, side, wave, extra = new Float32Array(0), steps, from = 0.03, until = 1, keep, stick, onStep }) {
  const { re, im, fft } = wave, cells = n ** 3, k0 = (2 * Math.PI) / L, h = L / n;
  const px = new Float32Array(cells), py = new Float32Array(cells), pz = new Float32Array(cells);
  // The first push, from the waves themselves.
  const push = [px, py, pz], a1 = new Float32Array(cells), b1 = new Float32Array(cells);
  for (let axis = 0; axis < 3; axis++) {
    each(n, (i, x, y, z) => { const k = [x, y, z], k2 = x * x + y * y + z * z, f = k2 && Math.abs(k[axis]) < n / 2 ? k[axis] / (k2 * k0) : 0; a1[i] = -im[i] * f; b1[i] = re[i] * f; });
    fft.cube(a1, b1, 1);
    push[axis].set(a1);
  }
  const heavy = side ** 3, light = extra.length / 3, count = heavy + light, X = new Float32Array(3 * count), U = new Float32Array(3 * count);
  for (let i = 0; i < heavy; i++) { X[3 * i] = ((i % side) + 0.5) * (L / side); X[3 * i + 1] = ((Math.floor(i / side) % side) + 0.5) * (L / side); X[3 * i + 2] = (Math.floor(i / side / side) + 0.5) * (L / side); }
  X.set(extra, 3 * heavy);
  const w = new Float64Array(8), c = new Int32Array(8), L1 = L - 1e-4;
  const cell = (p) => {
    const x = X[p] / h, y = X[p + 1] / h, z = X[p + 2] / h, i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = x - i, v = y - j, t = z - k;
    const i0 = i % n, i1 = (i + 1) % n, j0 = (j % n) * n, j1 = ((j + 1) % n) * n, k0_ = (k % n) * n * n, k1 = ((k + 1) % n) * n * n;
    c[0] = i0 + j0 + k0_; c[1] = i1 + j0 + k0_; c[2] = i0 + j1 + k0_; c[3] = i1 + j1 + k0_; c[4] = i0 + j0 + k1; c[5] = i1 + j0 + k1; c[6] = i0 + j1 + k1; c[7] = i1 + j1 + k1;
    const U0 = 1 - u, V0 = 1 - v, T0 = 1 - t;
    w[0] = U0 * V0 * T0; w[1] = u * V0 * T0; w[2] = U0 * v * T0; w[3] = u * v * T0; w[4] = U0 * V0 * t; w[5] = u * V0 * t; w[6] = U0 * v * t; w[7] = u * v * t;
  };
  const mod = (x) => { x %= L; return x < 0 ? Math.min(L1, x + L) : Math.min(L1, x); };
  const start = X.slice();
  for (let i = 0; i < count; i++) { cell(3 * i); for (let d = 0; d < 3; d++) { let g = 0; for (let q = 0; q < 8; q++) g += w[q] * push[d][c[q]]; U[3 * i + d] = g; } }
  // Where it has gone, without the wrapping of the box.
  const gone = new Float32Array(3 * count);
  const move = (by) => { for (let i = 0; i < 3 * count; i++) { gone[i] += U[i] * by; X[i] = mod(start[i] + gone[i]); } };
  move(from);
  const rho = new Float32Array(cells), mass = cells / heavy, out = [], times = [];
  for (let s = 0; s <= steps; s++) times.push(from + (until - from) * (s / steps));
  const force = (a, gone0, gone1) => {
    rho.fill(0);
    const flow = stick ? [px, py, pz] : null;
    if (flow) for (const f of flow) f.fill(0);
    for (let i = 0; i < heavy; i++) { cell(3 * i); for (let q = 0; q < 8; q++) { const g = mass * w[q], o = c[q]; rho[o] += g; if (flow) { px[o] += g * U[3 * i]; py[o] += g * U[3 * i + 1]; pz[o] += g * U[3 * i + 2]; } } }
    if (flow) {
      for (let i = 0; i < count; i++) {
        cell(3 * i);
        let r = 0, x = 0, y = 0, z = 0;
        for (let q = 0; q < 8; q++) { const o = c[q]; r += w[q] * rho[o]; x += w[q] * px[o]; y += w[q] * py[o]; z += w[q] * pz[o]; }
        if (r < stick.above) continue;
        const e = 1 - Math.exp(-stick.how * Math.min(4, r / stick.above - 1) * (gone1 / gone0 - 1) * 1.5);
        U[3 * i] += e * (x / r - U[3 * i]); U[3 * i + 1] += e * (y / r - U[3 * i + 1]); U[3 * i + 2] += e * (z / r - U[3 * i + 2]);
      }
    }
    for (let i = 0; i < cells; i++) { a1[i] = (rho[i] - 1) / a; b1[i] = 0; }
    fft.cube(a1, b1, -1);
    // The mesh spreads each particle over a cell or two when it is put there and when it is read; that is taken back in part.
    each(n, (i, x, y, z) => { const k2 = x * x + y * y + z * z, f = k2 ? -1 / (k2 * k0 * k0) : 0; a1[i] *= f; b1[i] *= f; });
    fft.cube(a1, b1, 1);
    for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const o = x + n * (y + n * z), g = (p, q) => (a1[p] - a1[q]) / (2 * h);
      px[o] = g(((x + 1) % n) + n * (y + n * z), ((x + n - 1) % n) + n * (y + n * z));
      py[o] = g(x + n * (((y + 1) % n) + n * z), x + n * (((y + n - 1) % n) + n * z));
      pz[o] = g(x + n * (y + n * ((z + 1) % n)), x + n * (y + n * ((z + n - 1) % n)));
    }
  };
  let next = 0;
  const wanted = (a) => { while (next < keep.length && keep[next] <= a + 1e-3) { out.push({ a, all: gone.slice(0, 3 * heavy), extra: gone.slice(3 * heavy) }); next++; } };
  for (let s = 0; s < steps; s++) {
    const a = times[s], b = times[s + 1], half = (a + b) / 2;
    force(a, a, b);
    // The pull changes the speed from the middle of the last step to the middle of this one.
    const before = s ? (times[s - 1] + a) / 2 : a, e = (before / half) ** 1.5;
    for (let i = 0; i < count; i++) {
      cell(3 * i);
      let x = 0, y = 0, z = 0;
      for (let q = 0; q < 8; q++) { x += w[q] * px[c[q]]; y += w[q] * py[c[q]]; z += w[q] * pz[c[q]]; }
      U[3 * i] = e * U[3 * i] - (1 - e) * x; U[3 * i + 1] = e * U[3 * i + 1] - (1 - e) * y; U[3 * i + 2] = e * U[3 * i + 2] - (1 - e) * z;
    }
    move(b - a);
    wanted(b);
    onStep?.(s, b);
  }
  return { start: { all: start.subarray(0, 3 * heavy), extra: start.subarray(3 * heavy) }, kept: out };
}

function each(n, f) {
  let i = 0;
  for (let z = 0; z < n; z++) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++, i++) f(i, x < n / 2 ? x : x - n, y < n / 2 ? y : y - n, z < n / 2 ? z : z - n);
}
