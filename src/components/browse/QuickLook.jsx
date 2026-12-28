import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { galleryImages, taglineOf } from '@/lib/creatorBrowse';
import { photoSrc } from '@/lib/creatorPhotos';
import { displayNameOf, profilePath } from '@/lib/creatorProfile';
import { loadTone, toneNow } from '@/lib/photoTone';
import '@/styles/quickLook.css';

/** Matches --ql-t in quickLook.css. */
const MOVE_MS = 500;
/** How far a photo trails its frame while you flip, as a share of its width. */
const TRAIL = 22;

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Stops the page behind from scrolling, without it shifting sideways. */
function holdPage() {
  const { style } = document.body;
  const before = { overflow: style.overflow, paddingRight: style.paddingRight };
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  style.overflow = 'hidden';
  if (scrollbar > 0) style.paddingRight = `${scrollbar}px`;
  return () => Object.assign(style, before);
}

/** The card catches the photo you left on, then eases back to its own. */
function settleCard(card, url) {
  const photo = card.querySelector('.cc__photo');
  if (!photo) return;
  const img = new Image();
  img.className = 'cc__shot is-current';
  img.alt = '';
  img.decoding = 'sync';
  img.src = photoSrc(url, 'large');
  photo.append(img);
  const fade = img.animate([{ opacity: 1 }, { opacity: 0 }], {
    delay: MOVE_MS + 150,
    duration: 700,
    easing: 'ease',
    fill: 'both',
  });
  fade.onfinish = () => img.remove();
}

/**
 * The quick look. The photo lifts off the card into a panel down the side of
 * the screen (a sheet on phones), and the panel takes on that photo's own
 * color, which follows along as you flip. Closing runs it all back the other
 * way, from wherever it is. Everything else about a creator is on their profile.
 *
 * `card` is the card's element and `photo` the photo it was showing. Without a
 * card to lift from, the photo slides in with the panel.
 */
