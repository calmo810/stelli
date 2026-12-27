import React, { useEffect, useRef } from 'react';
import { PEN_STROKES, SIGNATURE_STARS, WORDMARK_PATH } from '@/lib/stelliSignature';

const PEN_SPEED = 3.4; // wordmark units per millisecond
const PEN_LIFT = 70;
const MASK = 'url(#stelli-signature-ink)';

/** The Stelli wordmark, signed by hand the first time it scrolls into view, with
 *  the stars landing last. With reduced motion it is simply there. */
export default function StelliSignature({ className = '' }) {
  const svgRef = useRef(null);
  const wordRef = useRef(null);
  const penRefs = useRef([]);
  const starRefs = useRef([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!('IntersectionObserver' in window) || !svgRef.current.animate) return undefined;

    const word = wordRef.current;
    const pens = penRefs.current;
    const stars = starRefs.current;
    const animations = [];
    let done = 0;

    const reveal = () => {
      word.removeAttribute('mask');
      pens.forEach((pen) => { pen.style.opacity = ''; });
      stars.forEach((star) => { star.style.opacity = ''; });
    };

    const sign = () => {
      let wait = 150;
      pens.forEach((pen) => {
        const length = pen.getTotalLength();
        const duration = length / PEN_SPEED;
        pen.style.opacity = '';
        pen.style.strokeDasharray = `${length} ${length + 200}`;
        animations.push(
          pen.animate([{ strokeDashoffset: length + 60 }, { strokeDashoffset: 0 }], {
            duration, delay: wait, fill: 'both', easing: 'cubic-bezier(.4, .1, .5, 1)',
          }),
        );
        wait += duration + PEN_LIFT;
      });
      stars.forEach((star, i) => {
        star.style.opacity = '';
        animations.push(
          star.animate(
            [
              { transform: 'scale(0) rotate(-90deg)' },
              { transform: 'scale(1.15) rotate(8deg)', offset: 0.7 },
              { transform: 'none' },
            ],
            { duration: 620, delay: wait + i * 110, fill: 'both', easing: 'ease-out' },
          ),
        );
      });
      // The finished word is the real lettering, not the pen's uncovering of it.
      done = window.setTimeout(() => word.removeAttribute('mask'), wait + 60);
    };

    word.setAttribute('mask', MASK);
    pens.forEach((pen) => { pen.style.opacity = 0; });
    stars.forEach((star) => { star.style.opacity = 0; });

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        sign();
      },
      { threshold: 0.6 },
    );
    observer.observe(svgRef.current);

    return () => {
      observer.disconnect();
      window.clearTimeout(done);
      animations.forEach((animation) => animation.cancel());
      reveal();
    };
  }, []);

  return (
    <svg ref={svgRef} viewBox="21 -725 2123 980" role="img" aria-label="Stelli" className={className}>
      <defs>
        <mask id="stelli-signature-ink" maskUnits="userSpaceOnUse" x="0" y="-760" width="2200" height="1060">
          <g fill="none" stroke="#fff" strokeLinecap="round" strokeLinejoin="round">
            {PEN_STROKES.map((stroke, i) => (
              <path key={stroke.d} ref={(el) => { penRefs.current[i] = el; }} d={stroke.d} strokeWidth={stroke.width} />
            ))}
          </g>
        </mask>
      </defs>
      <g ref={wordRef}>
        <path d={WORDMARK_PATH} fill="#fff" />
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
          className="st-signature__star"
        />
      ))}
    </svg>
  );
}
