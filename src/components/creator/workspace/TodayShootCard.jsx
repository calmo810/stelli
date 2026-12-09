import React from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import CopyLinkPill from '@/components/dashboard/CopyLinkPill';
import { money, timeLabel } from '@/lib/format';

function whenLabel(eventDate) {
  if (!eventDate) return 'Date open';
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(eventDate + 'T00:00:00');
  const days = Math.round((target.getTime() - today.getTime()) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1) return 'In ' + days + ' days';
  return 'Completed';
}

/**
 * The one card on Today that looks ahead: the next booked shoot, or, with
 * nothing booked, a nudge to share the page. The page's review state is said
 * once at the top of Today, so it is not repeated here.
 */
export default function TodayShootCard({ shoot, profile }) {
  if (!shoot) {
    const live = profile?.status === 'approved' && !profile?.under_review;
    return (
      <section className="ct-card ct-shoot ct-shoot--empty" aria-label="Next shoot">
        <p className="ct-label">Next shoot</p>
        <h2 className="ct-shoot__empty-title">Nothing booked yet.</h2>
        <p className="ct-shoot__empty-copy">
          {live
            ? 'Share your page and new requests land in Needs you.'
            : 'Requests open as soon as your page is live.'}
        </p>
        {live && (
          <div className="ct-shoot__actions">
            <CopyLinkPill creator={profile} tone="soft" />
          </div>
        )}
      </section>
    );
  }

  const date = shoot.event_date ? new Date(shoot.event_date + 'T12:00:00') : null;
  const type = shoot.event_type ? shoot.event_type.replace(/_/g, ' ') : 'Shoot';
  const details = [timeLabel(shoot.event_time, 'Time TBD'), shoot.location].filter(Boolean).join(' · ');

  return (
    <section className="ct-card ct-shoot" aria-label="Next shoot">
      <div className="ct-shoot__top">
        <p className="ct-label">Next shoot</p>
        <span className="ct-shoot__when">{whenLabel(shoot.event_date)}</span>
      </div>
      <div className="ct-shoot__main">
        <div className="ct-shoot__date" aria-hidden="true">
          <span>{date ? date.toLocaleDateString('en-US', { month: 'short' }) : 'TBD'}</span>
          <strong>{date ? date.getDate() : '—'}</strong>
        </div>
        <div className="min-w-0">
          <h2>{shoot.client_name || 'Client shoot'}</h2>
          <p>{type}</p>
          <small>{details}</small>
        </div>
      </div>
      <div className="ct-shoot__bottom">
        <span className="ct-shoot__payout">
          <small>Your payout</small>
          <strong>{money(shoot.creator_payout)}</strong>
        </span>
        <Link to={'/messages/' + shoot.id} className="st-btn st-btn--ink st-btn--sm">
          Open shoot
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.6} />
        </Link>
      </div>
    </section>
  );
}
