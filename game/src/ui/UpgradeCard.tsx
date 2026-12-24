// ui/UpgradeCard.tsx — PROSE-FIRST upgrade card (scaffold §3 G5).
//
// ── LOAD-BEARING: the prose-first rule ──────────────────────────────────
// EXACTLY FOUR content fields and nothing else:
//   1. name         — real-cosmology term (from UPGRADES).
//   2. clinical desc — one-line clinical register (Two-voice UI). NO first or
//                      second person, no editorializing, no agency.
//   3. cost          — cost of the NEXT purchase (or "Maxed" / "Owned").
//   4. level         — current owned level.
// A finished card shrinks to one row, its name and that word, and keeps its place
// (UpgradeMenu says when).
// FORBIDDEN (exhaustively): efficiency badges, MPS/MPC/AC summaries, ROI,
// speed multipliers, completion %, sort/best-buy/recommended markers, synergy
// indicators, max-buy/multi-buy buttons, tooltips revealing numeric effects.
// None of those appear here.
//
// AFFORDABILITY GLOW carve-out: a single subtle "within reach" warmth — the
// .dfui-affordable class warms the top hairline + the cost color. It is (a)
// subtle warmth, not pulse/blink; (b) IDENTICAL for every affordable card with
// no cost / best-buy differentiation; (c) a static state class, not animated
// past the first-affordable moment. The CSS transition on `color` is a one-shot
// fade as the card crosses into affordability, never a loop.
//
// CLINICAL DESCRIPTION SOURCE: the engine's `desc` fields are narrator-voice
// prose — that is the FADING register
// and relocates to the first-purchase NarratorSurface line, NOT the persistent
// card. The persistent clinical one-liners live in ui/clinicalDescriptions.ts
// (the CLINICAL register — no first/second person, no agency) and are rendered
// here. The two registers do not cross. T1–T4 are written; an upgrade with no
// clinical entry shows no text — we never invent prose or borrow the narrator line.
//
// Tapping an affordable card fires sendBuy(name). A maxed/owned card is inert.

import type { Upgrade } from '../engine';
import { cost } from '../engine';
import { sendBuy } from '../workers/engineClient';
import { Amount } from './Amount';
import { fmtCost } from './format';
import { clinicalDescFor } from './clinicalDescriptions';

interface UpgradeCardProps {
  upgrade: Upgrade;
  level: number;
  affordable: boolean;
  /** Finished, and shrunk to one row. */
  small: boolean;
}

export function UpgradeCard({ upgrade, level, affordable, small }: UpgradeCardProps) {
  const maxed = level >= upgrade.maxLevels;
  const oneShot = upgrade.maxLevels === 1;
  const nextCost = maxed ? null : cost(upgrade, level);

  // Terminal-state slot text per the prose-first rule: max-N stackables show
  // "Maxed"; purchased one-shots show "Owned".
  let costText: string;
  let terminal = false;
  if (maxed) {
    terminal = true;
    costText = oneShot ? 'Owned' : 'Maxed';
  } else {
    costText = nextCost != null ? fmtCost(nextCost) : '—';
  }

  // Only an affordable, non-maxed card is interactive. A maxed card is inert
  // (it stays in the menu until tier transition per the terminal-state rule).
  const interactive = affordable && !maxed;

  const onBuy = () => {
    if (interactive) sendBuy(upgrade.name);
  };

  return (
    <button
      type="button"
      data-ui
      className={`dfui-card ${interactive ? 'dfui-affordable' : ''} ${small ? 'dfui-small' : ''}`}
      onClick={onBuy}
      // Not `disabled`: that would drop keyboard focus when a purchase puts the
      // next level out of reach.
      aria-disabled={!interactive}
    >
      {/* 1. name */}
      <span className="dfui-card-name">{upgrade.name}</span>
      <span className="dfui-card-row">
        {/* 4. current level */}
        <span className="dfui-card-level">Level {level}</span>
        {/* 3. cost (or terminal Maxed/Owned) */}
        <span className={`dfui-card-cost ${terminal ? 'dfui-terminal' : ''}`}><Amount text={costText} /></span>
      </span>
      {/* 2. clinical description — the persistent CLINICAL register (Two-voice
          UI). Distinct from the narrator's fading "we" flavor, which relocates
          to the one-time first-purchase fade-in via NarratorSurface. */}
      <span className="dfui-card-desc"><span>{clinicalDescFor(upgrade.name)}</span></span>
    </button>
  );
}
