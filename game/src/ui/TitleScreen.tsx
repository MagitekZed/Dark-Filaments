// ui/TitleScreen.tsx — Dark Filaments landing chrome (scaffold §3 G5).
//
// Absorbed from the spike's TitleScene + TitleChrome. In game/, the cosmic
// scene (CosmicCanvas) is already the backdrop — the engine boots on app mount
// — so the title is a DOM overlay over the running scene, not its own canvas.
// A door, not a trailer: wordmark + CTA cluster (Begin / Return) + the settings
// wheel + the rotating cosmological-fact ribbon (clinical constants).
//
// Begin → onBegin() (App reveals the GameChrome and dismisses the title). The
// engine is already running underneath; Begin only changes which chrome shows.
// Return → brings a universe back from a save code (SettingsPanel).
//
// Player-facing text: the wordmark and the cosmological constants only — no
// second person, no exclamation, no editorializing.

import { useEffect, useState } from 'react';
import { CosmologicalFacts } from './CosmologicalFacts';
import { SettingsGear } from './SettingsGear';
import { useStore } from '../store';
import './chrome.css';

const TITLE = 'Dark Filaments';
const TITLE_CHROME_FADEOUT_MS = 1000; // chrome.css, .titleui-fading-out

export interface TitleScreenProps {
  /** Called when Begin is clicked — App reveals the running-game chrome. */
  onBegin: () => void;
}

export function TitleScreen({ onBegin }: TitleScreenProps) {
  const [phase, setPhase] = useState<'mount' | 'title' | 'cta' | 'done'>('mount');
  const [fadingOut, setFadingOut] = useState(false);
  const setActiveModal = useStore((s) => s.setActiveModal);

  // Staggered entrance — title → CTA → gear+fact.
  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('title'), 400);
    const t2 = window.setTimeout(() => setPhase('cta'), 1800);
    const t3 = window.setTimeout(() => setPhase('done'), 2800);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  const titleVisible = phase !== 'mount';
  const ctaVisible = phase === 'cta' || phase === 'done';
  const auxVisible = phase === 'done';

  const letters = TITLE.split('');
  const mid = (letters.length - 1) / 2;
  const letterStaggerMs = 35;

  const handleBegin = () => {
    setFadingOut(true);
    try {
      (navigator as Navigator & { vibrate?: (p: number) => boolean }).vibrate?.(8);
    } catch {
      /* noop */
    }
    // Let the chrome fade before App swaps to the game chrome.
    window.setTimeout(onBegin, TITLE_CHROME_FADEOUT_MS);
  };

  return (
    <div className={`titleui-root ${fadingOut ? 'titleui-fading-out' : ''}`} data-ui-root inert={fadingOut}>
      <SettingsGear className={`titleui-wheel ${auxVisible ? 'titleui-visible' : ''}`} />

      {/* Wordmark — inside-out letter-pair stagger. */}
      <h1 className={`titleui-title ${titleVisible ? 'titleui-visible' : ''}`}>
        {letters.map((ch, i) => {
          const distance = Math.abs(i - mid);
          const delayMs = Math.round(distance * letterStaggerMs);
          return (
            <span
              key={`${ch}-${i}`}
              className="titleui-title-letter"
              style={{ transitionDelay: titleVisible ? `${delayMs}ms` : '0ms' }}
            >
              {/* non-breaking space: a whitespace-only inline-block letter span
                collapses to zero width, so a normal space would vanish. */}
            {ch === ' ' ? ' ' : ch}
            </span>
          );
        })}
      </h1>

      {/* CTA cluster — Begin / Return. */}
      <div
        className={`titleui-cta-cluster ${ctaVisible ? 'titleui-visible' : ''} ${
          auxVisible ? 'titleui-breathing' : ''
        }`}
      >
        <button type="button" className="titleui-cta" onClick={handleBegin}>
          Begin
        </button>
        <button
          type="button"
          className="titleui-cta"
          onClick={() => {
            try {
              (navigator as Navigator & { vibrate?: (p: number) => boolean }).vibrate?.(8);
            } catch {
              /* noop */
            }
            setActiveModal('return');
          }}
        >
          Return
        </button>
      </div>

      {/* Cosmological-fact ribbon. */}
      <div className="titleui-fact-slot">
        <CosmologicalFacts visible={auxVisible} />
      </div>
    </div>
  );
}
