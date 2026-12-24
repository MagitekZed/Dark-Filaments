// scene/stage/SceneCompositor.tsx — draws the live layer(s) through one bloom
// chain, and flies the camera from one to the other when a new tier's layer
// arrives (the math is transitions/nestedMove.ts).
//
// Takes over rendering from R3F (useFrame priority 1), after every rig and
// component in the layers has had its turn this frame.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LayerPass, type Draw } from './LayerPass';
import { alignNested, BODY_NAME, NESTED_NAME, setPresence } from './nested';
import { SKY_NAME } from './SkyBackdrop';
import type { LayerHandles } from './TierLayer';
import { sceneParamsForTier } from '../sceneParams';
import { makePose, moveFrame, place, rideBody, smootherstep, toOld, travel, type Nesting, type Placement, type Pose } from '../transitions/nestedMove';
import { nestingFor } from '../transitions/nestings';
import { prefersReducedMotion } from './reducedMotion';
import { RoomForMenu } from './room';
import { centerFlight } from '../flight';

// Before the move starts the incoming scene's shaders are compiled off the main
// thread, then it is drawn unseen for a couple of frames to upload its buffers.
// Otherwise the first visit to a tier opens with a freeze.
const { lerp } = THREE.MathUtils;
const WARMUP_FRAMES = 2;
const COMPILE_TIMEOUT_MS = 3000;
// A slow frame advances the move by at most this much: it slows, never skips.
const MAX_STEP_SECONDS = 1 / 20;
const REDUCED_MOTION_SECONDS = 2;
const TAPS_CHANGE_HANDS_AT = 0.4;

interface SceneCompositorProps {
  handles: LayerHandles;
  currentId: number;
  incomingId: number | null;
  onArrived: () => void;
}

const poseOf = (camera: THREE.PerspectiveCamera): Pose => camera;
const skyOf = (scene: THREE.Scene) => scene.children.find((child) => child.name === SKY_NAME);

/** The sky's center as seen from the camera, for a tier at rest. */
function skyOffset(sky: THREE.Object3D | undefined, camera: THREE.Camera, out: THREE.Vector3): THREE.Vector3 {
  return sky?.userData.follow ? out.set(0, 0, 0) : out.copy(camera.position).negate();
}

const STILL = new THREE.Quaternion();

/** How the part of a scene that turns on its own is turned right now. */
function bodyTurn(scene: THREE.Scene, out: THREE.Quaternion): THREE.Quaternion {
  const body = scene.getObjectByName(BODY_NAME);
  return body ? body.getWorldQuaternion(out) : out.identity();
}

const offset = new THREE.Vector3();

/** Put a scene's sky where it belongs when nothing is moving. */
function restSky(scene: THREE.Scene, camera: THREE.Camera): void {
  const sky = skyOf(scene);
  if (sky) sky.position.copy(skyOffset(sky, camera, offset)).add(camera.position);
}

