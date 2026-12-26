// moves/underWay.ts — is the view under way by itself: on the flight to the center of T5 (flight/)
// or on one of the two moves of T6? Then the screen dims, the open menu steps aside, no word shows
// at the finger, and the narrator says only what belongs there. (An ordinary tier-up is not meant:
// it leaves the screen as it is.)

import { useFlight } from '../flight/flightState';
import { useMove } from './moveState';

export const isUnderWay = (): boolean => useFlight.getState().stage !== null || useMove.getState().move !== null;

export function useUnderWay(): boolean {
  const flying = useFlight((s) => s.stage !== null), moving = useMove((s) => s.move !== null);
  return flying || moving;
}
