// store/saveCode.ts — a whole universe as a short text, to be kept outside the browser.
//
//   DF5.1043.<the save, compressed, in base64>.<checksum>
//
// 5 is the version of the save and 1043 the number of characters between the dots, so a
// code says by itself whether it is whole, unchanged, and of an age this game can read.
// Later versions have to keep these four parts; only what is compressed may change.

import { SAVE_VERSION, UPGRADES, upgradesForTier } from '../engine';
import type { SavePayloadV5 } from '../engine';
import { decideBoot } from './bootDecision';

type Bytes = Uint8Array<ArrayBuffer>;

/** What is wrong with a text that brings no universe back. */
export type CodeProblem =
  | { what: 'foreign' | 'changed' | 'older' | 'newer' }
  | { what: 'cut'; here: number; whole: number };

const CHECKSUM = 8;

function checksum(text: string): string {
  let crc = 0xffffffff;
  for (let i = 0; i < text.length; i++) {
    crc ^= text.charCodeAt(i);
    for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
  }
  return (~crc >>> 0).toString(16).padStart(CHECKSUM, '0');
}

async function through(bytes: Bytes, how: CompressionStream | DecompressionStream): Promise<Bytes> {
  return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(how)).arrayBuffer());
}

// For browsers without CompressionStream (before 2023). It is fetched only there.
const fflate = () => import('three/examples/jsm/libs/fflate.module.js');

async function compress(bytes: Bytes): Promise<Uint8Array> {
  if (typeof CompressionStream === 'undefined') return (await fflate()).zlibSync(bytes);
  return through(bytes, new CompressionStream('deflate'));
}

async function decompress(bytes: Bytes): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') return (await fflate()).unzlibSync(bytes);
  return through(bytes, new DecompressionStream('deflate'));
}

export async function writeSaveCode(save: SavePayloadV5): Promise<string> {
  const bytes = await compress(new TextEncoder().encode(JSON.stringify(save)));
  const body = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join('')).replace(/=+$/, '');
  const text = `DF${save.version}.${body.length}.${body}`;
  return `${text}.${checksum(text)}`;
}

/** The universe in a pasted text, or what is wrong with it. Line breaks, quotation marks
 *  and words around the code do no harm. */
export async function readSaveCode(pasted: string): Promise<SavePayloadV5 | CodeProblem> {
  const text = pasted.replace(/[^A-Za-z0-9+/.]/g, '');
  const start = /DF(\d{1,3})\.(\d{1,6})\./i.exec(text);
  if (!start) return { what: 'foreign' };

  const [opening, version, length] = start;
  const whole = opening.length + Number(length) + 1 + CHECKSUM;
  const code = text.slice(start.index, start.index + whole);
  if (code.length < whole) return { what: 'cut', here: code.length, whole };

  const checked = code.slice(0, -CHECKSUM - 1);
  if (code.slice(checked.length) !== `.${checksum(checked)}`) return { what: 'changed' };
  if (Number(version) !== SAVE_VERSION) return { what: Number(version) > SAVE_VERSION ? 'newer' : 'older' };

  try {
    const bytes = Uint8Array.from(atob(checked.slice(opening.length)), (char) => char.charCodeAt(0));
    const json = new TextDecoder().decode(await decompress(bytes));
    const { state } = decideBoot(json);
    if (!state) return { what: 'changed' };
    // The same kind of save, from a game that already goes further than this one.
    if (upgradesForTier(UPGRADES, state.currentTier).length === 0) return { what: 'newer' };
    return JSON.parse(json) as SavePayloadV5;
  } catch {
    return { what: 'changed' };
  }
}
