import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import ChromeStar from '@/components/shared/ChromeStar';
import { ORBIT_STAR_IMAGES, startChromeOrbit } from '@/lib/chromeOrbit';

/**
 * The big chrome Stelli star with the two smaller ones orbiting it on rings of
 * silver dust, for a dark section's backdrop. Same three stars as the home
 * page and FAQ, so the site reads as one piece. Decorative only. See
 * src/lib/chromeOrbit.js for how the motion works.
 */
export default function ChromeOrbit() {
  const hostRef = useRef(null);
  const fieldRef = useRef(null);
  const backRef = useRef(null);
  const frontRef = useRef(null);
  const centerRef = useRef(null);
  const reduce = useReducedMotion();

  useEffect(
    () =>
      startChromeOrbit(
        { host: hostRef.current, field: fieldRef.current, back: backRef.current, front: frontRef.current, center: centerRef.current },
        { reduce: Boolean(reduce) },
      ),
    [reduce],
  );

  return (
    <div ref={hostRef} className="chrome-orbit" aria-hidden="true">
      <canvas ref={fieldRef} className="chrome-orbit__field" />
      <span className="chrome-orbit__nebula" />
      <canvas ref={backRef} className="chrome-orbit__canvas" />
      <span ref={centerRef} className="chrome-orbit__center" style={{ opacity: 0 }}>
        <ChromeStar variant="large" src={ORBIT_STAR_IMAGES.large} style={{ '--star-size': 'var(--orbit-star, 140px)' }} />
      </span>
      <canvas ref={frontRef} className="chrome-orbit__canvas chrome-orbit__canvas--front" />
    </div>
  );
}
