import React, { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { addDays, format } from 'date-fns';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, CalendarDays, Check, Sparkles } from 'lucide-react';
import ChromeStar from '@/components/shared/ChromeStar';
import TodayShootCard from '@/components/creator/workspace/TodayShootCard';
import WhatsNewCard from '@/components/creator/workspace/WhatsNewCard';
import whatsNew from '@/lib/creatorDigest';
import { profilePath } from '@/lib/creatorProfile';
import { money, timeLabel } from '@/lib/format';
import useIsDesktop from '@/hooks/useIsDesktop';
import CreatorOverviewPhone from './CreatorOverviewPhone';

const dateKey = (date) => format(date, 'yyyy-MM-dd');
const EASE = [0.22, 1, 0.36, 1];

/**
 * Where the creator's page stands, said once. The pill sits in the greeting;
 * the note under it only shows when the page is not live.
 */
function pageStatus(profile) {
  if (profile?.under_review) {
    return {
      tone: 'blush',
      pill: 'On hold',
      note: 'The Stelli team is taking a look at your page. Clients can’t book you until it’s back, and your current bookings carry on.',
    };
  }
  if (profile?.status === 'pending') {
    return {
      tone: 'sky',
      pill: 'In review',
      note: 'Your page goes live once we approve it. Keep polishing it while you wait.',
    };
  }
  if (profile?.status === 'rejected') {
    return {
      tone: 'blush',
      pill: 'Not live',
      note: 'Your application wasn’t approved, so your page isn’t public. Email getstelli@gmail.com with any questions.',
    };
  }
  return { tone: 'lime', pill: 'Live', note: null };
}

/** Laptops get the redesigned Today; phones and tablets keep their original layout. */
export default function CreatorOverview() {
  return useIsDesktop() ? <CreatorOverviewDesktop /> : <CreatorOverviewPhone />;
}

/**
 * Today on a laptop: one page that reads top to bottom. The greeting and your numbers,
 * then what needs you, your next shoot, and the week ahead.
 */
