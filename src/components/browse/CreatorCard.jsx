import React, { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { accentOf, cardImages, taglineOf } from '@/lib/creatorBrowse';
import { photoSrc } from '@/lib/creatorPhotos';
import { displayNameOf, profilePath } from '@/lib/creatorProfile';
import { loadTone } from '@/lib/photoTone';
import PortraitPop from '@/components/shared/PortraitPop';
import '@/styles/creatorCard.css';

const CYCLE_MS = 1700;

function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * One creator, one 4/5 window: their work, then their face, name and what they
 * shoot on one line. Hovering (or focusing) outlines it, starts the gallery and
 * shows Quick look. Everything else holds still.
 *
 * The card itself is a link to the creator's full profile. Quick look sits
 * beside it and lifts the photo that is showing into the quick look panel:
 * `onOpen` gets { creator, card, photo }, which QuickLook takes as props. The
 * look is in src/styles/creatorCard.css. Pass `priority` for cards at the top
 * of a page.
 */
export default function CreatorCard({ creator, priority = false, onOpen }) {
  const [active, setActive] = useState(false);
  /* The rest of the gallery is only fetched once someone shows interest. */
  const [warm, setWarm] = useState(false);
  const [current, setCurrent] = useState(0);
  const loaded = useRef(new Set());
  const reduced = useRef(prefersReducedMotion());

  const images = cardImages(creator);
  const accent = accentOf(creator);
  const name = displayNameOf(creator);
  const face = creator?.profile_image;
  const initial = (String(name || '?').trim()[0] || '?').toUpperCase();

  useEffect(() => {
    if (!active || images.length < 2 || reduced.current) return undefined;
    const timer = setInterval(() => {
      // Never fade to a photo that has not arrived yet.
      setCurrent((n) => {
        const next = (n + 1) % images.length;
        return loaded.current.has(next) ? next : n;
      });
    }, CYCLE_MS);
    return () => clearInterval(timer);
  }, [active, images.length]);

  const activate = () => {
    setActive(true);
    if (!reduced.current) setWarm(true);
    loadTone(images[0]);
  };

  const deactivate = () => {
    setActive(false);
    setCurrent(0);
  };

  return (
    <article
      aria-label={name}
      onPointerEnter={(event) => event.pointerType === 'mouse' && activate()}
      onPointerLeave={deactivate}
      /* Not when a click or a closing quick look hands focus back. */
      onFocus={(event) => event.target.matches(':focus-visible') && activate()}
      onBlur={(event) => {
        /* Moving focus between the card link and Quick look keeps it lit. */
        if (!event.currentTarget.contains(event.relatedTarget)) deactivate();
      }}
      className={`cc ${active ? 'is-on' : ''}`}
      style={{ '--acc': accent }}
    >
      <Link to={profilePath(creator)} aria-label={`${name}, see full profile`} className="cc__link">
        <div className="cc__photo">
          {(warm ? images : images.slice(0, 1)).map((url, i) => (
            <img
              key={`${url}-${i}`}
              src={photoSrc(url, 'card')}
              alt=""
              decoding="async"
              draggable={false}
              loading={priority || i > 0 ? 'eager' : 'lazy'}
              onLoad={() => loaded.current.add(i)}
              className={`cc__shot ${i === current ? 'is-current' : ''}`}
            />
          ))}
        </div>

        <div className="cc__caption">
          {/* Their face beside their name, so the person behind the work is on the card. */}
          <PortraitPop accent={accent}>
            <div className="cc__face">
              {face ? (
                <img src={photoSrc(face, 'face')} alt="" loading="lazy" decoding="async" />
              ) : (
                <span className="cc__initial">{initial}</span>
              )}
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
        onPointerDown={() => loadTone(images[current])}
        onClick={(event) => onOpen({ creator, card: event.currentTarget.closest('.cc'), photo: images[current] })}
        aria-label={`Quick look at ${name}`}
        aria-haspopup="dialog"
        className="cc__look"
      >
        <Maximize2 aria-hidden="true" />
        <span>Quick look</span>
      </button>
    </article>
  );
}
