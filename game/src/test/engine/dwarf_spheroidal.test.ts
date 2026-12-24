// T3: what is bought can be seen. Its companions stay in a phone's picture all the way
// round the orbit, its streams thin out instead of stopping short, and it does not open
// on a glare.
import { describe, it, expect } from 'vitest';
import { PerspectiveCamera, ShaderLib, Vector3, type WebGLProgramParametersWithUniforms } from 'three';
import { COMPANIONS, companionStars, STREAMS, streamStars } from '../../scene/components/dwarfStars';
import { distantPoints } from '../../scene/components/distantPoints';
import { TIER_SCENE_PARAMS } from '../../scene/sceneParams';

const PHONE = 412 / 915, WIDE = 16 / 9;
const { fov, tallFov, baseDistance, height, verticalAmp = 0, radPerSec = 0, initialAzimuth = 0 } = TIER_SCENE_PARAMS[3].cameraDrift!;

/** The tier's camera, at a point on its orbit. */
function cameraAt(azimuth: number, lens = tallFov, aspect = PHONE): PerspectiveCamera {
  const camera = new PerspectiveCamera(lens, aspect);
  camera.position.set(Math.sin(azimuth) * baseDistance, height + verticalAmp * Math.sin(azimuth), Math.cos(azimuth) * baseDistance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
  return camera;
}

/** Share of the stars a phone shows, from a point on the orbit. */
function inFrame(pos: Float32Array, azimuth: number): number {
  const camera = cameraAt(azimuth);
  const p = new Vector3();
  let seen = 0;
  for (let i = 0; i < pos.length; i += 3) {
    p.fromArray(pos, i).project(camera);
    if (Math.abs(p.x) < 1 && Math.abs(p.y) < 1) seen++;
  }
  return seen / (pos.length / 3);
}

describe.each(Object.entries(COMPANIONS))('%s on a phone', (_, dwarf) => {
  const { pos } = companionStars(dwarf);

  it('is whole when the tier opens', () => {
    expect(inFrame(pos, initialAzimuth)).toBeGreaterThan(0.95);
  });

  it('is never out of the picture', () => {
    for (let k = 0; k < 48; k++) expect(inFrame(pos, (k / 48) * Math.PI * 2)).toBeGreaterThan(0.25);
  });
});

it.each(Object.entries(STREAMS))('%s thins out at both ends', (_, stream) => {
  // One flat ring, so that a star's angle says how far along the stream it is.
  const { pos, col } = streamStars({ ...stream, center: [0, 0, 0], orientation: [0, 0, 0] });
  const light = [0, 0, 0], stars = [0, 0, 0]; // first end, middle, last end
  for (let i = 0; i < pos.length; i += 3) {
    const angle = Math.atan2(pos[i + 2], pos[i]) - stream.arcStart;
    const u = ((angle + Math.PI * 4) % (Math.PI * 2)) / stream.arcSpan;
    const part = u < 0.03 ? 0 : u > 0.3 && u < 0.7 ? 1 : u > 0.97 && u <= 1 ? 2 : -1;
    if (part < 0) continue;
    light[part] += col[i];
    stars[part]++;
  }
  const [first, middle, last] = light.map((l, k) => l / stars[k]);
  expect(first).toBeLessThan(middle * 0.2);
  expect(last).toBeLessThan(middle * 0.2);
});

it('opens beside the Sagittarius Stream, not looking along it', () => {
  // Seen lengthwise, its bright head piles up into one white spot.
  const { pos, col } = streamStars(STREAMS['Sagittarius Stream']);
  const total = col.reduce((sum, c, i) => (i % 3 ? sum : sum + c), 0);
  for (let second = 0; second <= 10; second += 2) {
    const camera = cameraAt(initialAzimuth + second * radPerSec * 60, fov, WIDE);
    const stars = Array.from({ length: pos.length / 3 }, (_, i) => {
      const p = new Vector3().fromArray(pos, i * 3).project(camera);
      return { x: p.x * WIDE, y: p.y, light: col[i * 3] };
    });
    const spots = stars.map((a) => stars.reduce((sum, b) => (Math.hypot(a.x - b.x, a.y - b.y) < 0.05 ? sum + b.light : sum), 0));
    expect(Math.max(...spots) / total).toBeLessThan(0.13);
  }
});

it('keeps what is near the camera from swelling up, in the shader three.js ships', () => {
  const shader = { vertexShader: ShaderLib.points.vertexShader } as WebGLProgramParametersWithUniforms;
  distantPoints(36).onBeforeCompile(shader);
  expect(shader.vertexShader).toContain('scale / max( - mvPosition.z, 36.0 )');
});
