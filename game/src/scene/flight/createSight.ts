// flight/createSight.ts — the second scene of the flight: what is around the hole, in
// Schwarzschild radii, with the hole at the origin. What each part is: sightShaders.ts.
//
// Its own axes are the gas's: it circles in the plane y = 0. ARRIVAL is the view from which
// it was composed.

import * as THREE from 'three';
import { noiseTexture } from '../components/arm/armTextures';
import { seeded } from '../components/seeded';
import { drawing } from '../stage/drawing';
import { DIRECTIONS, EyeAt, lightPaths, PATHS, POINTS, type LightPaths } from './lightPaths';
import * as G from './sightShaders';

const DEG = Math.PI / 180;
const { lerp } = THREE.MathUtils;

/** Where the view comes to rest in a window so many times wider than high: how far from the
 *  hole, and through what lens. On a narrow one the ring has to fit across. */
export function restingAt(aspect: number): { distance: number; fov: number } {
  const wide = THREE.MathUtils.smoothstep(aspect, 0.5, 1.5);
  return { distance: lerp(24, 16, wide), fov: lerp(68, 49, wide) };
}

/** The turn of the camera at rest: half above the gas, a little tipped. */
export const ARRIVAL = (() => {
  const back = new THREE.Vector3().setFromSphericalCoords(1, 45 * DEG, 20 * DEG);
  const right = new THREE.Vector3(0, 1, 0).cross(back).normalize(), up = back.clone().cross(right);
  return new THREE.Quaternion()
    .setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, back))
    .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -14 * DEG));
})();
/** Upright on the plane of the galaxy, which crosses the picture from corner to corner. */
const POLE = new THREE.Vector3(Math.sin(30 * DEG), Math.cos(30 * DEG), -0.05).normalize().applyQuaternion(ARRIVAL);

// ── the stars all round ───────────────────────────────────────────────────────
//
// Most lie far behind it. The rest stand among the ones that circle the hole, ever closer
// together toward it, so that some pass the eye at every moment of the way in.
const BEHIND = 46000, AMONG = 9000;
const TINTS: ReadonlyArray<readonly [upTo: number, color: readonly [number, number, number]]> = [
  [0.3, [1, 0.7, 0.4]], [0.62, [1, 0.82, 0.58]], [0.84, [1, 0.93, 0.82]], [0.95, [0.8, 0.88, 1]], [1, [1, 0.55, 0.3]],
];

function* starField(): Generator<void, THREE.BufferGeometry> {
  const rand = seeded(826), at: number[] = [], light: number[] = [];
  const p = new THREE.Vector3(), narrow = Math.cos(56 * DEG);
  for (let i = 0; i < BEHIND + AMONG; i++) {
    if (i % 5000 === 4999) yield;
    const far = i < BEHIND;
    // Of the far ones only those that can come into the picture, half of them in the plane
    // of the galaxy.
    do {
      const z = far ? -1 + rand() * (1 - narrow) : rand() * 2 - 1, a = 2 * Math.PI * rand(), q = Math.sqrt(1 - z * z);
      p.set(q * Math.cos(a), q * Math.sin(a), z).applyQuaternion(ARRIVAL);
    } while (far && i % 3 === 0 && rand() > Math.exp(-26 * p.dot(POLE) ** 2));
    p.multiplyScalar(far ? 400 * 6 ** rand() : 90 * 60 ** rand());
    const pick = rand(), color = TINTS.find(([upTo]) => pick <= upTo)![1];
    const bright = Math.min(7, 0.07 * (1 - rand()) ** (-1 / 1.35)) * (far ? 1 : 0.8);
    at.push(p.x, p.y, p.z);
    light.push(...color.map((c) => c * bright));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(at), 3));
  g.setAttribute('aLight', new THREE.BufferAttribute(new Float32Array(light), 3));
  return g;
}

/** The stars that circle the hole, as many as T5 has (makeOrbits in galaxy/createGalaxy.ts). */
export const CIRCLING = 6;
/** And a few more that stand still beyond it: where in the picture they would be without the
 *  hole when the view leaves, in half heights from its middle, how bright, how large their
 *  glare. The last is all but behind it: one sees it twice, and both glide round the dark as
 *  the view swings on. For a wide window and for a tall one, where they go up and down its
 *  sides: above the ring stands the line. */
