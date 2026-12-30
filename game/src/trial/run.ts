// trial/run.ts — the story as it runs: the page tells it what was pressed, the frame loop how much time has gone, and
// whoever shows something of it hears of what has changed.
//
// The address can ask for things (? or, where a page takes no question mark, #, both as a=b&c=d):
//   at=snap&t=6      a still picture of any moment: bought0 to bought6, calm, rest, line, warning, snap, after, ember, and seconds
//   taps=0.3,0.4,20  in a still picture: so many taps into the mist there (shares of the window). More places after a ;
//   go=1             with `at`: it goes on from there        list=1    with the open list of cards
//   less=1           less movement        sound=0   without sound        share=0.7   how sharp it is drawn, 1 for all of it
//   warning, waits, shapley, away, takes, mist, thread, tap, group, hold    as in the panel (away, mist, thread and tap: 1 is 100 percent)

import { create } from 'zustand';
import { asksForAgain, asksForDay, asksForStart, begin, lineOf, momentOf, offers, on, RECOMMENDED, step, type Adjust, type Event, type Meanwhile, type Stage, type Story } from './story';
import type { LineName } from './words';

const asked = new URLSearchParams([location.search.slice(1), location.hash.slice(1)].filter(Boolean).join('&'));
const number = (name: string): number | undefined => {
  const n = Number(asked.get(name) || NaN);
  return Number.isFinite(n) ? n : undefined;
};

// ── what the owner has chosen in the panel ──────────────────────────────────

const KEPT = 'dark-filaments:thread';
function kept(): Partial<Adjust> {
  try {
    const all = JSON.parse(localStorage.getItem(KEPT)!) as Partial<Adjust>;
    return Object.fromEntries(Object.keys(RECOMMENDED).flatMap((key) => (Number.isFinite(all[key as keyof Adjust]) ? [[key, all[key as keyof Adjust]]] : [])));
  } catch {
    return {}; // nothing was kept, or this browser keeps nothing
  }
}
const inTheAddress = Object.fromEntries(Object.keys(RECOMMENDED).flatMap((key) => (number(key) === undefined ? [] : [[key, Math.max(0, number(key)!)]])));

export function adjust(change: Partial<Adjust>): void {
  const now = { ...useTrial.getState().adjust, ...change };
  useTrial.setState({ adjust: now });
  try {
    localStorage.setItem(KEPT, JSON.stringify(now));
  } catch {
    // It holds until the page is closed.
  }
}

// ── a still picture ─────────────────────────────────────────────────────────

export const asksForMoment = asked.get('at');
export const isStill = asksForMoment !== null && !asked.has('go');
export const asksForShare = number('share') ?? (isStill ? 1 : undefined);
export const asksForTaps = (asked.get('taps') ?? '').split(';').filter(Boolean).map((one) => one.split(',').map(Number));
export const asksForList = asked.has('list');
export const asksForLess = asked.has('less') && asked.get('less') !== '0';

// ── the story ───────────────────────────────────────────────────────────────

/** What the page shows of it. */
interface Trial {
  /** The picture has come up. */
  ready: boolean;
  /** Something is missing that the picture cannot do without. */
  fault: string | null;
  stage: Stage;
  bought: number;
  /** The next card is within reach. */
  offers: boolean;
  line: { name: LineName; fades: number } | null;
  day: boolean;
  again: boolean;
  start: boolean;
  adjust: Adjust;
  sound: boolean;
  /** Its file has come, as far as anybody knows. */
  music: boolean;
  /** Frames a second and how sharp, once somebody wants to know. */
  rate: string | null;
}
export const useTrial = create<Trial>(() => ({
  ready: false, fault: null, stage: 'gather', bought: 0, offers: true, line: null, day: false, again: false, start: false,
  adjust: { ...RECOMMENDED, ...(isStill ? {} : kept()), ...inTheAddress }, sound: asked.get('sound') !== '0' && !isStill, music: true, rate: null,
}));

let now: Story = begin();
export const story = (): Story => now;

function publish(): void {
  const { stage, bought } = now, was = useTrial.getState(), line = lineOf(now, was.adjust), day = asksForDay(now), again = asksForAgain(now), start = asksForStart(now), offered = offers(now);
  const sameLine = line?.name === was.line?.name && line?.fades === was.line?.fades;
  if (stage === was.stage && bought === was.bought && offered === was.offers && day === was.day && again === was.again && start === was.start && sameLine) return;
  useTrial.setState({ stage, bought, offers: offered, day, again, start, line: line && { name: line.name, fades: line.fades } });
}

export function tell(event: Event): void {
  if (isStill) return;
  now = on(now, event);
  publish();
}
/** Before the first frame that is seen. `each`: the seconds just before the asked moment, for whatever in the picture goes
 *  on from one frame to the next. */
export function setOut(each: (s: Story) => void, before: number): void {
  now = (asksForMoment && momentOf(asksForMoment, number('t') ?? 0, useTrial.getState().adjust, each, before)) || begin();
  publish();
}
export function goOn(dt: number, meanwhile: Meanwhile): Story {
  if (!isStill) {
    now = step(now, dt, useTrial.getState().adjust, meanwhile);
    publish();
  }
  return now;
}
