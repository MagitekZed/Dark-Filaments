// trial/Panel.tsx — the buttons of the page: sound and "Adjust" at the top, "Another day" and the two ways to see it again at
// the bottom. And the panel in which the owner finds the pace by hand: it goes on while the picture does.

import { useEffect, useRef, useState } from 'react';
import { Button } from '../dev/Button';
import { Slider } from '../dev/Slider';
import { useStore } from '../store';
import { tellStylesheets } from '../ui/lessMovement';
import { adjust, asksForLess, isStill, tell, useTrial } from './run';
import { setSound } from './sound';
import { darkFrom, everyOf, GOES_OUT, RECOMMENDED, type Adjust, type Event } from './story';

const SECONDS = (n: number) => `${n} s`, SHARE = (n: number) => `${Math.round(100 * n)} %`;
/** The wait is shown as long as it truly is: the dark never sets out before Shapley has gone. */
const SLIDERS: ReadonlyArray<{ of: keyof Adjust; name: string; from: number; to: number; step: number; shown: (n: number, now: Adjust) => string }> = [
  { of: 'warning', name: 'The warning lasts', from: 4, to: 60, step: 1, shown: SECONDS },
  { of: 'shapley', name: 'Shapley takes', from: 0.5, to: 12, step: 0.5, shown: SECONDS },
  { of: 'waits', name: 'Shapley begins to go, the dark follows after', from: 0, to: 10, step: 0.5, shown: (_, now) => SECONDS(darkFrom(now) - GOES_OUT) },
  { of: 'takes', name: 'The dark takes', from: 1, to: 30, step: 0.5, shown: SECONDS },
  { of: 'mist', name: 'Mist at the start', from: 0, to: 2, step: 0.05, shown: SHARE },
  { of: 'thread', name: 'Light of the thread', from: 0.3, to: 2, step: 0.05, shown: SHARE },
  { of: 'tap', name: 'A first tap takes, of the mist there', from: 0, to: 0.4, step: 0.01, shown: SHARE },
  { of: 'group', name: 'A group comes every', from: 0, to: 240, step: 5, shown: (_, now) => (everyOf(now) ? SECONDS(everyOf(now)) : 'never') },
  { of: 'hold', name: 'A finger holds the dark back, at most (try 10)', from: 0, to: 30, step: 1, shown: SECONDS },
];
const lineFor = (now: Adjust) => {
  const { warning, waits, shapley, takes, mist, thread, tap, hold } = now;
  return `Thread: warning ${warning}, wait ${waits}, shapley ${shapley}, dark ${takes}, mist ${Math.round(100 * mist)}, light ${Math.round(100 * thread)}, tap ${Math.round(100 * tap)}, group ${everyOf(now)}, hold ${hold}`;
};

/** Where the page may not use the clipboard the older way sometimes works, and the line can be selected by hand. */
async function copied(line: string, shown: HTMLElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(line);
    return true;
  } catch {
    window.getSelection()?.selectAllChildren(shown);
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    }
  }
}

export function Buttons() {
  const { sound, music, day, again, start, ready, rate, stage } = useTrial();
  const [open, setOpen] = useState(false);
  useEffect(() => setSound(sound), [sound]);
  const quiet = stage === 'line' || stage === 'warning' || stage === 'snap';
  if (isStill) return null;
  return (
    <div className="thread-page">
      <div className={`thread-top ${quiet && !open ? 'thread-quiet' : ''} ${ready ? '' : 'thread-gone'}`}>
        <button type="button" aria-pressed={sound} onClick={() => useTrial.setState({ sound: !sound })}>{!sound ? 'Sound off' : music ? 'Sound on' : 'Sound on, no music'}</button>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Close' : 'Adjust'}</button>
      </div>
      {rate !== null && <p className="thread-rate">{rate}</p>}
      {open && <Panel close={() => setOpen(false)} />}
      <div className="thread-bottom">
        {day && <Goes on="day">Another day</Goes>}
        {again && <Goes on="snap again">The snap again</Goes>}
        {start && <Goes on="start again">From the start</Goes>}
        {again && <Goes on="last light">The last light</Goes>}
      </div>
    </div>
  );
}

/** Somebody may be tapping just where it comes. So it is seen for a moment before it hears anything, and until then the tap goes
 *  to the picture. */
const DEAF_MS = 1800;
function Goes({ on, children }: { on: Event; children: string }) {
  const [hears, setHears] = useState(false);
  useEffect(() => {
    const wait = window.setTimeout(() => setHears(true), DEAF_MS);
    return () => window.clearTimeout(wait);
  }, []);
  return (
    <button type="button" className={`dfui-consolidate-btn ${hears ? 'dfui-takes-taps' : 'thread-deaf'}`} aria-disabled={!hears} onClick={() => { if (hears) tell(on); }}>
      {children}
    </button>
  );
}

/** @param close so that all of the picture can be seen */
function Panel({ close }: { close: () => void }) {
  const { adjust: now, rate } = useTrial();
  const less = useStore((s) => s.lessMovement);
  const line = useRef<HTMLParagraphElement>(null);
  const [copy, setCopy] = useState('Copy');
  // While a slider is held, nothing but that one lies over the picture.
  const [held, setHeld] = useState<keyof Adjust | null>(null);
  useEffect(() => {
    const letGo = () => setHeld(null);
    for (const kind of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(kind, letGo);
    return () => { for (const kind of ['pointerup', 'pointercancel', 'blur']) window.removeEventListener(kind, letGo); };
  }, []);
  const play = (what: 'snap again' | 'start again' | 'last light') => {
    tell(what);
    close();
  };
  const isLess = less === 'device' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : less === 'on';
  return (
    <div className={`thread-panel ${held ? 'thread-held' : ''}`}>
      <div>
        {SLIDERS.map(({ of, name, from, to, step, shown }) => (
          <div key={of} className={held === of ? 'thread-this' : ''} onPointerDown={() => setHeld(of)}>
            <Slider
              name={name} shown={shown(now[of], now)} value={now[of]} from={from} to={to} step={step} disabled={false}
              usual={now[of] === RECOMMENDED[of]} onChange={(value) => { adjust({ [of]: value }); setCopy('Copy'); }}
            />
          </div>
        ))}
      </div>
      <div>
        <p ref={line} className="thread-numbers">{lineFor(now)}</p>
        <Button onClick={async () => setCopy((await copied(lineFor(now), line.current!)) ? 'Copied' : 'Select the line above')}>{copy}</Button>
        <Button onClick={() => adjust(RECOMMENDED)}>Recommended</Button>
        <Button onClick={() => play('snap again')}>Play the snap</Button>
        <Button onClick={() => play('start again')}>From the start</Button>
        <Button onClick={() => play('last light')}>The last light</Button>
        <Button active={isLess} onClick={() => useStore.setState({ lessMovement: isLess ? 'off' : 'on' })}>Less movement</Button>
        <Button active={rate !== null} onClick={() => useTrial.setState({ rate: rate === null ? '…' : null })}>Frame rate</Button>
      </div>
    </div>
  );
}

/** What was asked for in the address, and what the stylesheets have to know. */
export function useLessMovement(): void {
  const less = useStore((s) => s.lessMovement);
  useEffect(() => { if (asksForLess) useStore.setState({ lessMovement: 'on' }); }, []);
  useEffect(() => tellStylesheets(less), [less]);
}
