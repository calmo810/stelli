import React from 'react';
import { ArrowRight, BadgeCheck, Lock } from 'lucide-react';
import SmoothImage from '@/components/shared/SmoothImage';
import { displayNameOf, galleryComposition, profileUrlLabel } from '@/lib/creatorProfile';

// Browsers outside Safari can't draw HEIC, so the mock skips those frames.
const drawable = (url) => url && !/\.heic$/i.test(url);

/** A real creator's Stelli page, the way it opens from a bio link on a phone. */
export default function PhoneMock({ creator }) {
  const images = galleryComposition(creator).all.filter(drawable);
  const cover = [creator?.cover_image, ...images].find(drawable);
  const grid = images.filter((url) => url !== cover).slice(0, 6);
  const rating = Number(creator?.avg_rating) || 0;

  return (
    <div className="fc-phone">
      <div className="fc-phone__screen">
        <span className="fc-phone__notch" />
        <div className="fc-phone__bar"><Lock />{creator ? profileUrlLabel(creator) : 'getstelli.com/creators/you'}</div>
        <div className="fc-phone__cover">{cover && <SmoothImage src={cover} alt="" />}</div>
        <div className="fc-phone__body">
          <div className="fc-phone__avatar">
            {drawable(creator?.profile_image) && <SmoothImage src={creator.profile_image} alt="" />}
          </div>
          <p className="fc-phone__name">{creator ? displayNameOf(creator) : 'A Stelli creator'} <BadgeCheck /></p>
          {creator?.one_liner && <p className="fc-phone__line">{creator.one_liner}</p>}
          <div className="fc-phone__stats">
            <div>{rating ? rating.toFixed(1) : 'New'}<span>Rating</span></div>
            <div>{images.length || '—'}<span>Photos</span></div>
            <div>Vetted<span>Status</span></div>
          </div>
          <div className="fc-phone__grid">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i}>{grid[i] && <SmoothImage src={grid[i]} alt="" />}</div>
            ))}
          </div>
        </div>
        <div className="fc-phone__cta">{creator?.booking_cta || 'Request a date'} <ArrowRight /></div>
      </div>
    </div>
  );
}
