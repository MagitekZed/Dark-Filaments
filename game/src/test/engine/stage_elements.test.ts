// Every three.js element the scenes write is one the stage knows (scene/stage/elements.ts).
// One that is missing there fails only when its scene opens.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { ELEMENTS } from '../../scene/stage/elements';

const SCENE = join(dirname(fileURLToPath(import.meta.url)), '../../scene');
/** Not three.js: the page's own, and the library's way to show a finished object. */
const OTHERS = ['div', 'canvas', 'primitive'];

it('has all the elements the scenes are written with, and no more', () => {
  const written = new Set<string>();
  for (const file of readdirSync(SCENE, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.tsx')) continue;
    const code = readFileSync(join(SCENE, file), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '');
    for (const [, name] of code.matchAll(/(?<![\w>)])<([a-z][a-zA-Z]*)(?=[\s/>])/g)) if (!OTHERS.includes(name)) written.add(name);
  }
  const known = Object.keys(ELEMENTS).map((name) => name[0].toLowerCase() + name.slice(1));
  expect([...written].sort()).toEqual(known.sort());
});
