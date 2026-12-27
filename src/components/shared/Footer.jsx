import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram } from 'lucide-react';
import AutographPad from './AutographPad';
import IchigoPopup from './IchigoPopup';
import StelliSignature from './StelliSignature';
import { Btn } from '@/components/system';
import useCurrentUser from '@/hooks/useCurrentUser';
import '@/styles/footer.css';

const LINKS = [
  { to: '/pricing', text: 'Pricing' },
  { to: '/for-creators', text: 'For creators' },
  { to: '/faq', text: 'FAQ' },
  { to: '/portal', text: 'Your portal' },
  { to: '/about', text: 'About' },
  { to: '/contact', text: 'Contact' },
  { to: '/terms', text: 'Terms' },
  { to: '/admin', text: 'Founder dashboard', founderOnly: true },
];

const PHOTO_WIDTHS = [1280, 1920, 2460];
const PHOTO_SRCSET = PHOTO_WIDTHS.map((w) => `/hero/elon-campus-${w}.webp ${w}w`).join(', ');

const LINK = 'inline-flex min-h-[44px] items-center text-[14.5px] font-medium text-fg underline-offset-4 hover:underline md:min-h-[36px]';

/** The footer: Stelli signs the campus photo as you reach it, then hands you the pen.
 *  Its edges follow the page above it (.st-footer in system.css). */
export default function Footer() {
  const { user } = useCurrentUser();
  const isFounder = user?.role === 'admin';
  const cardRef = useRef(null);
  const [signing, setSigning] = useState(false);
  const [signed, setSigned] = useState(false);

  const toggleSigning = () => {
    // On a phone the photo is mostly off screen by the time you reach the button.
    if (!signing) cardRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    setSigned(false);
    setSigning(!signing);
  };

  useEffect(() => {
    if (!signing) return undefined;
    const onKey = (event) => {
      if (event.key === 'Escape') setSigning(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [signing]);

  let signLabel = 'Sign it yourself';
  if (signing) signLabel = signed ? 'Clear and close' : 'Draw on the photo';

  return (
    <footer className="st-ink st-footer relative bg-ink">
      <div ref={cardRef} className="st-card st-card--ink st-footer__card st-autograph relative overflow-hidden">
        <img
          src="/hero/elon-campus-1920.webp"
          srcSet={PHOTO_SRCSET}
          sizes="(min-width: 768px) 100vw, 1000px"
          alt=""
          loading="lazy"
          decoding="async"
          className="st-autograph__photo"
        />
        <StelliSignature className="st-autograph__name" />
        {signing && <AutographPad onSigned={() => setSigned(true)} />}

        <div className="st-autograph__bar">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <p className="text-[27px] font-extrabold leading-[1.08] tracking-[-0.04em] text-fg md:text-[30px]">
              You're the star.
              <span className="st-serif block">We just bring the camera.</span>
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Btn variant="outline" className="st-autograph__sign" onClick={toggleSigning}>
                {signLabel}
              </Btn>
              <Btn to="/creators" variant="lime">
                Find a creator
              </Btn>
            </div>
          </div>

          <nav aria-label="Footer" className="mt-4">
            <ul className="grid grid-cols-2 gap-x-6 md:flex md:flex-wrap">
              {LINKS.filter((link) => !link.founderOnly || isFounder).map((link) => (
                <li key={link.to}>
                  <Link to={link.to} className={LINK}>
                    {link.text}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
            <p className="text-[13px] text-fg-2">© {new Date().getFullYear()} Stelli, Elon, NC</p>
            <div className="flex flex-wrap items-center gap-x-5">
              <a href="mailto:getstelli@gmail.com" className={LINK}>
                getstelli@gmail.com
              </a>
              <a
                href="https://instagram.com/getstelli"
                target="_blank"
                rel="noreferrer"
                aria-label="Stelli on Instagram (opens in a new tab)"
                className="grid h-11 w-11 place-items-center rounded-full text-fg transition-colors hover:bg-fill-2"
              >
                <Instagram className="h-[18px] w-[18px]" aria-hidden />
              </a>
              <IchigoPopup />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
