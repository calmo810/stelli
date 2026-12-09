import React, { useEffect, useRef } from 'react';
import ChromeStar from '@/components/shared/ChromeStar';
import { STAR_SWIRL_EVENT, runStarSwirl } from '@/components/home/starSwirl';

// The three chrome Stelli stars, one each, sprinkled down the home page. Kept
// to the edges and never in the way of a click. When the hero asks, they fly
// in, swirl around its phrase, and fly back to their spots.
const STARS = [
  { variant: 'large', top: '16%', left: '7%', size: 44, delay: 0 },
  { variant: 'medium', top: '30%', left: '88%', size: 34, delay: 1.4 },
  { variant: 'small', top: '66%', left: '5%', size: 28, delay: 0.7 },
];

export default function StarSprinkle() {
  const layerRef = useRef(null);
  const starRefs = useRef([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let stop = null;
    const onSwirl = (event) => {
      const target = event.detail?.target;
      const layer = layerRef.current;
      const stars = starRefs.current.filter(Boolean);
      if (!target || !layer || stars.length === 0) return;
      if (stop) stop();
      stop = runStarSwirl({ layer, stars, target });
    };
    window.addEventListener(STAR_SWIRL_EVENT, onSwirl);
    return () => {
      window.removeEventListener(STAR_SWIRL_EVENT, onSwirl);
      if (stop) stop();
    };
  }, []);

  return (
    <div ref={layerRef} aria-hidden className="absolute inset-0 z-20 overflow-hidden pointer-events-none">
      {STARS.map((star, i) => (
        <span
          key={star.variant}
          ref={(el) => {
            starRefs.current[i] = el;
          }}
          className="star-sprinkle absolute"
          style={{ top: star.top, left: star.left, width: star.size, height: star.size }}
        >
          <ChromeStar variant={star.variant} size={star.size} delay={star.delay} />
        </span>
      ))}
    </div>
  );
}
