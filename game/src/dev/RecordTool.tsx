// dev/RecordTool.tsx — copies how this universe was played (playRecord.ts), as a text for the owner to send back. At any
// time: it says how far the game is. Dev-only.

import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Button } from './Button';
import { lookUp, runBefore, thisRun } from './recorder';
import { input, note, row, section, sectionTitle } from './devStyles';

export function RecordTool() {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState<'yes' | 'no' | null>(null);
  const [before] = useState(() => !!runBefore());
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { void lookUp(); }, []);

  async function copy(which: () => string | null) {
    // When this window has only just come to the front, the record is read again first.
    if (!which()) await lookUp();
    const run = which();
    if (!run) return;
    // The text stands there first, for a browser that lets nothing be copied but what is selected.
    flushSync(() => { setText(run); setCopied(null); });
    try {
      await navigator.clipboard.writeText(run);
      setCopied('yes');
    } catch {
      box.current?.select();
      setCopied(document.execCommand('copy') ? 'yes' : 'no');
    }
  }

  return (
    <div style={section}>
      <p style={sectionTitle}>Playthrough</p>
      {/* The finger goes down a moment before the click: by then the save has answered. */}
      <div style={row} onPointerDown={() => void lookUp()}>
        <Button onClick={() => void copy(thisRun)}>Copy this run</Button>
        {before && <Button onClick={() => void copy(runBefore)}>Copy the run before</Button>}
      </div>
      {text && <textarea ref={box} readOnly value={text} aria-label="The run as text" style={{ ...input, width: '100%', boxSizing: 'border-box', height: 110, resize: 'vertical', whiteSpace: 'pre', lineHeight: 1.4 }} />}
      <p style={note}>
        {copied === 'yes' && 'Copied. '}
        {copied === 'no' && 'This browser did not let me copy. Select the text and copy it. '}
        How far the game is, how long each tier took, what was bought when, how much was tapped, and at what speed. Paste
        it to me with what you noticed. It is kept in this browser, also when the page is closed.
      </p>
    </div>
  );
}
