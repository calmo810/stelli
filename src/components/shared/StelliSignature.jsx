import React, { useEffect, useRef } from 'react';
import { NIB_WIDTH, PEN_STROKES, SIGNATURE_STARS, SIGNATURE_VIEW, paceStroke } from '@/lib/stelliSignature';

const FIRST_PAUSE = 250;
const PEN_LIFT = 40;
const FILL_LAG = 45; // how far behind the nib the ink spreads into the corners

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
    penRefs.current.forEach((pens) => {
      const lengths = pens.map((pen) => pen.getTotalLength());
      const starts = lengths.map((_, i) => lengths.slice(0, i).reduce((sum, length) => sum + length, 0));
      const total = lengths.reduce((sum, length) => sum + length, 0);
      const { duration, frames, timeAt } = paceStroke(total, (at) => {
        const i = starts.filter((start) => start <= at).length - 1;
        return pens[i].getPointAtLength(at - starts[i]);
      });

      // Every part runs on the whole stroke's clock, so the pen passes from one
      // part to the next without a hitch.
      pens.forEach((pen, i) => {
        const length = lengths[i];
        const from = starts[i] / total;
        const to = i === pens.length - 1 ? 1 : starts[i + 1] / total;
        const steps = [
          { at: from, time: timeAt(from) },
          ...frames.filter(({ at }) => at > from && at < to),
          { at: to, time: timeAt(to) },
        ];
        const strokeDasharray = `${length + 1} ${length * 4}`;
        const unwritten = { strokeDasharray, strokeDashoffset: length * 2 };
        const finished = { strokeDasharray, strokeDashoffset: 0 };

        [pen, pen.nextSibling].forEach((ink, layer) => {
          const write = steps.map(({ at, time }) => {
            // The spread catches up with the nib as the stroke ends.
            const lag = layer ? Math.min(FILL_LAG, ((1 - at) * total) / 2) : 0;
            const done = (at - from) * total - lag;
            return { offset: time, strokeDasharray, strokeDashoffset: done <= 0 ? length * 2 : length - done };
          });
          const before = i ? [{ offset: 0, ...unwritten }, { offset: steps[0].time, ...unwritten }] : [];
          const after = to < 1 ? [{ offset: timeAt(to), ...finished }, { offset: 1, ...finished }] : [];
          animations.push(ink.animate([...before, ...write, ...after], { duration, delay: wait, fill: 'backwards' }));
        });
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
            <path ref={(el) => { (penRefs.current[s] ||= [])[i] = el; }} d={part.line} strokeWidth={NIB_WIDTH} />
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
