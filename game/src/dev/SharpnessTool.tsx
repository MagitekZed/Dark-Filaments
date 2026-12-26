// dev/SharpnessTool.tsx — how sharp the picture is drawn just now (scene/stage/sharpness.ts), and
// a step chosen by hand instead of the one the frame times ask for. Dev-only.

import { useSharpness } from '../scene/stage/drawing';
import { shareAt } from '../scene/stage/sharpness';
import { Button } from './Button';
import { section, sectionTitle, row, note } from './devStyles';

const percent = (step: number) => `${Math.round(shareAt(step) * 100)} %`;

export function SharpnessTool() {
  const { step, last, took, forced } = useSharpness();
  const choose = (forced: number | null) => useSharpness.setState({ forced });
  return (
    <div style={section}>
      <p style={sectionTitle}>
        Sharpness: {percent(step)}, {took ? `a frame took ${took.toFixed(1)} ms` : 'not measured yet'}
      </p>
      <div style={row}>
        <Button active={forced === null} onClick={() => choose(null)}>by itself</Button>
        {Array.from({ length: last + 1 }, (_, i) => (
          <Button key={i} active={forced === i} onClick={() => choose(i)}>{percent(i)}</Button>
        ))}
      </div>
      <p style={note}>
        Of the width in pixels. By itself it goes down when frames take more than 20 ms for three seconds, and
        back up if that brought nothing.
      </p>
    </div>
  );
}
