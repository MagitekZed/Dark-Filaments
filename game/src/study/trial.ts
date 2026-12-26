// study/trial.ts — the page on which T6 can be tried: it runs in real time, can be tapped, and plays the
// arrival and the crossing with their lines. Not the game: nothing has to be earned, nothing is saved.
//
// What is drawn: main.ts. Where the eye is: ways.ts. What a tap does: tapping.ts. Here is only what the page
// needs itself: what is bought and how it comes, the two moves in time, the lines, the menu's stand-in, the
// controls, and the sharpness.

import '../ui/chrome.css';
import '../ui/narrator.css';
import './trial.css';
import { fmtCost } from '../ui/format';
import { tellStylesheets } from '../ui/lessMovement';
import type { Around, Box } from '../ui/linePlace';
import { ARRIVAL_LINE, TEXTS, THRESHOLD, type CardText } from './cards';
import { DWARFS } from './dwarfs';
import { CARDS, ORDER, type Card } from './levels';
import { study, ways, type Look } from './main';
import { heardMs, Say, staysMs, type Fixed } from './say';

type Levels = Record<Card, number>;
const smooth = (t: number, a: number, b: number) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
const params = new URLSearchParams(location.search), byHand = params.get('manual') === '1';
const all = (n: (c: Card) => number) => Object.fromEntries(ORDER.map((c) => [c, n(c)])) as Levels;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, more: Partial<HTMLElementTagNameMap[K]> = {}, into?: Element) => { const e = Object.assign(document.createElement(tag), more); into?.append(e); return e; };
const root = document.documentElement, wide = () => innerWidth > innerHeight && innerWidth >= 560;

// ── what is bought, and how it comes ────────────────────────────────────────
/** Seconds for one level to come. */
const COMES: Partial<Record<Card, number>> = { 'Local Group Coupling': 3, 'Circumgalactic Medium': 4, 'Classical Novae': 0.2, 'Magellanic Clouds': 4, 'Dwarf Galaxies': 3, 'Magellanic Stream': 5, Triangulum: 6, 'NGC 604': 4, 'Tidal Streams': 5, 'Council of Giants': 3 };
const own = all(() => 0), growing = Object.fromEntries(ORDER.map((c) => [c, { from: 0, to: 0, t: 1, takes: 1 }])) as Record<Card, { from: number; to: number; t: number; takes: number }>;
const shown = (c: Card) => { const g = growing[c]; return g.from + (g.to - g.from) * smooth(g.t, 0, 1); };
function put(card: Card, level: number, atOnce = false): void {
  const g = growing[card], now = shown(card); own[card] = level;
  Object.assign(g, atOnce || level < now ? { from: level, to: level, t: 1, takes: 1 } : { from: now, to: level, t: 0, takes: (COMES[card] ?? 0.01) * Math.min(2, Math.sqrt(Math.max(1, level - now))) });
}
const tell = () => study.tap.own(own, DWARFS.map((d) => d.row));
const putAll = (to: Partial<Levels>, atOnce: boolean) => { for (const c of ORDER) put(c, to[c] ?? 0, atOnce); tell(); refresh(); };

// ── where the eye is ────────────────────────────────────────────────────────
/** `seconds`: at rest, how long already; on the way, how far. */
interface Move { seconds: number; from: number; said: number; still: boolean }
type Mode = { kind: 'P1'; seconds: number } | { kind: 'P2'; seconds: number } | ({ kind: 'arrive' } & Move) | ({ kind: 'cross' } & Move);
let mode: Mode = { kind: 'P1', seconds: 0 }, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The cards of the place beyond Andromeda come when the crossing's line could be read. */
let beyond = false, aside = false;
/** The picture goes dark and comes back as another. */
let blend: { t: number; takes: number; half: () => void; done?: () => void } | null = null;
const dark = el('div', { id: 'dark' }, document.body); dark.style.opacity = '0';
const through = (half: () => void, takes = 1.4, done?: () => void) => { if (blend && blend.t >= blend.takes / 2) blend.done?.(); blend = { t: blend && blend.t < blend.takes / 2 ? blend.t : 0, takes, half, done }; };
const moving = () => mode.kind === 'arrive' || mode.kind === 'cross' || blend !== null;

