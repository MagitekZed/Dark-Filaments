// trial/main.tsx — one thread between two voids: a page of its own to try out what the second half of the game hangs on
// (Design Documents/t7-to-t11-plan.md §8). Built by `npm run build:thread`; neither the game nor its trial build has it.
//
// What happens when: story.ts. What the picture is told: scene.ts.

import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { startSound } from '../sound/start';
import '../index.css';
import '../ui/chrome.css';
import { Cards } from './Cards';
import { Buttons, useLessMovement } from './Panel';
import { useTrial } from './run';
import { OnStage } from './OnStage';
import { pretendTier, watchMusic } from './sound';
import { Lines } from './Line';
import './trial.css';

function Trial() {
  const veil = useRef<HTMLDivElement>(null);
  const fault = useTrial((s) => s.fault);
  const there = useTrial((s) => s.ready) || !!fault;
  useLessMovement();
  // What index.html says until then.
  useEffect(() => { if (there) document.getElementById('loading')?.remove(); }, [there]);
  return (
    <>
      <OnStage veil={veil} />
      <div ref={veil} className="thread-veil" />
      <Lines />
      <Cards />
      <Buttons />
      {fault && <p className="thread-fault">{fault}</p>}
    </>
  );
}

pretendTier();
watchMusic();
startSound();
createRoot(document.getElementById('root')!).render(<Trial />);
