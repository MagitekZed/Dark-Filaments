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
// overlap. Arrival lines go ahead of queued purchase lines. v0.1 has no idle-interjection scheduler yet; when one lands it shares
// this queue.
//
// NO new authoring (§11): tier-up lines come from narratorLines.ts (locked),
// first-purchase lines from the engine's authored fields. Missing → nothing.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { UPGRADES } from '../engine';
import type { Upgrade } from '../engine';
import { useStore } from '../store';
import { selectRecentPurchase, selectRecentTierUp } from '../store/selectors';
import { tierUpLineFor } from './narratorLines';
import { lineForPurchase, purchaseKey } from './narratorQueue';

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

// First-purchase slots — all in the top 38% so they never overlap the upgrade
// sheet. Each upgrade hashes deterministically to one slot. Slots are EDGE-PINNED
// (a margin in from the left or right edge, text aligned to that edge) rather
// than center-anchored: a center-anchored fixed-width box overflowed off the
// left/right edge on narrow portrait viewports (the line read "…rged particles"
// instead of "Charged particles"). Edge-pinning + a vw-capped max-width keeps the
// whole line on-screen at any width while preserving the scattered placement.
const FP_POSITIONS: Array<{ top: string; side: 'left' | 'right' }> = [
  { top: '14%', side: 'left' },
  { top: '14%', side: 'right' },
  { top: '26%', side: 'left' },
  { top: '26%', side: 'right' },
  { top: '37%', side: 'left' },
  { top: '37%', side: 'right' },
];

function slotForKey(key: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < key.length; i++) {
    h = Math.imul(h ^ key.charCodeAt(i), 16777619) >>> 0;
  }
  return h % FP_POSITIONS.length;
}

const UPGRADE_BY_NAME = new Map<string, Upgrade>(UPGRADES.map((u) => [u.name, u]));

type Phase = 'fading-in' | 'hold' | 'fading-out' | 'yielding' | 'idle';

interface QueuedLine {
  text: string;
  slot: number;       // FP slot index; -1 = tier-up (centered, large)
}

export function NarratorSurface() {
  const recentTierUp = useStore(useShallow(selectRecentTierUp));
  const recentPurchase = useStore(useShallow(selectRecentPurchase));

  // The last event heard. The riders can repeat while they ride, then go null,
  // so forgetting on null lets a new universe speak its lines again.
  const heardTierUpRef = useRef<string | null>(null);
  const heardPurchaseRef = useRef<string | null>(null);
  const queueRef = useRef<QueuedLine[]>([]);
  const playingRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  const [active, setActive] = useState<QueuedLine | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const activeRef = useRef<QueuedLine | null>(null);

  const clearTimers = useCallback(() => {
    for (const t of timersRef.current) window.clearTimeout(t);
    timersRef.current = [];
  }, []);

  // playNext recurses to drain the queue. The recursion goes through a ref so
  // the callback does not reference itself before declaration (the chained
  // setTimeout reads playNextRef.current, set once below).
  const playNextRef = useRef<() => void>(() => {});

  const playNext = useCallback(() => {
    const next = queueRef.current.shift();
    if (!next) {
      playingRef.current = false;
      activeRef.current = null;
      setActive(null);
      setPhase('idle');
      return;
    }
    playingRef.current = true;
    activeRef.current = next;
    setActive(next);
    setPhase('fading-in');
    const tierUp = next.slot === -1;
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
  }, []);

  // Keep the recursion target current (set in an effect, not during render).
  useEffect(() => {
    playNextRef.current = playNext;
  }, [playNext]);

  const enqueue = useCallback(
    (line: QueuedLine) => {
      queueRef.current.push(line);
      if (!playingRef.current) playNext();
    },
    [playNext],
  );

  // An arrival line belongs to the transition playing right now, so it does not
  // wait behind purchase lines from the tier being left (seven Galactic Bulge
  // lines alone would hold it for over a minute). Those are dropped, like any
  // line the player misses; one mid-screen bows out quickly.
  const announceArrival = useCallback(
    (text: string) => {
      const line: QueuedLine = { text, slot: -1 };
      queueRef.current = [...queueRef.current.filter((l) => l.slot === -1), line];
      if (!playingRef.current) {
        playNext();
      } else if (activeRef.current?.slot !== -1) {
        clearTimers();
        setPhase('yielding');
        timersRef.current.push(window.setTimeout(() => playNextRef.current(), YIELD_FADE_MS));
      }
    },
    [playNext, clearTimers],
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
    if (text) announceArrival(text);
  }, [recentTierUp, announceArrival]);

  // Purchase → the engine's authored flavor line (if this purchase speaks).
  useEffect(() => {
    if (!recentPurchase) {
      heardPurchaseRef.current = null;
      return;
    }
    const key = purchaseKey(recentPurchase);
    if (heardPurchaseRef.current === key) return;
    heardPurchaseRef.current = key;
    const text = lineForPurchase(
      UPGRADE_BY_NAME.get(recentPurchase.name),
      recentPurchase,
      useStore.getState().snapshot?.levels ?? {},
    );
    if (text) enqueue({ text, slot: slotForKey(recentPurchase.name) });
  }, [recentPurchase, enqueue]);

  // Cleanup timers on unmount.
  useEffect(() => () => clearTimers(), [clearTimers]);

  if (!active) return null;

  const tierUp = active.slot === -1;
  const fadeInMs = tierUp ? TIER_UP_FADE_IN_MS : FP_FADE_IN_MS;
  const fadeOutMs = tierUp ? TIER_UP_FADE_OUT_MS : FP_FADE_OUT_MS;
  const pos = tierUp ? null : FP_POSITIONS[active.slot];

  const opacity =
    phase === 'fading-in' || phase === 'fading-out' || phase === 'yielding' ? 0 : 1;
  const transition =
    phase === 'fading-in'
      ? `opacity ${fadeInMs}ms ease-out`
      : phase === 'fading-out'
        ? `opacity ${fadeOutMs}ms ease-in`
        : phase === 'yielding'
          ? `opacity ${YIELD_FADE_MS}ms ease-out`
          : 'none';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 8,
        userSelect: 'none',
        WebkitUserSelect: 'none',
      }}
      aria-hidden
    >
      <div
        style={{
          position: 'absolute',
          top: tierUp ? ARRIVAL_TOP : pos!.top,
          left: tierUp ? '50%' : pos!.side === 'left' ? '6%' : undefined,
          right: tierUp ? undefined : pos!.side === 'right' ? '6%' : undefined,
          transform: tierUp ? 'translateX(-50%)' : 'translateY(-50%)',
          maxWidth: tierUp ? '720px' : 'min(340px, 62vw)',
          width: tierUp ? '88%' : undefined,
          textAlign: tierUp ? 'center' : pos!.side,
          fontFamily: "'Cormorant Garamond', 'Cormorant', Georgia, serif",
          fontWeight: 400,
          fontStyle: 'italic',
          fontSize: tierUp ? '26pt' : '16pt',
          lineHeight: 1.35,
          color: tierUp ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.85)',
          WebkitTextStroke: tierUp ? '0.4px rgba(0,0,0,0.55)' : '0.3px rgba(0,0,0,0.45)',
          paintOrder: 'stroke fill',
          opacity,
          transition,
        }}
        ref={(el) => {
          // Kick the fade-in transition: paint at 0, then rAF to the target.
          if (el && phase === 'fading-in') {
            requestAnimationFrame(() => {
              el.style.opacity = '1';
            });
          }
        }}
      >
        {active.text}
      </div>
    </div>
  );
}
