import React from 'react';
import { Link } from 'react-router-dom';
import { BellRing, CalendarDays, CircleDollarSign, ScrollText, ShieldCheck, Sun, Users } from 'lucide-react';
import '@/styles/creatorWorkspace.css';
import '@/styles/creatorArchitecture.css';
import '@/styles/creatorDesktop.css';
import '@/styles/creatorContinuity.css';
import '@/styles/creatorToday.css';
import '@/styles/founder.css';

/** The founder's six doors. `view` is what the address bar says: /admin?view=money. */
export const VIEWS = [
  { view: 'today', label: 'Today', icon: Sun },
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
 * The founder workspace frame. The same rail and paper sheet as the creator
 * portal: a side rail on a laptop, one row of icons on a phone.
 */
export default function FounderShell({ user, active, counts = {}, children }) {
  const name = String(user?.full_name || '').trim() || 'Founder';

  return (
    <div className="wk arch-workspace fd-workspace">
      <div className="arch-workspace__frame mx-auto flex w-full max-w-[1540px] flex-col gap-3 px-3 pb-8 pt-2 sm:px-6 lg:flex-row lg:gap-5 lg:px-7 lg:pb-14 lg:pt-10">
        <aside className="wk-rail">
          <div className="flex items-center gap-3 px-2 pb-6">
            <span className="wk-avatar h-11 w-11 text-[15px]">{name[0].toUpperCase()}</span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-white">{name}</p>
              <p className="mt-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-white/60">Founder</p>
            </div>
          </div>
          <nav aria-label="Founder dashboard">
            {VIEWS.map(({ view, label, icon: Icon }) => (
              <Link
                key={view}
                to={viewPath({ view })}
                aria-current={view === active ? 'page' : undefined}
                className={`wk-rail-btn ${view === active ? 'is-on' : ''}`}
              >
                <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={2} />
                <span>{label}</span>
                {counts[view] > 0 && <span className="wk-rail-n">{counts[view]}</span>}
              </Link>
            ))}
          </nav>
          <p className="fd-safe">
            <ShieldCheck className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span>
              This page can move money. Keep two-factor sign-in on.{' '}
              <Link to="/mfa?returnTo=%2Fadmin">Check it</Link>
            </span>
          </p>
        </aside>

        <nav className="fd-tabs" aria-label="Founder dashboard">
          {VIEWS.map(({ view, label, icon: Icon }) => (
            <Link key={view} to={viewPath({ view })} aria-current={view === active ? 'page' : undefined} className={view === active ? 'is-on' : ''}>
              <Icon strokeWidth={2.1} aria-hidden="true" />
              <span>{label}</span>
              {counts[view] > 0 && <b>{counts[view]}</b>}
            </Link>
          ))}
        </nav>

        <div className="arch-workspace__main min-w-0 flex-1">{children}</div>
      </div>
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
