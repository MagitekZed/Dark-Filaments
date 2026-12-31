// ui/SettingsPanel.tsx — Settings, and Return on the title screen: a panel over the
// darkened game. Only what works is in it.
//
//   Sound · Less movement · Save code · The universe put aside, if there is one · Start over
//
// Return is the same panel with only the way back in it. Where nothing has been played yet
// there is nothing to copy or to start over, and nothing to ask before a universe comes back.
//
// Otherwise it is asked before another universe takes the place of this one, and the button
// that does it sleeps first: hurried tapping does nothing. What was here is put
// aside for one step back (store/persistence.ts), and the page opens again on the other.
//
// This text stays on the screen: factual, no "we", no "you".

import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode, type Ref } from 'react';
import { flushSync } from 'react-dom';
import { TIERS } from '../engine';
import type { SavePayloadV5 } from '../engine';
import { touched } from '../scene/feedback/heard';
import { goSilent, letMusicBeHeard } from '../sound/start';
import { storeApi, useStore } from '../store';
import type { Volumes } from '../store/audioSlice';
import { untouched } from '../store/bootDecision';
import { LEAVES_MS } from '../store/openAgain';
import { chooseLessMovement, chooseVolume, newUniverse, presentSave, replaceUniverse, saveRefused, universeAside } from '../store/persistence';
import { readSaveCode, writeSaveCode, type CodeProblem } from '../store/saveCode';
import type { LessMovement, UiSlice } from '../store/uiSlice';
import { fmtMass } from './format';
import { stopHeldKeys } from './heldKeys';
import './settings.css';

/** For so long after the question, and after any tap anywhere in the panel, the button that
 *  replaces a universe takes no taps, and is dim (settings.css). */
const WAKES_MS = 1500;
/** A tap this soon after another was meant for what stood there before. */
const DOUBLE_TAP_MS = 400;

/** Stays on one row. */
const together = (text: string) => text.replaceAll(' ', '\u00A0');
const nameOf = ({ game }: SavePayloadV5) => `${TIERS[game.currentTier].name}, ${together(fmtMass(game.mass))}`;
const dateOf = ({ savedAt }: SavePayloadV5) => together(new Date(savedAt).toLocaleDateString('en-US', { dateStyle: 'long' }));

const NOT_SAVED = 'This browser does not let the game save, so this universe is lost when the page closes. A save code can keep it.';
const NOT_REPLACED = {
  newer: 'This browser holds a universe from a newer version of the game, and it stays as it is. Reloading the page brings the newer version.',
  blocked: 'Nothing was changed: this browser does not let the game save. Its settings for this site can allow it.',
};

function whatIsWrong(problem: CodeProblem): string {
  switch (problem.what) {
    case 'foreign':
      return 'This is not a save code of this game. A save code begins with DF and a number.';
    case 'cut':
      return `Part of this code is missing. Only ${problem.here.toLocaleString('en-US')} of its ${problem.whole.toLocaleString('en-US')} characters are here.`;
    case 'changed':
      return 'Something in this code has changed since it was made. Copied again in one piece, it may work.';
    case 'older':
      return 'This code is from an older version of the game, which this one can no longer read.';
    case 'newer':
      return 'This code is from a newer version of the game. Reloading the page brings the newer version.';
  }
}

/** Another universe that is to take the place of this one. */
interface Question {
  heading: string;
  says: string[];
  yes: string;
  no: string;
  next: SavePayloadV5;
}

