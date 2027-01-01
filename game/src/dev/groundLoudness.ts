// dev/groundLoudness.ts — how loud the new music is and how far it swells, as the owner chooses it in the dev panel (LoudnessTool.tsx), and
// the line they send back. Kept in this browser until it is set back, and then what the game has built in counts again. Dev-only.

import { BUILT_IN, LOUDNESS, type Loudness } from '../sound/ground/loudness';

const KEPT = 'dev-ground-loudness';
const NUMBERS = Object.keys(BUILT_IN) as Array<keyof Loudness>;
export const isBuiltIn = (): boolean => NUMBERS.every((key) => LOUDNESS[key] === BUILT_IN[key]);

/** Called when the dev route starts, and not by itself, or the built game would keep it. */
export function restoreLoudness(): void {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT) ?? '{}') as Partial<Record<keyof Loudness, unknown>> | null;
    for (const key of NUMBERS) {
      const value = kept?.[key];
      if (typeof value === 'number' && Number.isFinite(value)) LOUDNESS[key] = value;
    }
  } catch {
    // As it is built in.
  }
}

/** The ground asks for it again at its next look. */
export function setLoudness(values: Partial<Loudness>): void {
  Object.assign(LOUDNESS, values);
  try {
    if (isBuiltIn()) localStorage.removeItem(KEPT);
    else localStorage.setItem(KEPT, JSON.stringify(LOUDNESS));
  } catch {
    // Not kept, but it holds until the page is closed.
  }
}

/** In whole numbers: "Ground: T1 5, T6 1, swells 14". */
export const loudnessLine = ({ t1, t6, swells }: Loudness = LOUDNESS): string => `Ground: T1 ${t1}, T6 ${t6}, swells ${Math.round(10 * swells)}`;
