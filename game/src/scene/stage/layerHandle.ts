// scene/stage/layerHandle.ts — one tier's scene on stage, for whoever draws it.

import type * as THREE from 'three';
import type { TapOwnership } from '../feedback/tapOwner';

export interface LayerHandle {
  tier: number;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  taps: TapOwnership;
}

/** Live layers by id. Owned by CosmicCanvas, filled by TierLayer, read by the
 *  compositor inside the frame loop (so a ref, not state). */
export type LayerHandles = Map<number, LayerHandle>;
