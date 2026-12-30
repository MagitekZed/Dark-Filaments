// ui/NarratorSurface.tsx — the narrator's fading lines on the screen (visual-design §7).
//
// Who speaks and when is narrator.ts. Here a line is broken into rows, given its place
// (linePlace.ts), lit by one wave of light (narrator.css) and faded out. It stands still. It
// moves only while it is there and not yet fading: with the picture, if the window changes or
// a phone's list opens or closes, and otherwise only out of the way of the column. If a phone is
// turned the picture is another one at once, and so the line is set anew.
//
// A line can come in more than one breath. Its place is that of the whole line from the start, so
// what stands there does not move when the rest comes.
//
// The narrator's voice is serif and italic, fades, and is never kept on the screen (Two-voice
// UI rule).

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { useStore } from '../store';
import { selectConsolidation, selectTier } from '../store/selectors';
import { TIER_OF_MOVES, type MoveName } from '../scene/moves/moveState';
import { roomFor } from '../scene/stage/room';
import { whereabouts } from '../scene/whereabouts';
import { atSpot, LOW, placeLine, spotFor, staysAt, type Box, type Place, type Spot } from './linePlace';
import { holdsBack, Narrator, type Said } from './narrator';
import { ARRIVAL, breathsOf, waveMs } from './narratorQueue';
import './narrator.css';

/** How wide a line may be, in pixels: the one that finds the better place is taken. */
const WIDTHS = [340, 250], ARRIVAL_WIDTHS = [720, 560];
/** In em, for the line of T6's arrival when the view rests already: its first breath takes three rows or four. */
const SETTLED_WIDTHS = [13.2, 9.5];
/** On a phone, where something has to stay whole beside it, narrower, too. */
const WIDTH_BESIDE = 190;
/** In a window as low as a phone held sideways, few rows can matter more. */
const WIDTHS_IF_LOW = [440, 380, 340, 300, 250];
/** An arrival's line with more letters than this has smaller ones. */
const LONG = 120;
/** The soft edge of the wave and the room beside the letters, in em (narrator.css). */
const EDGE = 8.8;
/** From row to row, and what comes on top of that between two breaths, in em. */
const ROW = 1.35, BREATH = 0.35;

interface Row {
  text: string;
  width: number;
  /** In em from the top. */
  top: number;
  /** Which breath it comes with, from 0. */
  breath: number;
}
export interface Block {
  rows: Row[];
  /** The width it was given. */
  given: number;
  width: number;
  height: number;
  /** Pixels of an em. */
  em: number;
}
/** `there`: so many of its breaths had come when it had to break into other rows. These are there
 *  at once, without another wave. `atOnce`: it does not slide to where it is now. */
type Shown = Block & Omit<Place<Block>, 'shape'> & { there: number; atOnce: boolean };

const widestOf = (rows: readonly Row[]) => Math.max(...rows.map((r) => r.width));

/** The rows a line breaks into, as the browser sets it in at most this width. A new breath begins
 *  a row, and if asked for every sentence. */
export function setIn(ruler: HTMLElement, text: string, widest: number, sentences = false): Block {
  ruler.style.maxWidth = `${widest}px`;
  const rows: Row[] = [];
  let next = 0;
  breathsOf(text).forEach((words, breath) => {
    if (breath) next += BREATH;
    for (const part of sentences ? words.replaceAll('. ', '.\n').split('\n') : [words]) {
      ruler.replaceChildren(...part.split(' ').flatMap((word) => [Object.assign(document.createElement('span'), { textContent: word }), ' ']));
      let top = -Infinity, left = 0;
      for (const word of ruler.querySelectorAll('span')) {
        const box = word.getBoundingClientRect();
        if (box.top > top + 4) {
          rows.push({ text: '', width: 0, top: next, breath });
          next += ROW;
          left = box.left;
        }
        top = box.top;
        const row = rows[rows.length - 1];
        row.text += (row.text && ' ') + word.textContent;
        row.width = box.right - left;
      }
    }
  });
  const em = parseFloat(getComputedStyle(ruler).fontSize);
  return { rows, given: widest, width: widestOf(rows), height: next * em, em };
}

