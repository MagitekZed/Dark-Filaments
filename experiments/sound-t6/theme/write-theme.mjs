// Writes the theme's melody as a MIDI file, without chords, for Suno to play from.
//   node write-theme.mjs        two parts, 3:15: theme-half-speed.mid
//   node write-theme.mjs one    one part, 2:10, the calls and the long line once: theme-half-speed-one-part.mid
// The notes are those of "The Oldest Light (theme 2)", 3:29, as Suno's listener wrote them out
// (0:00 to 1:06). There an eighth note lasts about half a second. Here each eighth is a quarter
// note at 60 beats a minute: half speed.
import fs from 'node:fs'
import { pathToFileURL } from 'node:url'

const PER_BEAT = 480
const N = { C: 0, D: 2, Eb: 3, F: 5, G: 7, Ab: 8, Bb: 10 }
const midi = (name) => {
  const [, letter, octave] = /^([A-G]b?)(\d)$/.exec(name)
  return 12 * (Number(octave) + 1) + N[letter]
}

// [note, beat, length in beats]. Beat 4 is the first strong beat, after three notes that lead to it.
export const CALLS = [
  ['Bb4', 1, 1], ['Eb5', 2, 1], ['Bb5', 3, 1], ['Bb5', 4, 8],
  ['D5', 16, 1], ['Eb5', 17, 1], ['F5', 18, 1], ['Bb5', 19, 1], ['G5', 20, 10],
  ['Bb4', 33, 1], ['Eb5', 34, 1], ['Bb5', 35, 1], ['Bb5', 36, 8],
  ['D5', 48, 1], ['Eb5', 49, 1], ['F5', 50, 1], ['G5', 51, 1], ['G5', 52, 11],
]
export const LONG_LINE = [
  ['Eb4', 64, 1], ['C4', 65, 1], ['Eb4', 66, 1], ['D4', 67, 1], ['C5', 68, 7],
  ['D5', 76, 8], ['G4', 84, 2], ['Bb4', 86, 1], ['F4', 87, 3], ['Bb4', 90, 1], ['Eb4', 91, 1], ['C5', 92, 8],
  ['D5', 100, 1], ['Eb5', 101, 7], ['F5', 108, 1], ['Eb5', 109, 4], ['D5', 113, 5], ['Eb5', 118, 12],
]
const move = (notes, beats, octaves = 0) => notes.map(([n, at, len]) => [midi(n) + 12 * octaves, at + beats, len])

// The cellos have the calls an octave lower. The violins have the long line and, at the end, the calls again.
const cellos = move(CALLS, 0, -1)
const violins = [...move(LONG_LINE, 0), ...move(CALLS, 132)]

const vlq = (n) => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b }
const text = (type, s) => [0, 0xff, type, ...vlq(s.length), ...Buffer.from(s)]
const chunk = (id, bytes) => Buffer.concat([Buffer.from(id), Buffer.from([bytes.length >>> 24, bytes.length >>> 16, bytes.length >>> 8, bytes.length].map((x) => x & 255)), Buffer.from(bytes)])

function track(name, channel, program, notes, before = []) {
  const events = []
  for (const [pitch, at, len] of notes) {
    const loud = len >= 4 ? 72 : 62
    events.push({ t: Math.round(at * PER_BEAT), on: 1, b: [0x90 | channel, pitch, loud] })
    events.push({ t: Math.round((at + len) * PER_BEAT) - 10, on: 0, b: [0x80 | channel, pitch, 0] })
  }
  events.sort((a, b) => a.t - b.t || a.on - b.on)
  const out = [...before, ...text(3, name), 0, 0xc0 | channel, program]
  let last = 0
  for (const e of events) { out.push(...vlq(e.t - last), ...e.b); last = e.t }
  return chunk('MTrk', [...out, 0, 0xff, 0x2f, 0])
}
const head = (format, tracks) => chunk('MThd', [0, format, 0, tracks, PER_BEAT >> 8, PER_BEAT & 255])
const MEASURE = [
  0, 0xff, 0x51, 3, 0x0f, 0x42, 0x40, // 60 beats a minute
  0, 0xff, 0x58, 4, 4, 2, 24, 8, // 4/4
  0, 0xff, 0x59, 2, 0xfd, 0, // E flat major
]

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const one = process.argv[2] === 'one'
  const out = one ? 'theme-half-speed-one-part.mid' : 'theme-half-speed.mid'
  fs.writeFileSync(out, one
    ? Buffer.concat([head(0, 1), track('Strings', 0, 48, [...cellos, ...move(LONG_LINE, 0)], MEASURE)])
    : Buffer.concat([head(1, 3), chunk('MTrk', [...MEASURE, 0, 0xff, 0x2f, 0]), track('Cello', 0, 42, cellos), track('Violin', 1, 40, violins)]))
  console.log(out, fs.statSync(out).size, 'bytes')
}
