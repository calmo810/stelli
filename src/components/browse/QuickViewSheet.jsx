import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ArrowRight, X } from 'lucide-react';
import { accentOf, galleryImages, taglineOf } from '@/lib/creatorBrowse';
import { photoSrc } from '@/lib/creatorPhotos';
import { displayNameOf, profilePath } from '@/lib/creatorProfile';
import SmoothImage from '@/components/shared/SmoothImage';
import '@/styles/quickLook.css';

/** Matches the slide in quickLook.css. */
const SLIDE_MS = 380;
const PHOTOS = 5;

/**
 * The quick look: a panel down the side of the screen (a sheet on phones) that
 * is nearly all photos, whole and edge to edge. Who they are and the way to
 * book stay pinned at the bottom. Everything else lives on their full profile.
 */
export default function QuickViewSheet({ creator, onClose }) {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const timer = useRef(0);

  const images = galleryImages(creator).slice(0, PHOTOS);
  const name = displayNameOf(creator);
  const face = creator?.profile_image;

  /* Slide out first, then let the page take the panel away. */
  const close = useCallback(() => {
    setOpen(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(onClose, SLIDE_MS);
  }, [onClose]);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    const opener = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const frame = requestAnimationFrame(() => setOpen(true));
    closeRef.current?.focus({ preventScroll: true });
    document.body.style.overflow = 'hidden';
    return () => {
      cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const stops = panelRef.current.querySelectorAll('a[href], button, [tabindex="0"]');
      const first = stops[0];
      const last = stops[stops.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [close]);

  return createPortal(
    <div className={`ql ${open ? 'is-open' : ''}`} style={{ '--acc': accentOf(creator) }}>
      <div className="ql__back" onClick={close} />

      <aside ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="quickview-title" className="ql__panel">
        <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="ql__close">
          <X aria-hidden="true" />
        </button>

        <div className="ql__photos no-scrollbar" tabIndex={0} role="group" aria-label={`Photos by ${name}`}>
          {images.map((url, i) => (
            <SmoothImage
              key={`${url}-${i}`}
              src={photoSrc(url, 'large')}
              alt={`Photo ${i + 1} of ${images.length} by ${name}`}
              priority
            />
          ))}
        </div>

        <div className="ql__foot">
          <div className="ql__who">
            {face && <img src={photoSrc(face, 'face')} alt="" className="ql__face" />}
            <div className="ql__words">
              <h2 id="quickview-title">{name}</h2>
              <p>{creator?.is_sample ? 'Sample profile' : taglineOf(creator)}</p>
            </div>
          </div>
          <div className="ql__go">
            <Link to={`/book/${creator.id}`} className="ql__book">
              {creator.booking_cta || 'Request a date'}
            </Link>
            <Link to={profilePath(creator)} className="ql__more">
              Full profile
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </aside>
    </div>,
    document.body
  );
}
