import React, { useEffect, useRef, useState } from 'react';
import { CHROME_STARS } from '@/components/shared/ChromeStar';
import '@/styles/portraitPop.css';

const TAP_HOLD_MS = 1400;

/**
 * A photographer's round portrait that comes alive: on hover it lifts toward
 * you, a chrome ring spins up around it, a band of light sweeps the photo and a
 * small chrome Stelli star pops out at the corner. Same metal and glint as the
 * home page stars.
 *
 * Touch screens have no hover, so a tap plays it, and it plays once on its own
 * the first time the portrait scrolls into view.
 *
 * Wrap the existing round photo (it keeps its own size and rings). Pass
 * `active` to light it up from outside too, such as when its card is hovered.
 */
export default function PortraitPop({ children, accent = undefined, active = false, className = '', style = undefined }) {
  const ref = useRef(null);
  const timer = useRef(0);
  const [tapped, setTapped] = useState(false);

  const play = () => {
    clearTimeout(timer.current);
    setTapped(true);
    timer.current = setTimeout(() => setTapped(false), TAP_HOLD_MS);
  };

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof window === 'undefined' || !window.matchMedia('(hover: none)').matches) {
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          timer.current = setTimeout(play, 350);
          observer.disconnect();
        }
      },
      { threshold: 0.9 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  return (
    <span
      ref={ref}
      className={`st-portrait ${active || tapped ? 'is-pop' : ''} ${className}`}
      style={{ ...(accent ? { '--pop-acc': accent } : null), ...style }}
      onPointerDown={(event) => event.pointerType !== 'mouse' && play()}
    >
      <span aria-hidden className="st-portrait__glow" />
      <span className="st-portrait__lift">
        <span aria-hidden className="st-portrait__ring" />
        {children}
        <span aria-hidden className="st-portrait__glint" />
        <img aria-hidden alt="" src={CHROME_STARS.small} draggable={false} className="st-portrait__star" />
      </span>
    </span>
  );
}
