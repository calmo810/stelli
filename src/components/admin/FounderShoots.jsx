import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { RoomHead, viewPath } from '@/components/admin/FounderShell';
import { money, shootName, timeLabel, toDate } from '@/lib/format';
import { STAGES, stageCounts, stageOf } from '@/lib/founderToday';

/** Every booking, newest first, filtered by where it stands. */
export default function FounderShoots({ bookings, stage, loading, error }) {
  const [search, setSearch] = useState('');
  const counts = useMemo(() => stageCounts(bookings), [bookings]);
  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return bookings.filter(
      (booking) =>
        (!stage || stageOf(booking).key === stage) &&
        (!term ||
          [booking.client_name, booking.lensman_name, booking.event_type, booking.location, booking.event_date].some((value) =>
            String(value || '').toLowerCase().includes(term)
          ))
    );
  }, [bookings, stage, search]);

  return (
    <div className="arch-tab ct fd">
      <RoomHead title="Shoots" lede="Every booking, from the first request to the last photo.">
        <label className="st-input-wrap fd-search">
          <span className="sr-only">Search shoots</span>
          <Search aria-hidden="true" />
          <input type="search" className="st-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Client, creator or place" />
        </label>
      </RoomHead>

      <nav className="fd-filter no-scrollbar" aria-label="Filter by stage">
        <Link to={viewPath({ view: 'shoots' })} aria-current={!stage ? 'true' : undefined} className={!stage ? 'is-on' : ''}>
          All <span>{bookings.length}</span>
        </Link>
        {STAGES.map((item) => (
          <Link
            key={item.key}
            to={viewPath({ view: 'shoots', stage: item.key })}
            aria-current={stage === item.key ? 'true' : undefined}
            className={stage === item.key ? 'is-on' : ''}
          >
            {item.label} <span>{counts[item.key]}</span>
          </Link>
        ))}
      </nav>

      {error ? (
        <p role="alert" className="st-note st-note--error">Shoots couldn’t be loaded. Refresh the page and try again.</p>
      ) : loading ? (
        <div className="fd-list" aria-label="Loading shoots">
          {[0, 1, 2].map((i) => <div key={i} className="st-skeleton h-[84px]" />)}
        </div>
      ) : shown.length ? (
        <ul className="fd-list">
          {shown.map((booking) => {
            const date = toDate(booking.event_date);
            const at = stageOf(booking);
            const amount = Number(booking.amount_charged || booking.total_price || 0);
            return (
              <li key={booking.id} className="fd-shoot">
                <div className="fd-shoot__date" aria-hidden="true">
                  <span>{date ? date.toLocaleDateString('en-US', { month: 'short' }) : 'No'}</span>
                  <strong>{date ? date.getDate() : 'date'}</strong>
                </div>
                <div className="fd-shoot__copy">
                  <strong>
                    {booking.client_name || 'Client'} <i>with</i> {booking.lensman_name || 'a creator'}
                  </strong>
                  <small>
                    {[shootName(booking.event_type), timeLabel(booking.event_time), booking.location].filter(Boolean).join(' · ')}
                  </small>
                </div>
                <span className="fd-shoot__amount">{amount > 0 ? money(amount) : '–'}</span>
                <span className={`st-chip st-chip--${at.tone}`}>{at.label}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="fd-empty">{bookings.length ? 'Nothing here. Try another stage or search.' : 'The first request will show up here.'}</p>
      )}
    </div>
  );
}
