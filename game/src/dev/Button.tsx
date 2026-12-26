// dev/Button.tsx — the dev panel's one button. `active` marks the chosen one of a set;
// one that cannot be pressed right now is faded. Dev-only.

import type { ComponentProps, CSSProperties } from 'react';
import { FINGER } from './devStyles';

const base: CSSProperties = {
  marginRight: '0.35rem',
  marginBottom: '0.35rem',
  padding: '0.32rem 0.55rem',
  background: '#1a2434',
  color: '#cde',
  border: '1px solid #2a3a52',
  borderRadius: 4,
  cursor: 'pointer',
  ...(FINGER ? { fontSize: 14, minWidth: 40, minHeight: 40, touchAction: 'manipulation' } : { fontSize: 11 }),
  fontFamily: 'inherit',
};

// `border` in full, as above: React warns when a shorthand and a longhand mix.
const chosen: CSSProperties = { background: '#2c4068', border: '1px solid #4a6aa0', color: '#dfeaff' };
const off: CSSProperties = { opacity: 0.4, cursor: 'default' };

export function Button({ active, style, ...rest }: ComponentProps<'button'> & { active?: boolean }) {
  return (
    <button
      type="button"
      {...rest}
      style={{ ...base, ...(active && chosen), ...(rest.disabled && off), ...style }}
    />
  );
}
