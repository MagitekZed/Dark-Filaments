// make/find.mjs — the knots and threads in what has fallen together: a knot is where it is densest for some way around, a
// thread the way from one knot to the next on which it is never thin.

import { KNOTS, L, THREAD, toBox } from './layout.mjs';

/** Only the knots that are looked for. */
export const named = (how) => knotsAndThreads({ ...how, few: true }).knots;

const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** A path as places `step` apart. */
export function evenly(path, step) {
  const out = [path[0]];
  let left = step;
  for (let i = 1; i < path.length; i++) {
    let a = path[i - 1], l = near(a, path[i]);
    while (l >= left) { a = a.map((c, k) => c + ((path[i][k] - c) * left) / l); out.push(a); l -= left; left = step; }
    left -= l;
  }
  out.push(path.at(-1));
  return out;
}

export function knotsAndThreads({ rho, read, cells, few }) {
  /** Uphill from a place, looking `reach` around and then less and less. */
  const uphill = (from, reach, rounds = 24) => {
    let p = [...from], r = reach;
    for (let i = 0; i < rounds; i++) {
      const sum = [0, 0, 0];
      let all = 0;
      for (let z = -4; z <= 4; z++) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
        const d = [x, y, z].map((c) => (c * r) / 4), l = Math.hypot(...d) / r;
        if (l > 1) continue;
        const w = read(p.map((c, k) => c + d[k])) ** 1.5 * (1 - l * l);
        all += w;
        for (let k = 0; k < 3; k++) sum[k] += w * d[k];
      }
      p = p.map((c, k) => c + sum[k] / all);
      r = Math.max(0.6, r * 0.9);
    }
    return p;
  };
  const knots = Object.entries(KNOTS).map(([name, at]) => {
    let p = uphill(at, name === 'us' ? 1.2 : 2), most = 0;
    // The heaviest of those that lie close together.
    const from = p, r = name === 'us' ? 1 : 1.8;
    for (let z = -r; z <= r; z += 0.3) for (let y = -r; y <= r; y += 0.3) for (let x = -r; x <= r; x += 0.3) {
      const q = [from[0] + x, from[1] + y, from[2] + z], v = read(q);
      if (v > most && Math.hypot(x, y, z) <= r) { most = v; p = q; }
    }
    p = uphill(p, 0.6, 8);
    return { name, at: p, reach: name.startsWith('Shapley') ? 1.9 : name === 'us' ? 0.6 : 0.9, dense: read(p) };
  });

  if (few) return { knots };

  // Our thread: a string from knot to knot, drawn to where it is densest beside it, and kept smooth.
  const at = (name) => knots.find((k) => k.name.startsWith(name)).at;
  let string = [at('Shapley'), ...THREAD.slice(1, 4), at('Centaurus'), THREAD[5], at('us')];
  const joint = 4;
  const settle = (ends) => {
    let path = evenly(ends, 0.3);
    for (let round = 0; round < 60; round++) {
      const reach = Math.max(0.5, 1.8 * 0.95 ** round);
      path = path.map((p, i) => {
        if (i === 0 || i === path.length - 1) return p;
        const way = path[i + 1].map((c, k) => c - path[i - 1][k]), l = Math.hypot(...way), sum = [0, 0, 0];
        let all = 1e-6;
        for (let z = -3; z <= 3; z++) for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
          const d = [x, y, z].map((c) => (c * reach) / 3), f = Math.hypot(...d) / reach;
          if (f > 1) continue;
          const w = Math.min(200, read(p.map((c, k) => c + d[k]))) * (1 - f * f), along = d.reduce((s, c, k) => s + (c * way[k]) / l, 0);
          all += w;
          for (let k = 0; k < 3; k++) sum[k] += w * (d[k] - (along * way[k]) / l);
        }
        return p.map((c, k) => c + (0.6 * sum[k]) / all);
      });
      for (let s = 0; s < 3; s++) path = path.map((p, i) => (i && i < path.length - 1 ? p.map((c, k) => 0.5 * c + 0.25 * (path[i - 1][k] + path[i + 1][k])) : p));
      path = evenly(path, 0.3);
    }
    return path;
  };
  const far = settle(string.slice(0, joint + 1)), close = settle(string.slice(joint));
  const thread = [...far, ...close.slice(1)];

  // The rest of the web. Knots first: cells denser than all around them.
  const h = L / cells, o = (x, y, z) => ((x + cells) % cells) + cells * (((y + cells) % cells) + cells * ((z + cells) % cells)), corner = toBox([0, 0, 0]);
  const others = [];
  const soft = new Float32Array(cells ** 3);
  for (let z = 0; z < cells; z++) for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) { let s = 0; for (const [a, b, c] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) s += rho[o(x + a, y + b, z + c)]; soft[o(x, y, z)] = s / 7; }
  const R = Math.max(2, Math.round(1.6 / h));
  for (let z = 0; z < cells; z++) for (let y = 0; y < cells; y++) for (let x = 0; x < cells; x++) {
    const v = soft[o(x, y, z)];
    if (v < 25) continue;
    let top = true;
    for (let c = -R; c <= R && top; c++) for (let b = -R; b <= R && top; b++) for (let a = -R; a <= R; a++) if (soft[o(x + a, y + b, z + c)] > v) { top = false; break; }
    if (!top) continue;
    const p = [x, y, z].map((c, k) => (c + 0.5) * h - corner[k]);
    if (Math.abs(p[0]) < 24 && Math.abs(p[1]) < 24 && p[2] > -26 && p[2] < 12) others.push({ at: p, dense: v });
  }
  others.sort((a, b) => b.dense - a.dense);
  const all = [...knots];
  for (const k of others) if (all.every((q) => near(q.at, k.at) > 2.2) && Math.min(...thread.map((q) => near(q, k.at))) > 1.5 && all.length < 60) all.push({ name: `group ${all.length - knots.length + 1}`, at: k.at, reach: 0.6, dense: k.dense });

  // From each knot the easiest ways through the dense cells, until they meet a way from another one.
  const cost = (i) => 1 / Math.max(0.02, Math.min(40, soft[i])), N = cells ** 3, best = new Float32Array(N).fill(Infinity), whose = new Int16Array(N).fill(-1), back = new Int32Array(N).fill(-1), heap = new Heap();
  const cellOf = (p) => o(...toBox(p).map((c) => Math.floor((((c % L) + L) % L) / h)));
  all.forEach((k, i) => { const c = cellOf(k.at); best[c] = 0; whose[c] = i; heap.push(0, c); });
  const xyz = (i) => [i % cells, Math.floor(i / cells) % cells, Math.floor(i / cells / cells)], meets = new Map();
  while (heap.size) {
    const [d, i] = heap.pop();
    if (d > best[i]) continue;
    const [x, y, z] = xyz(i);
    for (let c = -1; c <= 1; c++) for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      if (!a && !b && !c) continue;
      const j = o(x + a, y + b, z + c), e = d + Math.hypot(a, b, c) * h * 0.5 * (cost(i) + cost(j));
      if (e > 6) continue;
      if (whose[j] >= 0 && whose[j] !== whose[i]) {
        const key = [whose[i], whose[j]].sort((p, q) => p - q).join(), total = d + best[j];
        if (!meets.has(key) || meets.get(key).total > total) meets.set(key, { total, i, j });
      }
      if (e < best[j]) { best[j] = e; whose[j] = whose[i]; back[j] = i; heap.push(e, j); }
    }
  }
  const threads = [];
  for (const { i, j } of meets.values()) {
    const trace = (c) => { const out = []; for (; c >= 0; c = back[c]) out.push(c); return out; };
    const way = [...trace(i).reverse(), ...trace(j)], thin = Math.min(...way.map((c) => soft[c]));
    if (thin < 2.5) continue;
    let path = way.map((c) => xyz(c).map((v, k) => (v + 0.5) * h - corner[k]));
    if (path.some((p, q) => q && near(p, path[q - 1]) > 4 * h)) continue; // around the edge of the box
    const length = path.reduce((s, p, q) => s + (q ? near(p, path[q - 1]) : 0), 0);
    // Not another one beside ours. For the eye, which looks along z, it would be the same one, and it would stay when ours goes.
    const beside = (p) => thread.some((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (0.35 * (p[2] - q[2])) ** 2 < 1);
    if (length < 2 || path.filter(beside).length > path.length * 0.6) continue;
    for (let s = 0; s < 6; s++) path = path.map((p, q) => (q && q < path.length - 1 ? p.map((c, k) => 0.5 * c + 0.25 * (path[q - 1][k] + path[q + 1][k])) : p));
    threads.push(evenly(path, 0.7));
  }
  return { knots: all, thread, joint: far.length - 1, threads };
}