/** With less movement: three still pictures for the arrival, two for the crossing. */
const STILL = { arrive: { first: 1, change: 2, stands: 17, seconds: 21 }, cross: { change: 2, seconds: 2 } };
function black(): number {
  let k = 0;
  if (blend) k = 1 - Math.abs(1 - (2 * blend.t) / blend.takes);
  if ((mode.kind === 'arrive' || mode.kind === 'cross') && mode.still) {
    const t = mode.seconds, dip = (from: number, takes: number) => Math.max(0, 1 - Math.abs(1 - (2 * (t - from)) / takes));
    k = Math.max(k, mode.kind === 'cross' ? dip(0, 2) : Math.max(dip(STILL.arrive.first, 2), dip(STILL.arrive.stands + 2, 2)));
  }
  return smooth(k, 0, 1);
}

function picture(aspect: number): Look {
  const levels = Object.fromEntries(ORDER.map((c) => [c, shown(c)]));
  if (mode.kind === 'P1' || mode.kind === 'P2') return { ...(ways.rest(mode.kind, aspect, still ? 0 : mode.seconds) as Look), levels };
  const t = mode.seconds;
  if (mode.kind === 'cross') {
    if (mode.still) return { ...((t < 1 ? ways.rest('P1', aspect) : ways.rest('P2', aspect)) as Look), levels };
    return { ...(ways.cross(t, aspect, ways.rest('P1', aspect, mode.from)) as Look), levels };
  }
  // The arrival: first what T5 shows, then its five small galaxies go to their places and all the rest is there, too.
  const at = mode.still ? (t < STILL.arrive.first + 1 ? 0 : t < STILL.arrive.stands + 3 ? 26 : ways.ARRIVE.seconds) : t;
  const only5 = 1 - smooth(at, 0.4, 3.4), k = smooth(at, 3, 11);
  return { ...(ways.arrive(at, aspect) as Look), levels, t5: only5, slide: smooth(at, 3, 12.5), gains: { known: 1 - only5, small: k, dwarfs: k, 'large-cloud': k, 'small-cloud': k, 'ic-10': k, 'ngc-6822': k, giants: k } };
}

// ── the narrator ────────────────────────────────────────────────────────────
const say = new Say();
let line: { of: Card | 'arrival'; heardAt: number; endsAt: number } | null = null, now = 0;
/** The next one comes when the last has gone and it was quiet for a moment, as in the game (ui/narrator.ts). */
let quietUntil = 0;
const due: Card[] = [];
function silence(ms = 900): void { due.length = 0; if (line) quietUntil = now + ms / 1000; line = null; say.leave(ms); }