export function SettingsPanel({ kind }: { kind: NonNullable<UiSlice['activeModal']> }) {
  const onTitle = useStore((s) => s.appView === 'title');
  const [present, setPresent] = useState<SavePayloadV5 | null>(null);
  const [aside] = useState(universeAside);
  const [question, setQuestion] = useState<Question | null>(null);
  const [problem, setProblem] = useState('');
  const [leaving, setLeaving] = useState(false);
  const [lastTap, setLastTap] = useState(() => performance.now()); // on what opened it

  // This also saves, so what may be put aside is up to date. Nothing is tapped or bought
  // while the panel is open, and the time that passes counts as time away.
  useEffect(() => {
    if (!onTitle) void presentSave().then(setPresent);
  }, [onTitle]);

  const nothingHere = onTitle || (present !== null && untouched(present.game));
  const thisOne = present ? `this one (${nameOf(present)})` : 'this one';
  const lost = aside ? [`The one put aside before (${nameOf(aside)}) is then gone for good.`] : [];

  const replaceBy = (next: SavePayloadV5) => {
    const outcome = replaceUniverse(next);
    if (outcome !== 'done') {
      setProblem(NOT_REPLACED[outcome]);
      return;
    }
    // The panel turns black in less than that (settings.css).
    setLeaving(true);
    goSilent(LEAVES_MS / 1000);
    window.setTimeout(() => window.location.reload(), LEAVES_MS);
  };
  const bringBack = (next: SavePayloadV5) => {
    if (nothingHere) return replaceBy(next);
    setQuestion({
      heading: 'Bring this universe back?',
      says: [
        `${nameOf(next)}, saved on ${dateOf(next)}.`,
        `It takes the place of ${thisOne}, which is put aside. One step back stays possible in Settings.`,
        ...(next === aside ? [] : lost),
      ],
      yes: 'Bring it back',
      no: 'Keep this universe',
      next,
    });
  };
  const startOver = () =>
    setQuestion({
      heading: 'Start over?',
      says: [`A new universe begins, and ${thisOne} is put aside. One step back stays possible in Settings.`, ...lost],
      yes: 'Start over',
      no: 'Keep this universe',
      next: newUniverse(),
    });
  const keep = () => {
    setQuestion(null);
    setProblem('');
  };

  return (
    <Panel heading={kind === 'return' ? 'Return' : 'Settings'} leaving={leaving} lastTap={lastTap} onTap={setLastTap}>
      {question ? (
        <Ask question={question} lastTap={lastTap} onYes={() => replaceBy(question.next)} onNo={keep} />
      ) : (
        <>
          {present && !nothingHere && saveRefused() && <p className="dfui-panel-says dfui-panel-problem">{NOT_SAVED}</p>}
          {kind === 'settings' && (
            <>
              <SoundPart />
              <LessMovementPart />
            </>
          )}
          <SaveCodePart present={nothingHere ? null : present} pasting={kind === 'return'} onCode={bringBack} />
          {aside && (
            <Part name="The universe put aside" says={`${nameOf(aside)}, put aside on ${dateOf(aside)}.`}>
              <button type="button" className="dfui-panel-button" onClick={() => bringBack(aside)}>
                Bring it back
              </button>
            </Part>
          )}
          {!nothingHere && (
            <Part name="Start over" says="Begins a new universe and puts this one aside.">
              <button type="button" className="dfui-panel-button" onClick={startOver}>
                Start over
              </button>
            </Part>
          )}
        </>
      )}
      <p className="dfui-panel-says dfui-panel-problem" role="alert">
        {problem}
      </p>
    </Panel>
  );
}

interface PanelProps {
  heading: string;
  leaving: boolean;
  lastTap: number;
  onTap: (when: number) => void;
  children: ReactNode;
}

/** The browser's own dialog keeps the keyboard inside, makes everything behind it
 *  unreachable, closes on Escape, and gives the focus back. */
