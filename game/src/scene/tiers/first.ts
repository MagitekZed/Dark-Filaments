// scene/tiers/first.ts — asks for the scene a visit begins with. main.tsx imports this before anything else, so the file
// is on its way while the rest of the game is still being set up, side by side with the engine's.

import { tierOfSave } from '../../store/persistence';
import { loadTier } from './registry';

void loadTier(tierOfSave());
