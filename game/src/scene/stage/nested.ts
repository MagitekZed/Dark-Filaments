// scene/stage/nested.ts — what the previous tier has become: a small part of
// this scene, at its place (transitions/nestings.ts), always there.
//
// During the tier-up the compositor turns it to match the old scene and brings it
// up (userData.presence) as the old scene grows too small to resolve, so the one
// becomes the other without either being seen to change.

import type { Object3D, Quaternion } from 'three';

export const NESTED_NAME = 'nested-previous-tier';
/** The part of a scene that turns on its own, so its nested copy can match it. */
export const BODY_NAME = 'tier-body';

/** @param k how far the copy is in  @param handedOver how far the old scene is out */
export type Presence = (k: number, handedOver: number) => void;

/** What a nested group, or a part of it, can carry in userData. */
export interface NestedData {
  /** Brings the copy up as the old scene becomes too small to resolve. */
  presence?: Presence;
  /** On a part of it: name of the old scene's object whose own turning it copies. */
  follows?: string;
}

/** Turn a nested copy the way the old scene is turned, moving parts included. */
export function alignNested(nested: Object3D, turn: Quaternion, oldScene: Object3D): void {
  nested.quaternion.copy(turn);
  nested.traverse((part) => {
    const { follows } = part.userData as NestedData;
    const source = follows ? oldScene.getObjectByName(follows) : undefined;
    if (source) part.quaternion.copy(source.quaternion);
  });
}

export function setPresence(nested: Object3D, k: number, handedOver: number): void {
  (nested.userData as NestedData).presence?.(k, handedOver);
}
