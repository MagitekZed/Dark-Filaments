// node measure-glass.mjs <folder for the results> [scene ...]
// Lets the game's own glass (game/src/sound/glass.ts) sound without loudspeakers: an OfflineAudioContext in headless Chromium.
// Every tap and every frame of a move comes at its own time, as in the game. For each scene it writes a .wav and a picture
// of the spectrum (.png: 40 Hz to 16 kHz, a line at every C, a mark every second, black is -100 dB) and says what can be
// measured. All levels are those of the full volume; at the volume of the start (gain 0.36) they are 8.9 dB lower. Without
// scenes it plays all but the last three kinds, in about a minute. It needs ffmpeg, and lets nothing be heard.
//   each            forty things: the highest sample of each at the start volume, and on a phone's loudspeaker
//   things          ten different things, one tap each       <thing>@<taps a second>   20 seconds of tapping, sun@10
//   answer          a tap on the Milky Way, and at 7.5 its answer
//   mixed           eight taps a second on six of the largest things of T6, with 13 answers every second
//   coupling        a tap with 13 answers every second       arrival crossing arrival-still crossing-still
//   arrival-again   the arrival from second 10 on            arrival-in-5   as fast as the dev panel can make it
//   music           the sum with both pieces, also on a phone's loudspeaker
//   alive           a real AudioContext (muted): how many nodes are left after a minute of tapping
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process';
const HERE = path.dirname(fileURLToPath(import.meta.url)), GAME = path.join(HERE, '../../game'), RATE = 44100;
const [,, dir = path.join(HERE, 'out'), ...asked] = process.argv;
fs.mkdirSync(dir, { recursive: true });
const { build } = await import('../../game/node_modules/esbuild/lib/main.js'), { chromium } = await import('../../game/node_modules/@playwright/test/index.mjs');
const { outputFiles: [{ text }] } = await build({ stdin: { contents: `export { createGlass } from './glass';`, resolveDir: path.join(GAME, 'src/sound'), loader: 'ts' }, bundle: true, write: false, format: 'esm', target: 'es2022' });
const browser = await chromium.launch({ args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }), page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => ['error', 'warning'].includes(m.type()) && errors.push(m.text()));
// The page is on no server: whatever it asks for is answered here.
await page.route('http://glass.test/**', (route) => route.fulfill(route.request().url().endsWith('.js') ? { contentType: 'text/javascript', body: text } : { contentType: 'text/html', body: '<title>glass</title>' }));
await page.goto('http://glass.test/');

