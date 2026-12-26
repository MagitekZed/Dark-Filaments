// ui/NarratorSurface.tsx — the narrator's fading lines on the screen (visual-design §7).
//
// Who speaks and when is narrator.ts. Here a line is broken into rows, given its place
// (linePlace.ts), lit by one wave of light (narrator.css) and faded out. It stands still. It
// moves only while it is there and not yet fading: with the picture, if the window changes or
// a phone's list opens or closes, and otherwise only out of the way of the column.
//
// The narrator's voice is serif and italic, fades, and is never kept on the screen (Two-voice
// UI rule).

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useStore } from '../store';
import { selectConsolidation, selectTier } from '../store/selectors';
import { whereabouts } from '../scene/whereabouts';
import { mayStay, placeLine, type Box, type Place } from './linePlace';
import { Narrator, type Said } from './narrator';
import { ARRIVAL, waveMs } from './narratorQueue';
import './narrator.css';

/** How wide a line may be, in pixels: the one that finds the better place is taken. */
const WIDTHS = [340, 250], ARRIVAL_WIDTHS = [720, 560];
/** In a window as low as a phone held sideways, few rows can matter more. */
const LOW = 500, WIDTH_IF_LOW = 440;
/** An arrival's line with more letters than this has smaller ones. */
const LONG = 120;
/** The soft edge of the wave and the room beside the letters, in em (narrator.css). */
const EDGE = 8.8;

interface Row {
  text: string;
  width: number;
}
interface Block {
  rows: Row[];
  /** The width it was given. */
  given: number;
  width: number;
  height: number;
  /** Pixels of an em. */
  em: number;
}

/** The rows a line breaks into, as the browser sets it in at most this width. */
function setIn(ruler: HTMLElement, text: string, widest: number): Block {
  ruler.style.maxWidth = `${widest}px`;
  ruler.replaceChildren(...text.split(' ').flatMap((word) => [Object.assign(document.createElement('span'), { textContent: word }), ' ']));
  const rows: Row[] = [];
  let top = -Infinity, left = 0;
  for (const word of ruler.querySelectorAll('span')) {
    const box = word.getBoundingClientRect();
    if (box.top > top + 4) {
      rows.push({ text: '', width: 0 });
      left = box.left;
    }
    top = box.top;
    const row = rows[rows.length - 1];
    row.text += (row.text && ' ') + word.textContent;
    row.width = box.right - left;
  }
  return { rows, given: widest, width: Math.max(...rows.map((r) => r.width)), height: ruler.offsetHeight, em: parseFloat(getComputedStyle(ruler).fontSize) };
}

const MARGIN = 24;
/** The places of what stands at the edges (chrome.css), wherever it is right now: it may be
 *  on its way there. The settings wheel, the long number, "Upgrades", and above that
 *  Consolidate, which may come at any time, in T1 with a line under it. Beside the column of a
 *  phone held sideways the number is under the wheel. */
const WHEEL = 76, NUMBER = { width: 230, height: 150, overMenu: 40 }, UNDER_WHEEL = { y: WHEEL, width: 150, height: 40 };
const UPGRADES = { width: 160, height: 56 };
const CONSOLIDATE = { width: 300, height: 52, line: 24 };
/** What stands in the middle, with the line under Consolidate, and its distance from the column. */
const WIDEST = 230, BESIDE_COLUMN = 8, NARROW = 1200;

function around(of: string): Parameters<typeof placeLine>[1] {
  const { innerWidth, innerHeight } = window, state = useStore.getState(), cover = state.menuCover;
  const width = innerWidth - cover.right, height = innerHeight - cover.bottom;
  const arriving = of === ARRIVAL, under = cover.bottom ? 54 : Math.min(120, Math.max(56, 0.18 * height));
  const numberHigh = cover.bottom ? NUMBER.overMenu : NUMBER.height;
  const number = cover.right && innerHeight <= LOW && innerWidth < NARROW ? UNDER_WHEEL : { y: height - numberHigh, width: NUMBER.width, height: numberHigh };
  const middle = Math.min(innerWidth / 2, width - BESIDE_COLUMN - WIDEST / 2);
  const toConsolidate = under + CONSOLIDATE.height + (selectTier(state) === 1 ? CONSOLIDATE.line : 0);
  const readouts = [...document.querySelectorAll('.dfui-mass, .dfui-stats')].map((el): Box => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x: x - 16, y: y - 10, width: width + 32, height: height + 20 };
  });
  return {
    free: { x: MARGIN, y: MARGIN, width: width - 2 * MARGIN, height: height - 2 * MARGIN },
    seen: { x: MARGIN, y: MARGIN, width: innerWidth - 2 * MARGIN, height: height - 2 * MARGIN },
    taken: [
      ...readouts,
      { x: width - WHEEL, y: 0, width: WHEEL, height: WHEEL },
      { x: width - number.width, ...number },
      { x: middle - UPGRADES.width / 2, y: height - UPGRADES.height, ...UPGRADES },
      // It has just been pressed when a tier begins, and is not back so soon.
      ...(arriving ? [] : [{ x: middle - CONSOLIDATE.width / 2, y: height - toConsolidate, width: CONSOLIDATE.width, height: toConsolidate, maybe: !selectConsolidation(state).ready }]),
    ],
    ...whereabouts(of, innerWidth, innerHeight, arriving),
  };
}

