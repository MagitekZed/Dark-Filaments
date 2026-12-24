// components/pointsPatch.ts — changes to three's own points shader: how several go into one
// material, and points with a size of their own each. PURE.

import type { WebGLProgramParametersWithUniforms } from 'three';

export interface PointsPatch {
  onBeforeCompile(shader: WebGLProgramParametersWithUniforms): void;
  customProgramCacheKey(): string;
}

/** Several changes as one. */
export const patches = (...all: PointsPatch[]): PointsPatch => ({
  onBeforeCompile: (shader) => all.forEach((p) => p.onBeforeCompile(shader)),
  customProgramCacheKey: () => all.map((p) => p.customProgramCacheKey()).join('+'),
});

/** Points with a size of their own each, in aSwell. */
export const swelling: PointsPatch = {
  onBeforeCompile(shader) {
    shader.vertexShader = `attribute float aSwell;\n${shader.vertexShader}`
      .replace('gl_PointSize = size;', 'gl_PointSize = size;\n\tgl_PointSize *= aSwell;');
  },
  customProgramCacheKey: () => 'swelling',
};
