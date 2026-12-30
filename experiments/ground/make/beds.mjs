// beds.mjs: the noise of each loop, by thirds of an octave, dB against the loop; the partials are left out (the median of the bins).
import fs from 'node:fs';
import { decode, spectra, dB } from '../lib/audio.mjs';
const { tones } = JSON.parse(fs.readFileSync(new URL('../tones/tones.json', import.meta.url)));
const F = []; for (let f = 50; f < 6000; f *= 2 ** (1 / 2)) F.push(f);
console.log(' '.repeat(10), F.map((f) => f.toFixed(0).padStart(5)).join(''));
for (const t of tones) { const { left, rate } = decode(new URL('../tones/' + t.file, import.meta.url).pathname.slice(1), 24000), mean = new Float64Array(8192); let n = 0; for (const { pow } of spectra(left, 16384, 16384)) { n++; for (let i = 0; i < 8192; i++) mean[i] += pow[i]; }
  const all = mean.reduce((s, v) => s + v, 0); console.log(t.name.padEnd(10), F.map((f) => { const a = Math.round((f * 16384) / rate), b = Math.round((f * Math.SQRT2 * 16384) / rate), s = [...mean.slice(a, b)].sort((p, q) => p - q); return dB((s[s.length >> 1] * s.length) / all).toFixed(0).padStart(5); }).join('')); }
