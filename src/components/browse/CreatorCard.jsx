import React, { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { accentOf, cardImages, cssUrl, taglineOf } from '@/lib/creatorBrowse';
import { displayNameOf, profilePath } from '@/lib/creatorProfile';
import PortraitPop from '@/components/shared/PortraitPop';
import '@/styles/creatorCard.css';

const CYCLE_MS = 1700;
/** How far the photo leans toward the cursor, in degrees. */
const LEAN = 5;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * One creator, one 4/5 window: their work, then their face, name and what they
 * shoot on one line. Hovering (or focusing) lights it up: the gallery starts
 * moving, the photo leans toward the cursor and Quick look rises in.
 *
 * The card itself is a link to the creator's full profile. Quick look sits
 * beside it and opens the sheet without leaving the page. Look and motion are in
 * src/styles/creatorCard.css.
 */
export default function CreatorCard({ creator, index = 0, onOpen }) {
  const [inView, setInView] = useState(false);
  const [active, setActive] = useState(false);
  const [current, setCurrent] = useState(0);
  const [loadedImages, setLoadedImages] = useState(() => new Set());
  const cardRef = useRef(null);
  const photoRef = useRef(null);
  const frameRef = useRef(0);
  const reduced = useRef(prefersReducedMotion());

  const images = cardImages(creator);
  const accent = accentOf(creator);
  const name = displayNameOf(creator);
  const face = creator?.profile_image;
  const initial = (String(name || '?').trim()[0] || '?').toUpperCase();

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setInView(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15 }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView || loadedImages.has(current)) return;
    setLoadedImages((loaded) => new Set(loaded).add(current));
  }, [inView, current, loadedImages]);

  useEffect(() => {
    if (!active || images.length < 2 || reduced.current) return undefined;
    const timer = setInterval(() => setCurrent((n) => (n + 1) % images.length), CYCLE_MS);
    return () => clearInterval(timer);
  }, [active, images.length]);

  const activate = () => {
    if (active) return;
    setActive(true);
    setCurrent(0);
  };

  const deactivate = () => {
    setActive(false);
    setCurrent(0);
    cancelAnimationFrame(frameRef.current);
    if (photoRef.current) photoRef.current.style.transform = '';
  };

  const onPointerMove = (event) => {
    if (event.pointerType !== 'mouse' || reduced.current || !cardRef.current || !photoRef.current) return;
    cancelAnimationFrame(frameRef.current);
    frameRef.current = requestAnimationFrame(() => {
      const rect = cardRef.current.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      photoRef.current.style.transform = `rotateY(${x * LEAN}deg) rotateX(${-y * LEAN}deg)`;
      photoRef.current.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
      photoRef.current.style.setProperty('--my', `${(y + 0.5) * 100}%`);
    });
  };

  return (
    <article
      ref={cardRef}
      aria-label={name}
      onPointerEnter={(event) => event.pointerType === 'mouse' && activate()}
      onPointerLeave={deactivate}
      onPointerMove={onPointerMove}
      onFocus={activate}
      onBlur={(event) => {
        /* Moving focus between the card link and Quick look keeps it lit. */
        if (!event.currentTarget.contains(event.relatedTarget)) deactivate();
      }}
      className={`cc ${inView ? 'is-in' : ''} ${active ? 'is-on' : ''}`}
      style={{ '--acc': accent, '--cycle': `${CYCLE_MS}ms`, transitionDelay: `${Math.min(index, 6) * 70}ms` }}
    >
      <Link to={profilePath(creator)} aria-label={`${name}, see full profile`} className="cc__link">
        <div ref={photoRef} className="cc__photo">
          {images.map((url, i) => (
            <div
              key={`${url}-${i}`}
              className={`cc__shot ${i === current ? 'is-current' : ''}`}
              style={{ backgroundImage: loadedImages.has(i) ? cssUrl(url) : 'none' }}
            />
          ))}
          <div aria-hidden="true" className="cc__scrim" />
          <span aria-hidden="true" className={`sheen ${active ? 'is-on' : ''}`} />
        </div>

        {images.length > 1 && (
          <div aria-hidden="true" className="cc__bars">
            {images.map((url, i) => (
              <span key={`bar-${url}-${i}`}>
                <i
                  key={`${current}-${i}`}
                  style={{
                    width: i < current ? '100%' : 0,
                    animation: active && i === current ? 'stelliFill var(--cycle) linear forwards' : 'none',
                  }}
                />
              </span>
            ))}
          </div>
        )}

        <div className="cc__caption">
          {/* Their face beside their name, so the person behind the work is on the card. */}
          <PortraitPop accent={accent} active={active}>
            <div className="cc__face">
              {face ? <img src={face} alt="" loading="lazy" /> : <span className="cc__initial">{initial}</span>}
            </div>
          </PortraitPop>
          <div className="cc__words">
            <span className="cc__name">{name}</span>
            <span className="cc__tag">{creator?.is_sample ? 'Sample profile' : taglineOf(creator)}</span>
          </div>
        </div>
      </Link>

      {/* Beside the link, not inside it, so it can open the sheet. */}
      <button
        type="button"
        onClick={() => onOpen(creator)}
        aria-label={`Quick look at ${name}`}
        aria-haspopup="dialog"
        className="cc__look"
      >
        <Maximize2 aria-hidden="true" />
        Quick look
      </button>
    </article>
  );
}
