// kit.mjs: what the scripts in here share: the page behind a small server, a browser without a window and without a loudspeaker, the engine rendered into numbers, and
// a recorder that sits in the sound's own thread, so that it loses nothing while the page is busy.
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { GROUND, serve as serveFolder } from '../lib/browser.mjs';
import { makeFFT } from '../lib/audio.mjs';

export const PAGE = path.resolve(process.env.PAGE ?? `${GROUND}/page`);
/** PAGE=<another folder> measures another version of the page. */
export const serve = () => serveFolder(PAGE);
export const open = (more = {}) => createRequire(fileURLToPath(new URL('../../../game/package.json', import.meta.url)))('@playwright/test').chromium.launch({ headless: true, args: ['--mute-audio'], ...more });

/** Renders { kind, opts, seconds, rate, deeds: [[second, method of the engine, ...args]] } one after the other: [{ left, right, rate, sound, planning }], the last two in percent of a core. */
export async function render(jobs, say) {
  const site = await serve(), browser = await open(), out = [];
  try {
    const page = await browser.newPage(); page.on('pageerror', (e) => console.log('FAULT', e.message)); await page.route('**/blank.html', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>x</title>' })); await page.goto(site.url + 'blank.html');
    for (const job of jobs) {
      const did = await page.evaluate(async ({ kind = 'b', opts, seconds, rate = 48000, deeds = [] }) => {
        const { createEngine } = await import('/sound/engine.js'), ctx = new OfflineAudioContext(2, rate * seconds, rate), engine = createEngine(ctx, ctx.destination, { volume: 1, ...opts }); let planning = 0;
        await engine.ground(kind); const left = [...deeds], stops = new Set(deeds.map((d) => Math.round((d[0] * rate) / 128))); for (let t = 0.4; t < seconds; t += 0.4) stops.add(Math.round((t * rate) / 128));
        for (const k of [...stops].sort((a, b) => a - b)) if (k > 0 && k * 128 < rate * seconds) ctx.suspend((k * 128) / rate).then(async () => { const a = performance.now(); while (left.length && left[0][0] <= ctx.currentTime + 0.003) { const [, what, ...args] = left.shift(); await engine[what](...args); } engine.tick(); planning += performance.now() - a; ctx.resume(); });
        const a = performance.now(), b = await ctx.startRendering(), all = performance.now() - a; await fetch('/x', { method: 'POST', body: new Blob([b.getChannelData(0), b.getChannelData(1)]) });
        return { sound: (all - planning) / seconds / 10, planning: planning / seconds / 10 };
      }, job);
      const raw = site.received.shift(), f = new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), n = f.length / 2, one = { left: f.subarray(0, n), right: f.subarray(n), rate: job.rate ?? 48000, ...did }; say?.(job, one); out.push(one);
    }
  } finally { await browser.close(); site.close(); }
  return out;
}

