// Plays the one-part melody with one plain bowed tone, without chords, as a WAV file:
// a source for a Suno cover that holds the theme but no piano.
//   node play-theme.mjs out.wav
import fs from 'node:fs'
import { CALLS, LONG_LINE } from './write-theme.mjs'

const RATE = 44100
const STEP = { C: 0, D: 2, Eb: 3, F: 5, G: 7, Ab: 8, Bb: 10 }
const hertz = (name, octaves) => {
  const [, letter, octave] = /^([A-G]b?)(\d)$/.exec(name)
  return 440 * 2 ** ((12 * (Number(octave) + 1 + octaves) + STEP[letter] - 69) / 12)
}
const notes = [...CALLS.map((n) => [n, -1]), ...LONG_LINE.map((n) => [n, 0])]
const sound = new Float64Array(RATE * 134)
for (const [[name, at, len], octaves] of notes) {
  const f = hertz(name, octaves)
  const attack = len >= 4 ? 0.5 : 0.18
  const release = 1.1
  const total = len + release
  let phase = 0
  for (let i = 0, from = Math.round((at - 1) * RATE); i < total * RATE; i++) {
    const t = i / RATE
    const sway = Math.min(1, Math.max(0, (t - 0.7) / 1.2)) * 0.0028 * Math.sin(2 * Math.PI * 4.9 * t)
    phase += (f * (1 + sway)) / RATE
    const rise = t < attack ? 0.5 - 0.5 * Math.cos((Math.PI * t) / attack) : 1
    const fall = t > len ? Math.exp(-5 * (t - len) / release) * (1 - (t - len) / release) : 1
    let s = 0
    for (let h = 1; h <= 9 && h * f < 6000; h++) s += Math.sin(2 * Math.PI * h * phase) / h ** 1.7
    sound[from + i] += s * rise * fall * (len >= 4 ? 1 : 0.85)
  }
}
const peak = sound.reduce((m, x) => Math.max(m, Math.abs(x)), 0)
const wav = Buffer.alloc(44 + sound.length * 2)
wav.write('RIFF', 0); wav.writeUInt32LE(36 + sound.length * 2, 4); wav.write('WAVEfmt ', 8)
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24)
wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36)
wav.writeUInt32LE(sound.length * 2, 40)
sound.forEach((x, i) => wav.writeInt16LE(Math.round((x / peak) * 0.25 * 32767), 44 + i * 2))
fs.writeFileSync(process.argv[2] ?? 'theme-bare.wav', wav)
