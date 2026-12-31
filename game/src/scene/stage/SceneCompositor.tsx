// scene/stage/SceneCompositor.tsx — draws the live layer(s) through one bloom
// chain, and flies the camera from one to the other when a new tier's layer
// arrives (the math is transitions/nestedMove.ts). From T5 to T6 it goes another way, and
// once more inside T6: moves/moves.ts.
//
// Takes over rendering from R3F (useFrame priority 1), after every rig and
// component in the layers has had its turn this frame.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { LayerPass, type Draw } from './LayerPass';
import { building, comingUp, drawing, HALF, keepSharpness, keptSharpness, useSharpness } from './drawing';
import { lastStep, shareAt, Sharpness } from './sharpness';
import { alignNested, BODY_NAME, NESTED_NAME, setPresence } from './nested';
import { SKY_NAME } from './SkyBackdrop';
import type { LayerHandles } from './layerHandle';
import { sceneParamsForTier, thresholdAt } from '../sceneParams';
import { makePose, moveFrame, place, rideBody, smootherstep, toOld, travel, type Nesting, type Placement, type Pose } from '../transitions/nestedMove';
import { nestingFor } from '../transitions/nestings';
import { prefersReducedMotion } from './reducedMotion';
import { LENS, RoomForMenu } from './room';
import { WarmUp } from './warmUp';
import { centerFlight } from '../flight/flightState';
import { movesOfT6, TIER_OF_MOVES } from '../moves/moveState';
import { isUnderWay } from '../moves/underWay';

const { lerp } = THREE.MathUtils;
// A slow frame advances the move by at most this much: it slows, never skips.
const MAX_STEP_SECONDS = 1 / 20;
const REDUCED_MOTION_SECONDS = 2;
const TAPS_CHANGE_HANDS_AT = 0.4;
/** The first picture of a visit was black for as long as it took to get ready. It comes up as fast. */
const COMES_UP_SECONDS = 0.8;

