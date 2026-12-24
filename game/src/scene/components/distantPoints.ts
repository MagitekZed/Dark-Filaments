// components/distantPoints.ts — points that never swell up when the camera is
// among them.
//
// A star sprite sized to read from outside a galaxy would be an enormous blob
// from within it, which is where the camera is at the start of a tier-up. Past
// `nearest` a point stops growing, so the stars around the camera stay stars.
// Choose a `nearest` closer than anything gets at rest and it changes nothing
// there.

import type { PointsPatch } from './pointsPatch';

const ATTENUATION = 'scale / - mvPosition.z';

export function distantPoints(nearest: number): PointsPatch {
  return {
    onBeforeCompile(shader) {
      shader.vertexShader = shader.vertexShader.replace(
        ATTENUATION,
        `scale / max( - mvPosition.z, ${nearest.toFixed(1)} )`,
      );
    },
    customProgramCacheKey: () => `distant-points-${nearest}`,
  };
}
