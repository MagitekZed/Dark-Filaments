// trial/Line.tsx — a line of the narrator, as in the game: broken into rows, put where it covers neither Shapley nor us
// nor the thread, lit by one wave from left to right, and faded out. When which line is there: story.ts.
//
// The rows are set by the game's own code (ui/NarratorSurface.tsx), the place is found by it (ui/linePlace.ts), and the wave
// is its stylesheet. Only who speaks is not here: that hangs on the engine.

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { placeLine, type Place } from '../ui/linePlace';
import { setEvenly, setIn, type Block } from '../ui/NarratorSurface';
import { waveMs } from '../ui/narratorQueue';
import '../ui/narrator.css';
import { isStill, story, useTrial } from './run';
import { whereNow } from './OnStage';
import type { Circle } from './scene';
import { lineOf } from './story';
import { LINES, type LineName } from './words';

/** The one that finds the best place is taken. Beside a thread that goes up a phone there is little room. */
const WIDTHS = [440, 340, 290, 250];
/** Any narrower, and the second line would break in the middle of its first sentence. */
const NARROW: Record<LineName, readonly number[]> = { voids: [215, 190, 165], reach: [215, 190] };
const MARGIN = 22;
/** The soft edge of the wave, in em (narrator.css). NarratorSurface.tsx has the same number. */
const EDGE = 8.8;
/** So much more than itself a line keeps clear of a thing, in points; and at least of so many round it. */
const CLEAR = 8, LEAST = 11;
/** The buttons at the top right, or on a wide window at the top left (trial.css), and those that come at the bottom. */
const BUTTONS = { width: 190, height: 52 }, AT_THE_BOTTOM = 84;

const wider = (c: Circle): Circle => ({ ...c, r: Math.max(LEAST, c.r) + CLEAR });

function placeOf(name: LineName, ruler: HTMLElement): Place<Block> {
  const { innerWidth: width, innerHeight: height } = window, free = { x: MARGIN, y: MARGIN, width: width - 2 * MARGIN, height: height - MARGIN - AT_THE_BOTTOM };
  const wide = width > height && width >= 560, where = whereNow(), shapes = [
    ...WIDTHS.map((w) => setIn(ruler, LINES[name], Math.min(w, free.width))), ...(height > width ? NARROW[name].map((w) => setEvenly(ruler, LINES[name], w)) : []),
  ];
  // The first line is about all that is dark, and hangs in it. The other one stands beside the place where Shapley was.
  const thing = where && name === 'reach' ? [wider(where.shapley)] : [];
  return placeLine(shapes, {
    free, seen: free, taken: [{ x: wide ? 0 : width - BUTTONS.width, y: 0, ...BUTTONS }], thing, later: [],
    // On a phone it would become a narrow column between them.
    heart: (wide && where?.around) || [],
    kept: where ? [where.shapley, where.we, ...where.thread].map(wider) : [],
  });
}

export function Lines() {
  const line = useTrial((s) => s.line);
  return (
    <>
      <p className="dfui-line-spoken" aria-live="polite">{line && LINES[line.name]}</p>
      {line && <Line key={line.name} {...line} />}
    </>
  );
}

function Line({ name, fades }: { name: LineName; fades: number }) {
  const ruler = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState<Place<Block> | null>(null);
  useLayoutEffect(() => {
    const place = () => setPlaced(placeOf(name, ruler.current!));
    place();
    // The letters may come after the line.
    let gone = false;
    void document.fonts?.ready.then(() => { if (!gone) place(); });
    window.addEventListener('resize', place);
    return () => {
      gone = true;
      window.removeEventListener('resize', place);
    };
  }, [name]);

  let rows: Array<{ text: string; style: CSSProperties }> = [];
  if (placed) {
    const { shape, lean } = placed, speed = (shape.rows.reduce((sum, r) => sum + r.width, 0) + EDGE * shape.em) / waveMs(LINES[name]);
    // Of a still picture the wave is as far as it would be.
    const before = isStill ? 1000 * (lineOf(story(), useTrial.getState().adjust)?.since ?? 0) : 0;
    let after = -before;
    rows = shape.rows.map((r) => {
      const style = {
        transform: `translate(${(shape.width - r.width) * lean}px, ${r.top}em)`, '--after': `${after}ms`, '--takes': `${(r.width + EDGE * shape.em) / speed}ms`,
      } as CSSProperties;
      after += r.width / speed;
      return { text: r.text, style };
    });
  }

  return (
    <>
      <div ref={ruler} className="dfui-line dfui-ruler" aria-hidden />
      {placed && (
        <div
          className={`dfui-line ${isStill ? 'thread-still' : ''}`}
          style={{ width: placed.shape.width, height: placed.shape.height, transform: `translate(${Math.round(placed.x)}px, ${Math.round(placed.y)}px)`, ...(fades > 0 && { opacity: 0, transition: `opacity ${fades}s ease-in` }) }}
          aria-hidden
        >
          {[' dfui-line-dark', ''].map((dark) =>
            rows.map(({ text, style }, i) => (
              <div key={i + dark} className="dfui-line-row" style={style}>
                <div className={'dfui-line-sweep' + dark}><span>{text}</span></div>
              </div>
            )),
          )}
        </div>
      )}
    </>
  );
}
