import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { Sparkle } from 'lucide-react';

/** A phrase that types itself in, with a Stelli sparkle for a caret. Room is held, so nothing shifts. */
export default function TypedPhrase({ text }) {
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reduce) {
      setCount(text.length);
      return undefined;
    }
    let i = 0;
    let timer;
    const tick = () => {
      i += 1;
      setCount(i);
      if (i < text.length) timer = setTimeout(tick, 52 + Math.random() * 40);
    };
    timer = setTimeout(tick, 650);
    return () => clearTimeout(timer);
  }, [text, reduce]);

  return (
    <span className="fc-typed fc-serif">
      <span className="sr-only">{text}</span>
      <span className="fc-typed__ghost" aria-hidden="true">{text}</span>
      <span className="fc-typed__live" aria-hidden="true">
        {text.slice(0, count)}
        <span className={`fc-caret ${count >= text.length ? 'is-done' : ''}`}>
          <Sparkle fill="currentColor" strokeWidth={0} />
        </span>
      </span>
    </span>
  );
}
