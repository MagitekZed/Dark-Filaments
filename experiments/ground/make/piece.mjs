import { fileURLToPath } from 'node:url';
/** Where the owner's two pieces lie. Only read. */
export const PIECE = (name) => fileURLToPath(new URL(`../../../game/src/sound/music/weightless-${name}.mp3`, import.meta.url));
