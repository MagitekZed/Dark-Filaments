// lib/audio.mjs: files in and out, a fast Fourier transform, and pictures without a browser.
// Nothing in here ever plays a sound: ffmpeg only writes to files and pipes.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import zlib from 'node:zlib';

export const FF = process.env.FFMPEG ?? 'ffmpeg';

/** Decodes any file to two Float32Arrays at `rate`. */
export function decode(file, rate = 24000) {
  const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-i', file, '-f', 'f32le', '-ac', '2', '-ar', String(rate), '-'], { maxBuffer: 2 ** 31 - 1 });
  if (r.status !== 0) throw new Error(String(r.stderr));
  const all = new Float32Array(r.stdout.buffer.slice(r.stdout.byteOffset, r.stdout.byteOffset + r.stdout.byteLength));
  const n = all.length >> 1, left = new Float32Array(n), right = new Float32Array(n);
  for (let i = 0; i < n; i++) { left[i] = all[2 * i]; right[i] = all[2 * i + 1]; }
  return { left, right, rate };
}

/** Writes a wav, 32 bit float, so that nothing is clipped on the way. */
export function writeWav(file, { left, right, rate }) {
  const n = left.length, data = Buffer.alloc(n * 8), f = new Float32Array(data.buffer, data.byteOffset, n * 2);
  for (let i = 0; i < n; i++) { f[2 * i] = left[i]; f[2 * i + 1] = right[i]; }
  const h = Buffer.alloc(44);
  h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(rate, 24); h.writeUInt32LE(rate * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([h, data]));
}

/** ITU-R BS.1770 through ffmpeg: momentary and short-term loudness ten times a second, and the summary. */
export function loudness(file) {
  const r = spawnSync(FF, ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8', maxBuffer: 2 ** 30 });
  const text = r.stderr, at = [], m = [], s = [];
  for (const x of text.matchAll(/t:\s*([\d.]+)\s+TARGET:.*?M:\s*(-?[\d.]+|-inf|nan)\s+S:\s*(-?[\d.]+|-inf|nan)/g)) {
    at.push(+x[1]); m.push(Number.isFinite(+x[2]) ? +x[2] : -120); s.push(Number.isFinite(+x[3]) ? +x[3] : -120);
  }
  const sum = text.slice(text.lastIndexOf('Summary:')), get = (re) => +(re.exec(sum)?.[1] ?? NaN);
  return { at, m, s, I: get(/I:\s+(-?[\d.]+)/), LRA: get(/LRA:\s+(-?[\d.]+)/), low: get(/LRA low:\s+(-?[\d.]+)/), high: get(/LRA high:\s+(-?[\d.]+)/), peak: get(/Peak:\s+(-?[\d.]+)/) };
}

/** In place, length a power of two. */
export function makeFFT(n) {
  const cos = new Float64Array(n / 2), sin = new Float64Array(n / 2), rev = new Uint32Array(n), bits = Math.log2(n);
  for (let i = 0; i < n / 2; i++) { cos[i] = Math.cos((2 * Math.PI * i) / n); sin[i] = Math.sin((2 * Math.PI * i) / n); }
  for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) r |= ((i >> b) & 1) << (bits - 1 - b); rev[i] = r; }
  return (re, im) => {
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size *= 2) {
      const half = size >> 1, step = n / size;
      for (let i = 0; i < n; i += size) for (let j = 0, k = 0; j < half; j++, k += step) {
        const a = i + j, b = a + half, tr = re[b] * cos[k] + im[b] * sin[k], ti = im[b] * cos[k] - re[b] * sin[k];
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  };
}

/** Power spectra of a signal: `size` samples every `hop`, Hann. A full sine gives 0 dB in its bin. */
export function* spectra(x, size, hop) {
  const fft = makeFFT(size), win = new Float64Array(size); let sum = 0;
  for (let i = 0; i < size; i++) { win[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size); sum += win[i]; }
  const k = 2 / sum, re = new Float64Array(size), im = new Float64Array(size), pow = new Float64Array(size / 2);
  for (let at = 0; at + size <= x.length; at += hop) {
    for (let i = 0; i < size; i++) { re[i] = x[at + i] * win[i]; im[i] = 0; }
    fft(re, im);
    for (let i = 0; i < size / 2; i++) pow[i] = (re[i] * re[i] + im[i] * im[i]) * k * k;
    yield { at: at + size / 2, pow };
  }
}

export const dB = (p) => 10 * Math.log10(p + 1e-14);
export const NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
export const nameOf = (midi) => NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
export const hzOf = (midi) => 440 * 2 ** ((midi - 69) / 12);
