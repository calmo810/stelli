import React, { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/** Types each profile slug in, holds it, erases it, and moves on to the next. */
export default function SlugCycler({ slugs }) {
  const reduce = useReducedMotion();
  const [text, setText] = useState(slugs[0] || 'you');
  const key = slugs.join(',');

  useEffect(() => {
    if (reduce || slugs.length < 2) return undefined;
    let index = 0;
    let shown = slugs[0];
    let timer;
    const type = () => {
      const word = slugs[index];
      if (shown.length < word.length) {
        shown = word.slice(0, shown.length + 1);
        setText(shown);
        timer = setTimeout(type, 70);
      } else timer = setTimeout(erase, 1700);
    };
    const erase = () => {
      if (shown.length) {
        shown = shown.slice(0, -1);
        setText(shown);
        timer = setTimeout(erase, 32);
      } else {
        index = (index + 1) % slugs.length;
        timer = setTimeout(type, 260);
      }
    };
    timer = setTimeout(erase, 2200);
    return () => clearTimeout(timer);
    // The slugs are compared by value, not by array identity.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduce]);

  return <span>{text}</span>;
}
