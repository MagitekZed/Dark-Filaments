// components/distantPoints.ts — points that never swell up when the camera is
// among them.
//
// A star sprite sized to read from outside a galaxy would be an enormous blob
// from within it, which is where the camera is at the start of a tier-up. Past
// `nearest` a point stops growing, so the stars around the camera stay stars.
// Choose a `nearest` closer than anything gets at rest and it changes nothing
// there.

import type { WebGLProgramParametersWithUniforms } from 'three';

const ATTENUATION = 'scale / - mvPosition.z';

export function distantPoints(nearest: number) {
  return {
    onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
      shader.vertexShader = shader.vertexShader.replace(
        ATTENUATION,
        `scale / max( - mvPosition.z, ${nearest.toFixed(1)} )`,
      );
    },
    customProgramCacheKey: () => `distant-points-${nearest}`,
  };
}

/** Points smaller than a pixel are still drawn a pixel wide, so a cloud of them seen
 *  from far off piles up into a bright smudge. Past `near` these dim by as much as
 *  they should have shrunk, and the cloud keeps the brightness it had. */
export function recedingPoints(near: number) {
  return {
    onBeforeCompile(shader: WebGLProgramParametersWithUniforms) {
      shader.vertexShader = `varying float vShrunk;\n${shader.vertexShader}`.replace(
        '#include <logdepthbuf_vertex>',
        `float sizeNear = gl_PointSize * - mvPosition.z / ${near.toFixed(2)};
        float shrunk = min( gl_PointSize, 1.0 ) / max( min( sizeNear, 1.0 ), 1e-4 );
        vShrunk = min( shrunk * shrunk, 1.0 );
        #include <logdepthbuf_vertex>`,
      );
      shader.fragmentShader = `varying float vShrunk;\n${shader.fragmentShader}`.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\n\tdiffuseColor.a *= vShrunk;',
      );
    },
    customProgramCacheKey: () => `receding-points-${near}`,
  };
}
