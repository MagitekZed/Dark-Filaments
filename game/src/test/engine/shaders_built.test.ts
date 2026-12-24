// The build takes the comments and the indentation out of the shaders (vite.shaders.ts), and
// nothing else.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { withoutComments } from '../../../vite.shaders';

const SCENE = join(dirname(fileURLToPath(import.meta.url)), '../../scene');
const words = (code: string) => code.replace(/\/\/.*/g, '').replace(/\s+/g, ' ');
const directives = (code: string) => code.match(/^[ \t]*#\w.*?(?=\s*(\/\/.*)?$)/gm)?.map((line) => line.trim());

it('leaves every shader as it is but for what nobody reads there', () => {
  let shorter = 0;
  for (const file of readdirSync(SCENE, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(file)) continue;
    const code = readFileSync(join(SCENE, file), 'utf8'), built = withoutComments(code);
    expect(words(built), file).toBe(words(code));
    expect(directives(built), file).toEqual(directives(code));
    shorter += code.length - built.length;
  }
  expect(shorter).toBeGreaterThan(10_000);
});

it('touches no other string, and no comment with code in it', () => {
  const plain = 'const s = `a // b\n   c`;';
  expect(withoutComments(plain)).toBe(plain);
  expect(withoutComments('/* glsl */ `\n  a; // ${n}\n  b; // c\n`')).toBe('/* glsl */ `\na; // ${n}\nb;\n`');
});