type Beyond = readonly [x: number, y: number, light: number, glare: number];
const BEYOND: Record<'wide' | 'tall', readonly Beyond[]> = {
  wide: [[0.98, -0.3, 1.3, 0.56], [-0.88, 0.37, 0.6, 0.4], [0.2, 0.12, 0.3, 0.45]],
  tall: [[0.27, -0.53, 1.1, 0.52], [-0.13, -0.4, 0.5, 0.36], [-0.04, -0.06, 0.3, 0.45]],
};
const HOW_FAR_BEYOND = 80;
const NEAR_STARS = CIRCLING + BEYOND.wide.length;

// ── the scene ─────────────────────────────────────────────────────────────────

const val = <T>(value: T): { value: T } => ({ value });

/** Of the texture with the clouds. */
const SKY_SIZE = 768;
/** No star is drawn smaller, in pixels. */
const LEAST_PX = 2.4;

/** One frame of it. Lights are 0..1. */
export interface View {
  /** The camera, in this scene's axes. */
  eye: THREE.Vector3;
  turn: THREE.Quaternion;
  /** Lends its lens. */
  lens: THREE.PerspectiveCamera;
  width: number;
  height: number;
  /** The circling stars, in this scene's axes. */
  circling: readonly THREE.Vector3[];
  circlingLight: number;
  /** 0: they look as T5 draws them. 1: as one sees them from close by. */
  near: number;
  /** How far their glare reaches, in the size of a small star. */
  glare: number;
  stars: number;
  /** The few that stand beyond the hole. */
  beyond: number;
  sky: number;
  gas: number;
  /** Drawn over this scene, in one go with it, and how much of its light is left. */
  within: THREE.Scene | null;
  before: number;
  /** Seconds, for the gas. */
  time: number;
}

export interface Sight {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  /** Everything with a shader in it, to compile. */
  scenes: readonly THREE.Scene[];
  drawSky(gl: THREE.WebGLRenderer): void;
  /** Puts the stars beyond the hole where they belong in a window of that shape. */
  compose(aspect: number): void;
  /** Where from `eye` each star near the hole appears, bent as SEEN bends it (sightShaders.ts):
   *  first the circling ones, then those beyond. In half heights from the middle of the window,
   *  or null if it is behind the eye. `lens`: what the lens makes of a slope. */
  appear(view: Pick<View, 'eye' | 'turn' | 'circling'>, lens: number): (readonly [x: number, y: number] | null)[];
  /** Draws the gas, and readies the scene to be drawn. */
  update(gl: THREE.WebGLRenderer, view: View): void;
  /** Takes everything out of T5's scene again. */
  leave(): void;
  dispose(): void;
}