export function NarratorSurface() {
  const [said, setSaid] = useState<Said | null>(null);
  useEffect(() => {
    const show = (now: Said | null) => { setSaid(now); useStore.setState({ speaking: now?.of ?? '' }); };
    const narrator = new Narrator(show);
    const look = () => narrator.setPresent(document.visibilityState === 'visible' && !useStore.getState().activeModal);
    const touched = () => narrator.touched();
    look();
    const modals = useStore.subscribe((now, before) => now.activeModal !== before.activeModal && look());
    document.addEventListener('visibilitychange', look);
    window.addEventListener('pointerdown', touched);
    window.addEventListener('keydown', touched);
    return () => {
      narrator.stop();
      show(null);
      modals();
      document.removeEventListener('visibilitychange', look);
      window.removeEventListener('pointerdown', touched);
      window.removeEventListener('keydown', touched);
    };
  }, []);

  return (
    <>
      <p className="dfui-line-spoken" aria-live="polite">{said?.text}</p>
      {said && <Line key={said.text} {...said} />}
    </>
  );
}

function Line({ text, of, leaves }: Said) {
  const arrival = of === ARRIVAL;
  const style = !arrival ? 'dfui-line' : text.length > LONG ? 'dfui-line dfui-arrival dfui-long' : 'dfui-line dfui-arrival';
  const cover = useStore((s) => s.menuCover);
  const ruler = useRef<HTMLDivElement>(null);
  const [block, setBlock] = useState<(Block & Omit<Place<Block>, 'shape'>) | null>(null);
  const placed = useRef<Place<Block> & { picture: string }>(null);
  const leaving = leaves !== undefined;

  useLayoutEffect(() => {
    if (leaving) return;
    const place = () => {
      const room = around(of), before = placed.current;
      // The picture moves only with these. If it did not, a line in nobody's way stays too.
      const picture = [window.innerWidth, window.innerHeight, cover.bottom].join();
      if (before?.picture === picture && mayStay({ ...before.shape, x: before.x, y: before.y }, room)) return;
      const widths = (arrival ? ARRIVAL_WIDTHS : window.innerHeight <= LOW ? [WIDTH_IF_LOW, ...WIDTHS] : WIDTHS).map((w) => Math.min(w, room.free.width));
      // Once it is there it keeps the side its rows are set to, and the rows as long as they fit.
      // But not those it was squeezed into: a phone just turned upright has the column in it
      // for one moment more, and next to no room beside it.
      const keeps = before && before.shape.width <= room.free.width && before.shape.given >= Math.min(...widths);
      const shapes = keeps ? [before.shape] : widths.map((w) => setIn(ruler.current!, text, w));
      const { shape, ...where } = placeLine(shapes, { ...room, from: before });
      if (before) where.lean = before.lean;
      placed.current = { shape, ...where, picture };
      setBlock({ ...shape, ...where });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [text, of, arrival, cover, leaving]);

  // From wherever it is and however bright, also if it was fading already, only more slowly.
  const shown = useRef<HTMLDivElement>(null), fade = useRef<Animation>(null);
  useLayoutEffect(() => {
    if (!leaves || !shown.current) return;
    const { opacity, transform } = getComputedStyle(shown.current);
    fade.current?.cancel();
    fade.current = shown.current.animate([{ opacity, transform }, { opacity: 0, transform }], { duration: leaves, easing: 'ease-in', fill: 'forwards' });
  }, [leaves]);

  let after = 0;
  const speed = block ? (block.rows.reduce((sum, r) => sum + r.width, 0) + EDGE * block.em) / waveMs(text) : 1;
  const rows = block?.rows.map((r, i) => {
    const style = {
      transform: `translate(${(block.width - r.width) * block.lean}px, ${i * 1.35}em)`,
      '--after': `${after}ms`,
      '--takes': `${(r.width + EDGE * block.em) / speed}ms`,
    } as CSSProperties;
    after += r.width / speed;
    return { text: r.text, style };
  });

  return (
    <>
      <div ref={ruler} className={`${style} dfui-ruler`} aria-hidden />
      {block && rows && (
        <div
          ref={shown}
          className={style}
          style={{ width: block.width, height: block.height, transform: `translate(${Math.round(block.x)}px, ${Math.round(block.y)}px)` }}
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
