import React, { useEffect, useRef } from 'react';
import { inkPiece, readyPen } from '@/lib/ink';
import { SIGNATURE_STARS, WORDMARK_PATH, planSignature } from '@/lib/stelliSignature';

const VIEW = { x: 21, y: -725, width: 2123, height: 980 };
const PRESS = 85; // ms for the nib to press from a fine tip to its full width
const FINE_TIP = 0.3; // how much of the width shows the instant the pen arrives
const FIRST_PAUSE = 200;

/**
 * The Stelli wordmark, signed by hand the first time it scrolls into view, with
 * the stars landing last. The ink is laid along the pen's real path on a canvas
 * and trimmed to the lettering, so the finished signature is exactly the logo.
 * With reduced motion it is simply there.
 */
export default function StelliSignature({ className = '' }) {
  const boxRef = useRef(null);
  const wordRef = useRef(null);
  const canvasRef = useRef(null);
  const starRefs = useRef([]);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    if (!('IntersectionObserver' in window) || !window.Path2D || !boxRef.current.animate) return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    const wet = document.createElement('canvas');
    const wetCtx = wet.getContext('2d');
    if (!ctx || !wetCtx) return undefined;

    const word = wordRef.current;
    // Refs are detached (set to null) before this effect's cleanup runs, so only
    // keep the stars that are still on the page.
    const stars = starRefs.current.filter(Boolean);
    if (!word) return undefined;
    const lettering = new Path2D(WORDMARK_PATH);
    const { strokes, duration } = planSignature();
    const animations = [];
    let frame = 0;
    let started = false;

    const show = () => {
      if (word) word.style.opacity = '';
      stars.forEach((star) => { if (star) star.style.opacity = ''; });
      if (canvas) canvas.width = 0;
    };

    const landStars = () => {
      stars.forEach((star, i) => {
        if (!star) return;
        star.style.opacity = '';
        animations.push(
          star.animate(
            [
              { transform: 'scale(0) rotate(-35deg)', opacity: 0 },
              { transform: 'scale(1) rotate(0deg)', opacity: 1 },
            ],
            { duration: 520, delay: i * 120, fill: 'backwards', easing: 'cubic-bezier(.2, 1.35, .4, 1)' },
          ),
        );
      });
    };

    const sign = () => {
      started = true;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      wet.width = canvas.width;
      wet.height = canvas.height;
      const scale = canvas.width / VIEW.width;
      [ctx, wetCtx].forEach((c) => c.setTransform(scale, 0, 0, scale, -VIEW.x * scale, -VIEW.y * scale));
      readyPen(wetCtx);

      // Pieces only ever get wider as the nib presses down, so each frame adds to
      // the last and only the pieces still pressing need drawing again.
      const firstWet = strokes.map(() => 1);
      let clock = -FIRST_PAUSE;
      let before = 0;

      const draw = (now) => {
        // A hidden tab or a slow frame pauses the pen instead of skipping ahead.
        clock += before ? Math.min(now - before, 40) : 0;
        before = now;

        strokes.forEach((stroke, s) => {
          for (let i = firstWet[s]; i < stroke.length && stroke[i].t <= clock; i += 1) {
            const age = Math.min(1, (clock - stroke[i].t) / PRESS);
            const press = FINE_TIP + (1 - FINE_TIP) * (1 - (1 - age) ** 2);
            inkPiece(wetCtx, stroke[i - 1], stroke[i], stroke[i].r * press);
            if (age === 1 && i === firstWet[s]) firstWet[s] += 1;
          }
        });

        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(wet, 0, 0);
        ctx.restore();
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fill(lettering);
        ctx.globalCompositeOperation = 'source-over';

        if (clock < duration + PRESS) {
          frame = requestAnimationFrame(draw);
          return;
        }
        // The ink dries into the real lettering, crisp at any size.
        word.style.opacity = '';
        const dry = word.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160 });
        dry.onfinish = () => { canvas.width = 0; };
        animations.push(dry);
        landStars();
      };
      frame = requestAnimationFrame(draw);
    };

    word.style.opacity = 0;
    stars.forEach((star) => { star.style.opacity = 0; });

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        observer.disconnect();
        sign();
      },
      { threshold: 0.6 },
    );
    observer.observe(boxRef.current);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      animations.forEach((animation) => animation.cancel());
      show();
    };
  }, []);

  return (
    <div ref={boxRef} className={`relative ${className}`}>
      <svg
        viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.width} ${VIEW.height}`}
        role="img"
        aria-label="Stelli"
        className="block w-full overflow-visible"
      >
        <path ref={wordRef} d={WORDMARK_PATH} fill="#fff" />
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
      <canvas ref={canvasRef} aria-hidden className="absolute inset-0 h-full w-full" />
    </div>
  );
}