function Panel({ heading, leaving, lastTap, onTap, children }: PanelProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBeside = useRef(false);
  const headingId = useId();
  useLayoutEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  const close = () => {
    if (leaving) return;
    const el = dialog.current!;
    el.animate({ opacity: 0 }, { duration: 200, fill: 'forwards' }).onfinish = () => el.close();
  };
  const onClose = () => {
    if (!dialog.current?.open) storeApi.getState().setActiveModal(null);
  };
  // A tap beside the panel closes it. It has to be pressed there as well, or a selection
  // dragged out of the code would count.
  const onClick = (e: MouseEvent) => {
    const hurried = e.timeStamp - lastTap < DOUBLE_TAP_MS;
    onTap(e.timeStamp);
    if (e.target === e.currentTarget && pressedBeside.current && !hurried) close();
  };

  return (
    <dialog
      ref={dialog}
      className={`dfui-panel ${leaving ? 'dfui-panel-leaving' : ''}`}
      tabIndex={-1}
      aria-labelledby={headingId}
      onCancel={(e) => {
        e.preventDefault(); // Escape: it fades as well
        close();
      }}
      onClose={onClose}
      onPointerDown={(e) => (pressedBeside.current = e.target === e.currentTarget)}
      onClick={onClick}
      onKeyDown={stopHeldKeys}
      data-ui
    >
      <div className="dfui-panel-column">
        <header className="dfui-panel-head">
          <h2 id={headingId}>{heading}</h2>
          <button type="button" className="dfui-panel-close" aria-label="Close" onClick={close}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M7 7l10 10M17 7L7 17" />
            </svg>
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function Part({ name, says, children, ref }: { name: string; says: string; children: ReactNode; ref?: Ref<HTMLElement> }) {
  return (
    <section ref={ref} className="dfui-panel-part">
      <h3>{name}</h3>
      <p className="dfui-panel-says">{says}</p>
      <div className="dfui-panel-buttons">{children}</div>
    </section>
  );
}

function Ask({ question, lastTap, onYes, onNo }: { question: Question; lastTap: number; onYes: () => void; onNo: () => void }) {
  const headingId = useId(), saysId = useId();
  const group = useRef<HTMLDivElement>(null);
  useEffect(() => {
    group.current!.focus(); // a screen reader reads the whole question
    const panel = group.current!.closest('dialog')!;
    return () => panel.focus(); // the question is gone, and the focus with it
  }, []);

  const [restedFrom, setRestedFrom] = useState(0);
  const asleepSince = useRef(Infinity);
  useEffect(() => {
    asleepSince.current = performance.now();
    const wake = window.setTimeout(() => setRestedFrom(lastTap), WAKES_MS);
    return () => window.clearTimeout(wake);
  }, [lastTap]);
  // By the time of the tap itself: a slow device may only get to it now.
  const onTap = (e: MouseEvent) => {
    if (e.timeStamp - asleepSince.current >= WAKES_MS) onYes();
  };

  return (
    <div ref={group} className="dfui-panel-part" role="group" tabIndex={-1} aria-labelledby={headingId} aria-describedby={saysId}>
      <h3 id={headingId}>{question.heading}</h3>
      <div id={saysId}>
        {question.says.map((sentence) => (
          <p key={sentence} className="dfui-panel-says">
            {sentence}
          </p>
        ))}
      </div>
      <div className="dfui-panel-buttons">
        <button type="button" className="dfui-panel-button" onClick={onNo}>
          {question.no}
        </button>
        <button
          type="button"
          className="dfui-panel-button dfui-panel-wakes"
          aria-disabled={restedFrom !== lastTap}
          onClick={onTap}
        >
          {question.yes}
        </button>
      </div>
    </div>
  );
}

function SoundPart() {
  const saysId = useId();
  return (
    <fieldset className="dfui-panel-part" aria-describedby={saysId}>
      <legend>Sound</legend>
      <p id={saysId} className="dfui-panel-says">
        The music comes and goes, with silence in between.
      </p>
      <Volume of="musicVolume" name="Music" />
      <Volume of="tapVolume" name="Taps" />
    </fieldset>
  );
}

function Volume({ of, name }: { of: keyof Volumes; name: string }) {
  const volume = useStore((s) => s[of]);
  // Something is heard when the slider is let go: one tap, or the music if it rests. React's own onChange already comes
  // with every step on the way, and also for a finger that only wants to scroll.
  const slider = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const el = slider.current!, letGo = of === 'tapVolume' ? () => touched('sample', 0.5) : letMusicBeHeard;
    el.addEventListener('change', letGo);
    return () => el.removeEventListener('change', letGo);
  }, [of]);
  // That finger has already moved it. The browser says so when it takes the finger over.
  const before = useRef(volume);
  return (
    <label className="dfui-panel-volume">
      <span>{name}</span>
      <input
        ref={slider}
        type="range"
        min={0}
        max={1}
        step={0.02}
        value={volume}
        aria-valuetext={volume ? `${Math.round(volume * 100)} percent` : 'Off'}
        style={{ '--volume': volume } as CSSProperties}
        onPointerDown={() => (before.current = volume)}
        onPointerCancel={() => chooseVolume(of, before.current)}
        onChange={(e) => chooseVolume(of, e.target.valueAsNumber)}
      />
    </label>
  );
}

