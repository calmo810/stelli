import React, { useEffect, useRef } from 'react';
import { PEN_STROKES, SIGNATURE_STARS, SIGNATURE_VIEW, paceStroke } from '@/lib/stelliSignature';

const FIRST_PAUSE = 250;
const PEN_LIFT = 40;

/** The nib's width `along` (0 to 1) a part of a stroke. */
function nibAt(nib, along) {
  const at = Math.min(1, Math.max(0, along)) * (nib.length - 1);
  const i = Math.min(nib.length - 2, Math.floor(at));
  return nib[i] + (nib[i + 1] - nib[i]) * (at - i);
}

/**
 * The Stelli logo, written on the first time it scrolls into view; then the stars
 * fade in. The pen's line is clipped to the logo's own outline, so what is written
 * is the finished logo and nothing changes when the pen stops. With reduced motion
 * it is simply there.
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
    penRefs.current.forEach((pens, s) => {
      const lengths = pens.map((pen) => pen.getTotalLength());
      const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((sum, length) => sum + length, 0));
      const total = lengths.reduce((sum, length) => sum + length, 0);
      const { duration, frames } = paceStroke(total, (at) => {
        const i = starts.filter((start) => start <= at).length - 1;
        return pens[i].getPointAtLength(at - starts[i]);
      });

      // Every part runs on the whole stroke's clock, so the pen passes from one
      // part to the next without a hitch. The nib leads, as thick as the lettering
      // is at that point. A wider pen follows under it to fill the corners, its
      // front never ahead of the nib, so the ink only ever grows at the nib.
      pens.forEach((pen, i) => {
        const length = lengths[i];
        const { nib, width } = PEN_STROKES[s][i];
        const write = (lag, dash, look) => frames.map(({ at, time }) => {
          const done = Math.min(length, at * total - starts[i] - Math.min(lag, (1 - at) * total));
          return {
            offset: time,
            strokeDasharray: `${dash} ${length * 4}`,
            strokeDashoffset: done <= 0 ? dash + length : dash - done,
            ...look?.(done / length),
          };
        });
        // The nib is only as long as it needs to be to cover the pen behind it.
        // Drawn over the whole stroke, it would thicken the edges and then let go.
        animations.push(
          pen.animate(
            write(0, width, (along) => ({ strokeWidth: `${nibAt(nib, along)}px` })),
            { duration, delay: wait, fill: 'both' },
          ),
          pen.nextSibling.animate(write(width / 2, length + 1), { duration, delay: wait, fill: 'backwards' }),
        );
      });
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
      <defs>
        {PEN_STROKES.map((parts, s) => parts.map((part, i) => (
          <clipPath key={part.line} id={`stelli-stroke-${s}-${i}`}>
            <path d={part.shape} clipRule="evenodd" />
          </clipPath>
        )))}
      </defs>
      <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
        {PEN_STROKES.map((parts, s) => parts.map((part, i) => (
          <g key={part.line} clipPath={`url(#stelli-stroke-${s}-${i})`}>
            <path ref={(el) => { (penRefs.current[s] ||= [])[i] = el; }} d={part.line} strokeWidth="0" />
            <path d={part.line} strokeWidth={part.width} />
          </g>
        )))}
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
