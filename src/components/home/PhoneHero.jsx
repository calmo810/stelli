import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ChromeStar from '@/components/shared/ChromeStar';
import '@/styles/phoneHero.css';

// The phone home hero. Laptops keep HeroVideo; this one only renders below the
// md breakpoint (see Home.jsx). The Elon quad sits in a camera viewfinder that
// racks into focus once and locks onto the two students walking the path,
// because on Stelli the client is the star.

const PHOTO = '/hero/elon-campus-1280.webp';
const PHOTO_SRCSET = [1280, 1920].map((w) => `/hero/elon-campus-${w}.webp ${w}w`).join(', ');
// The card is portrait and the photo 3:2, so the photo renders about 1.5x the
// card's height wide. 150vw tells the browser that.
const PHOTO_SIZES = '150vw';
const PHOTO_RATIO = 1280 / 854;
// Horizontal crop: keep Alamance and the path in view.
const FOCUS_X = 0.64;
// The two students on the path, as fractions of the photo.
const SUBJECT = { x0: 0.6, x1: 0.745, y0: 0.645, y1: 0.885 };

// Reads on from "For": each one is a real kind of shoot students book.
const PHRASES = [
  'senior pics by the fountain',
  "your club's event",
  'LinkedIn headshots',
  'big/little reveal',
  'graduation weekend',
  'date party',
  "your band's gig",
  'your small business',
];

const CHIPS = [
  { label: 'Grad & campus', to: '/creators?filter=grad' },
  { label: 'Headshots', to: '/creators?filter=headshots' },
  { label: 'Events', to: '/creators?filter=events' },
  { label: 'See everyone', to: '/creators' },
];

const TYPE_MS = 52;
const HOLD_MS = 2200;
const DELETE_MS = 22;
const GAP_MS = 320;
const START_MS = 1700;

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

/** Types each phrase out, holds it, deletes it, and moves to the next. */
function useTyper(reduced) {
  const [state, setState] = useState({ index: 0, text: '', deleting: false, started: false });

  useEffect(() => {
    if (reduced) return undefined;
    const target = PHRASES[state.index];
    let delay;
    let next;
    if (!state.deleting) {
      if (state.text.length < target.length) {
        delay = state.started ? TYPE_MS : START_MS;
        next = { ...state, text: target.slice(0, state.text.length + 1), started: true };
      } else {
        delay = HOLD_MS;
        next = { ...state, deleting: true };
      }
    } else if (state.text.length > 0) {
      delay = DELETE_MS;
      next = { ...state, text: state.text.slice(0, -1) };
    } else {
      delay = GAP_MS;
      next = { ...state, deleting: false, index: (state.index + 1) % PHRASES.length };
    }
    const timer = setTimeout(() => setState(next), delay);
    return () => clearTimeout(timer);
  }, [state, reduced]);

  return reduced ? { index: 0, text: PHRASES[0] } : state;
}

/**
 * Where the students land inside the card once the photo is object-cover'd,
 * with some air around them, in px.
 */
function useSubjectBox(frameRef) {
  const [box, setBox] = useState(null);
  useLayoutEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const measure = () => {
      const w = frame.clientWidth;
      const h = frame.clientHeight;
      if (!w || !h) return;
      let iw;
      let ih;
      let ox;
      let oy;
      if (w / h < PHOTO_RATIO) {
        ih = h;
        iw = h * PHOTO_RATIO;
        ox = (w - iw) * FOCUS_X;
        oy = 0;
      } else {
        iw = w;
        ih = w / PHOTO_RATIO;
        ox = 0;
        oy = (h - ih) * 0.5;
      }
      const x0 = ox + SUBJECT.x0 * iw;
      const x1 = ox + SUBJECT.x1 * iw;
      const y0 = oy + SUBJECT.y0 * ih;
      const y1 = oy + SUBJECT.y1 * ih;
      const pad = Math.max(8, (x1 - x0) * 0.14);
      const left = Math.max(10, x0 - pad);
      const top = Math.max(10, y0 - pad);
      setBox({
        left,
        top,
        width: Math.min(w - 10, x1 + pad) - left,
        height: Math.min(h - 10, y1 + pad) - top,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frameRef]);
  return box;
}

export default function PhoneHero() {
  const reduced = usePrefersReducedMotion();
  const typer = useTyper(reduced);
  const frameRef = useRef(null);
  const imgRef = useRef(null);
  const box = useSubjectBox(frameRef);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const img = imgRef.current;
    if (img?.complete && img.naturalWidth > 0) setLoaded(true);
    // A slow network still gets the copy and frame, just without the photo yet.
    const fallback = setTimeout(() => setLoaded(true), 3000);
    return () => clearTimeout(fallback);
  }, []);

  return (
    <section className={`ph-hero ${loaded ? 'is-ready' : ''}`} data-hero>
      <div className="ph-stage">
        <div ref={frameRef} className="ph-frame">
          <div className="ph-drift">
            <img
              ref={imgRef}
              className="ph-photo"
              src={PHOTO}
              srcSet={PHOTO_SRCSET}
              sizes={PHOTO_SIZES}
              alt="Two students walking the main quad at Elon University, Alamance Building behind"
              decoding="async"
              {...{ fetchpriority: 'high' }}
              draggable={false}
              style={{ objectPosition: `${FOCUS_X * 100}% 50%` }}
              onLoad={() => setLoaded(true)}
              onError={() => setLoaded(true)}
            />
            {box && (
              <span
                aria-hidden
                className="ph-focus"
                style={{ left: box.left, top: box.top, width: box.width, height: box.height }}
              >
                <i className="ph-focus__c ph-focus__c--tl" />
                <i className="ph-focus__c ph-focus__c--tr" />
                <i className="ph-focus__c ph-focus__c--bl" />
                <i className="ph-focus__c ph-focus__c--br" />
              </span>
            )}
          </div>

          <span aria-hidden className="ph-shade" />

          <p className="ph-tag" aria-hidden>
            <span className="ph-tag__dot" />
            <span className="ph-tag__for">For</span>
            <span className="ph-tag__text">{typer.text}</span>
            {!reduced && <span className="ph-tag__caret" />}
          </p>
        </div>

        <span aria-hidden className="ph-star ph-star--a">
          <ChromeStar variant="large" size={38} delay={0} />
        </span>
        <span aria-hidden className="ph-star ph-star--b">
          <ChromeStar variant="small" size={22} delay={1.2} />
        </span>
      </div>

      <div className="ph-copy">
        <h1 className="ph-title">
          Book a photographer for the moments <em>you only get once.</em>
        </h1>
        <p className="ph-sub">
          Vetted student photographers and filmmakers at Elon. Free to request; nothing is charged until you accept a quote.
        </p>

        <nav className="ph-chips" aria-label="Shoot types">
          {CHIPS.map((chip) => (
            <Link key={chip.label} to={chip.to} className="ph-chip">
              {chip.label}
            </Link>
          ))}
        </nav>

        <Link to="/creators" className="ph-cta">
          Find a photographer
          <ArrowRight aria-hidden className="ph-cta__arrow" />
        </Link>
        <Link to="/register?role=creator" className="ph-join">
          Take photos? <span>Join Stelli</span>
        </Link>
      </div>
    </section>
  );
}
