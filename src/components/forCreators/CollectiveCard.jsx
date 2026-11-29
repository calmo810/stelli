import React from 'react';
import { Link } from 'react-router-dom';
import { BadgeCheck } from 'lucide-react';
import SmoothImage from '@/components/shared/SmoothImage';
import { cardImages } from '@/lib/creatorBrowse';
import { displayNameOf, profilePath } from '@/lib/creatorProfile';

/** One creator in the collective rail: their lead photo, name and what they shoot. */
export default function CollectiveCard({ creator }) {
  const tags = (creator.specialties?.length ? creator.specialties : creator.style_tags || []).slice(0, 4);

  return (
    <Link to={profilePath(creator)} className="fc-ccard" draggable={false}>
      <SmoothImage src={cardImages(creator)[0]} alt="" />
      <div className="fc-ccard__body">
        <p className="fc-ccard__name">{displayNameOf(creator)} <BadgeCheck aria-label="Vetted" /></p>
        {tags.length > 0 && (
          <div className="fc-ccard__tags">{tags.map((tag) => <span key={tag}>{tag}</span>)}</div>
        )}
      </div>
    </Link>
  );
}
