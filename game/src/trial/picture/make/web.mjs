// make/web.mjs — makes web.bin, the places of all light in the picture at four times, and web.json, where its knots and
// threads are:  node --max-old-space-size=6000 src/trial/picture/make/web.mjs [seed] [mesh] [side] [steps]   (three minutes, 3 GB)
//
// 1 Matter is spread in a box with small waves (layout.mjs says where much is to come and where little), and falls together
//   (gravity.mjs). 2 Of many points that went along, those are kept that are ever in view, more of them where the eye rests;
//   each has so much more light where there are fewer. 3 Knots and threads are looked for in what came of it.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { fall, seeded } from './gravity.mjs';
import { L, MIDDLE, wavesOf } from './layout.mjs';
import { beside, EYES, look, png } from './look.mjs';
import { evenly, knotsAndThreads, reader } from './find.mjs';
import { pack, startOf } from './pack.mjs';

os.setPriority(0, os.constants.priority.PRIORITY_BELOW_NORMAL);
const [seed = 3, mesh = 256, side = 256, steps = 40] = process.argv.slice(2).map(Number);
const OUT = process.env.OUT ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), MANY = +(process.env.MANY ?? 190000);
/** The times that are kept, besides the beginning. */
export const TIMES = [0.25, 0.5, 0.8];
const TRIED = 128 ** 3;
const t0 = Date.now(), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(6), ...a);

const chance = seeded(seed * 1000 + 7), tried = Float32Array.from({ length: 3 * TRIED }, (_, i) => Math.min(L - 1e-3, startOf(Math.floor(i / 3), i % 3)));
const cells = mesh, h = L / cells;
const { gone, densities } = fallen();

/** Where the lights have gone (three times), and how dense it was everywhere. Kept in a file if there is a CACHE, for trying out what follows. */
function fallen() {
  const file = process.env.CACHE && path.join(process.env.CACHE, `fallen-${seed}-${mesh}-${side}-${steps}.bin`), sizes = [3 * TRIED, 3 * TRIED, 3 * TRIED, cells ** 3, cells ** 3, cells ** 3];
  if (file && fs.existsSync(file)) {
    const f = fs.openSync(file), all = sizes.map((n) => { const x = new Float32Array(n), bytes = new Uint8Array(x.buffer); for (let at = 0; at < bytes.length;) at += fs.readSync(f, bytes, at, Math.min(1 << 28, bytes.length - at)); return x; });
    fs.closeSync(f);
    return { gone: all.slice(0, 3), densities: all.slice(3) };
  }
  const { start, kept } = fall({ n: mesh, L, side, wave: wavesOf(mesh, seed), extra: tried, steps, until: TIMES[2], keep: TIMES, stick: { above: 4, how: 2.5 }, onStep: (s) => s % 8 === 0 && say('step', s, 'of', steps) });
  const densities = kept.map(({ all }) => {
    const rho = new Float32Array(cells ** 3), one = cells ** 3 / side ** 3;
    for (let i = 0; i < all.length; i += 3) around(start.all[i] + all[i], start.all[i + 1] + all[i + 1], start.all[i + 2] + all[i + 2], (o, w) => { rho[o] += one * w; });
    return rho;
  }), gone = kept.map(({ extra }) => extra);
  if (file) { const f = fs.openSync(file, 'w'); for (const x of [...gone, ...densities]) fs.writeSync(f, new Uint8Array(x.buffer, x.byteOffset, x.byteLength)); fs.closeSync(f); }
  return { gone, densities };
}
function around(x, y, z, each) {
  const X = (((x % L) + L) % L) / h - 0.5, Y = (((y % L) + L) % L) / h - 0.5, Z = (((z % L) + L) % L) / h - 0.5, i = Math.floor(X), j = Math.floor(Y), k = Math.floor(Z), u = X - i, v = Y - j, t = Z - k;
  for (let q = 0; q < 8; q++) {
    const a = q & 1, b = (q >> 1) & 1, c = q >> 2;
    each(((i + a + cells) % cells) + cells * (((j + b + cells) % cells) + cells * ((k + c + cells) % cells)), (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? t : 1 - t));
  }
}
const read = (rho, [x, y, z]) => { let s = 0; around(x, y, z, (o, w) => { s += w * rho[o]; }); return s; };
say('fallen');