/** Loudness by the ear's curve (ITU-R BS.1770): of all of it, and between two seconds. */
export function loudness({ left, right, rate }) {
  const k = (f, Q) => { const K = Math.tan((Math.PI * f) / rate); return [K, 1 + K / Q + K * K, Q]; }, [K, a, Q] = k(1681.974450955533, 0.7071752369554196), V = 10 ** (3.999843853973347 / 20), W = V ** 0.4996667741545416, [J, b, P] = k(38.13547087602444, 0.5003270373238773);
  const filters = [[(V + (W * K) / Q + K * K) / a, (2 * (K * K - V)) / a, (V - (W * K) / Q + K * K) / a, (2 * (K * K - 1)) / a, (1 - K / Q + K * K) / a], [1, -2, 1, (2 * (J * J - 1)) / b, (1 - J / P + J * J) / b]], H = Math.round(rate / 10), power = new Float64Array(Math.floor(left.length / H));
  for (const x of [left, right]) { const s = [0, 0, 0, 0]; for (let i = 0; i < power.length * H; i++) { let v = x[i]; filters.forEach(([b0, b1, b2, a1, a2], j) => { const y = b0 * v + s[2 * j]; s[2 * j] = b1 * v - a1 * y + s[2 * j + 1]; s[2 * j + 1] = b2 * v - a2 * y; v = y; }); power[Math.floor(i / H)] += (v * v) / H; } }
  const lu = (p) => -0.691 + 10 * Math.log10(p + 1e-14), mean = (p) => p.reduce((s, v) => s + v, 0) / Math.max(1, p.length), blocks = [...power.slice(3)].map((_, i) => mean([...power.slice(i, i + 4)])).filter((p) => lu(p) > -70), gate = lu(mean(blocks)) - 10;
  return { all: lu(mean(blocks.filter((p) => lu(p) > gate))), between: (from, to) => lu(mean([...power.slice(Math.round(from * 10), Math.round(to * 10))])) };
}
/** Strength by octaves from 40 Hz, dB against all. */
export function octaves({ left, right, rate }) {
  const n = 16384, fft = makeFFT(n), P = new Float64Array(n / 2); for (const x of [left, right]) for (let a = 0; a + n <= x.length; a += n) { const re = new Float64Array(n), im = new Float64Array(n); for (let i = 0; i < n; i++) re[i] = x[a + i] * (0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n)); fft(re, im); for (let i = 0; i < n / 2; i++) P[i] += re[i] ** 2 + im[i] ** 2; }
  const all = P.reduce((s, v) => s + v, 0), out = []; for (let f = 40; f < 5000; f *= 2) { let s = 0; for (let i = Math.ceil((f * n) / rate); i < (2 * f * n) / rate; i++) s += P[i]; out.push(10 * Math.log10(s / all + 1e-12)); } return out;
}
/** Steps in a wave, which one hears as clicks: where the third difference stands far out of its surroundings. The higher the rate, the smaller it is for the same step. */
export function stepsOf(x, rate, { ratio = 9, floor = rate > 50000 ? 5e-5 : 2e-4 } = {}) {
  const d = new Float32Array(x.length), sum = new Float64Array(x.length + 1), wide = Math.round(rate / 100), found = []; for (let i = 3; i < x.length; i++) d[i] = Math.abs(x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]); for (let i = 0; i < x.length; i++) sum[i + 1] = sum[i] + d[i];
  for (let i = 6; i < x.length - 7; i++) { if (d[i] < floor) continue; const a = Math.max(0, i - wide), b = Math.min(x.length, i + wide), around = (sum[b] - sum[a] - sum[i + 7] + sum[i - 6]) / (b - a - 13); if (d[i] > ratio * (around + 1e-6)) { found.push({ at: i / rate, dB: 20 * Math.log10(d[i]) }); i += Math.round(rate / 50); } }
  return found;
}

/** Runs in the page before anything else. Keeps the context and records all that goes to the loudspeaker. `rate`: at this rate; 0: as the page wants it. */
export function recorder(rate) {
  const Real = window.AudioContext, connect = AudioNode.prototype.connect; window.recorded = [];
  const code = `registerProcessor('record', class extends AudioWorkletProcessor { constructor() { super(); this.b = new Float32Array(4096); this.n = 0; } process([[l]]) { if (l) this.b.set(l, this.n); else this.b.fill(0, this.n, this.n + 128); this.n += 128; if (this.n === 4096) { this.port.postMessage(this.b.slice()); this.n = 0; } return true; } })`;
  window.AudioContext = class extends Real { constructor(o) { super(rate ? { sampleRate: rate } : o); window.theCtx = this; const all = (this.all = this.createGain()); connect.call(all, this.destination);
    this.audioWorklet.addModule(URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))).then(() => { const n = new AudioWorkletNode(this, 'record', { numberOfOutputs: 0 }); n.port.onmessage = (e) => window.recorded.push(e.data); connect.call(all, n); }).catch(() => undefined); } };
  AudioNode.prototype.connect = function (to, ...more) { return connect.call(this, to instanceof AudioDestinationNode && this.context.all && !(this instanceof ConstantSourceNode) ? this.context.all : to, ...more); };
}
/** Opens the page, begins, and chooses: { ground, echo: 'new' or 'old', place: 0 to 6 }. */
export async function begin(page, url, { ground = 'b', echo = 'new', place = 2 } = {}) {
  page.on('pageerror', (e) => console.log('FAULT', e.message)); await page.goto(url + 'index.html'); await page.waitForSelector('#begin:not([disabled])', { timeout: 30000 }); await page.click('#begin'); await page.waitForTimeout(2000);
  await page.click(`label:has([name=ground][value=${ground}])`); if (echo === 'old') await page.click('label:has([name=echo][value=old])'); await page.locator('#places button').nth(place).click(); await page.waitForTimeout(3000);
}
/** What the browser itself counts as breaks in the sound. */
export const breaks = (page) => page.evaluate(() => { const s = window.theCtx.playbackStats ?? window.theCtx.playoutStats; return { breaks: s?.underrunEvents ?? 0, silent: s?.underrunDuration ?? 0, all: s?.totalDuration ?? 0, rate: window.theCtx.sampleRate }; });
/** Taps on the free area, never twice at the same place. */
export async function tapper(page) { const b = await page.locator('#scene').boundingBox(); let n = 0; return () => { n++; return page.mouse.click(b.x + b.width * (0.1 + 0.8 * ((n * 0.618) % 1)), b.y + b.height * (0.1 + 0.6 * ((n * 0.382) % 1))); }; }