/** Where the arrival's and the crossing's line stand: always at the same place in the picture. */
function fixed(of: 'arrival' | 'Andromeda'): Fixed {
  const [w, h] = [innerWidth, innerHeight], phone = h > w;
  if (of === 'arrival') return h < 500 ? { x: w / 2, y: 0.6 * h, widest: 560 } : phone ? { x: w / 2, y: 0.565 * h, widest: Math.min(560, w - 44) } : { x: w / 2, y: 0.592 * h, widest: Math.min(860, w - 80) };
  if (phone) { const { scale, y } = roomOver(cover().bottom); return { x: 0.495 * w, y: 0.527 * h * scale + y, lean: 0, widest: 0.47 * w }; }
  // Never under the open list.
  const free = w - cover().right, widest = h < 500 ? Math.min(420, 0.5 * free) : Math.min(620, 0.46 * w, 0.56 * free);
  return { x: Math.min(0.6 * w, free - 28 - widest / 2), y: (h < 500 ? 0.64 : 0.66) * h, widest, ...(h < 500 ? {} : { sentences: true }) };
}
/** A ring of balls in a galaxy's disc: how far out, how many, how large. */
function disc(name: 'andromeda' | 'triangulum' | 'milky-way', far: number, many: number, size: number) {
  const { at, axis } = study.things[name], cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const some = cross(axis, Math.abs(axis[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0]), k0 = Math.hypot(...some), long = some.map((x) => x / k0), side = cross(axis, long);
  return Array.from({ length: many }, (_, i) => { const a = (i / many) * 6.2832, x = Math.cos(a) * far, z = Math.sin(a) * far; return study.circle(at.map((p, k) => p + long[k] * x + side[k] * z), size); });
}
/** What a purchase line speaks of, in the scene. */
function thingOf(card: Card): Array<{ x: number; y: number; r: number }> {
  const P = study.places, c = study.circle;
  // The first three speak of Andromeda, or of its light: beside it, where there is room for that.
  if (innerWidth > innerHeight && ['Local Group Coupling', 'Circumgalactic Medium', 'Classical Novae'].includes(card)) return [c(study.things.andromeda.at, 6), ...disc('andromeda', 9.5, 14, 3.2)];
  if (card === 'Local Group Coupling') return [c(P.hydrogen[0].at, 1.3 * P.hydrogen[0].size)];
  if (card === 'Magellanic Clouds') return P.clouds.map((p, i) => c(p, i ? 2.4 : 3.4));
  if (card === 'Dwarf Galaxies') return [c(P.dwarfs[0].at, 1.6 * P.dwarfs[0].size)];
  if (card === 'Magellanic Stream') return P.clouds.map((p) => c(p, 2.2));
  if (card === 'Triangulum') return [c(study.things.triangulum.at, 5.2)];
  if (card === 'NGC 604') return [c(P.ngc604, 1.4)];
  if (card === 'Tidal Streams') return P.tidal[0].line.map((p) => c(p, 0.9));
  if (card === 'Council of Giants') return [c(P.giants[0].at, P.giants[0].size)];
  return [];
}
function around(card: Card): { widths: number[]; around: Around } {
  const { right, bottom } = cover(), [w, h] = [innerWidth, innerHeight], m = 24, c = study.circle, T = study.things;
  const foot = document.getElementById('controls')!.getBoundingClientRect(), under = foot.height ? Math.max(56, h - bottom - foot.top + 8) : 56;
  const never = [c([0, 0, 0], 2.4), ...disc('milky-way', 4.4, 12, 1.3), c(study.places.clouds[0], 3.2), c(study.places.clouds[1], 2.2)], heart = [c(T.andromeda.at, 4), ...disc('andromeda', 5, 10, 3), ...(own.Triangulum ? [c(T.triangulum.at, 3)] : [])];
  const box = (q: { x: number; y: number; r: number }): Box => ({ x: q.x - q.r, y: q.y - q.r, width: 2 * q.r, height: 2 * q.r });
  const free = { x: m, y: m, width: w - right - 2 * m, height: h - bottom - m - under };
  return {
    widths: (h <= 500 ? [440, 340, 250] : w < 600 && TEXTS.find((t) => t.name === card)!.line.length < 90 ? [340, 250, 190] : [340, 250]).map((x) => Math.min(x, free.width)),
    around: { free, seen: { x: m, y: m, width: w - 2 * m, height: free.height }, thing: thingOf(card), later: [], heart,
      taken: [...never.map(box), { x: 0, y: 0, width: w < 600 ? 230 : 330, height: w < 600 ? 104 : 116 }, { x: w - right - 76, y: 0, width: 76, height: 76 }, { x: w - right - 230, y: h - bottom - (bottom ? 40 : 60), width: 230, height: bottom ? 40 : 60 }] },
  };
}
const placeOf = (of: Card | 'arrival') => (of === 'arrival' || of === 'Andromeda' ? fixed(of) : around(of));
function speak(of: Card | 'arrival', breaths: readonly string[], kind = ''): void {
  const text = breaths.join(' '); say.begin(breaths, kind, placeOf(of));
  line = { of, heardAt: now + heardMs(text) / 1000, endsAt: now + staysMs(text) / 1000 };
}
function narrate(): void {
  if (line && (now >= line.endsAt || (due.length > 0 && now >= line.heardAt))) { const ms = line.of === 'arrival' || line.of === 'Andromeda' ? 3500 : 2600; say.leave(ms); line = null; quietUntil = now + (ms + 1200) / 1000; }
  if (!line && due.length && !moving() && now >= quietUntil) { const card = due.shift()!; speak(card, [TEXTS.find((c) => c.name === card)!.line]); }
}

// ── buying ──────────────────────────────────────────────────────────────────
const need = (c: Card) => own[c] >= CARDS[c];
/** Which cards are in the list. Andromeda's comes when the Clouds and the small galaxies are complete and each of the
 *  first three is begun, for their lines are true only before the crossing. The last four come after it. */
function there(c: Card): boolean {
  if (c === 'Andromeda') return own.Andromeda > 0 || (need('Magellanic Clouds') && need('Dwarf Galaxies') && own['Local Group Coupling'] > 0 && own['Circumgalactic Medium'] > 0 && own['Classical Novae'] > 0);
  if (c === 'Triangulum' || c === 'Tidal Streams') return beyond;
  if (c === 'NGC 604' || c === 'Council of Giants') return beyond && need('Triangulum');
  return true;
}
function buy(card: Card): void {
  if (need(card) || moving() || !there(card)) return;
  if (card === 'Andromeda') return cross();
  const level = own[card] + 1; put(card, level); tell(); note(card, level);
  if (level === 1) due.push(card);
  if (card === 'Classical Novae') study.flare(level - 1);
  if (card === 'Dwarf Galaxies') study.tap.bought(DWARFS[level - 1].row);
  if (card === 'Magellanic Clouds') { study.tap.bought('large-cloud'); }
  if (card === 'Triangulum') study.tap.bought('triangulum');
  refresh();
}
const next = () => TEXTS.find((c) => !need(c.name) && there(c.name));

// ── the two moves ───────────────────────────────────────────────────────────
/** The controls nearly vanish while the view moves. They come up again only for a hand that asks for them. */
let awake = 0;
const wake = () => { if (!aside || now - began < 1.2) return; root.classList.add('t6-awake'); clearTimeout(awake); awake = window.setTimeout(() => root.classList.remove('t6-awake'), 2500); };
addEventListener('pointermove', (e) => { if (e.movementX || e.movementY) wake(); }); addEventListener('pointerdown', wake); addEventListener('keydown', wake);
let began = -9;
const start = (kind: 'arrive' | 'cross', from = 0) => { study.tap.clear(); (document.activeElement as HTMLElement | null)?.blur(); root.classList.remove('t6-awake'); began = now; mode = { kind, seconds: 0, from, said: 0, still }; aside = true; root.classList.add('t6-aside'); refresh(); };
function arrive(): void { silence(500); aside = true; root.classList.add('t6-aside'); refresh(); through(() => { beyond = false; putAll({}, true); start('arrive'); }); }
/** What one has by then, if nothing or little was bought here: what its card waits for, and a good part of the rest. */
const BY_THEN: Partial<Levels> = { 'Local Group Coupling': 5, 'Circumgalactic Medium': 12, 'Classical Novae': 4, 'Magellanic Clouds': 1, 'Dwarf Galaxies': 8 };
function crossNow(): void {
  const had = ORDER.some((c) => own[c] < (BY_THEN[c] ?? 0)); silence(500);
  const go = () => { for (const c of ORDER) if (own[c] < (BY_THEN[c] ?? 0)) put(c, BY_THEN[c]!, mode.kind !== 'P1'); tell(); };
  if (mode.kind === 'P1' && !blend && !own.Andromeda) { go(); waitThen(had ? 3.2 : 0.2, cross); }
  else through(() => { beyond = false; for (const c of ORDER) if (['Andromeda', 'Triangulum', 'NGC 604', 'Council of Giants'].includes(c)) put(c, 0, true); mode = { kind: 'P1', seconds: 0 }; go(); refresh(); }, 1.4, () => waitThen(1.2, cross));
}
function cross(): void {
  if (mode.kind !== 'P1') return;
  silence(700); const from = mode.seconds; put('Andromeda', 1); tell(); note('Andromeda', 1); start('cross', from);
}
let waits: { left: number; go: () => void } | null = null;
const waitThen = (seconds: number, go: () => void) => { waits = { left: seconds, go }; };
const settle = (kind: 'P1' | 'P2') => { mode = { kind, seconds: 0 }; if (line?.of === 'arrival') { line = null; say.leave(600); } };
const back = () => { aside = false; root.classList.remove('t6-aside'); refresh(); if (menuOpen) placeAgain(); };

function advance(dt: number): void {
  now += dt;
  for (const c of ORDER) { const g = growing[c]; if (g.t < 1) g.t = Math.min(1, g.t + dt / g.takes); }
  if (waits && (waits.left -= dt) <= 0) { const { go } = waits; waits = null; go(); }
  if (blend) { const was = blend; const before = was.t; was.t += dt; if (before < was.takes / 2 && was.t >= was.takes / 2) was.half(); if (was.t >= was.takes && blend === was) { blend = null; was.done?.(); refresh(); } }
  mode.seconds += dt;
  if (mode.kind === 'arrive') {
    const t = mode.seconds, at = mode.still ? { first: 3.2, second: 7.5, leaves: STILL.arrive.stands + 1, ends: STILL.arrive.seconds } : { first: ways.ARRIVE.line[0], second: ways.ARRIVE.line[1], leaves: ways.ARRIVE.line[2], ends: ways.ARRIVE.seconds };
    // Not if the picture is already going dark for something else: the line would outlive its move.
    if (!mode.said && t >= at.first && !blend) { mode.said = 1; speak('arrival', ARRIVAL_LINE, 't6-arrival'); line!.endsAt = line!.heardAt = Infinity; }
    if (mode.said === 1 && t >= at.second && !blend) { mode.said = 2; say.breath(1); }
    if (mode.said === 2 && t >= at.leaves) { mode.said = 3; say.leave(mode.still ? 900 : 3500); line = null; }
    if (t >= at.ends) { settle('P1'); back(); }
  } else if (mode.kind === 'cross') {
    const seconds = mode.still ? STILL.cross.seconds : ways.CROSS.seconds, first = mode.still ? 2.4 : ways.CROSS.line;
    if (!mode.said && mode.seconds >= first && !blend) {
      mode.said = 1; const text = TEXTS.find((c) => c.name === 'Andromeda')!.line; speak('Andromeda', [text], 't6-crossing');
      // What stands on the screen comes back, and the cards that lie beyond, when it can have been read once.
      waitThen(heardMs(text) / 1000, () => { beyond = true; back(); });
    }
    if (mode.seconds >= Math.max(seconds, first + 0.1)) settle('P2');
  }
  narrate();
}

// ── the menu's stand-in, with the real cards ────────────────────────────────
let menuOpen = false;
const menu = el('section', { className: 'dfui-menu', ariaLabel: 'Upgrades' }, document.body), list = el('div', { className: 'dfui-menu-cards' }, menu);
el('h2', { className: 'dfui-menu-place', textContent: 'Local Group' }, list);
const cards = new Map(TEXTS.map((c) => [c.name, makeCard(c)]));
function makeCard(c: CardText) {
  const card = el('button', { type: 'button', className: 'dfui-card dfui-affordable' }), name = el('span', { className: 'dfui-card-name', textContent: c.name }, card), row = el('span', { className: 'dfui-card-row' }, card);
  const level = el('span', { className: 'dfui-card-level' }, row), cost = el('span', { className: 'dfui-card-cost' }, row); el('span', { textContent: c.text }, el('span', { className: 'dfui-card-desc' }, card));
  card.addEventListener('click', () => buy(c.name)); return { card, name, level, cost, small: 0 };
}
function refresh(): void {
  for (const c of TEXTS) {
    const q = cards.get(c.name)!, full = need(c.name), here = there(c.name);
    if (here !== q.card.isConnected) { if (here) { const after = TEXTS.slice(0, TEXTS.indexOf(c)).reverse().find((x) => cards.get(x.name)!.card.isConnected); (after ? cards.get(after.name)!.card : list.firstElementChild!).after(q.card); } else q.card.remove(); }
    q.level.textContent = `Level ${own[c.name]}`; q.card.classList.toggle('dfui-affordable', !full); q.cost.classList.toggle('dfui-terminal', full);
    const [number, ...rest] = (full ? (c.levels === 1 ? 'Owned' : 'Maxed') : fmtCost(c.cost * c.growth ** own[c.name])).split(' ');
    q.cost.replaceChildren(number, ...(rest.length ? [el('span', { className: 'dfui-unit', textContent: ' ' + rest.join(' ') })] : []));
    clearTimeout(q.small); if (full) q.small = window.setTimeout(() => q.card.classList.add('dfui-small'), byHand ? 0 : 1200); else q.card.classList.remove('dfui-small');
  }
  const open = menuOpen && !aside; menu.classList.toggle('dfui-open', open); root.classList.toggle('t6-list-open', open && !wide());
  const { right, bottom } = cover(); root.style.setProperty('--column', `${right}px`); root.style.setProperty('--list', `${bottom}px`);
  const busy = moving() || waits !== null, n = next(); buttons.next.disabled = busy || !n; buttons.next.textContent = n || busy ? 'Next purchase' : 'All is bought';
  buttons.cross.disabled = mode.kind === 'cross'; buttons.arrive.disabled = mode.kind === 'arrive' && !blend;
  for (const [b, on] of [[buttons.menu, menuOpen], [buttons.still, still], [buttons.speed, speedOn]] as const) b.setAttribute('aria-pressed', String(on));
}
function cover() { if (!menuOpen || aside) return { right: 0, bottom: 0 }; const { offsetWidth: right, offsetHeight: bottom } = menu; return right < innerWidth ? { right, bottom: 0 } : { right: 0, bottom }; }
/** Over the low list of a phone the picture moves up, as scene/stage/room.ts does it. */
let room = 0;
function roomOver(bottom: number) {
  const h = innerHeight, from = 0.03 * h, to = 0.86 * h, end = h - bottom - 20, top = 84, scale = bottom ? Math.min(1, (end - top) / (to - from)) : 1;
  return { scale, x: (innerWidth * (1 - scale)) / 2, y: bottom ? (top + end - scale * (from + to)) / 2 : 0 };
}
function makeRoom(dt: number): void {
  const { bottom } = cover(), wanted = bottom > 0; room = Math.min(1, Math.max(0, room + (still ? (wanted ? 1 : -1) : (wanted ? dt : -dt) / 0.7)));
  if (!room) return ways.room();
  const full = roomOver(menu.offsetHeight), e = room ** 3 * (room * (room * 6 - 15) + 10);
  ways.room(1 + (full.scale - 1) * e, full.x * e, full.y * e);
}

// ── the controls ────────────────────────────────────────────────────────────
const controls = el('div', { id: 'controls' }), noteLine = el('div', { id: 'note' }, controls), button = (id: string, text: string, press: () => void) => { const b = el('button', { type: 'button', id, textContent: text }, controls); b.addEventListener('click', press); return b; };
let speedOn = false, noteUntil = 0;
const buttons = {
  arrive: button('arrive', 'From Tier 5 to Tier 6', arrive),
  cross: button('cross', 'Buy Andromeda', () => { if (mode.kind !== 'cross') crossNow(); }),
  next: button('next', 'Next purchase', () => { const n = next(); if (n) buy(n.name); }),
  all: button('all', 'Everything', () => { silence(500); waits = null; const go = () => { beyond = true; putAll(CARDS, mode.kind !== 'P2'); }; if (mode.kind === 'P2' && !blend) { go(); back(); } else through(() => { go(); study.tap.clear(); settle('P2'); back(); }); plain('Everything is bought'); }),
  start: button('start', 'From the start', () => { silence(500); waits = null; through(() => { beyond = false; study.tap.clear(); putAll({}, true); settle('P1'); back(); }); plain('Nothing is bought'); }),
  menu: button('menu', 'Upgrades', () => { menuOpen = !menuOpen; refresh(); window.setTimeout(placeAgain, 380); }),
  still: button('still', 'Less movement', () => { still = !still; study.calm(still); tellStylesheets(still ? 'on' : 'off'); refresh(); }),
  speed: button('speed-switch', 'Speed', () => { speedOn = !speedOn; speed.hidden = !speedOn; refresh(); }),
  more: button('more', 'More', () => { root.classList.toggle('t6-more'); buttons.more.setAttribute('aria-pressed', String(root.classList.contains('t6-more'))); }),
  hide: button('hide', 'Hide', () => root.classList.add('t6-hidden')),
  show: button('show', 'Controls', () => root.classList.remove('t6-hidden')),
};
const speed = el('div', { id: 'speed', hidden: true }, controls);
document.body.append(controls);
function plain(text: string): void { noteLine.textContent = text; noteLine.style.opacity = '1'; noteUntil = now + 5; }
const note = (card: Card, level: number) => plain(CARDS[card] === 1 ? card : `${card}, level ${level} of ${CARDS[card]}`);
const placeAgain = () => { if (line) say.place(placeOf(line.of)); };

// ── a tap ───────────────────────────────────────────────────────────────────
let words = 3, lastTap = -99, lastWord = -99;
study.canvas.addEventListener('pointerdown', (e) => {
  if (moving() || (e.pointerType === 'mouse' && e.button > 0)) return;
  const finger = e.pointerType !== 'mouse'; study.tap.touch(e.clientX, e.clientY, finger);
  // The word at the finger: at the first few, and again after a pause.
  if (now - lastTap >= 60) words = Math.max(words, 1);
  if (words > 0 && (now - lastTap >= 0.5 || now - lastWord >= 0.9)) { words--; lastWord = now; document.querySelector('.dfui-click-verb')?.remove(); const w = el('div', { className: 'dfui-click-verb', textContent: 'Gather' }, document.body); Object.assign(w.style, { position: 'fixed', zIndex: '5', left: `${Math.min(innerWidth - 36, Math.max(36, e.clientX))}px`, top: `${Math.max(48, e.clientY - (finger ? 48 : 14))}px` }); }
  lastTap = now;
});

// ── sharpness: a slow device gets a less sharp picture, never an emptier one ──
const sharpest = () => Math.min(2, Math.max(1, devicePixelRatio || 1)), LEAST = 0.7, SLOW = 1000 / 42;
let share = 1, freeze = 2.5, tried: { was: number; ms: number } | null = null, gaveUp = false, frames: number[] = [], shownAt = 0, seen = { n: 0, since: 0, worst: 0 };
const pixels = () => Math.max(LEAST, Math.min(sharpest(), +(sharpest() * share).toFixed(2)));
function watch(ms: number, stamp: number): void {
  seen.n++; seen.worst = Math.max(seen.worst, ms);
  if (speedOn && stamp - shownAt > 1000) { const s = (stamp - seen.since) / 1000; speed.textContent = `${Math.round(seen.n / s)} pictures a second, the longest took ${Math.round(seen.worst)} ms. Sharpness ${pixels().toFixed(2)} of ${sharpest().toFixed(2)}${gaveUp ? ', and less would not be faster' : ''}. Window ${innerWidth} x ${innerHeight}`; shownAt = stamp; seen = { n: 0, since: stamp, worst: 0 }; }
  if (stamp - seen.since > 4000) seen = { n: 0, since: stamp, worst: 0 };
  if (ms > 250) { frames = []; return; }
  if ((freeze -= ms / 1000) > 0) return;
  if (frames.push(ms) < 75) return;
  const middle = frames.sort((a, b) => a - b)[37]; frames = [];
  // Some browsers show no more than 30 pictures a second to save power. Then less sharpness helps nothing.
  if (tried) { if (middle > 0.93 * tried.ms) { share = tried.was; gaveUp = true; } tried = null; freeze = 1; if (gaveUp) return; }
  if (middle > SLOW && !gaveUp && pixels() > LEAST) { tried = { was: share, ms: middle }; share *= 0.8; freeze = 1; }
}

// ── one frame ───────────────────────────────────────────────────────────────
function frame(dt: number): void {
  const { width, height, pixels: had } = study.size, want = byHand ? +(params.get('dpr') ?? 1) : pixels();
  if (innerWidth > 1 && innerHeight > 1 && (width !== innerWidth || height !== innerHeight || had !== want)) {
    study.resize(innerWidth, innerHeight, want); if (width !== innerWidth || height !== innerHeight) { freeze = Math.max(freeze, 1); refresh(); requestAnimationFrame(placeAgain); }
  }
  advance(dt); makeRoom(dt); ways.frame(picture(innerWidth / innerHeight), dt);
  dark.style.opacity = black().toFixed(3); if (noteUntil && now > noteUntil) { noteLine.style.opacity = '0'; noteUntil = 0; }
}
let last = 0;
function run(stamp: number): void {
  const ms = stamp - last; last = stamp;
  // A slow frame slows a move and skips nothing.
  frame(Math.min(0.05, Math.max(0, ms / 1000))); watch(ms, stamp); requestAnimationFrame(run);
}

// ── begin ───────────────────────────────────────────────────────────────────
const message = document.getElementById('message')!;
study.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); message.textContent = 'The graphics card let go of the picture. Please load the page again.'; message.classList.remove('gone'); });
study.calm(still); if (still) tellStylesheets('on');
// Everything is drawn once before anybody sees it, so that no purchase and no move begins with a jerk.
for (const look of [{ ...ways.restOfT5(1), t5: 1, levels: {} }, { ...ways.rest('P2', 1), levels: CARDS }, { ...ways.rest('P1', 1), levels: {} }]) ways.frame(look as Look, 0);
putAll({}, true); const at = params.get('at'); if (at === 'all') { putAll(CARDS, true); beyond = true; settle('P2'); refresh(); }
message.classList.add('gone');
if (!byHand) requestAnimationFrame((t) => { last = seen.since = t; run(t); });

