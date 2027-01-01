// passages.mjs: cuts the passages of the great moments (sound plan §3) out of the owner's two pieces, for game/src/sound/ground/passages/.
//   node make/passages.mjs
//
// Nothing is encoded anew: the frames of the mp3 are copied as they are, so a passage is number for number what the whole piece is. A
// frame may borrow bytes from the frames before it. For the first one these are laid into a silent frame of our own, so nothing is missing
// in the file. What stands before the door is not heard.
//
// It prints the second of the piece with which each file begins once a browser has decoded it. That is BEGINS in passage.ts, beside their
// folder. One that leaves out more or less of the beginning is off by so much. At the doors of Space it is quiet, and the chord is struck a
// tenth of a second after the door or later. Minor is loud already at 1:30: there the passage swells instead.
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { FF, decode } from '../lib/audio.mjs';
import { PIECE } from './piece.mjs';

/** As in PIECES (harmony.ts): from which door to which. */
const PASSAGES = {
  T1: ['space', 0, 77.3], T2: ['space', 77.3, 158.4], T3: ['space', 158.5, 237.6], T4: ['space', 237.7, 299.52], T5: ['space', 77.3, 237.6],
  T6: ['minor', 0, 88], Andromeda: ['minor', 89.7, 299.96],
};
/** Seconds more than needed, before and after. */
const BEFORE = 0.5, AFTER = 0.5;
const TO = fileURLToPath(new URL('../../../game/src/sound/ground/passages/', import.meta.url));

// MPEG-2, Layer III, 24000 Hz, two channels, no checksum: 576 numbers in a frame, 4 bytes of header and 17 that say how to read it.
const RATE = 24000, FRAME = 576, HEAD = 4 + 17, KBITS = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
/** The first one only holds a table of contents. A decoder leaves out the first 1105 numbers, which are its own delay and the encoder's. */
const DELAY = 1105;
function framesOf(file) {
  const all = [];
  for (let at = 0; at < file.length;) {
    const [a, b, c] = file.subarray(at), kbits = KBITS[c >> 4];
    if (a !== 0xff || b !== 0xf3 || ((c >> 2) & 3) !== 1 || !kbits) throw new Error(`no frame at ${at}`);
    const size = Math.floor((72 * kbits * 1000) / RATE) + ((c >> 1) & 1);
    all.push(file.subarray(at, at + size));
    at += size;
  }
  return all.slice(1);
}
/** A silent frame that ends with the last `many` bytes of what the frames before number `first` hold. */
function lender(frames, first, many) {
  const held = Buffer.concat(frames.slice(Math.max(0, first - 40), first).map((f) => f.subarray(HEAD))), kbits = KBITS.findIndex((k) => (72 * k * 1000) / RATE >= HEAD + many);
  const frame = Buffer.alloc((72 * KBITS[kbits] * 1000) / RATE);
  frame.set([0xff, 0xf3, (kbits << 4) | (1 << 2), frames[first][3]]);
  frame.set(held.subarray(held.length - many), frame.length - many);
  return frame;
}

fs.mkdirSync(TO, { recursive: true });
const pieces = {}, whole = (name) => (pieces[name] ??= { frames: framesOf(fs.readFileSync(PIECE(name))), sound: decode(PIECE(name), RATE) });
let bytes = 0;
for (const [name, [piece, from, to]] of Object.entries(PASSAGES)) {
  const { frames, sound } = whole(piece), first = Math.max(0, Math.floor(((from - BEFORE) * RATE + DELAY) / FRAME)), end = Math.min(frames.length, Math.ceil(((to + AFTER) * RATE + DELAY) / FRAME));
  const borrows = frames[first][4], file = `${TO}${name}.mp3`;
  // ffmpeg writes a table of contents before them: how many there are, so that nobody has to guess how long it is.
  const r = spawnSync(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'mp3', '-i', '-', '-c', 'copy', '-id3v2_version', '0', '-map_metadata', '-1', '-fflags', '+bitexact', file],
    { input: Buffer.concat([...(borrows ? [lender(frames, first, borrows)] : []), ...frames.slice(first, end)]) });
  if (r.status) throw new Error(String(r.stderr));

  // Laid beside the whole piece: where it begins, and that it is the same.
  const cut = decode(file, RATE), about = Math.round(from * RATE), rough = first * FRAME - DELAY;
  let best = { off: Infinity, at: 0 };
  for (let at = rough - 2 * FRAME; at <= rough + 3 * FRAME; at++) {
    let off = 0;
    for (let n = about; n < about + 12000 && off < best.off; n += 5) off += Math.abs(sound.left[n + 4000] - (cut.left[n + 4000 - at] ?? 9));
    if (off < best.off) best = { off, at };
  }
  let worst = 0;
  for (let n = about; n < Math.min(to * RATE, sound.left.length); n++) for (const side of ['left', 'right']) worst = Math.max(worst, Math.abs(sound[side][n] - cut[side][n - best.at]));
  const { size } = fs.statSync(file), seconds = cut.left.length / RATE;
  bytes += size;
  console.log(`${name.padEnd(10)}begins at ${(best.at / RATE).toFixed(4)}, ${seconds.toFixed(2)} s, ${(size / 1024).toFixed(0)} kB, decoded ${((seconds * RATE * 8) / 2 ** 20).toFixed(1)} MB; worst difference ${worst ? `${(20 * Math.log10(worst)).toFixed(0)} dB` : 'none'}`);
}
console.log(`in all ${(bytes / 2 ** 20).toFixed(1)} MB`);
