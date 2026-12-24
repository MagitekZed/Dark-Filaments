// components/softPoints.ts — round points with a soft edge, for stars only a pixel
// or two across. A point without a texture is a hard square, and a texture drawn that
// small is averaged into one. PURE.

import type { WebGLProgramParametersWithUniforms } from 'three';

/** How much larger than a square a soft point has to be to give the same light. */
const LIKE_SQUARE = 2.7;

/** Material props for soft stars as bright as squares `size` pixels wide. */
export function softStars(size: number) {
  return {
    size: size * LIKE_SQUARE,
    sizeAttenuation: false,
    onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_particle_fragment>',
        `vec2 fromMiddle = gl_PointCoord * 2.0 - 1.0;
        diffuseColor.a *= exp( - 4.0 * dot( fromMiddle, fromMiddle ) );`,
      );
    },
    customProgramCacheKey: () => 'soft-stars',
  };
}
