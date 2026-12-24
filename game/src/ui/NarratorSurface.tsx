// ui/NarratorSurface.tsx — ephemeral fading narrator lines (scaffold §3 G5).
//
// ── Two-voice UI rule: this is the FADING NARRATOR register ──────────────
// Two ephemeral surfaces, both narrator prose ("we"), both fading (never
// persistent):
//   1. Tier-up line — fires on a tier-up (off selectRecentTierUp). Centered,
//      top-third, large serif italic. Uses the LOCKED authored lines in
//      narratorLines.ts; tiers without a locked line show nothing.
//   2. First-purchase fade-in — fires the first time an upgrade is purchased
//      (off selectRecentPurchase), or at every level for upgrades with a line
//      per level (rule in narratorQueue.ts). Smaller, offset slot. Uses the
//      engine's authored flavor via getUpgradeFlavor (this is the
//      relocation the flavor-relocation rule calls for — the narrator-voice
//      flavor moves off the persistent card to a one-time fade-in).
//
// Engine dedup note (flavor-relocation rule "engine dedups against idle
// interjection scheduling"): both fire from one-shot snapshot riders that the
// worker clears after the next snapshot, but a rider can appear on more than one
// snapshot before clearing, so we dedup by a stable key (from->to for tier-up;
// name@tier:level for purchases) and queue lines so two rapid events do not
// overlap; who speaks next is decided in narratorQueue.ts. v0.1 has no
// idle-interjection scheduler yet; when one lands it shares this queue.
//
// NO new authoring (§11): tier-up lines come from narratorLines.ts (locked),
// first-purchase lines from the engine's authored fields. Missing → nothing.

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { UPGRADES } from '../engine';
import type { Upgrade } from '../engine';
import { storeApi, useStore } from '../store';
import { selectRecentPurchase, selectRecentTierUp } from '../store/selectors';
import { shellAwaited } from '../scene/components/solar/solarNow';
import { tierUpLineFor } from './narratorLines';
import { addLine, holdFor, lineForPurchase, purchaseKey, type NarratorLine } from './narratorQueue';

// ─── Timing. The holds are the shortest; a long line stays longer (holdFor). ──
const TIER_UP_FADE_IN_MS = 1500;
const TIER_UP_HOLD_MS = 8000;
const TIER_UP_FADE_OUT_MS = 5000;

const FP_FADE_IN_MS = 800;
const FP_HOLD_MS = 6000;
const FP_FADE_OUT_MS = 3000;
const FP_QUEUE_GAP_MS = 500;
// The mass and rate readouts end above this. No line starts higher, so a long one
// grows down the sky rather than up into the numbers.
const UNDER_READOUTS_PX = 120;
const ARRIVAL_TOP = `clamp(${UNDER_READOUTS_PX}px, 15%, 160px)`;
// How fast a purchase line leaves when a tier arrival needs the surface.
const YIELD_FADE_MS = 500;
// On a phone, held either way, the open upgrade sheet covers most of the sky, so
// purchase lines wait for it to close.
const SHEET_COVERS_TO_WIDTH_PX = 768;
const SHEET_COVERS_TO_HEIGHT_PX = 600;
const AFTER_SHEET_MS = 250;
// Magnetosphere speaks of a shell around the Earth, which rises once the Earth comes
// into the picture. Its line waits for that, but not for ever.
const WAITS_FOR_THE_EARTH = 'Magnetosphere';
const LOOK_AGAIN_MS = 250;
const WAIT_AT_MOST_MS = 18000;

// First-purchase slots — all in the top third, above the open sheet on a wide
// screen. The top row hangs from under the readouts, like the arrival lines; the
// others are centered on their height, unless that would lift them into the
// readouts. Each upgrade hashes deterministically to one slot. Slots are EDGE-PINNED
// (a margin in from the left or right edge, text aligned to that edge) rather
// than center-anchored: a center-anchored fixed-width box overflowed off the
// left/right edge on narrow portrait viewports (the line read "…rged particles"
// instead of "Charged particles"). Edge-pinning + a vw-capped max-width keeps the
// whole line on-screen at any width while preserving the scattered placement.
const CENTERED_BELOW_READOUTS = (percent: number) => ({
  top: `${percent}%`,
  transform: `translateY(max(-50%, calc(${UNDER_READOUTS_PX}px - ${percent}dvh)))`,
});
const FP_POSITIONS: Array<{ top: string; side: 'left' | 'right'; transform?: string }> = [
  { top: ARRIVAL_TOP, side: 'left' },
  { top: ARRIVAL_TOP, side: 'right' },
  { ...CENTERED_BELOW_READOUTS(26), side: 'left' },
  { ...CENTERED_BELOW_READOUTS(26), side: 'right' },
  { ...CENTERED_BELOW_READOUTS(33), side: 'left' },
  { ...CENTERED_BELOW_READOUTS(33), side: 'right' },
];

