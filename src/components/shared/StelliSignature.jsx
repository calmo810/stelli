import React, { useEffect, useRef } from 'react';
import { PEN_STROKES, PEN_WIDTH, SIGNATURE_STARS, SIGNATURE_VIEW, paceStroke } from '@/lib/stelliSignature';

const FIRST_PAUSE = 250;
const PEN_LIFT = 90;

/**
 * "Stelli" in one clean pen line. It writes itself the first time it scrolls into
 * view, then the stars fade in. The line being written is the finished line, so
 * nothing changes when the pen stops. With reduced motion it is simply there.
 */
export default function StelliSignature({ className = '' }) {
  const svgRef = useRef(null);
  const penRefs = useRef([]);
  const starRefs = useRef([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!('IntersectionObserver' in window) || !svgRef.current.animate) return undefined;

    const animations = [];
    let wait = FIRST_PAUSE;

    // Everything is set up paused at its first frame, then played together.
    penRefs.current.forEach((pen) => {
      const length = pen.getTotalLength();
      const hidden = length + PEN_WIDTH * 2; // far enough back to tuck the round tip away
      const { duration, frames } = paceStroke(length, (at) => pen.getPointAtLength(at));
      const dash = `${length + 1} ${hidden * 2}`;
      animations.push(
        pen.animate(
          frames.map(({ at, time }) => ({
            offset: time,
            strokeDasharray: dash,
            strokeDashoffset: at === 0 ? hidden : length * (1 - at),
          })),
          { duration, delay: wait, fill: 'backwards' },
        ),
      );
      wait += duration + PEN_LIFT;
    });
    starRefs.current.forEach((star, i) => {
      animations.push(
        star.animate(
          [{ opacity: 0 }, { opacity: 1 }],
          { duration: 700, delay: wait + i * 140, fill: 'backwards', easing: 'ease-out' },
        ),
      );
    });
    animations.forEach((animation) => animation.pause());

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        animations.forEach((animation) => animation.play());
      },
      { threshold: 0.6 },
    );
    observer.observe(svgRef.current);

    return () => {
      observer.disconnect();
      animations.forEach((animation) => animation.cancel());
    };
  }, []);

  return (
    <svg ref={svgRef} viewBox={SIGNATURE_VIEW} role="img" aria-label="Stelli" className={className}>
      <g fill="none" stroke="#fff" strokeWidth={PEN_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        {PEN_STROKES.map((d, i) => (
          <path key={d} ref={(el) => { penRefs.current[i] = el; }} d={d} />
        ))}
      </g>
      {SIGNATURE_STARS.map((star, i) => (
        <image
          key={star.size}
          ref={(el) => { starRefs.current[i] = el; }}
          href={`/stars/hd/chrome-star-${star.size}.webp`}
          x={star.x}
          y={star.y}
          width={star.width}
          height={star.width}
          // One layer before, during and after the fade, so it can't flicker as it ends.
          style={{ willChange: 'opacity' }}
        />
      ))}
    </svg>
  );
}
