// vite.shaders.ts — takes the comments and the indentation out of the shaders in the built
// game. They stand in the code as template strings marked /* glsl */, and the build shortens
// nothing inside a string. The line breaks stay: GLSL needs them around #include and #define.
// src/test/engine/shaders_built.test.ts.

import type { Plugin } from 'vite'

const SHADER = /(\/\* glsl \*\/\s*)`((?:[^`\\]|\\.)*)`/g

// A comment with a ` or a ${ in it is left alone.
export const withoutComments = (code: string): string =>
  code.replace(SHADER, (_, mark: string, glsl: string) => `${mark}\`${glsl.replace(/[ \t]*\/\/[^\n$`]*(?=\n)/g, '').replace(/\n\s+/g, '\n')}\``)

export const shortShaders = (): Plugin => ({
  name: 'short-shaders',
  apply: 'build',
  enforce: 'pre',
  transform: (code, id) => (/\/src\/scene\/.*\.tsx?$/.test(id) ? { code: withoutComments(code), map: null } : undefined),
})
