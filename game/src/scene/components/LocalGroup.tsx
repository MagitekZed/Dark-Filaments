// scene/components/LocalGroup.tsx — the galaxies of T6: what is owned, the taps, and the frame they are
// drawn in. The picture is components/localGroup/*.

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useStore } from '../../store';
import { consumePulls } from '../feedback/pullEvents';
import { useTapOwnership } from '../feedback/tapOwner';
import { useSceneLevels } from '../hooks/useEngineScene';
import { useMove } from '../moves/moveState';
import { drawing } from '../stage/drawing';
import { prefersReducedMotion } from '../stage/reducedMotion';
import { SkyBackdrop } from '../stage/SkyBackdrop';
import { DeepStarfield } from './DeepStarfield';
import { LocalGroup } from './localGroup/createGroup';
import { Neighbors } from './Neighbors';

// A long frame (a hidden tab) must not swing our disc.
const MAX_DT = 0.1;
/** Of T5's sky, as T5Galaxy.tsx has it. */
const SKY_OF_T5 = 0.5;

/** T5's own sky goes out as the view leaves T5, and is gone before it could be seen to stand near. */
function dim(sky: THREE.Group, light: number): void {
  sky.visible = light > 0;
  sky.traverse((o) => {
    const { material } = o as THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial | THREE.ShaderMaterial>;
    if (!material) return;
    if ('uniforms' in material) material.uniforms.uLight.value = light;
    else material.opacity = SKY_OF_T5 * light;
  });
}

export function LocalGroupScene() {
  const levels = useSceneLevels();
  // Until the first engine snapshot nothing is known to be owned, which is not the same as owning
  // nothing: from there every purchase would come once more.
  const hydrated = useStore((s) => s.snapshot !== null);
  const { size, camera, scene } = useThree();
  const taps = useTapOwnership();
  const group = useMemo(() => new LocalGroup(), []);
  const skyOfT5 = useRef<THREE.Group>(null);
  // Disposed a beat after unmounting, as in Galaxy.tsx.
  const pendingDispose = useRef<number | undefined>(undefined);
  useEffect(() => {
    window.clearTimeout(pendingDispose.current);
    return () => {
      pendingDispose.current = window.setTimeout(() => group.dispose(), 0);
    };
  }, [group]);

  // What depends on where the eye is follows whichever camera the scene is drawn with: the rig's own or
  // that of a move.
  useLayoutEffect(() => {
    const nothing = () => {};
    scene.onBeforeRender = (gl, _scene, eye) => {
      const { onlyT5 } = group.before(gl, eye as THREE.PerspectiveCamera, drawing.height, drawing.ratio);
      if (skyOfT5.current) dim(skyOfT5.current, onlyT5);
    };
    scene.onAfterRender = () => group.after();
    return () => {
      scene.onBeforeRender = scene.onAfterRender = nothing;
    };
  }, [scene, group]);

  useFrame(({ clock }, delta) => {
    if (!hydrated) return;
    // Taps go on giving mass during a move, but nothing answers them.
    const moving = useMove.getState().move !== null, lens = { camera: taps.view ?? (camera as THREE.PerspectiveCamera), width: size.width, height: size.height };
    if (taps.owned) for (const e of consumePulls()) if (!moving) group.touch(e.screenX, e.screenY, e.touch, lens);
    group.step({
      levels, dt: Math.min(delta, MAX_DT), sceneClock: clock.elapsedTime, still: prefersReducedMotion(), lens, moving,
      bufferHeight: drawing.height, pixelRatio: drawing.ratio,
    });
  });

  return (
    <>
      <SkyBackdrop follow>
        <primitive object={group.sky} />
      </SkyBackdrop>
      <group ref={skyOfT5}>
        <DeepStarfield opacity={SKY_OF_T5} />
        <Neighbors />
      </group>
      <primitive object={group.root} />
    </>
  );
}
