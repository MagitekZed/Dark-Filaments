// study/tapTrial.ts — only for trying the tap: a finger on the study's page (study.html?play=1).

import type { Tapping } from './tapping';

/** The page itself can be touched: time runs, and every finger that comes down is a tap. */
export function play(canvas: HTMLCanvasElement, tapping: Tapping, draw: (dt: number) => void): void {
  canvas.style.touchAction = 'none';
  canvas.addEventListener('pointerdown', (e) => { const r = canvas.getBoundingClientRect(); tapping.touch(e.clientX - r.left, e.clientY - r.top, e.pointerType === 'touch'); });
  let last = performance.now();
  const go = (now: number) => { draw(Math.min(0.1, (now - last) / 1000)); last = now; requestAnimationFrame(go); };
  requestAnimationFrame(go);
}