function CreatorOverviewDesktop() {
  /** @type {any} */
  const data = useOutletContext();
  const { myProfile, bookings, steps, upcomingShoots, metrics, money: totals } = data;

  const reduceMotion = useReducedMotion();
  // The page rises in once per visit; coming back from another tab is instant.
  const [animate] = useState(() => !reduceMotion && !data.todayEnteredRef?.current);
  useEffect(() => {
    if (data.todayEnteredRef) data.todayEnteredRef.current = true;
  }, [data.todayEnteredRef]);
  const rise = (delay) =>
    animate
      ? { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.6, ease: EASE, delay } }
      : {};

  const today = dateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const firstName = String(myProfile?.display_name || '').trim().split(/\s+/)[0] || 'there';
  const status = pageStatus(myProfile);
  const { items, facts } = whatsNew(data);

  const days = useMemo(() => {
    const start = new Date();
    return Array.from({ length: 7 }, (_, index) => addDays(start, index));
  }, []);
  const dayShoots = upcomingShoots.filter((item) => item.event_date === selectedDate);
  const selectedLabel =
    selectedDate === today ? 'today' : format(new Date(selectedDate + 'T12:00:00'), 'EEEE');

  const attention = steps.slice(0, 4).map((step) => {
    const booking = bookings.find((item) => item.id === step.bookingId);
    return {
      id: step.id,
      title: step.title,
      meta: booking?.client_name || '',
      action: step.key === 'request' ? 'Review' : step.action,
      to: step.key === 'request' ? '/lensman-dashboard/requests/' + step.bookingId : step.to,
    };
  });

  const summary = metrics.requests
    ? metrics.requests + ' request' + (metrics.requests === 1 ? ' needs' : 's need') + ' your answer.'
    : upcomingShoots[0]
      ? 'Your next shoot is lined up.'
      : status.note
        ? 'Here’s where things stand.'
        : 'You’re ready for new work.';

  return (
    <div className="arch-tab ct">
      <motion.header className="ct-head" {...rise(0)}>
        <div className="ct-head__copy">
          <p className="ct-kicker">{format(new Date(), 'EEEE, MMMM d')}</p>
          <h1 className="ct-hello">
            Hi, <span className="st-serif">{firstName}.</span>
          </h1>
          <p className="ct-summary">{summary}</p>
          <div className="ct-head__tools">
            {/* Live gets a pill; any other state is explained once, in the note below. */}
            {!status.note && (
              <span className={`ct-state ct-state--${status.tone}`}>
                <i aria-hidden="true" />
                {status.pill}
              </span>
            )}
            <Link to={profilePath(myProfile)} className="ct-head__link">
              {status.note ? 'Preview page' : 'View page'} <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2.4} />
            </Link>
          </div>
        </div>

        <div className="ct-head__side">
          <div className="ct-stars" aria-hidden="true">
            <ChromeStar variant="large" size={78} className="ct-stars__big" />
            <ChromeStar variant="small" size={30} delay={1.4} className="ct-stars__small" />
            <ChromeStar variant="medium" size={20} delay={2.6} className="ct-stars__tiny" />
          </div>
        </div>
      </motion.header>

      {status.note && (
        <motion.div className={`ct-note ct-note--${status.tone}`} role="status" {...rise(0.05)}>
          <p>
            <b>{status.pill}.</b> {status.note}
          </p>
          <Link to="/edit-profile" className="st-btn st-btn--ink st-btn--sm">
            Edit your page
          </Link>
        </motion.div>
      )}

      <motion.dl className="ct-stats" {...rise(0.08)}>
        <div>
          <dt>Requests</dt>
          <dd>{metrics.requests}</dd>
        </div>
        <div>
          <dt>Upcoming</dt>
          <dd>{metrics.upcoming}</dd>
        </div>
        <div>
          <dt>Held</dt>
          <dd className="ct-stats__money">{money(totals.heldTotal)}</dd>
        </div>
        <div>
          <dt>Page views</dt>
          <dd>{metrics.views}</dd>
        </div>
        <Link to="/lensman-dashboard/earnings" className="ct-stats__link">
          Money <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
        </Link>
      </motion.dl>

      <motion.div className="ct-grid" {...rise(0.14)}>
        <div className="ct-col ct-col--main">
          <section className="ct-card ct-needs" aria-labelledby="ct-needs-title">
            <div className="ct-card__head">
              <h2 id="ct-needs-title">Needs you</h2>
              {attention.length > 0 && <span className="ct-count">{attention.length}</span>}
            </div>
            {attention.length ? (
              <ul className="ct-needs__list">
                {attention.map((item) => (
                  <li key={item.id}>
                    <Link to={item.to} className="ct-needs__row">
                      <span className="ct-needs__mark" aria-hidden="true">
                        <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} />
                      </span>
                      <span className="ct-needs__copy">
                        <strong>{item.title}</strong>
                        {item.meta && <small>{item.meta}</small>}
                      </span>
                      <span className="ct-needs__action">
                        {item.action}
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="ct-clear">
                <span className="ct-clear__tick" aria-hidden="true">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                <div>
                  <strong>You’re all caught up.</strong>
                  <small>New requests and to-dos show up here.</small>
                </div>
              </div>
            )}
          </section>

          <section className="ct-week" aria-labelledby="ct-week-title">
            <div className="ct-week__head">
              <h2 id="ct-week-title">This week</h2>
              <Link to="/lensman-dashboard/calendar">
                Calendar <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.3} />
              </Link>
            </div>

            <div className="ct-days" role="tablist" aria-label="Choose a day">
              {days.map((day) => {
                const key = dateKey(day);
                const booked = upcomingShoots.some((item) => item.event_date === key);
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={key === selectedDate}
                    onClick={() => setSelectedDate(key)}
                    className={key === selectedDate ? 'is-on' : ''}
                  >
                    <span>{key === today ? 'Today' : format(day, 'EEE')}</span>
                    <b>{format(day, 'd')}</b>
                    <i className={booked ? 'is-booked' : ''} aria-label={booked ? 'Shoot booked' : undefined} />
                  </button>
                );
              })}
            </div>

            <div className="ct-agenda" role="tabpanel">
              {dayShoots.length ? (
                dayShoots.map((item) => (
                  <Link key={item.id} to={'/messages/' + item.id} className="ct-agenda__item">
                    <span className="ct-agenda__time">{timeLabel(item.event_time, 'Time TBD')}</span>
                    <span className="ct-agenda__copy">
                      <strong>{item.client_name || 'Client shoot'}</strong>
                      <small>{[item.event_type, item.location].filter(Boolean).join(' · ') || 'Shoot details'}</small>
                    </span>
                    <ArrowUpRight className="ct-agenda__arrow h-4 w-4" strokeWidth={2.4} />
                  </Link>
                ))
              ) : (
                <p className="ct-agenda__empty">Nothing booked {selectedLabel === 'today' ? 'today' : 'on ' + selectedLabel}.</p>
              )}
            </div>
          </section>
        </div>

        <div className="ct-col ct-col--side">
          <div className="ct-next">
            <TodayShootCard shoot={upcomingShoots[0]} profile={myProfile} />
          </div>
          {items.length > 0 && (
            <div className="ct-news">
              <WhatsNewCard items={items} facts={facts} />
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
