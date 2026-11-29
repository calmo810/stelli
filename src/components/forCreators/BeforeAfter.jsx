import React, { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import DmChaos from './DmChaos';
import StelliCalm from './StelliCalm';

const clampPos = (v) => Math.min(96, Math.max(4, v));

/** A photographer's before/after slider: your DMs on the left, the same booking on Stelli on the right. */
export default function BeforeAfter() {
  const ref = useRef(null);
  const dragging = useRef(false);
  const touched = useRef(false);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [pos, setPos] = useState(50);

  // One gentle sweep the first time it scrolls in, so it's clear the line moves.
  useEffect(() => {
    if (!inView || reduce) return undefined;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      if (touched.current) return;
      const k = Math.min(1, (now - start) / 2400);
      setPos(50 + Math.sin(k * Math.PI * 2) * 20 * (1 - k));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, reduce]);

  const follow = (e) => {
    const r = ref.current.getBoundingClientRect();
    setPos(clampPos(((e.clientX - r.left) / r.width) * 100));
  };
  const onDown = (e) => {
    touched.current = true;
    dragging.current = true;
    ref.current.setPointerCapture?.(e.pointerId);
    follow(e);
  };
  const onKey = (e) => {
    const step = e.shiftKey ? 12 : 4;
    const next = { ArrowLeft: pos - step, ArrowRight: pos + step, Home: 4, End: 96 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    touched.current = true;
    setPos(clampPos(next));
  };

  return (
    <Reveal className="fc-ba-wrap">
      <div
        ref={ref}
        className="fc-ba fc-ink"
        style={/** @type {React.CSSProperties} */ ({ '--pos': `${pos}%` })}
        onPointerDown={onDown}
        onPointerMove={(e) => dragging.current && follow(e)}
        onPointerUp={() => { dragging.current = false; }}
        onPointerCancel={() => { dragging.current = false; }}
      >
        <div className="fc-ba__layer fc-ba__before"><DmChaos /></div>
        <div className="fc-ba__layer fc-ba__after"><StelliCalm /></div>
        <span className="fc-ba__tag fc-ba__tag--before">Before · Your DMs</span>
        <span className="fc-ba__tag fc-ba__tag--after">After · Stelli</span>
        <div
          className="fc-ba__handle"
          role="slider"
          tabIndex={0}
          aria-label="Compare booking in your DMs with booking on Stelli"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos)}
          aria-valuetext={`${Math.round(100 - pos)}% Stelli`}
          onKeyDown={onKey}
        >
          <span className="fc-ba__knob"><ChevronLeft /><ChevronRight /></span>
        </div>
      </div>
      <p className="fc-ba__hint">Drag the line to see the difference.</p>
    </Reveal>
  );
}
