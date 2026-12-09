import React from 'react';
import { NavLink } from 'react-router-dom';
import { preloadCreatorPane } from '@/lib/preloadCreatorWorkspace';
import useIsDesktop from '@/hooks/useIsDesktop';

const SECTIONS = [
  { to: '/lensman-dashboard/requests', label: 'Requests', counted: true },
  { to: '/lensman-dashboard/bookings', label: 'Shoots' },
  { to: '/lensman-dashboard/calendar', label: 'Calendar', desktopOnly: true },
  { to: '/lensman-dashboard/earnings', label: 'Money' },
];

/**
 * The rooms inside Work: what came in, what is booked, what it pays. On a
 * laptop Calendar lives here too; on a phone it keeps its own tab.
 */
export default function WorkTabs({ requests = 0 }) {
  const desktop = useIsDesktop();
  return (
    <div className="wk-seg wk-seg--full">
      {SECTIONS.filter((section) => desktop || !section.desktopOnly).map(({ to, label, counted }) => (
        <NavLink
          key={to}
          to={to}
          onMouseEnter={() => preloadCreatorPane('work')}
          onFocus={() => preloadCreatorPane('work')}
          onTouchStart={() => preloadCreatorPane('work')}
          className={({ isActive }) => `wk-seg-btn ${isActive ? 'is-on' : ''}`}
        >
          {label}
          {counted && requests > 0 && <span className="wk-seg-n">{requests}</span>}
        </NavLink>
      ))}
    </div>
  );
}