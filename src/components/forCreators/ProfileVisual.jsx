import React from 'react';
import { BadgeCheck, Calendar, Camera, Link as LinkIcon } from 'lucide-react';
import { profileUrlPrefix } from '@/lib/creatorProfile';
import SlugCycler from './SlugCycler';

const MINIS = [
  { icon: Camera, title: 'Portfolio', sub: 'Your best work, front and center' },
  { icon: Calendar, title: 'Booking', sub: 'Clients pick a format and a date' },
  { icon: BadgeCheck, title: 'Credibility', sub: 'Reviewed before it goes live' },
];

/** The profile link, cycling through real creators' addresses. */
export default function ProfileVisual({ slugs }) {
  return (
    <div className="fc-card fc-card--lime" aria-hidden="true">
      <div className="fc-urlbox">
        <div className="fc-urlbar">
          <LinkIcon />
          <span className="fc-muted">{profileUrlPrefix()}</span>
          <SlugCycler slugs={['you', ...slugs]} />
          <span className="fc-bar" />
        </div>
        <div className="fc-minis">
          {MINIS.map(({ icon: Icon, title, sub }) => (
            <div key={title} className="fc-mini"><Icon /><b>{title}</b><small>{sub}</small></div>
          ))}
        </div>
      </div>
    </div>
  );
}
