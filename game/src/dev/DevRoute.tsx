// dev/DevRoute.tsx — the dev panel mount (scaffold §7 G6 / §3 / §10).
//
// LOAD-BEARING: mounted ONLY behind the static condition in App.tsx: on the dev
// server and in the trial build, which goes to nobody but the owner. That is what
// lets Vite drop this entire subtree (and everything it imports) from the normal
// build. scripts/bundle-budget.mjs searches it for distinctive labels of this panel.
// Dev tooling must never reach the player-facing build — this is the dev-tooling
// carve-out of the long-burn rule.
//
// Activation: the small "dev" button at the right, or the backtick key (`). On a phone
// the buttons and fields are large enough for a finger (devStyles.ts).
//
// The panel is organised as a game-flow test harness, in three groups:
//   State            — readout + elapsed (real vs simulated) + the playthrough to copy + owned upgrades.
//   Game flow        — drive the REAL game, accelerated but rule-respecting:
//                      restart, tap/buy/tier-up/pause, auto-click, auto-buy, live
//                      speed, fast-forward, jump to tier, tap value. No mass/level
//                      cheats — all testing is realistic, just accelerated.
//   Scene & inspect  — author/view scenes: camera (gameplay ↔ free-look +
//                      orientation capture), which music and how loud, to just before each great
//                      moment, view-any-tier, snapshot inspector.
//
// This is a developer instrument — exempt from the two-voice / prose-first
// chrome rules under the dev-tooling carve-out. It is deliberately utilitarian.

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useStore } from '../store';
import { useUnderWay } from '../scene/moves/underWay';
import {
  selectMass, selectRates, selectTier, selectConsolidation,
  selectAffordable, selectCausalConnections, selectPaused,
} from '../store/selectors';
import { TIERS } from '../engine';
import { sendBuy, sendTierUp } from '../workers/engineClient';
import { devSetPause, devResetUniverse } from './devActions';
import { tapScene, useAutoClicker } from './autoTap';
import { usePlayClock } from './playClock';
import { ElapsedClock } from './ElapsedClock';
import { OwnedUpgrades } from './OwnedUpgrades';
import { AutoClick } from './AutoClick';
import { AutoBuy } from './AutoBuy';
import { LiveSpeed } from './LiveSpeed';
import { FastForward } from './FastForward';
import { TierSkip } from './TierSkip';
import { ParamOverrides } from './ParamOverrides';
import { CameraTools } from './CameraTools';
import { FlightTool } from './FlightTool';
import { restoreFlightSeconds } from './flightSeconds';
import { restoreLoudness } from './groundLoudness';
import { MoveTool } from './MoveTool';
import { RecordTool } from './RecordTool';
import { endRecord, startRecording } from './recorder';
import { restoreMoveSeconds } from './moveSeconds';
import { SceneSwitcher } from './SceneSwitcher';
import { SharpnessTool } from './SharpnessTool';
import { SnapshotInspector } from './SnapshotInspector';
import { watchSound } from './soundBreaks';
import { SoundTool } from './SoundTool';
import { Button } from './Button';
import { FINGER, section, sectionTitle, label, row } from './devStyles';

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e6 || abs < 1e-3) return n.toExponential(3);
  return n.toFixed(4);
}

const groupTitle: React.CSSProperties = {
  color: '#9bd', margin: '0.7rem 0 0', fontSize: 10, fontWeight: 700,
  textTransform: 'uppercase', letterSpacing: 1.2, opacity: 0.75,
};