const readCoarse = reader(densities[2], cells), web = knotsAndThreads({ rho: readCoarse.rho, read: readCoarse, cells: 128 });
// What was found on the coarse mesh lies beside the thin thread itself here and there. The lights know better.
web.thread = drawnTo(web.thread, lastPlaces((p) => web.thread.some((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2 < 9)));
say('thread', web.thread.length, 'knots', web.knots.length, 'other threads', web.threads.length);

function lastPlaces(wanted) {
  const out = [];
  for (let i = 0; i < TRIED; i++) { const p = [0, 1, 2].map((d) => ((((tried[3 * i + d] + gone[2][3 * i + d]) % L) + L) % L) + MIDDLE[d] - L / 2); if (wanted(p)) out.push(p); }
  return out;
}
/** Every place of the path goes to the middle of the lights beside it, seen ever closer. */
function drawnTo(path, lights) {
  for (let round = 0; round < 40; round++) {
    const reach = Math.max(0.45, 2.6 * 0.93 ** round);
    path = path.map((p, i) => {
      if (i === 0 || i === path.length - 1) return p;
      const way = path[i + 1].map((c, d) => c - path[i - 1][d]), l = Math.hypot(...way), sum = [0, 0, 0];
      let all = 1e-6;
      for (const q of lights) {
        const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], along = (x * way[0] + y * way[1] + z * way[2]) / l, f = (x * x + y * y + z * z - along * along) / reach ** 2;
        if (Math.abs(along) > 0.45 || f > 1) continue;
        const k = 1 - f;
        all += k;
        sum[0] += k * (x - (along * way[0]) / l); sum[1] += k * (y - (along * way[1]) / l); sum[2] += k * (z - (along * way[2]) / l);
      }
      return p.map((c, d) => c + (0.7 * sum[d]) / all);
    });
    path = path.map((p, i) => (i && i < path.length - 1 ? p.map((c, d) => 0.5 * c + 0.25 * (path[i - 1][d] + path[i + 1][d])) : p));
    path = evenly(path, 0.3);
  }
  return path;
}

/** How far outside of the two pictures a place is: 0 in view, 1 far out. */
const outside = ([x, y, z]) => Math.min(...Object.values(EYES).map((eye) => {
  const s = Math.sin((eye.roll * Math.PI) / 180), c = Math.cos((eye.roll * Math.PI) / 180), d = eye.at[2] - z, up = d * Math.tan((eye.fov * Math.PI) / 360), across = (up * Math.max(eye.width, 0)) / eye.height, dx = x - eye.at[0], dy = y - eye.at[1];
  // The eye sways by a few degrees.
  const more = 1.5 + Math.abs(z) * 0.1;
  return Math.max((Math.abs(dx * c + dy * s) - across - more) / 2, (Math.abs(-dx * s + dy * c) - up - more) / 2, 0);
}));
const deep = (z) => smooth((z + 38) / 20) * smooth((15 - z) / 6);
function smooth(x) { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); }
const besideThread = (p) => Math.sqrt(Math.min(...web.thread.map((q) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2)));

/** There are more than enough of those: Shapley. */
const inKnot = (p) => web.knots.slice(0, 1).some(({ at, reach }) => Math.hypot(at[0] - p[0], at[1] - p[1], at[2] - p[2]) < 0.5 * reach);

/** Far behind our thread, but in one line with it for one of the two eyes: it would stay there when ours goes dark. Such a
 *  light is in the mist, but told to end where it is thin, so it is not seen any more in the end. */
