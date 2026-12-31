// ui/touches.ts — tells when somebody touches the game, or comes back to it.

const INPUTS = ['pointerdown', 'pointermove', 'wheel', 'keydown'] as const;

/** Calls `touched` at a touch, a movement of the mouse, the wheel and a key, and when the page is hidden or is back.
 *  The input itself goes on to whatever it was for. Returns what stops it. */
export function onTouch(touched: () => void): () => void {
  let mouseX = NaN, mouseY = NaN;
  const onInput = (e: Event) => {
    // Browsers also report a mouse that lies still when something moves under it.
    if (e.type === 'pointermove') {
      const { screenX, screenY } = e as PointerEvent;
      if (screenX === mouseX && screenY === mouseY) return;
      mouseX = screenX;
      mouseY = screenY;
    }
    touched();
  };
  for (const type of INPUTS) window.addEventListener(type, onInput, { capture: true, passive: true });
  document.addEventListener('visibilitychange', touched);
  return () => {
    for (const type of INPUTS) window.removeEventListener(type, onInput, true);
    document.removeEventListener('visibilitychange', touched);
  };
}