/** Browsers even out the rows only of short texts. A long one is set narrower for as long as it needs
 *  no more rows, so that no word is left alone on the last. */
export function setEvenly(ruler: HTMLElement, text: string, widest: number): Block {
  let best = setIn(ruler, text, widest);
  for (let width = widest - 6; width > 0.62 * widest && best.rows[best.rows.length - 1].width < 0.45 * best.width; width -= 6) {
    const next = setIn(ruler, text, width);
    if (next.rows.length > best.rows.length) break;
    best = next;
  }
  return best;
}

/** In the place made for it. */
const setAtSpot = (ruler: HTMLElement, text: string, { widest, sentences }: Spot): Block =>
  sentences || breathsOf(text).length > 1 ? setIn(ruler, text, widest, sentences) : setEvenly(ruler, text, widest);

/** During a move the menu is away, and is back, or opened again, while the crossing's line still
 *  stands. So a column has its room from the start, or the line would break into other rows while
 *  it is read, or go across the picture. Only a phone held sideways has no such room to spare. */
function columnWidth(): number {
  const { innerWidth, innerHeight } = window, menu = document.getElementById('upgrade-menu')!.offsetWidth;
  return menu < innerWidth && (innerHeight > LOW || useStore.getState().menuOpen) ? menu : 0;
}

function spotOf(move: MoveName): Spot {
  const { innerWidth, innerHeight } = window, state = useStore.getState(), { bottom } = state.menuCover, column = columnWidth();
  const room = bottom ? roomFor(selectTier(state), innerWidth, innerHeight, bottom) : { scale: 1, x: 0, y: 0 };
  return spotFor(move, innerWidth, innerHeight, column, room);
}

/** After a phone was turned its list becomes a column, or the other way round, within so many ms. */
const TURNS_MS = 500, SOON_MS = 60;

const MARGIN = 24;
/** The places of what stands at the edges (chrome.css), wherever it is right now: it may be
 *  on its way there. The settings wheel, the long number, "Upgrades", and above that
 *  Consolidate, which may come at any time, in T1 with a line under it. Beside the column of a
 *  phone held sideways the number is under the wheel. */
const WHEEL = 76, NUMBER = { width: 230, height: 150, overMenu: 40, ifLow: 60 }, UNDER_WHEEL = { y: WHEEL, width: 150, height: 40 };
const UPGRADES = { width: 160, height: 56, ifLow: 48 };
const CONSOLIDATE = { width: 300, height: 52, line: 24 };
/** What stands in the middle, with the line under Consolidate, and its distance from the column. */
const WIDEST = 230, BESIDE_COLUMN = 8, NARROW = 1200;
/** At least so far from the numbers at the top: a row that begins closer to them reads on from them. */
const BESIDE_NUMBERS = 40;