class Heap {
  keys = []; values = [];
  get size() { return this.keys.length; }
  push(k, v) { const { keys, values } = this; let i = keys.length; keys.push(k); values.push(v); while (i) { const p = (i - 1) >> 1; if (keys[p] <= k) break; keys[i] = keys[p]; values[i] = values[p]; i = p; } keys[i] = k; values[i] = v; }
  pop() {
    const { keys, values } = this, out = [keys[0], values[0]], k = keys.pop(), v = values.pop(), n = keys.length;
    if (n) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= n) break; if (c + 1 < n && keys[c + 1] < keys[c]) c++; if (keys[c] >= k) break; keys[i] = keys[c]; values[i] = values[c]; i = c; } keys[i] = k; values[i] = v; }
    return out;
  }
}

/** How dense it is at a place in the scene, on a mesh of 128 however fine the other is: knots and threads have to be seen, not counted. */
export function reader(rho, cells) {
  const often = cells / 128, coarse = new Float32Array(128 ** 3), at = (i, x, y, z) => coarse[((i[0] + x) % 128) + 128 * (((i[1] + y) % 128) + 128 * ((i[2] + z) % 128))];
  rho.forEach((v, i) => { coarse[Math.floor((i % cells) / often) + 128 * (Math.floor((Math.floor(i / cells) % cells) / often) + 128 * Math.floor(Math.floor(i / cells / cells) / often))] += v / often ** 3; });
  const read = (p) => {
    const q = toBox(p).map((c) => (((((c % L) + L) % L) / L) * 128 + 127.5) % 128), i = q.map(Math.floor), [u, v, t] = q.map((c, d) => c - i[d]);
    let s = 0;
    for (let k = 0; k < 8; k++) s += at(i, k & 1, (k >> 1) & 1, k >> 2) * (k & 1 ? u : 1 - u) * (k & 2 ? v : 1 - v) * (k & 4 ? t : 1 - t);
    return s;
  };
  read.rho = coarse;
  return read;
}
