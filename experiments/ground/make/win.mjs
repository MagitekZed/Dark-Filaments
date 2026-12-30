// win.mjs: wins all notes of table.mjs and writes them as mp3 into tones/, with tones.json.
//   node make/win.mjs [name,name]     only these; the others stay as they are
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { FF, decode, writeWav } from '../lib/audio.mjs';
import { PIECE } from './piece.mjs';
import { NOTES, BREATHS } from './table.mjs';
import { RATE, winNote, winBreath, loudnessOf } from './stretch.mjs';
import { envelope, wavers } from './inner.mjs';
import { hzOf } from '../lib/audio.mjs';

fs.mkdirSync(new URL('../tones/', import.meta.url), { recursive: true });
const dir = decodeURIComponent(new URL('../tones/', import.meta.url).pathname.slice(1)), only = process.argv[2]?.split(','), PRE = 0.25;
const pieces = {}, mono = (name) => (pieces[name] ??= (() => { const { left, right } = decode(PIECE(name), RATE); return left.map((v, i) => (v + right[i]) / 2); })());
const listFile = dir + 'tones.json', old = fs.existsSync(listFile) ? JSON.parse(fs.readFileSync(listFile, 'utf8')).tones : [], list = [];
for (const [i, spec] of [...NOTES, ...BREATHS].entries()) {
  const before = old.find((t) => t.name === spec.name); if (only && !only.includes(spec.name) && before) { list.push(before); continue; }
  const breath = BREATHS.includes(spec), { ring, partials, stretch } = (breath ? winBreath : winNote)(mono(spec.piece), { seed: i + 3, bed: spec.piece === 'space' ? -21 : -17, ...spec }), T = ring.length, pre = Math.round(PRE * RATE);
  // The ring runs a little over both ends, so that the loop needs no exact beginning, however an mp3 decoder counts.
  const long = Float32Array.from({ length: T + 2 * pre }, (_, k) => ring[(k - pre + 2 * T) % T]), wav = dir + 'x.wav', mp3 = `${dir}${spec.name}.mp3`;
  writeWav(wav, { left: long, right: long, rate: RATE });
  // 32 kbit/s would be smaller still, but there the haze between the partials begins to warble (codec.mjs).
  const kb = 40, r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-i', wav, '-ac', '1', '-c:a', 'libmp3lame', '-b:a', `${kb}k`, mp3]); if (r.status) throw new Error(String(r.stderr)); fs.unlinkSync(wav);
  const size = fs.statSync(mp3).size, back = decode(mp3, RATE).left, loop = back.slice(pre, pre + T);
  let peak = 0; for (const v of ring) peak = Math.max(peak, Math.abs(v));
  const f = hzOf(spec.midi), look = (h) => { const { amp, fps } = envelope(Float64Array.from(ring), RATE, f * h, Math.min(9, f * h * 0.028)), a = amp.slice(Math.round(fps), -Math.round(fps)), mean = a.reduce((s, v) => s + v, 0) / a.length; return [Math.sqrt(a.reduce((s, v) => s + (v - mean) ** 2, 0) / a.length) / mean, Math.min(...a) / mean]; };
  const [w1, low1] = breath ? [0, 0] : look(1);
  list.push({ name: spec.name, file: `${spec.name}.mp3`, midi: spec.midi, breath, loop: spec.loop, pre: PRE, piece: spec.piece, from: spec.at, stretch: +stretch.toFixed(1), bytes: size });
  console.log(spec.name.padEnd(10), spec.piece, String(spec.at).padEnd(12), `${spec.loop} s, ${stretch.toFixed(1)} times slower, ${(size / 1024).toFixed(0)} kB, peak ${peak.toFixed(2)}, wavers ${w1.toFixed(2)} (lowest ${low1.toFixed(2)}), after mp3 ${err(ring, loop)} dB of noise, ${loudnessOf(Float64Array.from(loop)).toFixed(1)} LUFS`);
  if (!breath) console.log('           ', partials.map((p) => `${p.h}: ${p.is}${p.is < p.has ? ` (${p.has})` : ''} ${p.cents}c`).join('  '));
}
fs.writeFileSync(listFile, JSON.stringify({ rate: RATE, tones: list }, null, 1));
console.log('in all', (list.reduce((s, t) => s + t.bytes, 0) / 1e6).toFixed(2), 'MB,', list.reduce((s, t) => s + t.loop + 2 * PRE, 0), 's');
/** What the mp3 adds, against the tone: the ring and what came back, laid over one another as well as they go. */
function err(ring, back) {
  let best = 1e9; const n = 48000;
  for (let lag = -60; lag <= 60; lag++) { let a = 0, b = 0, c = 0; for (let i = 4000; i < 4000 + n; i++) { const p = ring[i], q = back[i + lag]; a += p * q; b += q * q; c += p * p; } best = Math.min(best, 1 - (a * a) / (b * c)); }
  return (10 * Math.log10(best)).toFixed(0);
}
