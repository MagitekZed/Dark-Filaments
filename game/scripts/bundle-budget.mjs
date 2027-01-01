// scripts/bundle-budget.mjs — how large the built game may get (scaffold plan §7 G7 / §9).
//
// Run AFTER `npm run build`, as CI does (.github/workflows/ci.yml):
//   npm run build && node scripts/bundle-budget.mjs
//
// It reads dist/ and fails (exit 1) if one of these is larger than it may be, zipped, as the network brings it:
//   main         the file every visit begins with: three.js, React, the engine's data, the screen.
//   worker       the engine.
//   sound        all the code of the sound with the Worker that calculates the music (sound/ground/worker.ts).
//   tones        what that music is made of, sound/ground/tones. Fetched one after the other from the first tap on, and not zipped.
//   passages     out of the two finished pieces, sound/ground/passages, not zipped. Each comes by itself, shortly before its great moment,
//                so the limit is for the largest one.
//   T1, T2, ...  the scene of a tier with all the files it needs beside the main one (scene/tiers/registry.ts).
//                Several tiers share some of these, so the numbers do not add up.
//   first visit  all that comes until the first picture is there and can be heard, but for the tones, the passages, the pieces and
//                the letters.
//
// Every limit is what was there when it was set and a little room. If one is too tight, first look at what has come
// in: a scene, or something only a scene needs, that is imported by the rest of the game ends up in the main file
// (test/engine/main_file.test.ts says so before). A new tier gets a limit of its own here.
//
// It also searches all the built files for the dev panel, which only the dev server and the trial build have
// (`npm run build:trial`, dist-trial/, which has no limits).

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const GAME = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(GAME, 'dist'), ASSETS = join(DIST, 'assets');

// --- Limits (kB, zipped) -----------------------------------------------------
const MAIN = 310, WORKER = 25, SOUND = 33, TONES = 2500, PASSAGE = 3200, FIRST_VISIT = 390;
const TIERS = { 1: 40, 2: 60, 3: 35, 4: 35, 5: 75, 6: 110 };

const KB = 1024;
let failed = false;
function fail(why) {
  console.error(`[bundle-budget] FAIL: ${why}`);
  failed = true;
}

let page, files;
try {
  page = readFileSync(join(DIST, 'index.html'), 'utf8');
  files = readdirSync(ASSETS);
} catch (err) {
  console.error(`[bundle-budget] cannot read ${DIST}: run \`npm run build\` first. ${err && err.message}`);
  process.exit(1);
}

