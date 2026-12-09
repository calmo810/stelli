import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import SmoothImage from '@/components/shared/SmoothImage';
import { STAR_SWIRL_EVENT, SWIRL_TOTAL_MS } from '@/components/home/starSwirl';

// Full-bleed hero still: Elon University's main quad with the Alamance
// Building, taken at full resolution (2460px) from the Stelli brand guide.
const POSTER_WIDTHS = [1280, 1920, 2460];
const POSTER = '/hero/elon-campus-2460.webp';
const POSTER_SRCSET = POSTER_WIDTHS.map((w) => `/hero/elon-campus-${w}.webp ${w}w`).join(', ');
// The hero is object-cover at full screen height, so on a portrait phone the
// 3:2 photo renders far wider than the viewport (height × 1.5, plus the Ken
// Burns zoom). Telling the browser that keeps phones from picking a small
// rendition and stretching it.
const POSTER_SIZES = '(max-aspect-ratio: 3/2) 170vh, 115vw';

// Every phrase reads on from "Need a photographer for".
const PHRASES = [
  "your club's event?",
  'senior pics by the fountain?',
  'LinkedIn photos?',
  'headshots?',
  'your SGA campaign?',
  'big/little reveal?',
  'your a cappella concert?',
  'date party?',
  "your band's gig?",
  'graduation weekend?',
  'your small business?',
  'your dance recital?',
];

const TYPE_MS = 55;
const HOLD_MS = 1800;
const DELETE_MS = 25;
const GAP_MS = 250;
const START_MS = 600;

// Phrases the side stars fly in and swirl around once they finish typing.
// They hold until the stars are home again.
const ORBIT_PHRASES = new Set(['senior pics by the fountain?']);
const ORBIT_HOLD_MS = SWIRL_TOTAL_MS + 450;

const EMPTY_TYPER = { index: 0, text: '', deleting: false, started: false };

/** @type {React.CSSProperties} */
const HIGHLIGHT = {
  display: 'inline',
  background: 'hsl(var(--neon-lime))',
  color: 'hsl(var(--ink))',
  padding: '.02em .22em .06em',
  borderRadius: 6,
  WebkitBoxDecorationBreak: 'clone',
  boxDecorationBreak: 'clone',
};

const TILT = {
  gridArea: '1 / 1',
  display: 'inline-block',
  transform: 'rotate(-1.5deg)',
  marginTop: '.18em',
};

// The highlighter settles at a different angle for each phrase, so it never
// sits at the same slant twice in a row.
const TILTS = [-1.6, 1.2, -0.9, 1.7, -1.3, 0.8];

const CARET = {
  display: 'inline-block',
  width: 2,
  height: '.8em',
  marginLeft: 2,
  verticalAlign: '-.05em',
  background: 'hsl(var(--ink))',
  animation: 'stelliCaretBlink 1s steps(1) infinite',
};

// Room kept clear at the top and bottom of the hero: the tab bar's height plus
// some air on phones, a fixed margin on desktop where there is no tab bar.
const HERO_EDGE = 'max(88px, calc(var(--tabbar-h) + 20px))';

