// What every visit loads (main.tsx and all that it imports) holds nothing of a scene but the few small files listed
// here. Each tier's scene comes by itself (scene/tiers/registry.ts), and one import too many brings a part of it back
// into the main file. By the size alone that would hardly be noticed.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '../..');
/** Of these folders. stage/ and transitions/ belong to every tier. */
const SCENES = /^scene\/(components|feedback|flight|hooks|moves|places|tiers)\//;
const KNOWN = [
  'components/arm/armMath.ts', 'components/localGroup/onStage.ts', 'components/solar/shellAwaited.ts',
  'feedback/heard.ts', 'feedback/pullEvents.ts', 'feedback/tapOwner.ts',
  'flight/first.ts', 'flight/flightState.ts',
  'moves/moveState.ts', 'moves/moveTimes.ts', 'moves/owed.ts', 'moves/underWay.ts', 'moves/ways.ts',
  'tiers/bring.ts', 'tiers/first.ts', 'tiers/registry.ts',
];

/** The files of the game this one imports at once, in order. Types are gone by then, and so is the dev panel. */
function importsOf(file: string): string[] {
  const code = readFileSync(join(SRC, file), 'utf8');
  return [...code.matchAll(/^(?:import|export)\s(?!type\b)(?:[^'";]*?\sfrom\s+)?['"](\.[^'"]+)['"]/gm)]
    .map(([, to]) => ['', '.ts', '.tsx', '/index.ts', '/index.tsx'].map((end) => join(SRC, dirname(file), to) + end).find((path) => existsSync(path) && statSync(path).isFile()))
    .filter((path) => path !== undefined)
    .map((path) => relative(SRC, path).replaceAll('\\', '/'))
    .filter((path) => /\.tsx?$/.test(path) && !path.startsWith('dev/'));
}

it('holds nothing of a scene that is not needed there', () => {
  const found = new Set(['main.tsx']);
  for (const file of found) for (const next of importsOf(file)) found.add(next);
  expect(found.size).toBeGreaterThan(60);
  expect([...found].filter((file) => SCENES.test(file)).sort()).toEqual(KNOWN.map((file) => `scene/${file}`).sort());
});

it('holds nothing of the sound but the few lines that fetch it', () => {
  const found = new Set(['main.tsx']);
  for (const file of found) for (const next of importsOf(file)) found.add(next);
  expect([...found].filter((file) => file.startsWith('sound/'))).toEqual(['sound/start.ts']);
});

it('asks for the scene a visit begins with before anything else', () => {
  expect(importsOf('main.tsx')[0]).toBe('scene/tiers/first.ts');
});