const CHOICES: ReadonlyArray<readonly [LessMovement, string]> = [
  ['off', 'Off'],
  ['on', 'On'],
  ['device', 'As the device says'],
];

function LessMovementPart() {
  const lessMovement = useStore((s) => s.lessMovement);
  const saysId = useId();
  return (
    <fieldset className="dfui-panel-part" aria-describedby={saysId}>
      <legend>Less movement</legend>
      <p id={saysId} className="dfui-panel-says">
        The view stands still, and new things fade in where they are.
      </p>
      <div className="dfui-panel-choices">
        {CHOICES.map(([choice, label]) => (
          <label key={choice}>
            <input type="radio" name="less-movement" checked={lessMovement === choice} onChange={() => chooseLessMovement(choice)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const COPIED = 'Copied. It still has to be pasted somewhere safe, such as a note.';
const NOT_COPIED = 'The browser did not allow copying. The code is selected, and can be copied by hand.';

interface SaveCodePartProps {
  /** What can be copied. null: nothing. */
  present: SavePayloadV5 | null;
  /** The place to paste a code is open from the start. */
  pasting: boolean;
  onCode: (universe: SavePayloadV5) => void;
}

function SaveCodePart({ present, pasting, onCode }: SaveCodePartProps) {
  // Written ahead, because some browsers let a page copy only right inside the tap.
  const [code, setCode] = useState('');
  useEffect(() => {
    if (present) void writeSaveCode(present).then(setCode);
  }, [present]);

  const [box, setBox] = useState<'copy' | 'paste' | null>(pasting ? 'paste' : null);
  const [copied, setCopied] = useState('');
  const codeBox = useRef<HTMLTextAreaElement>(null);
  const copy = async () => {
    if (!code) return; // just opened
    flushSync(() => {
      setBox('copy');
      setCopied('');
    });
    try {
      await navigator.clipboard.writeText(code);
      setCopied(COPIED);
    } catch {
      codeBox.current?.select();
      setCopied(document.execCommand('copy') ? COPIED : NOT_COPIED);
    }
  };

  const [pasted, setPasted] = useState('');
  const [wrong, setWrong] = useState('');
  const wrongId = useId();
  const pasteBox = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (box === 'paste') pasteBox.current!.focus();
  }, [box]);
  const read = async () => {
    const universe = await readSaveCode(pasted);
    if ('what' in universe) setWrong(whatIsWrong(universe));
    else onCode(universe);
  };

  // On a phone held sideways, what a button brings up would lie below the edge.
  const part = useRef<HTMLElement>(null);
  useEffect(() => {
    if (box) part.current!.scrollIntoView({ block: 'nearest' });
  }, [box, copied, wrong]);

  return (
    <Part
      ref={part}
      name="Save code"
      says={
        pasting
          ? 'A short text that holds a whole universe. Settings makes one while the game is played.'
          : 'A short text that holds a whole universe. Kept in a note, it brings the universe back on any device, even if the browser has deleted its own copy.'
      }
    >
      {box === 'copy' && <textarea ref={codeBox} readOnly rows={3} value={code} aria-label="Save code" onFocus={(e) => e.target.select()} />}
      {box === 'paste' && (
        <>
          <textarea
            ref={pasteBox}
            rows={3}
            value={pasted}
            placeholder="Paste a save code here"
            aria-label="Save code"
            aria-invalid={wrong !== ''}
            aria-describedby={wrongId}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(e) => {
              setPasted(e.target.value);
              setWrong('');
            }}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              if (pasted) void read();
            }}
          />
          <p id={wrongId} className="dfui-panel-says dfui-panel-problem" role="alert">
            {wrong}
          </p>
        </>
      )}
      <p className="dfui-panel-says" role="status">
        {box === 'copy' && copied}
      </p>
      {box === 'paste' ? (
        <button type="button" className="dfui-panel-button" disabled={!pasted.trim()} onClick={read}>
          Bring it back
        </button>
      ) : (
        <>
          {present && (
            <button type="button" className="dfui-panel-button" onClick={copy}>
              Copy a code
            </button>
          )}
          <button type="button" className="dfui-panel-button" onClick={() => setBox('paste')}>
            Use a code
          </button>
        </>
      )}
    </Part>
  );
}