/** Point a camera along a pose. `rig` lends it everything the pose leaves out. */
function aim(camera: THREE.PerspectiveCamera, pose: Pose, rig: THREE.PerspectiveCamera, far: number): void {
  camera.position.copy(pose.position);
  camera.quaternion.copy(pose.quaternion);
  camera.fov = pose.fov;
  camera.aspect = rig.aspect;
  camera.view = rig.view;
  camera.near = rig.near;
  camera.far = far;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

// Seen from the new tier the old scene is dozens of times its own size away.
const OLD_SCENE_FAR = 8000;

interface Move {
  incomingId: number;
  compiled: boolean;
  frames: number;
  seconds: number;
  total: number;
  /** How much of the picture is the new tier's, 0 to 1. */
  over: number;
  done: boolean;
  nesting: Nesting;
  /** null with reduced motion: a dissolve in which nothing moves. */
  placement: Placement | null;
  /** The sky's turn so far, and what it is applied to. It follows a turning body
   *  at first and comes to rest by the end, as the new tier's sky is. */
  skyTurn: THREE.Quaternion;
  skyAtStart: THREE.Quaternion;
  lastTurn: THREE.Quaternion;
  oldCamera: THREE.PerspectiveCamera;
  newCamera: THREE.PerspectiveCamera;
}

export function SceneCompositor({ handles, currentId, incomingId, onArrived }: SceneCompositorProps) {
  const { gl, size, viewport } = useThree();

  const chain = useMemo(() => {
    const composer = new EffectComposer(gl);
    const layers = new LayerPass();
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, 0, 0);
    composer.addPass(layers);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    return { composer, layers, bloom };
  }, [gl]);

  useEffect(() => {
    chain.composer.setPixelRatio(viewport.dpr);
    chain.composer.setSize(size.width, size.height);
  }, [chain, size.width, size.height, viewport.dpr]);

  useEffect(
    () => () => {
      for (const pass of chain.composer.passes) pass.dispose();
      chain.bloom.materialHighPassFilter.dispose(); // its dispose() misses this
      chain.composer.dispose();
    },
    [chain],
  );

  const moveRef = useRef<Move | null>(null);
  const room = useMemo(() => new RoomForMenu(), []);
  const tmp = useMemo(
    () => ({
      pose: makePose(), oldPose: makePose(),
      a: new THREE.Vector3(), b: new THREE.Vector3(), back: new THREE.Quaternion(), body: new THREE.Quaternion(),
    }),
    [],
  );

  useFrame((_state, delta) => {
    const current = handles.get(currentId);
    if (!current) return;
    const incoming = incomingId != null ? handles.get(incomingId) : undefined;

    const aspect = size.width / Math.max(1, size.height);
    room.step(delta, current.tier, size.width, size.height, incoming?.tier, moveRef.current?.over);
    for (const h of incoming ? [current, incoming] : [current]) {
      if (h.camera.aspect !== aspect) h.camera.aspect = aspect;
      room.apply(h.camera, size.width, size.height);
      h.camera.updateProjectionMatrix();
      h.camera.updateMatrixWorld();
    }

    const { layers, bloom, composer } = chain;
    let shown = 1;
    const from = sceneParamsForTier(current.tier).bloom;

    if (!incoming || incomingId == null) {
      moveRef.current = null;
      current.scene.userData.starSwell = current.scene.userData.leavingBy = undefined;
      restSky(current.scene, current.camera);
      layers.draws.length = 0;
      layers.draws.push({ scene: current.scene, camera: current.camera, part: 'all', weight: 1 });
      current.taps.owned = true;
      current.taps.view = null;
      bloom.strength = from.strength;
      bloom.radius = from.radius;
      bloom.threshold = from.threshold;
      centerFlight?.frame(current, layers.draws, bloom, gl, layers.target, delta);
    } else {
      centerFlight?.interrupt();
      let move = moveRef.current;
      if (move?.incomingId !== incomingId) {
        const nesting = nestingFor(current.tier, incoming.tier);
        const still = prefersReducedMotion();
        const placement = still
          ? null
          : place(nesting, poseOf(current.camera), poseOf(incoming.camera), bodyTurn(incoming.scene, tmp.body));
        const started: Move = {
          incomingId,
          compiled: false,
          frames: 0,
          seconds: 0,
          total: still ? REDUCED_MOTION_SECONDS : nesting.seconds,
          over: 0,
          done: false,
          nesting,
          placement,
          skyTurn: placement?.turn.clone() ?? new THREE.Quaternion(),
          skyAtStart: skyOf(current.scene)?.quaternion.clone() ?? new THREE.Quaternion(),
          lastTurn: placement?.turn.clone() ?? new THREE.Quaternion(),
          oldCamera: new THREE.PerspectiveCamera(),
          newCamera: new THREE.PerspectiveCamera(),
        };
        move = moveRef.current = started;
        // Shader variants depend on the bound target, so compile against the one
        // the layer will really be drawn into.
        const bound = gl.getRenderTarget();
        gl.setRenderTarget(layers.target);
        const compiling = gl.compileAsync(incoming.scene, incoming.camera);
        gl.setRenderTarget(bound);
        const ready = () => { started.compiled = true; };
        compiling.then(ready, ready);
        window.setTimeout(ready, COMPILE_TIMEOUT_MS);
      }
      // Less movement has just been chosen, on the way: the rest is left out.
      if (move.placement && prefersReducedMotion()) move.seconds = move.total;
      const warm = move.compiled && move.frames >= WARMUP_FRAMES;
      if (warm) move.seconds += Math.min(delta, MAX_STEP_SECONDS);
      else if (move.compiled) move.frames++;

      const p = Math.min(1, move.seconds / move.total);
      const { placement, oldCamera, newCamera } = move;
      const oldScene = current.scene, newScene = incoming.scene;
      const to = sceneParamsForTier(incoming.tier).bloom;
      const draws: Draw[] = [];
      let blend: number;

      if (!placement) {
        // The finished picture goes dark and comes back as the other one. Laid over each
        // other they would share one bloom, and the suns of the weaker one would lose their
        // glow and stand there as brown balls.
        blend = p < 0.5 ? 0 : 1;
        shown = Math.abs(1 - 2 * smootherstep(p));
        restSky(oldScene, current.camera);
        restSky(newScene, incoming.camera);
        if (!blend) draws.push({ scene: oldScene, camera: current.camera, part: 'all', weight: 1 });
        // Unseen while it warms up.
        if (blend || (move.compiled && !warm)) draws.push({ scene: newScene, camera: incoming.camera, part: 'all', weight: blend });
        aim(oldCamera, poseOf(current.camera), current.camera, current.camera.far);
        aim(newCamera, poseOf(incoming.camera), incoming.camera, incoming.camera.far);
      } else {
        const f = moveFrame(p, move.nesting.release);
        blend = f.e;
        if (move.nesting.onBody !== undefined) {
          rideBody(placement, bodyTurn(newScene, tmp.body), move.nesting.onBody);
          const step = tmp.back.copy(move.lastTurn).invert().premultiply(placement.turn);
          move.skyTurn.premultiply(step.slerp(STILL, f.e));
          move.lastTurn.copy(placement.turn);
        }
        const pose = travel(placement, poseOf(current.camera), poseOf(incoming.camera), f.e, tmp.pose);
        aim(newCamera, pose, incoming.camera, incoming.camera.far);
        aim(oldCamera, toOld(placement, pose, tmp.oldPose), current.camera, OLD_SCENE_FAR);

        // One sky for both. It goes from where the old tier had it to where the
        // new tier wants it, and the old one is shown turned the way it was.
        const oldSky = skyOf(oldScene), newSky = skyOf(newScene);
        const offset = skyOffset(oldSky, current.camera, tmp.a).applyQuaternion(placement.turn).lerp(skyOffset(newSky, incoming.camera, tmp.b), f.e);
        if (newSky) {
          newSky.position.copy(newCamera.position).add(offset);
          newSky.quaternion.copy(move.skyTurn).multiply(move.skyAtStart);
        }
        if (oldSky) {
          const back = tmp.back.copy(placement.turn).invert();
          oldSky.position.copy(offset).applyQuaternion(back).add(oldCamera.position);
          oldSky.quaternion.copy(back).multiply(move.skyTurn).multiply(move.skyAtStart);
        }

        const nested = newScene.getObjectByName(NESTED_NAME);
        if (nested) {
          alignNested(nested, placement.turn, oldScene);
          setPresence(nested, f.nested, 1 - f.oldLight);
        }

        const warming = move.compiled && !warm;
        if (warming) {
          // Unseen, from the rig's own pose, where the whole scene is in view.
          draws.push({ scene: newScene, camera: incoming.camera, part: 'all', weight: 0 });
        }
        oldScene.userData.leavingBy = oldCamera;
        // The old sky and what stands before it are drawn as one for as long as both
        // are lit, so that a planet still hides the stars behind it.
        const together = Math.min(1 - f.sky, f.oldLight);
        if (together > 0) draws.push({ scene: oldScene, camera: oldCamera, part: 'all', weight: together });
        if (1 - f.sky > together) draws.push({ scene: oldScene, camera: oldCamera, part: 'sky', weight: 1 - f.sky - together });
        if (f.sky > 0) draws.push({ scene: newScene, camera: newCamera, part: 'sky', weight: f.sky });
        const { sameThing, starSwell } = move.nesting;
        oldScene.userData.starSwell = newScene.userData.starSwell = starSwell && starSwell ** f.e;
        if (f.newLight > 0) draws.push({ scene: newScene, camera: newCamera, part: sameThing ? 'around' : 'contents', weight: f.newLight });
        if (sameThing && f.oldLight < 1) draws.push({ scene: newScene, camera: newCamera, part: 'nested', weight: 1 - f.oldLight });
        if (f.oldLight > together) draws.push({ scene: oldScene, camera: oldCamera, part: 'contents', weight: f.oldLight - together });
      }
      layers.draws.length = 0;
      layers.draws.push(...draws);

      // A tap's burst belongs to the scene the player is looking at, and is read
      // through the camera that scene is drawn with.
      current.taps.owned = p < TAPS_CHANGE_HANDS_AT;
      incoming.taps.owned = !current.taps.owned;
      current.taps.view = oldCamera;
      incoming.taps.view = newCamera;

      bloom.strength = lerp(from.strength, to.strength, blend);
      bloom.radius = lerp(from.radius, to.radius, blend);
      bloom.threshold = lerp(from.threshold, to.threshold, blend);
      move.over = blend;

      if (p >= 1 && !move.done) {
        move.done = true;
        onArrived();
      }
    }

    gl.domElement.style.opacity = `${shown}`;
    composer.render(delta);
  }, 1);

  return null;
}
