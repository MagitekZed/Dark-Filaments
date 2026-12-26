// scene/tiers/T6LocalGroup.tsx — the T6 Local Group scene content.
//
// The view rests beside Andromeda, with ours small across from it, and once Andromeda is bought beyond it,
// with ours between it and Triangulum (moves/ways.ts). T6's upgrades add to the picture or open what is
// there pale (components/localGroup).
//
// INNER Canvas content only — CosmicCanvas owns renderer/bloom/camera.

import { LocalGroupScene } from '../components/LocalGroup';

export function T6LocalGroup() {
  return <LocalGroupScene />;
}