const hides = (p) => Object.values(EYES).some(({ at }) => { const s = at[2] - p[2]; return web.thread.some((q) => p[2] < q[2] - 5 && ((p[0] - at[0]) / s - (q[0] - at[0]) / (at[2] - q[2])) ** 2 + ((p[1] - at[1]) / s - (q[1] - at[1]) / (at[2] - q[2])) ** 2 < (1 / (at[2] - q[2])) ** 2); });

const found = [];
let wished = 0;
const place = (i, t, sx, sy) => [0, 1, 2].map((d) => tried[3 * i + d] + (t ? gone[t - 1][3 * i + d] : 0) + MIDDLE[d] - L / 2 + (d === 0 ? sx : d === 1 ? sy : 0));
for (let i = 0; i < TRIED; i++) for (let copy = 0; copy < 9; copy++) {
  const sx = ((copy % 3) - 1) * L, sy = (Math.floor(copy / 3) - 1) * L, last = place(i, 3, sx, sy);
  if (Math.abs(last[0]) > 60 || Math.abs(last[1]) > 60) continue;
  const places = [place(i, 0, sx, sy), place(i, 1, sx, sy), place(i, 2, sx, sy), last], seen = Math.min(...places.map((p) => outside(p) + 1 - deep(p[2])));
  if (seen >= 1) continue;
  const near = besideThread(last), p = (0.12 + 0.88 * (1 - seen)) * (0.35 + 0.65 * deep(last[2])) * (1 + 7 * Math.exp(-((near / 0.7) ** 2))) * (inKnot(last) ? 0.22 : 1);
  found.push({ i, copy, places, p });
  wished += p;
}
say('in view', found.length);
const kind = [];
for (const f of found) {
  const p = Math.min(1, (f.p * MANY) / wished);
  if (chance() < p) kind.push({ ...f, light: 1 / f.p });
}
const dense = kind.map(({ i, places }) => densities.map((rho, t) => (t && hides(places[3]) ? 1e-3 : read(rho, [0, 1, 2].map((d) => tried[3 * i + d] + gone[t][3 * i + d])))));
say('kept', kind.length);

const bin = pack(kind.map(({ i, copy, light }, k) => ({ at: i, copy, gone: gone.map((g) => g.subarray(3 * i, 3 * i + 3)), dense: dense[k].map((x) => Math.log10(Math.max(1e-3, x))), light: Math.round(4 * Math.log2(light)) })));
const json = { times: TIMES.map((t) => t / TIMES[2]), many: kind.length, side: L, middle: MIDDLE, from: -46, span: 92 };
fs.writeFileSync(path.join(OUT, 'web.bin'), bin);
const round = (p) => p.map((c) => +c.toFixed(2));
fs.writeFileSync(path.join(OUT, 'web.json'), JSON.stringify({ ...json, knots: web.knots.map((k) => ({ ...k, at: round(k.at) })), thread: web.thread.map(round), threads: web.threads.map((t) => t.map(round)) }));
say('written', (bin.length / 1e6).toFixed(2), 'MB,', (fs.statSync(path.join(OUT, 'web.json')).size / 1e3).toFixed(1), 'kB');
if (process.env.LOOK) {
  const show = (eye) => look(EYES[eye], (add) => {
    kind.forEach(({ places, light }) => add(...places[3], (light * deep(places[3][2])) / 12));
    for (const p of web.thread) for (let q = 0; q < 30; q++) add(p[0] + 0.1 * chance(), p[1] + 0.1 * chance(), p[2], 0.2, 2);
    for (const t of web.threads) for (const p of t) for (let q = 0; q < 10; q++) add(p[0] + 0.1 * chance(), p[1] + 0.1 * chance(), p[2], 0.1, 1);
    for (const k of web.knots) for (let q = 0; q < 200; q++) { const a = 7 * chance(); add(k.at[0] + k.reach * Math.cos(a), k.at[1] + k.reach * Math.sin(a), k.at[2], 0.1, 2); }
  }, { scale: eye === 'phone' ? 1 : 1.1 });
  png(process.env.LOOK, beside([show('phone'), show('wide')]));
}
