import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import useCursorPill from '@/hooks/useCursorPill';
import { displayNameOf, profilePath, profileUrlLabel } from '@/lib/creatorProfile';
import PhoneMock from './PhoneMock';
import ShowcaseFloats from './ShowcaseFloats';

/** The dark media card: a live creator page with the booking floating around it. */
export default function Showcase({ sample }) {
  const ref = useRef(null);
  useCursorPill(ref);

  return (
    <Reveal className="fc-showcase-wrap">
      <Link
        ref={ref}
        to={sample ? profilePath(sample) : '/creators'}
        className="fc-showcase fc-ink fc-cursor-zone"
        aria-label={sample ? `Open ${displayNameOf(sample)}'s live Stelli page` : 'Browse Stelli creators'}
      >
        <div className="fc-showcase__label" aria-hidden="true">
          <span className="fc-kicker">Bio link preview · <b>Live</b></span>
          {sample && <span className="fc-kicker">{profileUrlLabel(sample)}</span>}
        </div>
        <div className="fc-showcase__stage" aria-hidden="true">
          <ShowcaseFloats />
          <PhoneMock creator={sample} />
        </div>
        <span className="fc-cpill" aria-hidden="true"><span><ArrowUpRight /></span>View live profile</span>
      </Link>
    </Reveal>
  );
}