const BUTTON = {
  borderRadius: 980,
  padding: '15px 30px',
};

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setReduced(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export default function HeroVideo() {
  const reduced = usePrefersReducedMotion();
  const [typer, setTyper] = useState(EMPTY_TYPER);
  const heroRef = useRef(null);
  const parallaxRef = useRef(null);
  const copyRef = useRef(null);
  const highlightRef = useRef(null);

  // Scroll parallax: the photo sinks slower than the page and the copy lifts
  // and fades, so the hero hands off to the next section instead of cutting.
  useEffect(() => {
    if (reduced) return undefined;
    const hero = heroRef.current;
    if (!hero) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const heroH = hero.offsetHeight;
      const y = Math.min(window.scrollY, heroH);
      if (parallaxRef.current) {
        parallaxRef.current.style.transform = `translate3d(0, ${y * 0.32}px, 0)`;
      }
      if (copyRef.current) {
        copyRef.current.style.transform = `translate3d(0, ${y * -0.12}px, 0)`;
        copyRef.current.style.opacity = String(Math.max(0, 1 - (y / heroH) * 1.4));
      }
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  useEffect(() => {
    if (reduced) return undefined;
    const target = PHRASES[typer.index];
    let delay;
    let next;

    if (!typer.deleting) {
      if (typer.text.length < target.length) {
        delay = typer.started ? TYPE_MS : START_MS;
        next = { ...typer, text: target.slice(0, typer.text.length + 1), started: true };
      } else {
        delay = ORBIT_PHRASES.has(target) ? ORBIT_HOLD_MS : HOLD_MS;
        next = { ...typer, deleting: true };
      }
    } else if (typer.text.length > 0) {
      delay = DELETE_MS;
      next = { ...typer, text: typer.text.slice(0, -1) };
    } else {
      delay = GAP_MS;
      next = { ...typer, deleting: false, index: (typer.index + 1) % PHRASES.length };
    }

    const timer = setTimeout(() => setTyper(next), delay);
    return () => clearTimeout(timer);
  }, [typer, reduced]);

  const shownText = reduced ? PHRASES[0] : typer.text;
  const tilt = TILTS[typer.index % TILTS.length];
  const showOrbit =
    !reduced && !typer.deleting && ORBIT_PHRASES.has(PHRASES[typer.index]) && typer.text === PHRASES[typer.index];

  // Once a swirl phrase is fully typed, call the side stars in.
  useEffect(() => {
    if (!showOrbit || !highlightRef.current) return;
    window.dispatchEvent(new CustomEvent(STAR_SWIRL_EVENT, { detail: { target: highlightRef.current } }));
  }, [showOrbit]);
  const longest = PHRASES.reduce((a, phrase) => (phrase.length > a.length ? phrase : a), '');

  return (
    <section
      ref={heroRef}
      data-hero
      className="relative w-full overflow-hidden bg-ink"
      style={{ height: '100svh', minHeight: 600 }}
    >
      <style>{`@keyframes stelliCaretBlink { 50% { opacity: 0 } }`}</style>

      <div ref={parallaxRef} className="absolute inset-0 will-change-transform">
        <div className="absolute inset-0 ken-burns">
          <SmoothImage
            priority
            src={POSTER}
            srcSet={POSTER_SRCSET}
            sizes={POSTER_SIZES}
            alt="Students crossing the main quad at Elon University, Alamance Building behind"
            className="absolute inset-0 w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Layered scrim: a deep floor for the copy, a soft vignette for depth,
          and a faint lime bloom so the photo sits inside the brand. */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: [
            'linear-gradient(to top, hsl(var(--ink)) 0%, hsl(var(--ink) / 0.86) 18%, hsl(var(--ink) / 0.5) 48%, hsl(var(--ink) / 0.28) 78%, hsl(var(--ink) / 0.45) 100%)',
            'radial-gradient(120% 90% at 50% 40%, transparent 55%, hsl(var(--ink) / 0.55) 100%)',
            'radial-gradient(60% 40% at 50% 100%, hsl(var(--neon-lime) / 0.07), transparent 70%)',
          ].join(', '),
        }}
      />

      {/* Equal padding top and bottom keeps the headline at the exact middle of
          the screen. The bottom padding clears the floating phone tab bar, so
          both buttons always sit fully above it. */}
      <div
        ref={copyRef}
        className="absolute inset-0 flex flex-col items-center text-center px-5 md:px-10 will-change-transform"
        style={{ paddingTop: HERO_EDGE, paddingBottom: HERO_EDGE }}
      >
        <div className="flex-1" aria-hidden />
        <div className="w-full max-w-[900px]">
          <h1
            className="font-display"
            style={{ fontWeight: 500, lineHeight: 1.08, letterSpacing: '-0.015em', fontSize: 'clamp(28px, 4.8vw, 68px)' }}
          >
            Need a photographer for
            <span className="sr-only">{` ${PHRASES.join(' ')}`}</span>

            <span aria-hidden className="grid">
              <span className="invisible" style={TILT}>
                <span style={HIGHLIGHT}>{`${longest} `}</span>
              </span>
              <span
                style={{ ...TILT, transform: `rotate(${tilt}deg)`, transition: 'transform 420ms ease-out' }}
              >
                <span ref={highlightRef} style={HIGHLIGHT}>
                  <span style={{ fontStyle: 'italic' }}>{shownText}</span>
                  {!reduced && <span style={CARET} />}
                </span>
              </span>
            </span>
          </h1>
        </div>

        <div className="flex-1 w-full max-w-[900px] flex flex-col justify-end md:justify-start">
          <div className="flex flex-wrap justify-center pt-8 md:pt-10" style={{ gap: 12 }}>
            <Link
              to="/creators"
              className="label-mono text-[11px] font-semibold w-full sm:w-auto text-center transition-[transform,box-shadow] duration-500 ease-st hover:-translate-y-0.5"
              style={{
                ...BUTTON,
                background: 'hsl(var(--neon-lime))',
                color: 'hsl(var(--ink))',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,.45), 0 10px 30px -10px hsl(var(--neon-lime) / 0.55)',
              }}
            >
              Book a creator
            </Link>
            <Link
              to="/register?role=creator"
              className="label-mono text-[11px] font-semibold w-full sm:w-auto text-center transition-colors duration-300 hover:bg-white/10"
              style={{
                ...BUTTON,
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#fff',
                background: 'rgba(255,255,255,0.04)',
                backdropFilter: 'blur(12px) saturate(1.4)',
                WebkitBackdropFilter: 'blur(12px) saturate(1.4)',
              }}
            >
              Shoot with Stelli
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}