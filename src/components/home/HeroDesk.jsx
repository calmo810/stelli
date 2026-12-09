import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import StelliWordmark from '@/components/shared/StelliWordmark';
import useCurrentUser from '@/hooks/useCurrentUser';
import '@/styles/heroDesk.css';

// The laptop and desktop hero (1024px and up): one dark rounded card that holds
// its own header, a huge headline with the booking pill set into it, and the
// three chrome Stelli stars as one big metal object on the right. Phones keep
// HeroVideo.

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/creators', label: 'Browse creators' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/for-creators', label: 'For creators' },
  { to: '/faq', label: 'FAQ' },
];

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
];

// Cut at full size from the brand art (brand/Stelli-chrome-stars-4x.png), so
// they stay crisp when the big one fills half a retina laptop screen.
const STARS = [
  { key: 'large', src: '/stars/xl/chrome-star-large.webp', depth: 1 },
  { key: 'medium', src: '/stars/xl/chrome-star-medium.webp', depth: 1.8 },
  { key: 'small', src: '/stars/xl/chrome-star-small.webp', depth: 2.6 },
];

const RING_TEXT = 'Shoot with Stelli • For creators • ';

function useReducedMotion() {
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

function useTyper(reduced) {
  const [state, setState] = useState({ index: 0, text: '', deleting: false });
  useEffect(() => {
    if (reduced) return undefined;
    const target = PHRASES[state.index];
    let delay;
    let next;
    if (!state.deleting && state.text.length < target.length) {
      delay = state.text.length === 0 ? 900 : 55;
      next = { ...state, text: target.slice(0, state.text.length + 1) };
    } else if (!state.deleting) {
      delay = 1900;
      next = { ...state, deleting: true };
    } else if (state.text.length > 0) {
      delay = 24;
      next = { ...state, text: state.text.slice(0, -1) };
    } else {
      delay = 260;
      next = { index: (state.index + 1) % PHRASES.length, text: '', deleting: false };
    }
    const timer = setTimeout(() => setState(next), delay);
    return () => clearTimeout(timer);
  }, [state, reduced]);
  return reduced ? PHRASES[0] : state.text;
}

export default function HeroDesk() {
  const reduced = useReducedMotion();
  const typed = useTyper(reduced);
  const { user } = useCurrentUser();
  const cardRef = useRef(null);
  const sculptRef = useRef(null);

  // The stars lean toward the pointer, the small ones more than the big one,
  // so the group reads as one object with depth. Eased every frame so it
  // glides instead of tracking the mouse 1:1. The headline and stars also
  // drift apart a little as the page scrolls.
  useEffect(() => {
    if (reduced) return undefined;
    const card = cardRef.current;
    const sculpt = sculptRef.current;
    if (!card || !sculpt) return undefined;
    let target = { x: 0, y: 0 };
    const now = { x: 0, y: 0 };
    let frame = 0;
    const tick = () => {
      now.x += (target.x - now.x) * 0.06;
      now.y += (target.y - now.y) * 0.06;
      sculpt.style.setProperty('--px', now.x.toFixed(4));
      sculpt.style.setProperty('--py', now.y.toFixed(4));
      const scroll = Math.min(window.scrollY, window.innerHeight);
      card.style.setProperty('--scroll', String(Math.round(scroll)));
      frame = Math.abs(target.x - now.x) + Math.abs(target.y - now.y) > 0.0005 ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const onMove = (event) => {
      const rect = card.getBoundingClientRect();
      target = {
        x: ((event.clientX - rect.left) / rect.width - 0.5) * 2,
        y: ((event.clientY - rect.top) / rect.height - 0.5) * 2,
      };
      kick();
    };
    const onLeave = () => {
      target = { x: 0, y: 0 };
      kick();
    };
    card.addEventListener('pointermove', onMove);
    card.addEventListener('pointerleave', onLeave);
    window.addEventListener('scroll', kick, { passive: true });
    return () => {
      card.removeEventListener('pointermove', onMove);
      card.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('scroll', kick);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  return (
    <section data-hero className="hd" aria-label="Stelli">
      <div ref={cardRef} className={`hd-card ${reduced ? 'is-still' : ''}`}>
        <div className="hd-grain" aria-hidden />
        <div className="hd-glow" aria-hidden />

        <header data-hero-nav className="hd-bar">
          <Link to="/" aria-label="Stelli home" className="hd-logo">
            <StelliWordmark />
          </Link>
          <nav aria-label="Primary" className="hd-nav">
            {NAV.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => `hd-nav__link ${isActive ? 'is-active' : ''}`}
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="hd-actions">
            {user ? (
              <>
                <Link to="/messages" className="hd-login">
                  Messages
                </Link>
                <Link to="/portal" className="hd-cta">
                  Your portal
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="hd-login">
                  Log in
                </Link>
                <Link to="/register" className="hd-cta">
                  Sign up
                </Link>
              </>
            )}
          </div>
        </header>

        <div ref={sculptRef} className="hd-sculpt" aria-hidden>
          {STARS.map((star, i) => (
            <span key={star.key} className={`hd-star hd-star--${star.key}`} style={/** @type {React.CSSProperties} */ ({ '--depth': star.depth, '--i': i })}>
              <span className="hd-star__in">
                <span className="hd-star__spin">
                  <img src={star.src} alt="" draggable={false} className="hd-star__img" />
                  <span
                    className="hd-star__glint"
                    style={{ WebkitMaskImage: `url(${star.src})`, maskImage: `url(${star.src})` }}
                  />
                </span>
              </span>
            </span>
          ))}
        </div>

        <div className="hd-copy">
          <h1 className="hd-title">
            <span className="hd-line">
              <span className="hd-line__in">Catch the</span>
            </span>
            <span className="hd-line hd-line--two">
              <span className="hd-line__in">
                <Link to="/creators" className="hd-pill">
                  <span>Find a creator</span>
                  <ArrowRight aria-hidden className="hd-pill__arrow" />
                </Link>
                <span className="hd-word">Moment</span>
              </span>
            </span>
          </h1>

          <div className="hd-foot">
            <p className="hd-sub">
              Vetted photographers and filmmakers for the moments that only happen once.
              <span className="hd-sub__ask">
                Need one for{' '}
                <span className="sr-only">{PHRASES.join(' ')}</span>
                <span aria-hidden className="hd-type">
                  {typed}
                  {!reduced && <span className="hd-caret" />}
                </span>
              </span>
            </p>

            <Link to="/register?role=creator" className="hd-ring" aria-label="Shoot with Stelli: for creators">
              <svg viewBox="0 0 120 120" className="hd-ring__text" aria-hidden>
                <defs>
                  <path id="hd-ring-path" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
                </defs>
                <text>
                  <textPath href="#hd-ring-path" textLength="289">
                    {RING_TEXT.repeat(2)}
                  </textPath>
                </text>
              </svg>
              <span className="hd-ring__dot">
                <ArrowUpRight aria-hidden />
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
