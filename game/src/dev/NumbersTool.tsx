// dev/NumbersTool.tsx — the numbers under the mass (ui/MassReadout.tsx), in every tier: whether mass per
// second lives with the taps, and how long a tap counts. Once the owner has chosen, this goes with
// ui/numbersWish.ts. Dev-only.

import { RECOMMENDED, useNumbersWish, type NumbersWish } from '../ui/numbersWish';
import { Button } from './Button';
import { wishNumbers } from './keptNumbersWish';
import { Slider } from './Slider';
import { label, note, row, section, sectionTitle } from './devStyles';

const ROWS: ReadonlyArray<{ is: NumbersWish['row']; name: string }> = [
  { is: 'living', name: 'living' },
  { is: 'still', name: 'two, still' },
  { is: 'old', name: 'old' },
];

export function NumbersTool() {
  const now = useNumbersWish(), living = now.row === 'living';
  return (
    <div style={section}>
      <p style={sectionTitle}>Numbers</p>
      <div style={row}>
        {ROWS.map(({ is, name }) => (
          <Button key={is} active={now.row === is} onClick={() => wishNumbers({ row: is })}>{name}</Button>
        ))}
        <Button onClick={() => wishNumbers(RECOMMENDED)}>Recommended</Button>
      </div>
      <Slider
        name="How many seconds count" shown={`${now.seconds} s`} value={now.seconds} from={1} to={10} step={1}
        usual={now.seconds === RECOMMENDED.seconds} disabled={!living} onChange={(seconds) => wishNumbers({ seconds })}
      />
      <p style={{ ...label, color: '#cde', margin: '0.2rem 0 0', userSelect: 'text' }}>
        Numbers: {ROWS.find(({ is }) => is === now.row)!.name}{living ? `, ${now.seconds} s` : ''}
      </p>
      <p style={note}>
        Living: the first number rises with your taps. With more seconds it is slower to rise and to sink. Write me the
        line above when it feels right. It stays in this browser.
      </p>
    </div>
  );
}
