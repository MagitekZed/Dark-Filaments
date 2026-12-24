// dwarf/answering.ts — the points of T3 that answer a tap, as changes to three's own points
// shader. At rest every one of them draws exactly what the plain shader would. PURE.

import { Euler, Vector3, type WebGLProgramParametersWithUniforms } from 'three';
import { COMPANIONS, STREAMS } from '../dwarfStars';
import { ANSWERS, type CompanionName, type StreamName } from './touches';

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

/** A companion's stars: lit, and drawn out toward the well (which is at the origin) and away
 *  from it on the far side. */
export const tidal = (name: CompanionName): PointsPatch => ({
  onBeforeCompile(shader) {
    const center = new Vector3(...COMPANIONS[name].center);
    Object.assign(shader.uniforms, { uHow: { value: ANSWERS.companions[name].how }, uCenter: { value: center }, uToWell: { value: center.clone().normalize().negate() } });
    shader.vertexShader = `uniform vec2 uHow;\nuniform vec3 uCenter, uToWell;\n${shader.vertexShader}`
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec3 axis = uToWell * dot(transformed - uCenter, uToWell);
        transformed += uHow.y * (0.6 * axis - 0.26 * (transformed - uCenter - axis));
        vColor.rgb *= 1.0 + 1.2 * uHow.x;`)
      .replace('gl_PointSize = size;', 'gl_PointSize = size * (1.0 + 0.25 * uHow.x);');
  },
  customProgramCacheKey: () => 'tidal',
});

/** A stream's stars, each at its cell in aAlong. A ripple shows as it would on a string that
 *  was plucked: where it is, the stream stands out to one side, as the camera sees it. Its
 *  stars are brighter there, the faint ones above all, and turn the blue of the motes, since
 *  the brightest are white already. The head of a stream comes far closer to the camera than
 *  the rest, where more light would be a glare. */
export const rippling = (name: StreamName): PointsPatch => {
  const { light } = ANSWERS.streams[name], { center, orientation } = STREAMS[name], cells = light.length;
  return {
    onBeforeCompile(shader) {
      const axis = new Vector3(0, 1, 0).applyEuler(new Euler(...orientation));
      Object.assign(shader.uniforms, { uRipple: { value: light }, uMoves: ANSWERS.moves, uCenter: { value: new Vector3(...center) }, uAxis: { value: axis } });
      shader.vertexShader = `attribute float aAlong;\nuniform vec4 uRipple[${cells / 4}];\nuniform vec3 uCenter, uAxis;
uniform float uMoves;
        float cell(int i) { i = clamp(i, 0, ${cells - 1}); return uRipple[i / 4][i % 4]; }
        ${shader.vertexShader}`
        .replace('#include <project_vertex>', `#include <project_vertex>
          float ripple = mix(cell(int(aAlong)), cell(int(aAlong) + 1), fract(aAlong));
          vec3 along = (modelViewMatrix * vec4(cross(uAxis, normalize(position - uCenter)), 0.0)).xyz;
          float near = 55.0 / max(-mvPosition.z, 1.0), shown = ripple / max(1.0, near * near);
          mvPosition.xyz += cross(normalize(mvPosition.xyz), along) * 1.1 * uMoves * ripple;
          gl_Position = projectionMatrix * mvPosition;
          vColor.rgb *= (1.0 + 5.0 * shown / (1.0 + 2.0 * dot(vColor.rgb, vColor.rgb))) * mix(vec3(1.0), vec3(0.4, 0.8, 1.5), ripple);`)
        .replace('gl_PointSize = size;', 'gl_PointSize = size * (1.0 + 0.3 * shown);');
    },
    customProgramCacheKey: () => `rippling-${cells}`,
  };
};
