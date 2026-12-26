// dev/devStyles.ts — shared inline styles for the dev panel.
//
// Plain CSSProperties objects (no CSS file, no class names) so the whole dev
// surface is self-contained and tree-shakes cleanly. The dev panel is a
// developer instrument — exempt from the two-voice / prose-first chrome rules
// under the dev-tooling carve-out — so it is deliberately utilitarian.

import type { CSSProperties } from 'react';

/** The panel is used with a finger: what is pressed has to be larger. */
export const FINGER = window.matchMedia('(pointer: coarse)').matches;

export const section: CSSProperties = {
  borderTop: '1px solid #1d2839',
  padding: '0.7rem 0',
};

export const sectionTitle: CSSProperties = {
  color: '#8ab',
  fontSize: 12,
  fontWeight: 600,
  margin: '0 0 0.45rem',
  letterSpacing: 0.3,
};

export const input: CSSProperties = {
  width: 86,
  padding: '0.28rem 0.4rem',
  background: '#0d1119',
  color: '#cde',
  border: '1px solid #2a3a52',
  borderRadius: 4,
  // Safari zooms into a field with smaller letters.
  ...(FINGER ? { fontSize: 16, minHeight: 32 } : { fontSize: 11 }),
  fontFamily: 'monospace',
};

export const label: CSSProperties = {
  color: '#789',
  fontSize: 11,
  marginRight: '0.4rem',
};

export const row: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  flexWrap: 'wrap',
  gap: '0.4rem',
  marginBottom: '0.4rem',
};

export const note: CSSProperties = {
  color: '#5c6b80',
  fontSize: 10,
  lineHeight: 1.4,
  margin: '0.2rem 0 0',
};
