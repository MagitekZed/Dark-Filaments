// trial/fingers.ts — who rests on the picture: a finger, or a mouse with its button down, wherever it is and whether it moves or not. The
// buttons and the panel lie over the picture, so what is pressed there is not heard here.

/** After the last one has gone somebody still counts as there for so long: one tap a second is as good as resting. */
const STAYS = 1;

/** After so many seconds it is no tap any more. */
const RESTS = 0.6;

const down = new Map<number, { x: number; y: number; since: number }>();
let gone = Infinity;

interface Pointer { pointerId: number; clientX: number; clientY: number }
export const comesDown = ({ pointerId, clientX: x, clientY: y }: Pointer): void => void down.set(pointerId, { x, y, since: performance.now() });
const moves = ({ pointerId, clientX: x, clientY: y }: Pointer) => void Object.assign(down.get(pointerId) ?? {}, { x, y });
const goes = ({ pointerId }: Pointer) => { if (down.delete(pointerId) && !down.size) gone = 0; };
const allGo = () => { for (const pointerId of [...down.keys()]) goes({ pointerId, clientX: 0, clientY: 0 }); };

/** A mouse can let go outside of the picture, or of the window. Returns how to stop. */
export function watchFingers(): () => void {
  const all = [['pointermove', moves], ['pointerup', goes], ['pointercancel', goes], ['blur', allGo]] as const;
  for (const [kind, hear] of all) window.addEventListener(kind, hear as EventListener);
  return () => { for (const [kind, hear] of all) window.removeEventListener(kind, hear as EventListener); };
}

/** One frame. */
export const waited = (dt: number): void => void (gone += dt);
export const touchesNow = (): boolean => down.size > 0 || gone < STAYS;
/** Whether this one has rested there and not tapped. Asked as it goes. */
export const rested = ({ pointerId }: Pointer): boolean => performance.now() - (down.get(pointerId)?.since ?? Infinity) > 1000 * RESTS;
/** Where the first of them rests, and which one that is. */
export const restsAt = (): { id: number; x: number; y: number } | null => {
  const [first] = down;
  return first ? { id: first[0], x: first[1].x, y: first[1].y } : null;
};
