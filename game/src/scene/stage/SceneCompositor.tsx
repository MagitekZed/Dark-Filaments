// scene/stage/SceneCompositor.tsx — draws the live layer(s) through one bloom
// chain, and runs the pull-back when a new tier's layer arrives.
//
// Takes over rendering from R3F (useFrame priority 1), after every rig and
// component in the layers has had its turn this frame.

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { displacedCamera, LayerPass, type View } from './LayerPass';
import type { LayerHandle, LayerHandles } from './TierLayer';
import { sceneParamsForTier } from '../sceneParams';
import { pullBackFrame, type PullBack } from '../transitions/pullBackMath';
import { pullBackFor } from '../transitions/pullBacks';
import { lerp } from '../transitions/transitionTimeline';
import { prefersReducedMotion } from './reducedMotion';

// Before the move starts the incoming scene's shaders are compiled off the main
// thread, then it is drawn unseen for a couple of frames to upload its buffers.
// Otherwise the first visit to a tier opens with a freeze.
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

const makeView = (h: LayerHandle): View => ({
  scene: h.scene,
  camera: h.camera,
  weight: 1,
  focus: new THREE.Vector3(),
  distance: 1,
  shiftX: 0,
  shiftY: 0,
});

interface Move {
  incomingId: number;
  compiled: boolean;
  frames: number;
  seconds: number;
  done: boolean;
  plan: PullBack;
  out: View;
  in: View;
  tapView: THREE.PerspectiveCamera;
}

export function SceneCompositor({ handles, currentId, incomingId, onArrived }: SceneCompositorProps) {
  const { gl, size, viewport } = useThree();
  const rootCamera = useThree((s) => s.camera) as THREE.PerspectiveCamera;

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
  const restRef = useRef<View | null>(null);
  const tmp = useMemo(() => ({ home: new THREE.Vector3(), focus: new THREE.Vector3() }), []);

  useFrame((_state, delta) => {
    const current = handles.get(currentId);
    if (!current) return;
    const incoming = incomingId != null ? handles.get(incomingId) : undefined;

    const aspect = size.width / Math.max(1, size.height);
    for (const h of incoming ? [current, incoming] : [current]) {
      if (h.camera.aspect !== aspect) h.camera.aspect = aspect;
      h.camera.updateProjectionMatrix();
      h.camera.updateMatrixWorld();
    }

    const { layers, bloom, composer } = chain;
    const from = sceneParamsForTier(current.tier).bloom;

    if (!incoming || incomingId == null) {
      moveRef.current = null;
      if (restRef.current?.scene !== current.scene) restRef.current = makeView(current);
      layers.a = restRef.current;
      layers.b = null;
      current.taps.owned = true;
      current.taps.view = null;
      bloom.strength = from.strength;
      bloom.radius = from.radius;
      bloom.threshold = from.threshold;
      // The canvas's own camera follows, for whoever takes the stage next: the
      // T1→T2 cinematic opens from the live pose.
      rootCamera.position.copy(current.camera.position);
      rootCamera.quaternion.copy(current.camera.quaternion);
      if (rootCamera.fov !== current.camera.fov) {
        rootCamera.fov = current.camera.fov;
        rootCamera.updateProjectionMatrix();
      }
    } else {
      let move = moveRef.current;
      if (move?.incomingId !== incomingId) {
        const plan = pullBackFor(current.tier, incoming.tier);
        const started: Move = {
          incomingId,
          compiled: false,
          frames: 0,
          seconds: 0,
          done: false,
          plan: prefersReducedMotion() ? { ...plan, zoom: 1, seconds: REDUCED_MOTION_SECONDS } : plan,
          out: makeView(current),
          in: makeView(incoming),
          tapView: new THREE.PerspectiveCamera(),
        };
        move = moveRef.current = started;
        // Shader variants depend on the bound target, so compile against the one
        // the layer will really be drawn into.
        const bound = gl.getRenderTarget();
        gl.setRenderTarget(composer.readBuffer);
        const compiling = gl.compileAsync(incoming.scene, incoming.camera);
        gl.setRenderTarget(bound);
        const ready = () => { started.compiled = true; };
        compiling.then(ready, ready);
        window.setTimeout(ready, COMPILE_TIMEOUT_MS);
      }
      const warm = move.compiled && move.frames >= WARMUP_FRAMES;
      if (warm) move.seconds += Math.min(delta, MAX_STEP_SECONDS);
      else if (move.compiled) move.frames++;

      const p = Math.min(1, move.seconds / move.plan.seconds);
      const f = pullBackFrame(p, move.plan.zoom);
      move.out.focus.set(...move.plan.focusOut);
      move.in.focus.set(...move.plan.home);
      move.out.distance = f.outgoingDistance;
      // Warm-up frames use the rig's own pose, where the whole scene is in view.
      move.in.distance = warm ? f.incomingDistance : 1;
      move.out.weight = f.outgoingWeight;
      move.in.weight = f.incomingWeight;
      if (move.plan.zoom !== 1) {
        // Each focus holds still on its own screen while its camera recedes, so
        // sliding one onto the other lines the scenes up for the whole move.
        tmp.focus.copy(move.out.focus).project(current.camera);
        tmp.home.copy(move.in.focus).project(incoming.camera);
        move.out.shiftX = (tmp.home.x - tmp.focus.x) * f.align;
        move.out.shiftY = (tmp.home.y - tmp.focus.y) * f.align;
      }
      layers.a = move.out;
      // Until it adds light there is no reason to draw it, except to warm it up.
      layers.b = f.incomingWeight > 0 || (move.compiled && !warm) ? move.in : null;
      // A tap's burst belongs to the scene the player is looking at.
      current.taps.owned = p < TAPS_CHANGE_HANDS_AT;
      incoming.taps.owned = !current.taps.owned;
      const [looking, at] = current.taps.owned ? [current, move.out] : [incoming, move.in];
      looking.taps.view = displacedCamera(at, move.tapView);

      const to = sceneParamsForTier(incoming.tier).bloom;
      bloom.strength = lerp(from.strength, to.strength, f.incomingWeight);
      bloom.radius = lerp(from.radius, to.radius, f.incomingWeight);
      // The threshold is a hard cut applied after the scenes are dimmed, so it has
      // to dim with them or every halo dies long before its star does.
      bloom.threshold =
        lerp(from.threshold, to.threshold, f.incomingWeight) * Math.max(f.outgoingWeight, f.incomingWeight);

      if (p >= 1 && !move.done) {
        move.done = true;
        onArrived();
      }
    }

    composer.render(delta);
  }, 1);

  return null;
}