interface SceneCompositorProps {
  handles: LayerHandles;
  /** null: nothing is on stage yet. */
  currentId: number | null;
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
  warmUp: WarmUp;
  seconds: number;
  total: number;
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
    // To ask the driver how each shader went takes time, and only a dev reads the answer.
    gl.debug.checkShaderErrors = import.meta.env.DEV;
    const composer = new EffectComposer(gl);
    const layers = new LayerPass();
    const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0, 0, 0);
    composer.addPass(layers);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    // They are only ever painted over as a whole. A depth buffer for each would be 17 MB on a phone.
    for (const buffer of [composer.renderTarget1, composer.renderTarget2, bloom.renderTargetBright, ...bloom.renderTargetsHorizontal, ...bloom.renderTargetsVertical]) buffer.depthBuffer = false;
    // Everything that is done with the finished scenes, for WarmUp to compile. (Not the last pass,
    // which draws to the canvas itself.)
    const passes = new THREE.Scene(), window = new THREE.PlaneGeometry(2, 2);
    for (const material of [layers.add, bloom.materialHighPassFilter, ...bloom.separableBlurMaterials, bloom.compositeMaterial, bloom.blendMaterial]) passes.add(new THREE.Mesh(window, material));
    return { composer, layers, bloom, passes };
  }, [gl]);

  const sharpness = useMemo(() => new Sharpness(keptSharpness()), []);
  /** Bloom and the last pass keep the size of the canvas; the scenes are drawn at a share of it. */
  const drawAt = useCallback((step: number) => {
    const share = shareAt(step), ratio = viewport.dpr * share, { composer, layers } = chain;
    const [width, height] = [size.width, size.height].map((points) => (step ? Math.round(points * ratio) : points * ratio));
    for (const buffer of [composer.renderTarget1, composer.renderTarget2, layers]) buffer.setSize(width, height);
    Object.assign(drawing, { width, height, ratio, share });
    HALF.value = [Math.floor(width) / 2, Math.floor(height) / 2];
    LENS.value[1] = share;
    useSharpness.setState({ step, last: lastStep(viewport.dpr) });
  }, [chain, size.width, size.height, viewport.dpr]);
  useLayoutEffect(() => {
    chain.composer.setPixelRatio(viewport.dpr);
    chain.composer.setSize(size.width, size.height);
    drawAt(useSharpness.getState().forced ?? Math.min(sharpness.step, lastStep(viewport.dpr)));
  }, [chain, drawAt, sharpness, size.width, size.height, viewport.dpr]);

  useEffect(
    () => () => {
      for (const pass of chain.composer.passes) pass.dispose();
      chain.bloom.materialHighPassFilter.dispose(); // its dispose() misses this
      chain.composer.dispose();
    },
    [chain],
  );

  const moveRef = useRef<Move | null>(null);
  /** During a tier-up, how much of the picture is the new tier's, 0 to 1. */
  const overRef = useRef(0);
  const room = useMemo(() => new RoomForMenu(), []);
  /** The scene that was put on stage without a tier-up, first of all the one a visit begins with. It is
   *  black until all of it is there. `seconds`: since then. */
  const openingRef = useRef<{ id: number | null; warmUp: WarmUp | null; seconds: number }>({ id: null, warmUp: null, seconds: 0 });
  /** The scene that came last by a tier-up, once it was ready. */
  const cameRef = useRef<number | null>(null);
  const tierRef = useRef(0);
  const tmp = useMemo(
    () => ({
      pose: makePose(), oldPose: makePose(),
      a: new THREE.Vector3(), b: new THREE.Vector3(), back: new THREE.Quaternion(), body: new THREE.Quaternion(),
    }),
    [],
  );

  useFrame((_state, delta) => {
    const current = currentId !== null && handles.get(currentId);
    if (!current) {
      // The scene that was here has gone, and the next is not here yet.
      gl.domElement.style.opacity = '0';
      return;
    }
    const opening = openingRef.current, opens = opening.id !== currentId && cameRef.current !== currentId;
    const next = incomingId != null ? handles.get(incomingId) : undefined;
    opening.id = currentId;
    if (opens) opening.seconds = 0;
    comingUp.now = opening.warmUp !== null || opening.seconds < COMES_UP_SECONDS || (incomingId != null && !next);
    // Whoever goes on before the picture of the visit is up sees it first, and then the move.
    const incoming = comingUp.now ? undefined : next;

    const aspect = size.width / Math.max(1, size.height);
    room.step(delta, current.tier, size.width, size.height, incoming?.tier, overRef.current);
    for (const h of incoming ? [current, incoming] : [current]) {
      if (h.camera.aspect !== aspect) h.camera.aspect = aspect;
      room.apply(h.camera, size.width, size.height);
      h.camera.updateProjectionMatrix();
      h.camera.updateMatrixWorld();
    }

    const { layers, bloom, composer } = chain;
    layers.edges = !(incoming ? [current, incoming] : [current]).every((h) => sceneParamsForTier(h.tier).onlyLight);
    if (opens) opening.warmUp = new WarmUp(gl, layers.target, current, chain.passes);
    if (opening.warmUp) {
      const readiness = opening.warmUp.next();
      gl.domElement.style.opacity = '0';
      if (readiness !== 'ready') {
        if (readiness === 'wait') return;
        restSky(current.scene, current.camera);
        layers.draws.splice(0, Infinity, { scene: current.scene, camera: current.camera, part: 'all', weight: 1 });
        composer.render(delta);
        return;
      }
      opening.warmUp = null;
    }
    opening.seconds += Math.min(delta, MAX_STEP_SECONDS);

    let shown = 1, ready = true;
    const from = sceneParamsForTier(current.tier).bloom, to = sceneParamsForTier(incoming?.tier ?? current.tier).bloom;
    const glow = (share: number) => {
      overRef.current = share;
      bloom.strength = lerp(from.strength, to.strength, share);
      bloom.radius = lerp(from.radius, to.radius, share);
      bloom.threshold = lerp(thresholdAt(from, drawing.share), thresholdAt(to, drawing.share), share);
    };
    const longWay = current.tier === TIER_OF_MOVES - 1 && incoming?.tier === TIER_OF_MOVES;
    if (!longWay && (incoming || current.tier !== TIER_OF_MOVES)) movesOfT6.now?.leave();

    if (!incoming || incomingId == null) {
      moveRef.current = null;
      current.scene.userData.starSwell = current.scene.userData.leavingBy = undefined;
      if (current.tier === TIER_OF_MOVES) shown = movesOfT6.now!.inT6(current, delta);
      restSky(current.scene, current.camera);
      layers.draws.length = 0;
      layers.draws.push({ scene: current.scene, camera: current.camera, part: 'all', weight: 1 });
      current.taps.owned = true;
      current.taps.view = null;
      glow(0);
      centerFlight.now?.frame(current, layers.draws, bloom, gl, layers.target, delta);
    } else if (longWay) {
      centerFlight.now?.interrupt();
      moveRef.current = null;
      const { t6, unseen, light, over, rests } = movesOfT6.now!.fromT5(current, incoming, gl, layers.target, delta);
      shown = light;
      ready = t6;
      restSky(current.scene, current.camera);
      restSky(incoming.scene, incoming.camera);
      layers.draws.length = 0;
      if (!t6) layers.draws.push({ scene: current.scene, camera: current.camera, part: 'all', weight: 1 });
      if (t6 || unseen) layers.draws.push({ scene: incoming.scene, camera: incoming.camera, part: 'all', weight: t6 ? 1 : 0 });
      current.taps.owned = !t6;
      incoming.taps.owned = t6;
      current.taps.view = incoming.taps.view = null;
      glow(over);
      if (t6) cameRef.current = incomingId;
      if (rests) onArrived();
    } else {
      centerFlight.now?.interrupt();
      let move = moveRef.current;
      if (move?.incomingId !== incomingId) {
        const nesting = nestingFor(current.tier, incoming.tier);
        const still = prefersReducedMotion();
        const placement = still
          ? null
          : place(nesting, poseOf(current.camera), poseOf(incoming.camera), bodyTurn(incoming.scene, tmp.body));
        const started: Move = {
          incomingId,
          warmUp: new WarmUp(gl, layers.target, incoming),
          seconds: 0,
          total: still ? REDUCED_MOTION_SECONDS : nesting.seconds,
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
      }
      // Less movement has just been chosen, on the way: the rest is left out.
      if (move.placement && prefersReducedMotion()) move.seconds = move.total;
      const readiness = move.warmUp.next(), unseen = readiness === 'draw unseen';
      ready = readiness === 'ready';
      if (ready) {
        cameRef.current = incomingId;
        move.seconds += Math.min(delta, MAX_STEP_SECONDS);
      }

      const p = Math.min(1, move.seconds / move.total);
      const { placement, oldCamera, newCamera } = move;
      const oldScene = current.scene, newScene = incoming.scene;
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
        if (blend || unseen) draws.push({ scene: newScene, camera: incoming.camera, part: 'all', weight: blend });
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

        if (unseen) {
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

      glow(blend);

      if (p >= 1 && !move.done) {
        move.done = true;
        onArrived();
      }
    }

    gl.domElement.style.opacity = `${shown * smootherstep(Math.min(1, opening.seconds / COMES_UP_SECONDS))}`;
    composer.render(delta);

    // Only now, for the next frame: what is drawn in this one was told the size before.
    if (tierRef.current !== current.tier) {
      if (tierRef.current) sharpness.newScene();
      tierRef.current = current.tier;
    }
    const { step, pace } = sharpness, last = lastStep(viewport.dpr), { forced, step: drawnAt, took } = useSharpness.getState();
    const found = sharpness.frame(delta * 1000, { last, building: !ready || building.now || comingUp.now, moving: !!incoming || isUnderWay() });
    if (sharpness.step !== step || sharpness.pace !== pace) keepSharpness(sharpness);
    if (sharpness.took !== took) useSharpness.setState({ took: sharpness.took });
    if ((forced ?? found) !== drawnAt) drawAt(forced ?? found);
  }, 1);

  return null;
}
