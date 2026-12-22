import React from 'react';

// The Stelli logo: the hand-lettered wordmark from the brand proposal, with the
// three chrome stars. The biggest star is the dot on the "i". The letters are
// vector, so it stays sharp at any size. For dark backgrounds only.
export const LOGO_URL = '/stelli-logo.svg';

export default function StelliWordmark({ className = '', height = 42 }) {
  return (
    <img
      src={LOGO_URL}
      alt="Stelli"
      width={Math.round((height * 2096) / 968)}
      height={height}
      className={`w-auto ${className}`}
      style={{ height, filter: 'drop-shadow(0 1px 10px hsl(var(--ink) / 0.5))' }}
    />
  );
}
