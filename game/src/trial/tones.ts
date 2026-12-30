// trial/tones.ts — which glass of the game (sound/tones.ts) a thing in the trial has. PURE.
//
// Shapley has the deep one of a great galaxy, and nothing else here has it. A knot the picture has more of gets one of a
// small thing by its name, always the same.

import { flows, type Touched } from './scene';

const GLASS: Record<string, string> = {
  'Shapley Supercluster': 'andromeda', 'Perseus Cluster': 'NGC 4945', 'Coma Cluster': 'Circinus', 'Centaurus Cluster': 'Messier 83',
  us: 'milky-way', thread: 'stream',
};
export const OF_SHAPLEY = GLASS['Shapley Supercluster'];

/** Only what has fallen in together has this one. */
export const OF_GROUPS = 'cluster';

export function glassOf({ what, name, dark }: Pick<Touched, 'what' | 'name' | 'dark'>, streams: number): string {
  if (what === 'group') return OF_GROUPS;
  if (what === 'void') return flows(streams) ? 'hydrogen' : 'space';
  if (dark) return 'space';
  return GLASS[name] ?? (what === 'thread' ? GLASS.thread : name);
}