/** For the scripts that test the page and take its pictures. */
const trial = {
  frame, own, ORDER, buy, put: (levels: Partial<Levels>, place: 'P1' | 'P2', seconds = 0) => { silence(0); say.end(); blend = null; waits = null; beyond = place === 'P2'; putAll(levels, true); settle(place); mode.seconds = seconds; back(); },
  start: (kind: 'arrive' | 'cross', levels: Partial<Levels>, t = 0) => { silence(0); say.end(); blend = null; waits = null; beyond = false; putAll(levels, true); start(kind); mode.seconds = t; },
  speak: (card: Card) => { say.end(); line = null; speak(card, [TEXTS.find((c) => c.name === card)!.line], card === 'Andromeda' ? 't6-crossing' : ''); },
  menu: (open: boolean) => { menuOpen = open; refresh(); }, get mode() { return { ...mode, blend: blend?.t ?? null, waits: waits?.left ?? null, line: line?.of ?? null, text: say.text, black: black() }; }, still: (on: boolean) => { if (on !== still) buttons.still.click(); },
  filled: () => TEXTS.reduce((s, c) => s + c.line_ * own[c.name], 0) / THRESHOLD, get sharp() { return { share, pixels: pixels(), gaveUp }; }, watch, placeAgain,
};
(window as unknown as { __trial: typeof trial }).__trial = trial;