export function DevRoute() {
  const panelOpen = useStore((s) => s.panelOpen);
  const setPanelOpen = useStore((s) => s.setPanelOpen);
  const togglePanel = useStore((s) => s.togglePanel);

  // Store-side resets that accompany a Restart (the engine/save reset lives in
  // devResetUniverse → persistence.resetUniverse).
  const clearParamPatch = useStore((s) => s.clearParamPatch);
  const forgetJump = useStore((s) => s.forgetJump);
  const setForcedTier = useStore((s) => s.setForcedTier);
  const setLiveSpeed = useStore((s) => s.setLiveSpeed);
  const setAppView = useStore((s) => s.setAppView);
  const setMenuOpen = useStore((s) => s.setMenuOpen);
  const besideMenu = useStore((s) => s.menuCover.right);
  const underWay = useUnderWay();
  const [confirmReset, setConfirmReset] = useState(false);
  // Changes with every Restart, for the tools that keep something of their own. Each needs a key of its own
  // name: two that are the same, and React leaves the first one on the screen for good.
  const [restarts, setRestarts] = useState(0);

  // These run whether or not the panel is open.
  useEffect(() => {
    restoreFlightSeconds();
    restoreMoveSeconds();
    restoreLoudness();
  }, []);
  useEffect(startRecording, []);
  useEffect(watchSound, []);
  useAutoClicker();
  const clock = usePlayClock();

  // Closed by default. Backtick toggles, also from the panel's own fields: none of
  // them can use one. In a field of the game it is typed.
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== '`') return;
      const t = e.target as HTMLElement;
      if (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && !panelRef.current?.contains(t)) return;
      e.preventDefault();
      togglePanel();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePanel]);

  // It opens where it was left. On a phone it covers the scene, and is closed for every tap one tries.
  const scrolled = useRef(0);
  useLayoutEffect(() => {
    if (panelOpen) panelRef.current!.scrollTop = scrolled.current;
  }, [panelOpen]);

  // Live readout. Object/array selectors via useShallow.
  const mass = useStore(selectMass);
  const rates = useStore(useShallow(selectRates));
  const tier = useStore(selectTier);
  const consolidation = useStore(useShallow(selectConsolidation));
  const affordable = useStore(useShallow(selectAffordable));
  const causal = useStore(selectCausalConnections);
  const paused = useStore(selectPaused);
  const onTitle = useStore((s) => s.appView === 'title');
  const offlineReturn = useStore(useShallow((s) => s.snapshot?.offlineReturn ?? null));

  function doRestart() {
    endRecord();
    devResetUniverse();
    // Back to the home screen so the full flow (title → Begin → game) can be
    // re-run fresh, exactly as a brand-new player would see it.
    setAppView('title');
    // Every dev setting goes back too, so what is seen is what a new player sees.
    clearParamPatch();
    forgetJump();
    setRestarts((n) => n + 1);
    setForcedTier(null);
    setLiveSpeed(1);
    setMenuOpen(false);
    setConfirmReset(false);
  }

  if (!panelOpen) {
    // Under the settings wheel, and beside the column also under the long number, which stands
    // there on a phone held sideways.
    return (
      <div style={{ position: 'fixed', top: `calc(${besideMenu ? 110 : 70}px + env(safe-area-inset-top, 0px))`, right: `calc(${10 + besideMenu}px + env(safe-area-inset-right, 0px))`, zIndex: 100 }}>
        <Button onClick={() => setPanelOpen(true)} title="dev panel (`)">
          dev
        </Button>
      </div>
    );
  }

  return (
    <div
      ref={panelRef}
      onScroll={(e) => { scrolled.current = e.currentTarget.scrollTop; }}
      // While the column is open it stands at the left, off Consolidate and "Upgrades".
      style={{
        position: 'fixed', top: 'calc(10px + env(safe-area-inset-top, 0px))', [besideMenu ? 'left' : 'right']: 10, zIndex: 100, visibility: underWay ? 'hidden' : 'visible',
        boxSizing: 'border-box', width: 388, maxWidth: `calc(100vw - ${20 + besideMenu}px)`, maxHeight: 'calc(100dvh - 20px - env(safe-area-inset-top, 0px))', overflowY: 'auto', overscrollBehavior: 'contain',
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
        color: '#cde', background: 'rgba(8, 11, 18, 0.86)',
        backdropFilter: 'blur(6px)', border: '1px solid #1d2839',
        borderRadius: 8, padding: '0 0.8rem 0.6rem', lineHeight: 1.5,
        fontSize: FINGER ? 13 : 12,
      }}
    >
      {/* It stays in view while the rest scrolls, or on a phone the panel could not be closed. */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', position: 'sticky', top: 0, padding: '0.6rem 0 0.2rem', background: '#080b12', zIndex: 1 }}>
        <h2
          style={{ color: '#8ab', margin: 0, fontSize: 13, cursor: 'pointer', userSelect: 'none' }}
          onClick={() => setPanelOpen(false)}
          title="minimize (click, or `)"
        >
          Dark Filaments — dev tools
        </h2>
        <Button onClick={() => setPanelOpen(false)} title="hide (`)">×</Button>
      </div>

      {/* ── State ──────────────────────────────────────────────────── */}
      <p style={{ ...groupTitle, marginTop: '0.5rem' }}>State</p>
      <div style={{ ...section, borderTop: 'none', paddingTop: '0.35rem' }}>
        <table style={{ borderCollapse: 'collapse' }}>
          <tbody>
            <tr><td style={cellL}>mass</td><td style={cellR}>{fmt(mass)} M☉</td></tr>
            <tr><td style={cellL}>mps / mpc / aps</td><td style={cellR}>{fmt(rates.mps)} / {fmt(rates.mpc)} / {fmt(rates.aps)}</td></tr>
            <tr><td style={cellL}>tier</td><td style={cellR}>T{tier} {TIERS[tier]?.name}</td></tr>
            <tr><td style={cellL}>consolidation</td><td style={cellR}>{fmt(consolidation.value)} / {fmt(consolidation.threshold)} {consolidation.ready ? '(READY)' : ''}</td></tr>
            <tr><td style={cellL}>causal</td><td style={cellR}>{causal.toLocaleString()}</td></tr>
            <tr><td style={cellL}>paused</td><td style={cellR}>{String(paused)}</td></tr>
          </tbody>
        </table>
        {offlineReturn && (
          <p style={{ color: '#8ad', margin: '0.3rem 0 0', fontSize: 11 }}>
            offline return: {offlineReturn.elapsedSec}s away, +{fmt(offlineReturn.massGained)} M☉
          </p>
        )}
      </div>
      <ElapsedClock clock={clock} />
      <RecordTool key={`record-${restarts}`} />
      <OwnedUpgrades />

      {/* ── Game flow ─────────────────────────────────────────────────── */}
      <p style={groupTitle}>Game flow</p>
      <div style={section}>
        <p style={sectionTitle}>Run</p>
        <div style={row}>
          {confirmReset ? (
            <>
              <Button active onClick={doRestart}>Confirm restart</Button>
              <Button onClick={() => setConfirmReset(false)}>cancel</Button>
            </>
          ) : (
            <Button onClick={() => setConfirmReset(true)} title="fresh T1 universe + clear save → home screen">
              Restart
            </Button>
          )}
          <Button onClick={() => tapScene()} disabled={onTitle}>Tap</Button>
          <Button onClick={() => sendBuy(affordable[0])} disabled={!affordable.length}>
            Buy
          </Button>
          <Button onClick={() => sendTierUp()} disabled={!consolidation.ready}>
            Tier up
          </Button>
          <Button onClick={() => devSetPause(!paused)}>
            {paused ? 'Resume' : 'Pause'}
          </Button>
        </div>
        <span style={{ ...label, fontSize: 10 }}>
          affordable: {affordable.length ? affordable.join(', ') : '(none)'}
        </span>
      </div>
      <AutoClick />
      <AutoBuy />
      <LiveSpeed />
      <FastForward />
      <TierSkip />
      <ParamOverrides key={`params-${restarts}`} />

      {/* ── Scene & inspection ────────────────────────────────────────── */}
      <p style={groupTitle}>Scene &amp; inspection</p>
      <CameraTools />
      <SoundTool />
      <TapLook />
      <FlightTool />
      <MoveTool />
      <SceneSwitcher />
      <SharpnessTool />
      <SnapshotInspector />
    </div>
  );
}

/** The taps of T1 to T4 as they are, or as they were before they answered to what they
 *  touch. */
function TapLook() {
  const plain = useStore((s) => s.plainTaps);
  const setPlain = useStore((s) => s.setPlainTaps);
  return (
    <div style={section}>
      <p style={sectionTitle}>Taps, T1 to T4</p>
      <div style={row}>
        <Button active={!plain} onClick={() => setPlain(false)}>new</Button>
        <Button active={plain} onClick={() => setPlain(true)}>old</Button>
      </div>
    </div>
  );
}

const cellL: React.CSSProperties = { padding: '1px 14px 1px 0', color: '#789' };
const cellR: React.CSSProperties = { padding: '1px 0', color: '#cde' };