const THINGS = [['sun', 0.5], ['body4', 0.2], ['body0', 0.7], ['light3', 0.8], ['gas0', 0.3], ['pulsator4', 0.6], ['center', 0.5], ['region1', 0.4], ['andromeda', 0.3], ['gas', 0.9]];
const ANSWERS = ['andromeda', 'milky-way', 'triangulum', 'large-cloud', 'small-cloud', 'NGC 147', 'Antlia II', 'Fornax Dwarf', 'Cassiopeia II (Andromeda XXX)', 'NGC 185', 'Andromeda IX', 'Andromeda XXII', 'Messier 32'];
const MIXED = ['andromeda', 'gas', 'milky-way', 'triangulum', 'Centaurus A', 'andromeda', 'large-cloud', 'milky-way'];
const EACH = ['sun', 'body0', 'body2', 'body4', 'body7', 'belt0', 'comet', 'nothing', 'light0', 'light14', 'light21', 'gas0', 'cluster', 'bubble', 'pulsator0', 'lens', 'cloud', 'space', 'nucleus', 'center', 'globular', 'region0', 'arm', 'dust', 'disc', 'beside', 'cloud2', 'andromeda', 'milky-way', 'triangulum', 'large-cloud', 'small-cloud', 'ic-10', 'NGC 205 (Messier 110)', 'Leo I', 'Triangulum IV', 'Centaurus A', 'gas', 'hydrogen', 'sample'];
/** What happens in a scene: [second, method, ...what it is given]. */
function eventsOf(scene) {
  const taps = (of, rate, seconds, begin = 0.5) => Array.from({ length: Math.floor(rate * seconds) }, (_, i) => [begin + i / rate, 'tap', { of, x: 0.5 }]);
  const move = (name, still, from, to) => Array.from({ length: Math.ceil((to - from) * 20) }, (_, i) => [0.05 + i / 20, 'goOn', name, still, from + i / 20, from + (i + 1) / 20]);
  if (scene === 'things') return { seconds: 42, events: THINGS.map(([of, x], i) => [0.5 + 4 * i, 'tap', { of, x }]) };
  if (scene === 'answer') return { seconds: 14, events: [[0.5, 'tap', { of: 'milky-way', x: 0.5 }], [6, 'answers', [{ of: 'milky-way', x: 0.5, after: 1.5 }]]] };
  if (scene === 'mixed') return { seconds: 24, events: [...Array.from({ length: 160 }, (_, i) => [0.5 + i / 8, 'tap', { of: MIXED[i % MIXED.length], x: (i * 0.37) % 1 }]), ...Array.from({ length: 20 }, (_, i) => [0.6 + i, 'answers', ANSWERS.map((of, k) => ({ of, x: (k * 0.37) % 1, after: 1.4 + (3.4 * ((k * 5) % 13)) / 13 }))])] };
  if (scene === 'each') return { seconds: EACH.length * 6, events: EACH.map((of, i) => [6 * i, 'tap', { of, x: 0.5 }]) };
  if (scene === 'coupling') return { seconds: 22, events: Array.from({ length: 15 }, (_, i) => [[0.5 + i, 'tap', { of: 'andromeda', x: 0.4 }], [0.6 + i, 'answers', ANSWERS.slice(1).map((of, k) => ({ of, x: (k * 0.37) % 1, after: 1.4 + (3.4 * ((k * 5) % 12)) / 12 }))]]).flat() };
  if (scene === 'arrival') return { seconds: 52, events: move('arrival', false, 0, 46) };
  if (scene === 'arrival-again') return { seconds: 42, events: move('arrival', false, 10, 46) };
  if (scene === 'arrival-in-5') return { seconds: 14, events: Array.from({ length: 300 }, (_, i) => [0.05 + i / 60, 'goOn', 'arrival', false, (i * 46) / 300, ((i + 1) * 46) / 300]) };
  if (scene === 'crossing') return { seconds: 34, events: move('crossing', false, 0, 33) };
  if (scene === 'arrival-still') return { seconds: 28, events: move('arrival', true, 0, 21.5) };
  if (scene === 'crossing-still') return { seconds: 14, events: move('crossing', true, 0, 12.7) };
  if (scene === 'hush') return { seconds: 10, events: [...taps('sun', 5, 3), [1, 'answers', ANSWERS.map((of, k) => ({ of, x: 0.5, after: 1 + k * 0.3 }))], [1.2, 'goOn', 'arrival', false, 10, 10.5], [3.6, 'hush', 1]] };
  const [, of, rate] = /^(.+)@([\d.]+)$/.exec(scene) ?? [];
  if (of) return { seconds: 26, events: taps(of, +rate, 20) };
  throw new Error('no such scene: ' + scene);
}
async function play(scene) {
  const { seconds, events } = eventsOf(scene);
  const { b64, took, most, made } = await page.evaluate(async ({ seconds, events, RATE }) => {
    const { createGlass } = await import('/glass.js'), ctx = new OfflineAudioContext(2, seconds * RATE, RATE);
    let most = 0;
    const osc = ctx.createOscillator.bind(ctx), made = [];
    ctx.createOscillator = () => { const o = osc(); const start = o.start.bind(o), stop = o.stop.bind(o); o.start = (t) => { o.a = t; start(t); }; o.stop = (t) => { o.b = t ?? 0; stop(t); }; made.push(o); return o; };
    const glass = createGlass(ctx, ctx.destination, ctx.destination), at = new Map();
    for (const [t, ...what] of events) { const q = Math.round((t * RATE) / 128) * 128; at.set(q, [...(at.get(q) ?? []), what]); }
    for (const [q, all] of at) ctx.suspend(q / RATE).then(() => { for (const [does, ...what] of all) glass[does](...what); ctx.resume(); });
    const t0 = performance.now(), buffer = await ctx.startRendering(), took = performance.now() - t0;
    for (let t = 0; t < seconds; t += 0.05) most = Math.max(most, made.filter((o) => o.a <= t && o.b > t).length);
    const l = buffer.getChannelData(0), r = buffer.getChannelData(1), out = new Float32Array(l.length * 2);
    for (let i = 0; i < l.length; i++) { out[2 * i] = l[i]; out[2 * i + 1] = r[i]; }
    const bytes = new Uint8Array(out.buffer); let s = '';
    for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
    return { b64: btoa(s), took, most, made: made.length };
  }, { seconds, events, RATE });
  const bytes = Buffer.from(b64, 'base64'), head = Buffer.alloc(44), file = path.join(dir, scene.replace(/[@ ]/g, '-') + '.wav');
  head.write('RIFF', 0); head.writeUInt32LE(36 + bytes.length, 4); head.write('WAVEfmt ', 8); head.writeUInt32LE(16, 16); head.writeUInt16LE(3, 20); head.writeUInt16LE(2, 22); head.writeUInt32LE(RATE, 24); head.writeUInt32LE(RATE * 8, 28); head.writeUInt16LE(8, 32); head.writeUInt16LE(32, 34); head.write('data', 36); head.writeUInt32LE(bytes.length, 40);
  fs.writeFileSync(file, Buffer.concat([head, bytes]));
  return { file, samples: new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length)), seconds, took, most, made };
}
const ff = (...args) => spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-y', ...args], { encoding: 'utf8', maxBuffer: 1e9 }).stderr;
/** Loudness over all, at its loudest within 0.4 s, and true peak, after a filter. */
function loudness(inputs, filter = 'anull') {
  const said = ff(...inputs, '-filter_complex', `${filter},ebur128=peak=true:framelog=verbose`, '-f', 'null', '-', '-v', 'verbose'), end = said.slice(said.lastIndexOf('Summary:'));
  const momentary = [...said.matchAll(/M:\s*(-?[\d.]+)/g)].map((m) => +m[1]), get = (re) => +(re.exec(end) ?? [])[1];
  return { LUFS: get(/I:\s+(-?[\d.]+)/), loudest: Math.max(...momentary), truePeak: get(/Peak:\s+(-?[\d.]+)/) };
}
const dB = (x) => (x > 0 ? 20 * Math.log10(x) : -Infinity), round = (x) => Math.round(x * 10) / 10;
/** The highest sample, the largest step from one to the next (a click is a large one), and the level of every second. */
function look({ samples, seconds }) {
  let peak = 0, step = 0, bad = 0; const each = [];
  for (let i = 0; i < samples.length; i++) { const v = Math.abs(samples[i]); if (!Number.isFinite(v)) bad++; if (v > peak) peak = v; if (i > 1) step = Math.max(step, Math.abs(samples[i] - samples[i - 2])); }
  for (let s = 0; s < seconds; s++) { let q = 0; for (let i = s * RATE * 2; i < (s + 1) * RATE * 2; i++) q += samples[i] ** 2; each.push(Math.max(-99, Math.round(10 * Math.log10(q / (RATE * 2) + 1e-12)))); }
  return { peak: round(dB(peak)), step: round(dB(step)), bad, each };
}
function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const h = len >> 1; for (let k = 0; k < h; k++) { const a = (-2 * Math.PI * k) / len, c = Math.cos(a), s = Math.sin(a); for (let i = k; i < n; i += len) { const x = re[i + h] * c - im[i + h] * s, y = re[i + h] * s + im[i + h] * c; re[i + h] = re[i] - x; im[i + h] = im[i] - y; re[i] += x; im[i] += y; } } }
}
/** Left and right together. */
function draw({ samples, seconds, file }) {
  const W = 1400, H = 700, N = 8192, LOW = 40, HIGH = 16000, pixels = Buffer.alloc(W * H * 3), marks = new Set([65.41, 130.81, 261.63, 523.25, 1046.5, 2093, 4186, 8372].map((hz) => Math.round(H * (1 - Math.log(hz / LOW) / Math.log(HIGH / LOW)))));
  for (let x = 0; x < W; x++) {
    const from = Math.round((x / W) * seconds * RATE - N / 2), re = new Float64Array(N), im = new Float64Array(N), second = Math.floor((x * seconds) / W) !== Math.floor(((x - 1) * seconds) / W);
    for (let i = 0; i < N; i++) { const k = from + i; if (k >= 0 && 2 * k + 1 < samples.length) { const w = 0.35875 - 0.48829 * Math.cos((2 * Math.PI * i) / N) + 0.14128 * Math.cos((4 * Math.PI * i) / N) - 0.01168 * Math.cos((6 * Math.PI * i) / N); re[i] = samples[2 * k] * w; im[i] = samples[2 * k + 1] * w; } }
    fft(re, im);
    for (let y = 0; y < H; y++) {
      const a = LOW * (HIGH / LOW) ** (1 - (y + 1) / H), b = LOW * (HIGH / LOW) ** (1 - y / H); let top = 0;
      for (let k = Math.floor((a * N) / RATE); k <= Math.ceil((b * N) / RATE); k++) top = Math.max(top, re[k] ** 2 + im[k] ** 2, re[N - k] ** 2 + im[N - k] ** 2);
      const v = Math.min(1, Math.max(0, (10 * Math.log10(top + 1e-30) - 20 * Math.log10(N * 0.35875 / 2) + 100) / 85)), at = (y * W + x) * 3, line = marks.has(y) || (second && y > H - 12) ? 60 : 0;
      pixels[at] = Math.max(line, 255 * Math.min(1, v * 1.8)); pixels[at + 1] = Math.max(line, 255 * Math.max(0, v * 1.8 - 0.8)); pixels[at + 2] = Math.max(line, 255 * (v < 0.4 ? v * 1.5 : Math.max(0, 1.2 - v * 1.5)));
    }
  }
  spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${W}x${H}`, '-i', '-', file.replace('.wav', '.png')], { input: pixels, maxBuffer: 1e9 });
}
async function alive() {
  const cdp = await page.context().newCDPSession(page), nodes = new Map(); let top = 0;
  cdp.on('WebAudio.audioNodeCreated', ({ node }) => { nodes.set(node.nodeId, node.nodeType); top = Math.max(top, nodes.size); }); cdp.on('WebAudio.audioNodeWillBeDestroyed', ({ nodeId }) => nodes.delete(nodeId));
  await cdp.send('WebAudio.enable');
  const cost = await page.evaluate(async () => {
    const { createGlass } = await import('/glass.js'), ctx = new AudioContext(), t0 = performance.now(), glass = createGlass(ctx, ctx.destination, ctx.destination), msToMake = Math.round(performance.now() - t0), wait = (ms) => new Promise((r) => setTimeout(r, ms));
    globalThis.kept = [ctx, glass]; await wait(200); const begins = ctx.currentTime; let ms = 0;
    for (let i = 0; i < 60 * 8; i++) { const t = performance.now(); glass.tap({ of: ['sun', 'andromeda', 'gas', 'body3'][Math.floor(i / 40) % 4], x: 0.5 }); if (i % 8 === 0) glass.answers(['triangulum', 'milky-way', 'large-cloud', 'NGC 185', 'Messier 32'].map((of, k) => ({ of, x: 0.5, after: 1.4 + k * 0.6 }))); ms += performance.now() - t; await wait(125); }
    const ran = ctx.currentTime - begins; await wait(9000); return { ran, msToMake, msEachTap: ms / 480 };
  });
  const before = nodes.size; await cdp.send('HeapProfiler.collectGarbage'); await new Promise((r) => setTimeout(r, 500)); await cdp.send('HeapProfiler.collectGarbage'); await new Promise((r) => setTimeout(r, 500));
  const left = {}; for (const type of nodes.values()) left[type] = (left[type] ?? 0) + 1;
  console.log('alive', JSON.stringify({ ...cost, top, nineSecondsAfter: before, afterCollecting: nodes.size, left }));
}
const PIECES = ['weightless-space', 'weightless-minor'], AT_START = 0.36, PHONE = 'highpass=f=200:p=2,highpass=f=200:p=2';
async function music() {
  for (const scene of ['things', 'sun@10', 'coupling']) for (const piece of PIECES) for (const volume of [AT_START, 1]) {
    const file = path.join(dir, scene.replace(/[@ ]/g, '-') + '.wav'); if (!fs.existsSync(file)) await play(scene);
    const mp3 = path.join(GAME, 'src/sound/music', piece + '.mp3'), of = (m, t, more = '') => loudness(['-ss', '100', '-t', '26', '-i', mp3, '-i', file], `[0]volume=${m}[m];[1]volume=${t}[t];[m][t]amix=inputs=2:normalize=0:duration=shortest${more}`);
    console.log('music', JSON.stringify({ scene, piece, volume, sum: of(volume, volume), musicAlone: of(volume, 0), onPhone: { sum: of(volume, volume, ',' + PHONE), musicAlone: of(volume, 0, ',' + PHONE) } }));
  }
}
const ALL = ['things', 'sun@2', 'sun@5', 'sun@10', 'andromeda@2', 'andromeda@5', 'andromeda@10', 'coupling', 'hush', 'arrival', 'arrival-again', 'crossing', 'arrival-still', 'crossing-still'];
for (const scene of asked.length ? asked : ALL) {
  if (scene === 'alive') { await alive(); continue; }
  if (scene === 'music') { await music(); continue; }
  if (scene === 'each') {
    const { samples, file } = await play(scene), phone = file.replace('.wav', '-phone.wav'); ff('-i', file, '-af', PHONE, '-c:a', 'pcm_f32le', '-fflags', '+bitexact', phone);
    const raw = fs.readFileSync(phone), at = raw.indexOf('data') + 8, thin = new Float32Array(raw.buffer.slice(raw.byteOffset + at, raw.byteOffset + at + 4 * samples.length)), top = (x, i) => { let p = 0; for (let k = i * 12 * RATE; k < (i + 1) * 12 * RATE; k++) p = Math.max(p, Math.abs(x[k])); return round(dB(p * AT_START)); };
    console.log('each: highest sample at the start volume | on a phone\n' + EACH.map((of, i) => `  ${of}: ${top(samples, i)} | ${top(thin, i)}`).join('\n')); continue;
  }
  const made = await play(scene), { each, ...seen } = look(made), all = loudness(['-i', made.file]), mono = loudness(['-i', made.file], 'pan=stereo|c0=0.5*c0+0.5*c1|c1=0.5*c0+0.5*c1'), phone = loudness(['-i', made.file], PHONE), high = loudness(['-i', made.file], 'highpass=f=5000:p=2,highpass=f=5000:p=2');
  draw(made);
  console.log(scene, JSON.stringify({ ...all, ...seen, mono: mono.LUFS, phone: phone.LUFS, peakAbove5kHz: high.truePeak, oscillatorsAtOnce: made.most, oscillatorsMade: made.made, timesFasterThanReal: Math.round((made.seconds * 1000) / made.took) }));
  console.log('  each second', each.join(' '));
}
if (errors.length) console.log('ERRORS', errors.slice(0, 5));
await browser.close();
process.exit(0);
