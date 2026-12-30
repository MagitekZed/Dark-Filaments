// trial/OnStage.tsx — the picture on the game's own stage: its canvas, its bloom and its sharpness (scene/stage), one layer,
// the camera, and one frame of all of it.

import { useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { CameraSway } from '../scene/cameraRig';
import { touched as heard } from '../scene/feedback/heard';
import { consumePulls, firePull } from '../scene/feedback/pullEvents';
import { TapLight } from '../scene/feedback/TapLight';
import { UnderFinger } from '../scene/feedback/touch';
import { TIER_SCENE_PARAMS } from '../scene/sceneParams';
import { comingUp, useSharpness } from '../scene/stage/drawing';
import type { LayerHandle, LayerHandles } from '../scene/stage/layerHandle';
import { prefersReducedMotion } from '../scene/stage/reducedMotion';
import { SceneCompositor } from '../scene/stage/SceneCompositor';
import { lastStep, shareAt } from '../scene/stage/sharpness';
import { Stage } from '../scene/stage/Stage';
import { storeApi } from '../store';
import { GLOW, Hands } from './hands';
import { Lens, upFor } from './lens';
import { bloom, create, framing } from './picture';
import { asksForShare, goOn, isStill, setOut, story, tell, useTrial } from './run';
import { TAPS, type Picture, type Show, type Tap, type Where } from './scene';
import { sounds, tapsAreHeard, TIER } from './sound';
import { darkOf, seen, shapleyOf, type Story } from './story';
import { glassOf } from './tones';

const ONLY = 1;
/** A picture may have parts that go on from frame to frame. For a still one they are given so many seconds. */
const BEFORE = 8;
const nothing = () => {};

/** Where things are on the screen right now, for the lines. null: there is no picture yet. */
let look: (() => Where) | null = null;
export const whereNow = (): Where | null => look?.() ?? null;

/** Asked before anything is made: three only says so later, where nobody can catch it. */
function hasWebGL(): boolean {
  const gl = document.createElement('canvas').getContext('webgl2');
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!gl;
}

/** @param veil goes over the picture on the way back to an earlier moment */
export function OnStage({ veil }: { veil: RefObject<HTMLDivElement | null> }) {
  const [picture, setPicture] = useState<Picture | null>(null);
  const handles = useRef<LayerHandles>(new Map()).current;

  useLayoutEffect(() => {
    if (!hasWebGL()) return useTrial.setState({ fault: 'This page needs WebGL 2, and this browser does not offer it.' });
    let left = false, made: Picture | undefined;
    comingUp.now = true;
    void (async () => {
      made = await create();
      if (left) return made.dispose();
      const { position, fov } = framing.tall;
      // The stage asks for its numbers by the tier.
      TIER_SCENE_PARAMS[TIER] = { cameraPosition: position, cameraFov: fov, onlyLight: true, bloom };
      setPicture(made);
    })().catch((e: unknown) => {
      console.error(e);
      useTrial.setState({ fault: 'The picture could not be made.' });
    });
    return () => {
      left = true;
      made?.dispose();
    };
  }, []);

  if (!picture) return null;
  const { position, fov } = framing.tall;
  return (
    <div className="thread-scene" onPointerUp={(e) => firePull(e.clientX, e.clientY, e.pointerType === 'touch')}>
      <Stage camera={{ position, fov }}>
        <color attach="background" args={['#000']} />
        <Layer picture={picture} handles={handles} veil={veil} />
        <SceneCompositor handles={handles} currentId={ONLY} incomingId={null} onArrived={nothing} />
      </Stage>
    </div>
  );
}

function Layer({ picture, handles, veil }: { picture: Picture; handles: LayerHandles; veil: RefObject<HTMLDivElement | null> }) {
  const { size, viewport } = useThree();
  const hands = useMemo(() => new Hands(), []);
  const handle = useMemo<LayerHandle>(() => {
    const scene = new THREE.Scene(), camera = new Lens(framing.tall.fov, 1, 0.1, 2000);
    scene.background = new THREE.Color(0x000000);
    return { tier: TIER, scene, camera, taps: { owned: true, view: null } };
  }, []);
  const camera = handle.camera as Lens;
  // In a still picture the eye stands, too.
  const sway = useMemo(() => (isStill ? { ...framing, azimuth: { degrees: 0, seconds: 1 }, elevation: { degrees: 0, seconds: 1 } } : framing), []);

  useLayoutEffect(() => {
    handles.set(ONLY, handle);
    return () => void handles.delete(ONLY);
  }, [handles, handle]);
  // Before the camera is pointed at anything.
  useLayoutEffect(() => void upFor(framing.roll, size.width / Math.max(1, size.height), camera.up), [camera, size.width, size.height]);
  useLayoutEffect(() => {
    if (asksForShare === undefined) return;
    const step = Math.round(Math.log(Math.min(1, asksForShare)) / Math.log(shareAt(1)));
    useSharpness.setState({ forced: Math.min(step, lastStep(viewport.dpr)) });
  }, [viewport.dpr]);

  return createPortal(
    <>
      <primitive object={picture.root} />
      <TapLight glows={hands.warm} width={GLOW.width} color={GLOW.warm} nearest={1} />
      <TapLight glows={hands.cold} width={GLOW.width} color={GLOW.cold} nearest={1} />
      <primitive object={hands.drawn.mesh} />
      <CameraSway active framing={sway} />
      <Frame picture={picture} hands={hands} camera={camera} veil={veil} />
    </>,
    handle.scene,
    { camera },
  );
}

/** Draws nothing: what happens in one frame, after the camera has moved and before the stage draws. */
function Frame({ picture, hands, camera, veil }: { picture: Picture; hands: Hands; camera: Lens; veil: RefObject<HTMLDivElement | null> }) {
  const { size, gl } = useThree();
  const begun = useRef(false), rate = useRef({ frames: 0, seconds: 0 });
  const taps = useRef<Tap[]>([]).current;
  const show = useMemo<Show>(() => ({
    dt: 0, time: 0, pull: 0, streams: 1, warning: 0, snap: -1, shapley: 1, dark: 0, mist: 1, thread: 1, less: false, taps, eye: camera, width: 1, height: 1,
  }), [camera, taps]);

  const under = (x = 0, y = 0, finger = false) => new UnderFinger<never>(camera, size.width, size.height, x, y, finger);
  const tellPicture = (now: Story, dt: number) => {
    const { adjust } = useTrial.getState(), { time, pull, streams, warning, snap } = now;
    Object.assign(show, {
      dt, time, pull, streams, warning, snap, shapley: shapleyOf(now, adjust), dark: darkOf(now, adjust), mist: adjust.mist, thread: adjust.thread,
      less: prefersReducedMotion(), width: size.width, height: size.height,
    });
    picture.update(show);
  };
  useLayoutEffect(() => {
    look = () => picture.where(under(), show);
    return () => { look = null; };
  });
  useLayoutEffect(() => {
    // Another tab or a phone call can take the graphics card away. three sets it up again by itself.
    const lost = (e: Event) => e.preventDefault();
    gl.domElement.addEventListener('webglcontextlost', lost);
    return () => gl.domElement.removeEventListener('webglcontextlost', lost);
  }, [gl]);

  useFrame((_, delta) => {
    const still = prefersReducedMotion();
    camera.step(isStill ? 1 : delta, size.width, size.height, storeApi.getState().menuCover.bottom, framing.down, still || isStill);
    if (!begun.current) {
      begun.current = true;
      let last = -1;
      setOut((s) => {
        // A twentieth of a second at a time is enough.
        if (s.time - last < 0.05) return;
        tellPicture(s, last < 0 ? 0 : s.time - last);
        last = s.time;
      }, BEFORE);
    }
    const ready = !comingUp.now, dt = ready && !isStill ? Math.min(delta, 0.1) : 0;
    if (ready !== useTrial.getState().ready) {
      useTrial.setState({ ready });
      document.documentElement.dataset.thread = ready ? 'ready' : ''; // for whoever takes pictures of it
    }

    const pulls = consumePulls();
    if (ready && !story().back) {
      for (const { screenX, screenY, touch } of pulls) {
        const finger = under(screenX, screenY, touch), touched = picture.touch(finger, show);
        taps.unshift({ ...touched, age: 0 });
        taps.length = Math.min(taps.length, TAPS.most);
        hands.touch(touched, finger, touch, show);
        if (tapsAreHeard(story())) heard(glassOf(touched, show.streams), screenX / size.width);
        tell(touched.what === 'void' ? 'void' : 'tap');
      }
    }
    for (const tap of taps) tap.age += dt;
    while (taps.length && taps[taps.length - 1].age > TAPS.seconds) taps.pop();

    const was = story(), now = goOn(dt);
    tellPicture(now, dt);
    hands.step(dt, still);
    if (dt) sounds(was, now, useTrial.getState().adjust, was.snap < 1 && now.snap >= 1 ? picture.where(under(), show).shapley.x / size.width : 0.5);
    if (veil.current) veil.current.style.opacity = `${1 - seen(now)}`;

    const count = rate.current;
    count.frames++;
    count.seconds += delta;
    if (count.seconds >= 0.5) {
      if (useTrial.getState().rate !== null) {
        const { step } = useSharpness.getState();
        useTrial.setState({ rate: `${Math.round(count.frames / count.seconds)} a second, ${Math.round(100 * shareAt(step))} % sharp (step ${step} of ${lastStep(gl.getPixelRatio())})` });
      }
      Object.assign(count, { frames: 0, seconds: 0 });
    }
  });
  return null;
}