const text = (file) => readFileSync(join(ASSETS, file), 'utf8');
const zipped = (list) => [...list].reduce((sum, file) => sum + gzipSync(readFileSync(join(ASSETS, file))).length, 0) / KB;
/** Files as they are, in kB. */
const sizes = (list) => list.map((file) => statSync(join(ASSETS, file)).size / KB);
const all = (code, pattern) => [...code.matchAll(pattern)].map(([, file]) => file);
/** What a scene fetches that is no code, such as packed points. */
const data = files.filter((file) => !/\.(js|css|mp3)$/.test(file));
/** The file and all it cannot begin without, as it says in its own first lines, and the data it names. */
function withImports(file, found = new Set()) {
  if (found.has(file)) return found;
  const code = text(file);
  found.add(file);
  for (const next of all(code, /\b(?:from|import)\s*["'`]\.\/([\w.-]+\.js)["'`]/g)) withImports(next, found);
  for (const one of data) if (code.includes(one)) found.add(one);
  return found;
}
function check(what, list, limit) {
  const size = zipped(list), names = [...list];
  console.log(`  ${what.padEnd(12)}${size.toFixed(1).padStart(6)} kB of ${limit}  ${names.length > 1 ? `${names.length} files` : names[0]}`);
  if (size > limit) fail(`${what} has ${size.toFixed(1)} kB zipped, and may have ${limit}.`);
}

const main = page.match(/<script type="module"[^>]* src="[^"]*\/([\w.-]+\.js)"/)?.[1];
const worker = files.find((file) => file.startsWith('engine.worker')), composer = files.find((file) => file.startsWith('worker-')), styles = files.filter((file) => file.endsWith('.css'));
if (!main || !worker) {
  fail('there is no main file, or no engine, in the build.');
  process.exit(1);
}

console.log('[bundle-budget] zipped:');
const everyVisit = withImports(main), later = all(text(main), /\bimport\(\s*["'`]\.\/([\w.-]+\.js)["'`]\s*\)/g);
check('main', everyVisit, MAIN);
check('worker', [worker], WORKER);
const scenes = new Map(later.flatMap((file) => (/^T\d/.test(file) ? [[Number(file.match(/^T(\d+)/)[1]), file]] : [])));
for (const tier of new Set([...Object.keys(TIERS).map(Number), ...scenes.keys()])) {
  const file = scenes.get(tier);
  if (!file) fail(`the scene of T${tier} is not a file of its own any more. Something beside scene/tiers/registry.ts imports it.`);
  else if (!TIERS[tier]) fail(`T${tier} has no limit yet.`);
  else check(`T${tier}`, [...withImports(file)].filter((one) => !everyVisit.has(one)), TIERS[tier]);
}
const sound = later.find((file) => file.startsWith('play-'));
if (!sound) fail('the sound is not a file of its own any more.');
else if (!composer || !text(sound).includes(composer)) fail('the music has no Worker (sound/ground/worker.ts), or the sound does not name it.');
else {
  const soundFiles = [...withImports(sound), composer].filter((one) => !everyVisit.has(one));
  check('sound', soundFiles, SOUND);
  const named = files.filter((file) => file.endsWith('.mp3') && text(sound).includes(file)), isPassage = (file) => /^(T\d|Andromeda)-/.test(file);
  const passages = named.filter(isPassage), largest = Math.max(0, ...sizes(passages));
  console.log(`  ${'passages'.padEnd(12)}${largest.toFixed(0).padStart(6)} kB of ${PASSAGE}  the largest of ${passages.length} files`);
  if (passages.length !== 7) fail(`the sound names ${passages.length} passages, and there is one for each of seven great moments.`);
  if (largest > PASSAGE) fail(`a passage has ${largest.toFixed(0)} kB, and may have ${PASSAGE}.`);
  const tones = named.filter((file) => !isPassage(file) && !file.startsWith('weightless-')), size = sizes(tones).reduce((sum, one) => sum + one, 0);
  console.log(`  ${'tones'.padEnd(12)}${size.toFixed(0).padStart(6)} kB of ${TONES}  ${tones.length} files`);
  if (tones.length < 27) fail(`the sound names only ${tones.length} tones.`);
  if (size > TONES) fail(`the tones have ${size.toFixed(0)} kB, and may have ${TONES}.`);
  if (scenes.has(1)) check('first visit', new Set([...styles, worker, ...everyVisit, ...withImports(scenes.get(1)), ...soundFiles]), FIRST_VISIT);
}

// The dev panel must not be in there. These words are written only in src/dev and in the camera a dev
// turns by hand; if one is renamed there, this says so instead of finding nothing for ever.
const ONLY_IN_DEV = {
  'Dark Filaments — dev tools': 'src/dev/DevRoute.tsx',
  'Fast-forward (time-skip)': 'src/dev/FastForward.tsx',
  'dev-flight-times': 'src/dev/flightSeconds.ts',
  'dev-ground-loudness': 'src/dev/groundLoudness.ts',
  'dev-play-record': 'src/dev/recorder.ts',
  'Sharpness: ': 'src/dev/SharpnessTool.tsx',
  'The new music': 'src/dev/SoundTool.tsx',
  'enableDamping': 'src/scene/cameraRig.tsx',
};
const built = readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((one) => one.isFile()).map((one) => [one.name, readFileSync(join(one.parentPath, one.name), 'utf8')]);
for (const [word, source] of Object.entries(ONLY_IN_DEV)) {
  if (!readFileSync(join(GAME, source), 'utf8').includes(word)) fail(`"${word}" is no longer in ${source}; put another word of the dev tools on the list.`);
  for (const [name, code] of built) if (code.includes(word)) fail(`the dev tools are in the build: "${word}" (${source}) in ${name}.`);
}

if (failed) process.exit(1);
console.log(`[bundle-budget] PASS: all within their limits, and no dev tools in any of the ${built.length} files.`);
