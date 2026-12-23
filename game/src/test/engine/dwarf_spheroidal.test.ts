// T3: what is bought can be seen. Its companions stay in a phone's picture all the way
// round the orbit, and its streams thin out instead of stopping short.
import { describe, it, expect } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { COMPANIONS, companionStars, STREAMS, streamStars } from '../../scene/components/dwarfStars';
import { TIER_SCENE_PARAMS } from '../../scene/sceneParams';

const PHONE = 412 / 915;
const { tallFov, baseDistance, height, verticalAmp = 0, initialAzimuth = 0 } = TIER_SCENE_PARAMS[3].cameraDrift!;

/** Share of the stars a phone shows, from a point on the orbit. */
function inFrame(pos: Float32Array, azimuth: number): number {
  const camera = new PerspectiveCamera(tallFov, PHONE);
  camera.position.set(Math.sin(azimuth) * baseDistance, height + verticalAmp * Math.sin(azimuth), Math.cos(azimuth) * baseDistance);
  camera.lookAt(0, 0, 0);
  camera.updateMatrixWorld();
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
