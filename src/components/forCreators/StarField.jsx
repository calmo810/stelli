import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { startConstellation } from '@/lib/constellation';

/** The pointer-following star ring behind a section. Decorative only. */
export default function StarField({ theme = 'light' }) {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  useEffect(() => startConstellation(ref.current, { theme, reduce: Boolean(reduce) }), [theme, reduce]);

  return <canvas ref={ref} className="fc-field" aria-hidden="true" />;
}