function around(of: string, arriving: boolean): Parameters<typeof placeLine>[1] & { narrow?: boolean } {
  const { innerWidth, innerHeight } = window, state = useStore.getState(), cover = state.menuCover;
  const width = innerWidth - cover.right, height = innerHeight - cover.bottom;
  const low = innerHeight <= LOW, under = cover.bottom ? 54 : Math.min(120, Math.max(56, 0.18 * height));
  const numberHigh = cover.bottom ? NUMBER.overMenu : low ? NUMBER.ifLow : NUMBER.height, upgradesHigh = low ? UPGRADES.ifLow : UPGRADES.height;
  const number = cover.right && low && innerWidth < NARROW ? UNDER_WHEEL : { y: height - numberHigh, width: NUMBER.width, height: numberHigh };
  const middle = Math.min(innerWidth / 2, width - BESIDE_COLUMN - WIDEST / 2);
  // Of T6's line the last quarter is one card. Until that is nearly complete no line has to keep clear of Consolidate.
  const { value, threshold, ready } = selectConsolidation(state), comes = !arriving && (ready || selectTier(state) !== 6 || value > 0.9 * threshold);
  const toConsolidate = under + CONSOLIDATE.height + (selectTier(state) === 1 ? CONSOLIDATE.line : 0);
  const readouts = [...document.querySelectorAll('.dfui-mass, .dfui-stats')].map((el): Box => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x: x - BESIDE_NUMBERS, y: y - 10, width: width + 2 * BESIDE_NUMBERS, height: height + 20 };
  });
  return {
    free: { x: MARGIN, y: MARGIN, width: width - 2 * MARGIN, height: height - 2 * MARGIN },
    seen: { x: MARGIN, y: MARGIN, width: innerWidth - 2 * MARGIN, height: height - 2 * MARGIN },
    taken: [
      ...readouts,
      { x: width - WHEEL, y: 0, width: WHEEL, height: WHEEL },
      { x: width - number.width, ...number },
      { x: middle - UPGRADES.width / 2, y: height - upgradesHigh, width: UPGRADES.width, height: upgradesHigh },
      // It has just been pressed when a tier begins, and is not back so soon.
      ...(!comes ? [] : [{ x: middle - CONSOLIDATE.width / 2, y: height - toConsolidate, width: CONSOLIDATE.width, height: toConsolidate, maybe: !ready }]),
    ],
    ...whereabouts(of, innerWidth, innerHeight, arriving),
  };
}