// T4's galactic center sits upper left, and these are bought to be seen there.
// Their lines keep to the right so they never cover what they describe.
const SPEAKS_FROM_THE_RIGHT = new Set(['Galactic Bulge', 'Sagittarius B2', 'Active Nucleus']);

// T2's first Wolf-Rayet star shines in the top quarter of a phone's sky, on any side.
// Its line hangs below it.
const HAS_ITS_OWN_PLACE: Record<string, (typeof FP_POSITIONS)[number]> = {
  'Wolf-Rayet Star': { top: '27%', side: 'right' },
};

function slotForKey(key: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  }
  // Right-hand slots are the odd ones.
  if (SPEAKS_FROM_THE_RIGHT.has(key)) return (h % (FP_POSITIONS.length / 2)) * 2 + 1;
  return h % FP_POSITIONS.length;
}

const UPGRADE_BY_NAME = new Map<string, Upgrade>(UPGRADES.map((u) => [u.name, u]));

type Phase = 'fading-in' | 'hold' | 'fading-out' | 'yielding' | 'idle';

/** True while new purchase lines should wait for the sheet to close. */
const sheetCovers = () =>
  storeApi.getState().sheetOpen &&
  (window.innerWidth <= SHEET_COVERS_TO_WIDTH_PX || window.innerHeight <= SHEET_COVERS_TO_HEIGHT_PX);

