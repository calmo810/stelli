import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BellRing, CalendarDays, CircleDollarSign, LayoutGrid, ScrollText, Users } from 'lucide-react';
import '@/styles/creatorWorkspace.css';
import '@/styles/creatorArchitecture.css';
import '@/styles/creatorDesktop.css';
import '@/styles/creatorContinuity.css';
import '@/styles/creatorToday.css';
import '@/styles/founder.css';

/** The founder's six doors. `view` is what the address bar says: /admin?view=money. */
export const VIEWS = [
  { view: 'today', label: 'Today', icon: LayoutGrid },
  { view: 'needs', label: 'Needs you', icon: BellRing },
  { view: 'shoots', label: 'Shoots', icon: CalendarDays },
  { view: 'creators', label: 'Creators', icon: Users },
  { view: 'money', label: 'Money', icon: CircleDollarSign },
  { view: 'log', label: 'Log', icon: ScrollText },
];

export const viewPath = ({ view = 'today', tab = '', stage = '' } = {}) => {
  const params = new URLSearchParams();
  if (view !== 'today') params.set('view', view);
  if (tab) params.set('tab', tab);
  if (stage) params.set('stage', stage);
  const query = params.toString();
  return `/admin${query ? `?${query}` : ''}`;
};

/**
 * The founder workspace frame: a black page, one big rounded panel with a glass
 * strip of doors down its side, and room for a row of squares underneath.
 */
export default function FounderShell({ active, counts = {}, tiles = null, children }) {
  return (
    <div className="gd">
      <section className={`gd-panel ${active === 'today' ? 'is-today' : ''}`}>
        <nav className="gd-rail" aria-label="Founder dashboard">
          <Link to="/" className="is-back" aria-label="Back to the site" data-tip="Back to the site">
            <ArrowLeft aria-hidden="true" />
          </Link>
          {VIEWS.map(({ view, label, icon: Icon }) => (
            <Link
              key={view}
              to={viewPath({ view })}
              aria-label={counts[view] > 0 ? `${label}, ${counts[view]} waiting` : label}
              aria-current={view === active ? 'page' : undefined}
              data-tip={label}
              className={view === active ? 'is-on' : ''}
            >
              <Icon aria-hidden="true" />
              {counts[view] > 0 && <b aria-hidden="true">{counts[view]}</b>}
            </Link>
          ))}
        </nav>
        {children}
      </section>
      {tiles}
      <p className="gd-safe">
        This page can move money. Keep two-factor sign-in on. <Link to="/mfa?returnTo=%2Fadmin">Check it</Link>
      </p>
    </div>
  );
}

/** The top of every room but Today: its name, one line about it, and its switch. */
export function RoomHead({ title, lede = '', children = null }) {
  return (
    <header className="fd-room">
      <div className="min-w-0">
        <h1>{title}</h1>
        {lede && <p>{lede}</p>}
      </div>
      {children}
    </header>
  );
}

/** The switch between a room's tabs. */
export function RoomTabs({ view, value, tabs, label }) {
  return (
    <nav className="fd-seg" aria-label={label}>
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          to={viewPath({ view, tab: tab.key === tabs[0].key ? '' : tab.key })}
          aria-current={value === tab.key ? 'page' : undefined}
          className={value === tab.key ? 'is-on' : ''}
        >
          {tab.label}
          {tab.count > 0 && <span>{tab.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
