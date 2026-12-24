// ui/Consolidate.tsx — the tier-up button, there while the gate is ready. Clinical verb.
//
// It cannot be undone, so a hurried tap does not reach it: in a run of quick taps, and
// until it has been in its place for a moment, a tap goes through it to the scene, which
// answers as anywhere else. After a short pause it takes the first tap, at once. The tap
// that wakes a resting screen only wakes it: the button and the line under it were dim.
//
// In T1, where it is met for the first time, one line under it says what it costs.

import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useStore } from '../store';
import { selectLeavesSomethingInT1 } from '../store/selectors';

// Quick tapping has less than this between two taps. Whoever turns to the button needs longer.
const HURRIED_MS = 500;
// It has just appeared, or moves with the menu's edge (chrome.css).
const SETTLES_MS = 600;

export function Consolidate({ atRest, onConsolidate }: { atRest: boolean; onConsolidate: () => void }) {
  const menuOpen = useStore((s) => s.menuOpen);
  const leavesSomething = useStore(selectLeavesSomethingInT1);
  const button = useRef<HTMLButtonElement>(null);
  const [takesTaps, setTakesTaps] = useState(false);

  const timer = useRef(0);
  const letTapsThrough = useCallback((ms: number) => {
    window.clearTimeout(timer.current);
    setTakesTaps(false);
    timer.current = window.setTimeout(() => setTakesTaps(true), ms);
  }, []);

  useEffect(() => {
    letTapsThrough(SETTLES_MS);
    if (atRest) window.clearTimeout(timer.current); // until it is woken
  }, [menuOpen, atRest, letTapsThrough]);

  // Fingers and mice only; the dev auto-clicker is neither.
  useEffect(() => {
    const onTap = (e: PointerEvent) => {
      if (!button.current?.contains(e.target as Node)) letTapsThrough(HURRIED_MS);
    };
    window.addEventListener('pointerdown', onTap, true);
    window.addEventListener('pointerup', onTap, true);
    return () => {
      window.clearTimeout(timer.current);
      window.removeEventListener('pointerdown', onTap, true);
      window.removeEventListener('pointerup', onTap, true);
    };
  }, [letTapsThrough]);

  // The keyboard reaches it all the same.
  const onKeyDown = (e: KeyboardEvent) => {
    if (!takesTaps && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
  };

  return (
    <div className="dfui-consolidate">
      <button
        ref={button}
        type="button"
        className={`dfui-consolidate-btn ${takesTaps ? 'dfui-takes-taps' : ''}`}
        data-ui
        onKeyDown={onKeyDown}
        onClick={onConsolidate}
      >
        Consolidate
      </button>
      {leavesSomething && <p className="dfui-consolidate-note">What is not bought here stays behind.</p>}
    </div>
  );
}
