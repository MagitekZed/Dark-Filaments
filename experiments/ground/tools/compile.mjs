// Compiles the game's own glass.ts, tones.ts and music.ts for the page: only the types go, nothing is rewritten.
// cues.ts is not taken: there the page has a list of its own (page/sound/game/cues.js).
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const GAME = fileURLToPath(new URL('../../../game/', import.meta.url)), { transform } = createRequire(GAME + 'package.json')('esbuild');
const TO = new URL('../page/sound/game/', import.meta.url);
for (const name of ['glass', 'tones', 'music']) {
  const { code } = await transform(fs.readFileSync(`${GAME}src/sound/${name}.ts`, 'utf8'), { loader: 'ts', target: 'es2022', format: 'esm' });
  const out = code.replace(/from "(\.\/[a-z]+)"/g, 'from "$1.js"');
  fs.writeFileSync(new URL(name + '.js', TO), `// The game's own src/sound/${name}.ts, without its types. Made by tools/compile.mjs, not to be changed here.\n${out}`);
  console.log(name, out.length, [...out.matchAll(/^import.*$/gm)].map((m) => m[0]).join(' | '));
}