export default function QuickLook({ creator, card, photo, onClose }) {
  const images = galleryImages(creator);
  const name = displayNameOf(creator);
  const first = Math.max(0, images.indexOf(photo));

  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(first);
  const [light, setLight] = useState(() => toneNow(images[first]).light);
  const rootRef = useRef(null);
  const panelRef = useRef(null);
  const stageRef = useRef(null);
  const trackRef = useRef(null);
  const closeRef = useRef(null);
  const frame = useRef(0);
  const timer = useRef(0);
  const closing = useRef(false);
  const drag = useRef(null);
  const pulled = useRef(0);

  /** Colors the panel, blended by how far between two photos you are. */
  const paint = () => {
    const track = trackRef.current;
    if (!track) return;
    const place = Math.min(images.length - 1, Math.max(0, track.scrollLeft / (track.clientWidth || 1)));
    const left = Math.floor(place);
    const from = toneNow(images[left]).rgb;
    const to = toneNow(images[Math.min(left + 1, images.length - 1)]).rgb;
    const mix = from.map((v, i) => Math.round(v + (to[i] - v) * (place - left)));
    rootRef.current.style.setProperty('--ql-rgb', mix.join(' '));
    if (!prefersReducedMotion()) {
      [...track.children].forEach((shot, i) => {
        shot.firstElementChild.style.transform = `translateX(${(place - i) * TRAIL}%)`;
      });
    }
    const nearest = Math.round(place);
    setAt(nearest);
    setLight(toneNow(images[nearest]).light);
  };

  /** Puts the photo's resting place exactly over its card. */
  const aimAtCard = () => {
    const from = card?.isConnected ? card.getBoundingClientRect() : null;
    const { style } = stageRef.current;
    if (!from?.width) {
      style.removeProperty('--ql-from');
      return;
    }
    const panel = panelRef.current.getBoundingClientRect();
    const scale = from.width / panel.width;
    const x = from.left - panel.left;
    const y = from.top - (panel.top - pulled.current);
    style.setProperty('--ql-from', `translate(${x}px, ${y}px) scale(${scale})`);
    style.setProperty('--ql-r', `${parseFloat(getComputedStyle(card).borderTopLeftRadius) / scale}px`);
  };

  const flipTo = (index) => {
    const track = trackRef.current;
    const next = (index + images.length) % images.length;
    track.scrollTo({ left: next * track.clientWidth, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    const track = trackRef.current;
    const shown = Math.round(track.scrollLeft / (track.clientWidth || 1));
    track.scrollTo({ left: shown * track.clientWidth, behavior: 'auto' });
    if (shown !== first && card?.isConnected) settleCard(card, images[shown]);
    aimAtCard();
    pulled.current = 0;
    panelRef.current.style.transition = '';
    panelRef.current.style.transform = '';
    setOpen(false);
    timer.current = setTimeout(onClose, prefersReducedMotion() ? 20 : MOVE_MS);
    // The photos and the card are fixed for as long as this is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose]);

  /* Before the first paint: everything in its closed place, then let go. */
  useLayoutEffect(() => {
    const opener = document.activeElement;
    const release = holdPage();
    const root = rootRef.current;
    root.classList.add('is-placing');
    trackRef.current.scrollLeft = first * trackRef.current.clientWidth;
    aimAtCard();
    paint();
    void root.offsetWidth;
    root.classList.remove('is-placing');
    if (card) card.dataset.lifted = '';
    closeRef.current.focus({ preventScroll: true });
    setOpen(true);

    let here = true;
    images.forEach((url) => loadTone(url).then(() => here && paint()));

    const onResize = () => {
      trackRef.current.scrollLeft = atRef.current * trackRef.current.clientWidth;
    };
    window.addEventListener('resize', onResize);
    return () => {
      here = false;
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(frame.current);
      clearTimeout(timer.current);
      release();
      if (card) delete card.dataset.lifted;
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
    // Runs once per creator: the pages key this component by creator.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* The photo in view, for handlers that outlive a render. */
  const atRef = useRef(at);
  atRef.current = at;

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') close();
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        event.preventDefault();
        flipTo(atRef.current + (event.key === 'ArrowRight' ? 1 : -1));
      }
      if (event.key !== 'Tab') return;
      const stops = [...panelRef.current.querySelectorAll('a[href], button')];
      const index = stops.indexOf(document.activeElement);
      event.preventDefault();
      stops[(index + (event.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [close]);

  const onScroll = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(paint);
  };

  /* A mouse click on the photo flips it: the left third goes back. */
  const onPhotoClick = (event) => {
    if (images.length < 2) return;
    const box = trackRef.current.getBoundingClientRect();
    flipTo(at + (event.clientX - box.left < box.width * 0.3 ? -1 : 1));
  };

  /* On a phone, pull the sheet down to put the photo back. */
  const onTouchStart = (event) => {
    const [touch] = event.touches;
    drag.current =
      event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY, time: event.timeStamp, on: false } : null;
  };
  const onTouchMove = (event) => {
    if (!drag.current || closing.current) return;
    const dx = event.touches[0].clientX - drag.current.x;
    const dy = event.touches[0].clientY - drag.current.y;
    if (!drag.current.on) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > dy) drag.current = null;
      if (!drag.current || dy < 8) return;
      drag.current.on = true;
    }
    pulled.current = Math.max(0, dy - 8);
    panelRef.current.style.transition = 'none';
    panelRef.current.style.transform = `translateY(${pulled.current}px)`;
  };
  const onTouchEnd = (event) => {
    const pull = drag.current;
    drag.current = null;
    if (!pull?.on || closing.current) return;
    const speed = pulled.current / Math.max(1, event.timeStamp - pull.time);
    if (pulled.current > 110 || speed > 0.5) {
      close();
      return;
    }
    pulled.current = 0;
    panelRef.current.style.transition = '';
    panelRef.current.style.transform = '';
  };

  return createPortal(
    <div ref={rootRef} className={`ql ${open ? 'is-open' : ''} ${light ? 'is-light' : ''}`}>
      <div className="ql__dim" onClick={close} />

      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quicklook-title"
        className="ql__panel"
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
      >
        <div className="ql__field" />

        <div ref={stageRef} className="ql__stage">
          <div ref={trackRef} className="ql__track no-scrollbar" onScroll={onScroll} onClick={onPhotoClick}>
            {images.map((url, i) => (
              <div key={`${url}-${i}`} className="ql__shot">
                <div>
                  {/* The copy the card already has, so the lift never starts blank. */}
                  {i === first && <img src={photoSrc(url, 'card')} alt="" decoding="sync" draggable={false} />}
                  <img
                    src={photoSrc(url, 'large')}
                    alt={`Photo ${i + 1} of ${images.length} by ${name}`}
                    decoding="async"
                    draggable={false}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="ql__info">
          <h2 id="quicklook-title">{name}</h2>
          <p>{creator?.is_sample ? 'Sample profile' : taglineOf(creator)}</p>
          {images.length > 1 && (
            <div className="ql__thumbs">
              {images.map((url, i) => (
                <button
                  key={`${url}-${i}`}
                  type="button"
                  onClick={() => flipTo(i)}
                  aria-label={`Photo ${i + 1}`}
                  aria-current={i === at}
                >
                  <img src={photoSrc(url, 'large')} alt="" decoding="async" draggable={false} />
                </button>
              ))}
            </div>
          )}
          <div className="ql__go">
            <Link to={`/book/${creator.id}`} className="ql__book">
              {creator.booking_cta || 'Request a date'}
            </Link>
            <Link to={profilePath(creator)} className="ql__more">
              Full profile
            </Link>
          </div>
        </div>

        <button ref={closeRef} type="button" onClick={close} aria-label="Close" className="ql__close">
          <X aria-hidden="true" />
        </button>
      </aside>
    </div>,
    document.body
  );
}