export function NarratorSurface() {
  const recentTierUp = useStore(useShallow(selectRecentTierUp));
  const recentPurchase = useStore(useShallow(selectRecentPurchase));

  // The last event heard. The riders can repeat while they ride, then go null,
  // so forgetting on null lets a new universe speak its lines again.
  const heardTierUpRef = useRef<string | null>(null);
  const heardPurchaseRef = useRef<string | null>(null);
  const queueRef = useRef<NarratorLine[]>([]);
  const playingRef = useRef(false);
  const timersRef = useRef<number[]>([]);
  const waitingSinceRef = useRef<number | null>(null);

  const [active, setActive] = useState<NarratorLine | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const activeRef = useRef<NarratorLine | null>(null);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  }, []);

  // playNext recurses to drain the queue. The recursion goes through a ref so
  // the callback does not reference itself before declaration (the chained
  // setTimeout reads playNextRef.current, set once below).
  const playNextRef = useRef<() => void>(() => {});

  const playNext = useCallback(() => {
    const covered = sheetCovers();
    const waits = (line: NarratorLine) => {
      if (line.kind === 'arrival') return false;
      if (covered) return true;
      if (line.source !== WAITS_FOR_THE_EARTH || !shellAwaited()) return false;
      waitingSinceRef.current ??= Date.now();
      return Date.now() - waitingSinceRef.current < WAIT_AT_MOST_MS;
    };
    // Under the sheet the shell cannot begin either, so that time does not count.
    if (covered || !queueRef.current.some((line) => line.source === WAITS_FOR_THE_EARTH)) waitingSinceRef.current = null;
    const next = queueRef.current.find((line) => !waits(line));
    if (!next) {
      playingRef.current = false;
      activeRef.current = null;
      setActive(null);
      setPhase('idle');
      clearTimers();
      if (!covered && queueRef.current.length > 0) {
        timersRef.current.push(window.setTimeout(() => playNextRef.current(), LOOK_AGAIN_MS));
      }
      return;
    }
    queueRef.current = queueRef.current.filter((line) => line !== next);
    clearTimers();
    playingRef.current = true;
    activeRef.current = next;
    setActive(next);
    setPhase('fading-in');
    const tierUp = next.kind === 'arrival';
    const fadeIn = tierUp ? TIER_UP_FADE_IN_MS : FP_FADE_IN_MS;
    const hold = holdFor(next.text, tierUp ? TIER_UP_HOLD_MS : FP_HOLD_MS);
    const fadeOut = tierUp ? TIER_UP_FADE_OUT_MS : FP_FADE_OUT_MS;
    timersRef.current.push(window.setTimeout(() => setPhase('hold'), fadeIn));
    timersRef.current.push(window.setTimeout(() => setPhase('fading-out'), fadeIn + hold));
    timersRef.current.push(
      window.setTimeout(() => playNextRef.current(), fadeIn + hold + fadeOut + FP_QUEUE_GAP_MS),
    );
  }, [clearTimers]);

  // Keep the recursion target current (set in an effect, not during render).
  useEffect(() => {
    playNextRef.current = playNext;
  }, [playNext]);

  // An arrival line belongs to the transition playing right now, so it does not
  // wait for a purchase line to finish: one mid-screen bows out quickly.
  const speak = useCallback(
    (line: NarratorLine) => {
      queueRef.current = addLine(queueRef.current, line);
      if (!playingRef.current) {
        playNext();
      } else if (line.kind === 'arrival' && activeRef.current?.kind !== 'arrival') {
        clearTimers();
        setPhase('yielding');
        timersRef.current.push(window.setTimeout(() => playNextRef.current(), YIELD_FADE_MS));
      }
    },
    [playNext, clearTimers],
  );

  // The sheet closed: anything it was holding back can start.
  const sheetOpen = useStore((st) => st.sheetOpen);
  useEffect(() => {
    if (sheetOpen) return;
    const t = window.setTimeout(() => {
      if (!playingRef.current && queueRef.current.length > 0) playNextRef.current();
    }, AFTER_SHEET_MS);
    return () => window.clearTimeout(t);
  }, [sheetOpen]);

  // Another universe has taken this one's place (its clock went back): the lines
  // still waiting, and the one on screen, belong to the old one.
  useEffect(
    () =>
      storeApi.subscribe((s, before) => {
        if ((s.snapshot?.tickCount ?? 0) >= (before.snapshot?.tickCount ?? 0)) return;
        clearTimers();
        queueRef.current = [];
        playNextRef.current();
      }),
    [clearTimers],
  );

  // Tier-up → the locked authored line (if one exists for that tier).
  useEffect(() => {
    if (!recentTierUp) {
      heardTierUpRef.current = null;
      return;
    }
    const key = `${recentTierUp.fromTier}->${recentTierUp.toTier}`;
    if (heardTierUpRef.current === key) return;
    heardTierUpRef.current = key;
    const text = tierUpLineFor(recentTierUp.toTier);
    if (text) speak({ text, source: 'arrival', kind: 'arrival' });
  }, [recentTierUp, speak]);

  // Purchase → the engine's authored flavor line (if this purchase speaks).
  useEffect(() => {
    if (!recentPurchase) {
      heardPurchaseRef.current = null;
      return;
    }
    const key = purchaseKey(recentPurchase);
    if (heardPurchaseRef.current === key) return;
    heardPurchaseRef.current = key;
    const upgrade = UPGRADE_BY_NAME.get(recentPurchase.name);
    const text = lineForPurchase(upgrade, recentPurchase);
    if (text) speak({ text, source: recentPurchase.name, kind: upgrade?.maxLevels === 1 ? 'named' : 'stackable' });
  }, [recentPurchase, speak]);

  // Cleanup timers on unmount.
  useEffect(() => () => clearTimers(), [clearTimers]);

  // Fades are written straight to the element. React cannot do this one: the line
  // has to be drawn at 0 before it is told to go to 1, or the browser sees no
  // change to animate and the text simply appears.
  const lineRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = lineRef.current;
    if (!el || !active) return;
    const arrival = active.kind === 'arrival';
    const fadeTo = (opacity: number, ms: number, ease: string) => {
      el.style.transition = `opacity ${ms}ms ${ease}`;
      el.style.opacity = String(opacity);
    };
    if (phase === 'fading-in') {
      el.style.transition = 'none';
      el.style.opacity = '0';
      void el.offsetWidth; // makes the browser take the 0 into account
      fadeTo(1, arrival ? TIER_UP_FADE_IN_MS : FP_FADE_IN_MS, 'ease-out');
    } else if (phase === 'fading-out') {
      fadeTo(0, arrival ? TIER_UP_FADE_OUT_MS : FP_FADE_OUT_MS, 'ease-in');
    } else if (phase === 'yielding') {
      fadeTo(0, YIELD_FADE_MS, 'ease-out');
    }
  }, [active, phase]);

  if (!active) return null;

  const tierUp = active.kind === 'arrival';
  const pos = tierUp ? null : (HAS_ITS_OWN_PLACE[active.source] ?? FP_POSITIONS[slotForKey(active.source)]);
  // A long arrival at full size would cover the scene it announces on a phone.
  const arrivalSize = active.text.length > 120 ? 'clamp(20pt, 5.6vw, 26pt)' : '26pt';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        // Under the chrome (4), so an opening sheet slides over a line, not under it.
        zIndex: 3,
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      aria-hidden
    >
      <div
        ref={lineRef}
        style={{
          position: 'absolute',
          top: tierUp ? ARRIVAL_TOP : pos!.top,
          left: tierUp ? '50%' : pos!.side === 'left' ? '6%' : undefined,
          right: tierUp ? undefined : pos!.side === 'right' ? '6%' : undefined,
          transform: tierUp ? 'translateX(-50%)' : pos!.transform,
          maxWidth: tierUp ? '720px' : 'min(340px, 62vw)',
          width: tierUp ? '88%' : undefined,
          textAlign: tierUp ? 'center' : pos!.side,
          fontFamily: "'Cormorant Garamond', 'Cormorant', Georgia, serif",
          fontWeight: 400,
          fontStyle: 'italic',
          fontSize: tierUp ? arrivalSize : '16pt',
          lineHeight: 1.35,
          textWrap: 'balance', // no word left alone on a last row
          color: tierUp ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.85)',
          WebkitTextStroke: tierUp ? '0.4px rgba(0,0,0,0.55)' : '0.3px rgba(0,0,0,0.45)',
          paintOrder: 'stroke fill',
          textShadow: 'var(--df-glow)',
        }}
      >
        {active.text}
      </div>
    </div>
  );
}
