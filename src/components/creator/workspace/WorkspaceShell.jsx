import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Briefcase, CalendarDays, Sun, UserRound } from 'lucide-react';
import '@/styles/creatorWorkspace.css';
import '@/styles/creatorArchitecture.css';
import '@/styles/creatorDesktop.css';
import '@/styles/creatorContinuity.css';
import '@/styles/creatorToday.css';
import { preloadCreatorPane } from '@/lib/preloadCreatorWorkspace';
import useIsDesktop from '@/hooks/useIsDesktop';

/** The phone's four doors, in its bottom bar. */
export const TABS = [
  { to: '/lensman-dashboard', key: 'today', label: 'Today', icon: Sun },
  { to: '/lensman-dashboard/requests', key: 'work', label: 'Work', icon: Briefcase },
  { to: '/lensman-dashboard/calendar', key: 'calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/lensman-dashboard/profile', key: 'profile', label: 'Profile', icon: UserRound },
];

/** A laptop's three doors, in the side rail: Calendar lives inside Work there. */
const RAIL_TABS = TABS.filter((tab) => tab.key !== 'calendar');

/** Which door a path belongs to. Requests, shoots and money are all Work, and on a laptop Calendar is too. */
function sectionOf(path, desktop) {
  if (
    path.startsWith('/lensman-dashboard/requests') ||
    path.startsWith('/lensman-dashboard/bookings') ||
    path.startsWith('/lensman-dashboard/earnings')
  ) {
    return 'work';
  }
  if (path.startsWith('/lensman-dashboard/calendar')) return desktop ? 'work' : 'calendar';
  if (path.startsWith('/lensman-dashboard/profile')) return 'profile';
  return 'today';
}

/**
 * The creator workspace frame: four doors on a phone with a bottom toggle bar
 * and a sideways swipe between them; three (Today, Work, Profile) in a side
 * rail on a laptop.
 */
export default function WorkspaceShell({ profile, user, counts = {}, children }) {
  const location = useLocation();
  const navigate = useNavigate();
  const touch = useRef(null);
  const desktop = useIsDesktop();

  const path = location.pathname.replace(/\/$/, '') || '/lensman-dashboard';
  const activeKey = sectionOf(path, desktop);
  const isToday = path === '/lensman-dashboard';
  const index = TABS.findIndex((tab) => tab.key === activeKey);
  const name = profile?.display_name || user?.full_name || 'Your profile';
  const avatar = profile?.profile_image;
  const warmPane = (key) => {
    void preloadCreatorPane(key);
  };

  const startTouch = (event) => {
    const point = event.touches[0];
    touch.current = point ? { x: point.clientX, y: point.clientY } : null;
  };

  const endTouch = (event) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const point = event.changedTouches[0];
    if (!point) return;
    const dx = point.clientX - start.x;
    const dy = point.clientY - start.y;
    // A sideways swipe, not a scroll.
    if (Math.abs(dx) < 64 || Math.abs(dx) < Math.abs(dy) * 1.6) return;
    const target = TABS[index + (dx < 0 ? 1 : -1)];
    if (target) navigate(target.to);
  };

  const badgeFor = (key) => (key === 'work' ? Number((/** @type {any} */ (counts)).requests || 0) : 0);

  return (
    <div className={`wk arch-workspace ${isToday ? (desktop ? 'arch-workspace--home' : 'arch-workspace--today') : ''}`}>
      <div className="arch-workspace__frame mx-auto flex w-full max-w-[1540px] gap-5 px-4 pb-[calc(104px+var(--safe-bottom))] pt-2 sm:px-6 lg:px-7 lg:pb-14 lg:pt-10">
        <aside className="wk-rail">
          <div className="flex items-center gap-3 px-2 pb-6">
            <span className="wk-avatar h-11 w-11 text-[15px]">
              {avatar ? <img src={avatar} alt="" /> : (name[0] || 'S').toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold text-fg">{name}</p>
              <p className="mt-0.5 text-[10.5px] font-bold uppercase tracking-[0.12em] text-fg-3">
                Creator
              </p>
            </div>
          </div>

          <nav aria-label="Creator workspace">
            {RAIL_TABS.map(({ to, key, label, icon: Icon }) => {
              const count = badgeFor(key);
              return (
                <Link
                  key={to}
                  to={to}
                  onMouseEnter={() => warmPane(key)}
                  onFocus={() => warmPane(key)}
                  onTouchStart={() => warmPane(key)}
                  className={`wk-rail-btn ${key === activeKey ? 'is-on' : ''}`}
                >
                  <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={2} />
                  <span>{label}</span>
                  {count > 0 && <span className="wk-rail-n">{count}</span>}
                </Link>
              );
            })}
          </nav>
        </aside>

        <div className="arch-workspace__main min-w-0 flex-1 lg:max-w-none">
          {!isToday && !desktop && (
            <p className="wk-kicker">{format(new Date(), 'EEEE, MMM d')}</p>
          )}

          <div
            className={
              desktop
                ? 'arch-workspace__body'
                : isToday
                  ? 'arch-workspace__body arch-workspace__body--today'
                  : 'arch-workspace__body mt-4'
            }
            onTouchStart={startTouch}
            onTouchEnd={endTouch}
          >
            {children}
          </div>
        </div>
      </div>

      {/* Outside the pull-to-refresh transform, so the bar stays pinned to the screen. */}
      {createPortal(
        <nav className="wk-tabbar" aria-label="Creator workspace">
          {TABS.map(({ to, key, label, icon: Icon }) => {
            const count = badgeFor(key);
            return (
              <Link
                key={to}
                to={to}
                onTouchStart={() => warmPane(key)}
                onFocus={() => warmPane(key)}
                className={`wk-tab ${key === activeKey ? 'is-on' : ''}`}
              >
                <Icon className="h-[17px] w-[17px]" strokeWidth={2.1} />
                <span>{label}</span>
                {count > 0 && <span className="wk-tab-badge">{count}</span>}
              </Link>
            );
          })}
        </nav>,
        document.body
      )}
    </div>
  );
}