export function NarratorSurface() {
  const [said, setSaid] = useState<Said | null>(null);
  useEffect(() => {
    const show = (now: Said | null) => { setSaid(now); useStore.setState({ speaking: holdsBack(now) }); };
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
      <p className="dfui-line-spoken" aria-live="polite">
        {said && breathsOf(said.text).slice(0, said.breaths).map((breath) => <span key={breath}>{breath} </span>)}
      </p>
      {said && <Line key={said.text} {...said} />}
    </>
  );
}

const STYLE_OF: Record<MoveName, string> = { arrival: 'dfui-line dfui-high-point', crossing: 'dfui-line dfui-crossed' };

function Line({ text, of, level, breaths = 1, move, leaves }: Said) {
  // T6's arrival has a move of its own. If that is not to be seen any more, the view has settled beside
  // Andromeda, and the line stands there as any other.
  const settled = !move && of === ARRIVAL && level === TIER_OF_MOVES, arrival = of === ARRIVAL && !settled;
  const style = move ? STYLE_OF[move] : settled ? 'dfui-line dfui-settled' : !arrival ? 'dfui-line' : text.length > LONG ? 'dfui-line dfui-arrival dfui-long' : 'dfui-line dfui-arrival';
  const cover = useStore((s) => s.menuCover);
  const ready = useStore((s) => selectConsolidation(s).ready);
  const ruler = useRef<HTMLDivElement>(null);
  const [block, setBlock] = useState<Shown | null>(null);
  const come = useRef(0);
  const placed = useRef<Place<Block> & { picture: string }>(null), upright = useRef<boolean>(null), turned = useRef(-Infinity);
  const leaving = leaves !== undefined;

  useLayoutEffect(() => {
    if (leaving) return;
    const put = (shape: Block, where: Omit<Place<Block>, 'shape'>) => setBlock((was) => {
      const same = was?.rows.map((r) => r.text).join() === shape.rows.map((r) => r.text).join();
      return { ...shape, ...where, there: was && !same ? come.current : (was?.there ?? 0), atOnce: justTurned() };
    });
    const justTurned = () => performance.now() - turned.current < TURNS_MS;
    const place = () => {
      const stands = window.innerHeight > window.innerWidth;
      if (upright.current === !stands) turned.current = performance.now();
      upright.current = stands;
      if (move) {
        const spot = spotOf(move), shape = setAtSpot(ruler.current!, text, spot);
        // On the smallest phones it would reach down to the number and the label above the open list.
        const bottom = cover.bottom ? window.innerHeight - cover.bottom - NUMBER.overMenu : undefined;
        put(shape, { ...atSpot(spot, shape, window.innerWidth, bottom), lean: spot.lean });
        return;
      }
      const room = around(of, arrival), before = justTurned() ? null : placed.current;
      if (settled) room.free.width = Math.min(room.free.width, window.innerWidth - columnWidth() - 2 * MARGIN);
      // The picture moves only with these. If it did not, a line in nobody's way stays, too, or goes
      // down a little.
      const picture = [window.innerWidth, window.innerHeight, cover.bottom].join();
      const y = before?.picture === picture ? staysAt({ ...before.shape, x: before.x, y: before.y }, room) : null;
      if (before && y !== null) {
        if (y !== before.y) put(before.shape, (placed.current = { ...before, y }));
        return;
      }
      const beside = room.narrow && window.innerHeight > window.innerWidth ? [WIDTH_BESIDE] : [];
      const em = parseFloat(getComputedStyle(ruler.current!).fontSize);
      const widths = (arrival ? ARRIVAL_WIDTHS : settled ? SETTLED_WIDTHS.map((w) => w * em) : window.innerHeight <= LOW ? WIDTHS_IF_LOW : [...WIDTHS, ...beside]).map((w) => Math.min(w, room.free.width));
      // Once it is there it keeps the side its rows are set to, and the rows as long as they fit.
      // But not those it was squeezed into: a phone just turned upright has the column in it
      // for one moment more, and next to no room beside it.
      const keeps = before && (!settled || before.shape.em === em) && before.shape.width <= room.free.width && before.shape.given >= Math.min(...widths);
      const shapes = keeps ? [before.shape] : widths.map((w) => (w === WIDTH_BESIDE ? setEvenly : setIn)(ruler.current!, text, w));
      const { shape, ...where } = placeLine(shapes, { ...room, from: before });
      if (before) where.lean = before.lean;
      placed.current = { shape, ...where, picture };
      put(shape, where);
    };
    let again = 0;
    const resized = () => {
      place();
      // The camera of an earlier tier has not been told yet.
      window.clearTimeout(again);
      if (justTurned()) again = window.setTimeout(place, SOON_MS);
    };
    place();
    window.addEventListener('resize', resized);
    return () => {
      window.clearTimeout(again);
      window.removeEventListener('resize', resized);
    };
  }, [text, of, arrival, settled, move, cover, ready, leaving]);
  useEffect(() => { come.current = breaths; }, [breaths]);

  // From wherever it is and however bright, also if it was fading already, only more slowly.
  const shown = useRef<HTMLDivElement>(null), fade = useRef<Animation>(null);
  useLayoutEffect(() => {
    if (!leaves || !shown.current) return;
    const { opacity, transform } = getComputedStyle(shown.current);
    fade.current?.cancel();
    fade.current = shown.current.animate([{ opacity, transform }, { opacity: 0, transform }], { duration: leaves, easing: 'ease-in', fill: 'forwards' });
  }, [leaves]);

  // Each breath is one wave of its own.
  const rows = block && breathsOf(text).slice(0, breaths).flatMap((words, breath) => {
    const own = block.rows.filter((r) => r.breath === breath);
    const speed = (own.reduce((sum, r) => sum + r.width, 0) + EDGE * block.em) / waveMs(words);
    let after = 0;
    return own.map((r) => {
      const style = {
        transform: `translate(${(block.width - r.width) * block.lean}px, ${r.top}em)`,
        '--after': breath < block.there ? '-60s' : `${after}ms`,
        '--takes': `${(r.width + EDGE * block.em) / speed}ms`,
      } as CSSProperties;
      after += r.width / speed;
      return { text: r.text, style };
    });
  });

  return (
    <>
      <div ref={ruler} className={`${style} dfui-ruler`} aria-hidden />
      {block && rows && (
        <div
          ref={shown}
          className={style}
          style={{ width: block.width, height: block.height, transform: `translate(${Math.round(block.x)}px, ${Math.round(block.y)}px)`, ...(block.atOnce && { transition: 'none' }) }}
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
