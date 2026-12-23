// scene/transitions/transitionRegistry.ts — tier-ups with their own cinematic.
//
// Every tier-up plays the shared pull-back (stage/SceneCompositor.tsx, tuned per
// pair in pullBacks.ts) unless it has an authored cinematic here. T1→T2 is the
// only one: the 10-second pull-out from the solar system.
//
// A cinematic replaces the scene while it plays: it is INNER Canvas content that
// carries its own Bloom, drives the canvas camera, and calls onComplete.

import type { ComponentType } from 'react';
import { T1ToT2 } from './T1ToT2';

export interface TransitionProps {
  onComplete: () => void;
}

export type TransitionCinematic = ComponentType<TransitionProps>;

const CINEMATICS: Record<string, TransitionCinematic> = {
  '1->2': T1ToT2,
};

export function cinematicFor(fromTier: number, toTier: number): TransitionCinematic | null {
  return CINEMATICS[`${fromTier}->${toTier}`] ?? null;
}
