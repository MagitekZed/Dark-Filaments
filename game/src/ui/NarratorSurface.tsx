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
import { useStore } from '../store';
import { selectRecentPurchase, selectRecentTierUp } from '../store/selectors';
import { shellAwaited } from '../scene/components/solar/solarNow';
import { tierUpLineFor } from './narratorLines';
import { addLine, lineForPurchase, purchaseKey, type NarratorLine } from './narratorQueue';

// ─── Timing (absorbed from spike T2NarratorSurface) ──────────────────────
const TIER_UP_FADE_IN_MS = 1500;
const TIER_UP_HOLD_MS = 8000;
const TIER_UP_FADE_OUT_MS = 5000;
const TIER_UP_TOTAL_MS = TIER_UP_FADE_IN_MS + TIER_UP_HOLD_MS + TIER_UP_FADE_OUT_MS;

const FP_FADE_IN_MS = 800;
const FP_HOLD_MS = 6000;
const FP_FADE_OUT_MS = 3000;
const FP_TOTAL_MS = FP_FADE_IN_MS + FP_HOLD_MS + FP_FADE_OUT_MS;
const FP_QUEUE_GAP_MS = 500;
// Arrival lines hang from just under the mass and rate readouts, so a longer
// line grows down the sky rather than up into the numbers.
const ARRIVAL_TOP = 'clamp(112px, 15%, 160px)';
// How fast a purchase line leaves when a tier arrival needs the surface.
const YIELD_FADE_MS = 500;
// On a phone the open upgrade sheet covers most of the sky, so purchase lines
// wait for it to close.
const SHEET_COVERS_BELOW_PX = 768;
const AFTER_SHEET_MS = 250;
// Magnetosphere speaks of a shell around the Earth, which rises once the Earth comes
// into the picture. Its line waits for that, but not for ever.
const WAITS_FOR_THE_EARTH = 'Magnetosphere';
const LOOK_AGAIN_MS = 250;
const WAIT_AT_MOST_MS = 18000;

// First-purchase slots — all in the top third, above the open sheet on a wide
// screen. The top row hangs from under the readouts, like the arrival lines. Each upgrade hashes deterministically to one slot. Slots are EDGE-PINNED
// (a margin in from the left or right edge, text aligned to that edge) rather
// than center-anchored: a center-anchored fixed-width box overflowed off the
// left/right edge on narrow portrait viewports (the line read "…rged particles"
// instead of "Charged particles"). Edge-pinning + a vw-capped max-width keeps the
// whole line on-screen at any width while preserving the scattered placement.
const FP_POSITIONS: Array<{ top: string; side: 'left' | 'right'; hangs?: boolean }> = [
  { top: ARRIVAL_TOP, side: 'left', hangs: true },
  { top: ARRIVAL_TOP, side: 'right', hangs: true },
  { top: '26%', side: 'left' },
  { top: '26%', side: 'right' },
  { top: '33%', side: 'left' },
  { top: '33%', side: 'right' },
];

// T4's galactic center sits upper left, and these are bought to be seen there.
// Their lines keep to the right so they never cover what they describe.
const SPEAKS_FROM_THE_RIGHT = new Set(['Galactic Bulge', 'Sagittarius B2', 'Active Nucleus']);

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
const sheetCovers = () => useStore.getState().sheetOpen && window.innerWidth <= SHEET_COVERS_BELOW_PX;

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
    const hold = tierUp ? TIER_UP_HOLD_MS : FP_HOLD_MS;
    const total = tierUp ? TIER_UP_TOTAL_MS : FP_TOTAL_MS;
    timersRef.current.push(window.setTimeout(() => setPhase('hold'), fadeIn));
    timersRef.current.push(window.setTimeout(() => setPhase('fading-out'), fadeIn + hold));
    timersRef.current.push(
      window.setTimeout(() => {
        timersRef.current.push(window.setTimeout(() => playNextRef.current(), FP_QUEUE_GAP_MS));
      }, total),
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
  const pos = tierUp ? null : FP_POSITIONS[slotForKey(active.source)];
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
          transform: tierUp ? 'translateX(-50%)' : pos!.hangs ? undefined : 'translateY(-50%)',
          maxWidth: tierUp ? '720px' : 'min(340px, 62vw)',
          width: tierUp ? '88%' : undefined,
          textAlign: tierUp ? 'center' : pos!.side,
          fontFamily: "'Cormorant Garamond', 'Cormorant', Georgia, serif",
          fontWeight: 400,
          fontStyle: 'italic',
          fontSize: tierUp ? arrivalSize : '16pt',
          lineHeight: 1.35,
          color: tierUp ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.85)',
          WebkitTextStroke: tierUp ? '0.4px rgba(0,0,0,0.55)' : '0.3px rgba(0,0,0,0.45)',
          paintOrder: 'stroke fill',
          // The dark glow of visual-design §7: nothing over black sky, and what
          // keeps the letters whole over a bright arm or galaxy.
          textShadow: '0 0 0.3em rgba(0,0,0,0.9), 0 0 0.8em rgba(0,0,0,0.7), 0 0 1.5em rgba(0,0,0,0.5)',
        }}
      >
        {active.text}
      </div>
    </div>
  );
}
