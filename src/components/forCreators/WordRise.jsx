import React from 'react';

/** A phrase whose words rise into place one after another. Pure CSS; reduced motion shows it at once. */
export default function WordRise({ text, delay = 0.45 }) {
  return (
    <span className="fc-rise fc-serif">
      <span className="sr-only">{text}</span>
      {text.split(' ').map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden="true" className="fc-rise__word" style={/** @type {React.CSSProperties} */ ({ '--d': `${delay + i * 0.12}s` })}>
          {word}
        </span>
      ))}
    </span>
  );
}