/** Built in steps, so that it can be done between frames. */
export function* createSight(): Generator<void, Sight> {
  let light: LightPaths | undefined;
  for (let row = 0; row < PATHS; row += 32) {
    light = lightPaths(light, [row, row + 32]);
    yield;
  }
  const field = yield* starField();
  yield;

  const disposables: { dispose(): void }[] = [field];
  const own = <T extends { dispose(): void }>(thing: T): T => {
    disposables.push(thing);
    return thing;
  };
  const texture = (data: Uint16Array | Float32Array, width: number, height: number) => {
    const half = data instanceof Uint16Array;
    const t = own(new THREE.DataTexture(data, width, height, THREE.RGBAFormat, half ? THREE.HalfFloatType : THREE.FloatType));
    t.minFilter = t.magFilter = half ? THREE.LinearFilter : THREE.NearestFilter;
    t.needsUpdate = true;
    return t;
  };
  // Half floats: light goes above 1, and cut off there it would turn green.
  const target = (width: number, height: number, wrapS: THREE.Wrapping) =>
    own(new THREE.WebGLRenderTarget(width, height, { type: THREE.HalfFloatType, wrapS, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }));

  // `later`: for where the eye is going to be, without touching what is being drawn.
  const from = new EyeAt(light!), later = new EyeAt(light!), camera = new THREE.PerspectiveCamera();
  const uFrom = val(texture(from.paths, PATHS, 1)), uImages = val(texture(from.images, DIRECTIONS, 1));
  const uEye = val(new THREE.Vector3(0, 0, 20)), uDistance = val(20), uPixel = val(1), uLook = val(new THREE.Matrix3()), uTurn = val(new THREE.Matrix3());
  const uRound = val(new THREE.Matrix3());
  const sky = target(SKY_SIZE, SKY_SIZE, THREE.ClampToEdgeWrapping), gas = target(G.GAS_MAP.width, G.GAS_MAP.height, THREE.RepeatWrapping);

  function material(vertexShader: string, fragmentShader: string, uniforms: Record<string, THREE.IUniform>, blendDst: THREE.BlendingDstFactor): THREE.ShaderMaterial {
    return own(new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst,
    }));
  }
  const scenes = [new THREE.Scene(), new THREE.Scene(), new THREE.Scene()] as const;
  const [scene, skyScene, gasScene] = scenes;
  const all = new THREE.Group();
  scene.add(all);
  function add<T extends THREE.Mesh | THREE.Points>(to: THREE.Object3D, order: number, object: T): T {
    object.frustumCulled = false;
    object.renderOrder = order;
    to.add(object);
    return object;
  }
  // Covers the window, or is a star.
  const square = own(new THREE.PlaneGeometry(2, 2));

  add(skyScene, 0, new THREE.Mesh(square, material(G.FULL_SCREEN, G.FS_SKY, { uPole: val(POLE) }, THREE.ZeroFactor)));
  const uTime = val(0), uFlicker = val(0);
  add(gasScene, 0, new THREE.Mesh(square, material(G.FULL_SCREEN, G.FS_GAS, {
    uFrom, uRound, uPaths: val(texture(light!.table, POINTS, PATHS)), uNoise: val(noiseTexture()), uTime, uFlicker,
  }, THREE.ZeroFactor)));

  const uSkyLight = val(0), uGasLight = val(0), uBefore = val(0), uSky = val(sky.texture);
  const sight = add(all, 100, new THREE.Mesh(square, material(G.FULL_SCREEN, G.FS_SIGHT, { uFrom, uRound, uUnproject: val(camera.projectionMatrixInverse), uLook, uDistance, uPixel, uSky, uGas: val(gas.texture), uSkyLight, uGasLight, uBefore }, THREE.SrcAlphaFactor)));

  const bent = { uImages, uTurn, uEye, uBend: val(1) }, uStars = val(0), uPx = val(3), uSmallest = val(3);
  const far = [0, 1].map((other) => add(all, 101, new THREE.Points(field, material(G.VS_FAR, G.FS_FAR, { ...bent, uSky, uGain: uStars, uPx: uSmallest, uOther: val(other) }, THREE.OneFactor))));

  // Each near star twice: on its own side of the hole and on the other.
  const quads = own(new THREE.InstancedBufferGeometry()), places = new THREE.InstancedBufferAttribute(new Float32Array(NEAR_STARS * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  quads.setAttribute('position', square.getAttribute('position'));
  quads.setIndex(square.index);
  quads.setAttribute('aAt', places);
  const kinds = new THREE.InstancedBufferAttribute(new Float32Array(NEAR_STARS * 2 * 4), 4);
  quads.setAttribute('aOf', kinds);
  const uAs = val(0), uGlare = val(1), uCircling = val(0), uOthers = val(0), uViewport = val(new THREE.Vector2(1, 1));
  add(all, 102, new THREE.Mesh(quads, material(G.VS_NEAR, G.FS_NEAR, { ...bent, uGain: uCircling, uAs, uGlare, uOthers, uPx, uViewport }, THREE.OneFactor)));

  const flat = new THREE.Camera(), v = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), down = new THREE.Vector3(), m = new THREE.Matrix4();
  const put = (i: number, p: THREE.Vector3) => {
    places.setXYZ(i, p.x, p.y, p.z);
    places.setXYZ(i + NEAR_STARS, p.x, p.y, p.z);
  };

  return {
    scene, camera, scenes,
    drawSky(gl) {
      gl.setRenderTarget(sky);
      gl.render(skyScene, flat);
    },
    compose(aspect) {
      const { distance, fov } = restingAt(aspect), half = Math.tan((fov / 2) * DEG);
      for (const other of [0, 1]) {
        for (let i = 0; i < CIRCLING; i++) kinds.setXYZW(i + other * NEAR_STARS, other, 0, 1, 1.7);
        BEYOND[aspect >= 1 ? 'wide' : 'tall'].forEach(([x, y, bright, glare], i) => {
          const k = CIRCLING + i;
          kinds.setXYZW(k + other * NEAR_STARS, other, 30 * glare, 0, bright);
          put(k, v.set(x * half, y * half, -1).setLength(HOW_FAR_BEYOND).add({ x: 0, y: 0, z: distance }).applyQuaternion(ARRIVAL));
        });
      }
      kinds.needsUpdate = true;
    },
    appear({ eye, turn, circling }, lens) {
      const r = eye.length(), toView = turn.clone().invert(), { images } = later;
      down.copy(eye).divideScalar(-r);
      later.update(r);
      const beyond = BEYOND.wide.map((_, i) => new THREE.Vector3().fromBufferAttribute(places, CIRCLING + i));
      return [...circling, ...beyond].map((star) => {
        const to = star.clone().sub(eye), ahead = to.dot(down), angle = Math.acos(ahead / to.length());
        const side = to.addScaledVector(down, -ahead).normalize(), less = Math.sqrt(1 - r / Math.max(ahead, r));
        let look = angle;
        if (less > 1e-4 && angle < 3.1 * less) {
          const at = Math.sqrt(angle / less / Math.PI) * (DIRECTIONS - 1), i = Math.floor(at);
          look = less * lerp(images[i * 4], images[i * 4 + 4], at - i);
        }
        const { x, y, z } = side.multiplyScalar(Math.sin(look)).addScaledVector(down, Math.cos(look)).applyQuaternion(toView);
        return z < 0 ? [(lens * x) / -z, (lens * y) / -z] as const : null;
      });
    },
    update(gl, view) {
      const r = view.eye.length();
      camera.quaternion.copy(view.turn);
      camera.projectionMatrix.copy(view.lens.projectionMatrix);
      camera.projectionMatrixInverse.copy(view.lens.projectionMatrixInverse);
      camera.updateMatrixWorld();
      uLook.value.setFromMatrix4(camera.matrixWorld);
      uTurn.value.copy(uLook.value).transpose();
      uEye.value.copy(view.eye);
      uDistance.value = r;
      from.update(r);
      uFrom.value.needsUpdate = uImages.value.needsUpdate = true;
      bent.uBend.value = view.near;

      const { width, height } = view;
      uViewport.value.set(width, height);
      uPixel.value = 2 / (view.lens.projectionMatrix.elements[5] * height);
      view.circling.forEach((p, i) => put(i, p));
      places.needsUpdate = true;
      uCircling.value = view.circlingLight;
      uAs.value = view.near;
      uGlare.value = view.glare;
      uOthers.value = view.beyond;
      // In a less sharp picture (stage/sharpness.ts) a star that would get too small dims instead.
      uPx.value = Math.max(LEAST_PX, (0.0038 * Math.min(width, height)) / drawing.share) * drawing.share;
      uSmallest.value = Math.max(LEAST_PX, uPx.value);
      uStars.value = view.stars * (uPx.value / uSmallest.value) ** 2;
      far[0].visible = view.stars > 0;
      far[1].visible = view.stars > 0 && r < 3000;
      uSkyLight.value = view.sky;
      uGasLight.value = view.gas;
      uBefore.value = view.before;
      sight.visible = view.sky > 0 || view.before < 1;
      const place = view.within ?? scene;
      if (all.parent !== place) place.add(all);
      // Round the line from the hole to the eye, beginning at the right of the picture. The
      // sky is drawn with it as well, long before there is gas to be seen.
      up.copy(view.eye).divideScalar(r);
      right.set(1, 0, 0).applyQuaternion(view.turn);
      right.addScaledVector(up, -right.dot(up)).normalize();
      uRound.value.setFromMatrix4(m.makeBasis(right, v.crossVectors(up, right), up));
      if (view.gas <= 0) return;
      uTime.value = view.time;
      uFlicker.value = 0.16 * (Math.sin(view.time * 2.3) + Math.sin(view.time * 3.7 + 1) + Math.sin(view.time * 5.9 + 2));
      gl.setRenderTarget(gas);
      gl.render(gasScene, flat);
      gl.setRenderTarget(null);
    },
    leave: () => scene.add(all),
    dispose() {
      all.removeFromParent();
      for (const o of disposables) o.dispose();
    },
  };
}
