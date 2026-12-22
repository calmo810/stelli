import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, CircleDollarSign, TriangleAlert, UserPlus } from 'lucide-react';
import ChromeStar from '@/components/shared/ChromeStar';
import FeesChart from '@/components/admin/FeesChart';
import { viewPath } from '@/components/admin/FounderShell';
import { taglineOf } from '@/lib/creatorBrowse';
import { profilePath } from '@/lib/creatorProfile';
import { money, shootName, timeLabel, toDate } from '@/lib/format';
import { STAGES, WEEKLY_GOAL, whenLabel } from '@/lib/founderToday';

const KIND_ICON = { booking: TriangleAlert, application: UserPlus, payouts: CircleDollarSign };
const SHOWN = 5;

/** Rows of things waiting on a founder, each with the door to where it gets settled. */
export function NeedsList({ items }) {
  return (
    <ul className="ct-needs__list">
      {items.map((item) => {
        const Icon = KIND_ICON[item.kind];
        return (
          <li key={item.id}>
            <Link to={viewPath(item.go)} className="ct-needs__row" aria-label={`${item.title}. ${item.action}`}>
              <span className={`ct-needs__mark ${item.urgent ? 'fd-mark--urgent' : ''}`} aria-hidden="true">
                <Icon className="h-4 w-4" strokeWidth={2.2} />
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
        );
      })}
    </ul>
  );
}

function NextShoot({ shoot }) {
  if (!shoot) {
    return (
      <section className="ct-card ct-shoot ct-shoot--empty" aria-label="Next shoot">
        <p className="ct-label">Next shoot</p>
        <h2 className="ct-shoot__empty-title">Nothing booked yet.</h2>
        <p className="ct-shoot__empty-copy">The next confirmed shoot shows up here.</p>
      </section>
    );
  }
  const date = toDate(shoot.event_date);
  return (
    <section className="ct-card ct-shoot" aria-label="Next shoot">
      <div className="ct-shoot__top">
        <p className="ct-label">Next shoot</p>
        <span className="ct-shoot__when">{whenLabel(shoot.event_date)}</span>
      </div>
      <div className="ct-shoot__main">
        <div className="ct-shoot__date" aria-hidden="true">
          <span>{date.toLocaleDateString('en-US', { month: 'short' })}</span>
          <strong>{date.getDate()}</strong>
        </div>
        <div className="min-w-0">
          <h2>{shoot.client_name || 'Client'}</h2>
          <p className="fd-plain">
            {shootName(shoot.event_type)} with {shoot.lensman_name || 'a creator'}
          </p>
          <small>{[timeLabel(shoot.event_time, 'Time TBD'), shoot.location].filter(Boolean).join(' · ')}</small>
        </div>
      </div>
      <div className="ct-shoot__bottom">
        <span className="ct-shoot__payout">
          <small>Client paid</small>
          <strong>{Number(shoot.amount_charged) > 0 ? money(shoot.amount_charged) : 'Not yet'}</strong>
        </span>
        <Link to={viewPath({ view: 'shoots', stage: 'booked' })} className="st-btn st-btn--ink st-btn--sm">
          All booked
          <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.6} />
        </Link>
      </div>
    </section>
  );
}

function Roster({ creators }) {
  return (
    <section className="ct-card" aria-labelledby="fd-roster-title">
      <div className="ct-card__head">
        <h2 id="fd-roster-title">Live creators</h2>
        <span className="ct-count">{creators.length}</span>
      </div>
      {creators.length ? (
        <ul className="fd-roster">
          {creators.slice(0, 5).map((creator) => (
            <li key={creator.id}>
              <Link to={profilePath(creator)}>
                <span className="fd-face">
                  {creator.profile_image ? <img src={creator.profile_image} alt="" loading="lazy" /> : (creator.display_name || 'C')[0].toUpperCase()}
                </span>
                <span className="fd-roster__copy">
                  <strong>{creator.display_name || 'Stelli creator'}</strong>
                  <small>{taglineOf(creator)}</small>
                </span>
                <span className={`st-chip ${creator.under_review ? 'st-chip--blush' : creator.payouts_enabled ? 'st-chip--lime' : 'st-chip--butter'}`}>
                  {creator.under_review ? 'On hold' : creator.payouts_enabled ? 'Payouts on' : 'No payouts yet'}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="ct-shoot__empty-copy">Approved creators show up here.</p>
      )}
      <Link to={viewPath({ view: 'creators' })} className="fd-foot">
        All creators <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
      </Link>
    </section>
  );
}

/** The founder's first screen: what needs them, how the week is going, what is next. */
export default function FounderToday({ firstName, needs, stages, weeks, total, held, upcoming, creators, loading }) {
  const thisWeek = weeks[weeks.length - 1].total;
  const next = upcoming[0];
  const summary = loading
    ? 'Getting the latest…'
    : [
        needs.length ? `${needs.length} thing${needs.length === 1 ? ' needs' : 's need'} you.` : 'Nothing is waiting on you.',
        next ? `Next shoot is ${whenLabel(next.event_date).toLowerCase()}.` : 'No shoots booked yet.',
      ].join(' ');

  return (
    <div className="arch-tab ct fd">
      <header className="ct-head">
        <div className="ct-head__copy">
          <p className="ct-kicker">{new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
          <h1 className="ct-hello">
            Hi, <span className="st-serif">{firstName}.</span>
          </h1>
          <p className="ct-summary">{summary}</p>
        </div>
        <div className="ct-head__side">
          <div className="ct-stars" aria-hidden="true">
            <ChromeStar variant="large" size={78} className="ct-stars__big" />
            <ChromeStar variant="small" size={30} delay={1.4} className="ct-stars__small" />
            <ChromeStar variant="medium" size={20} delay={2.6} className="ct-stars__tiny" />
          </div>
        </div>
      </header>

      <dl className="ct-stats">
        <div>
          <dt>Fees this week</dt>
          <dd className="ct-stats__money">{money(thisWeek)}</dd>
        </div>
        <div>
          <dt>Held</dt>
          <dd>{money(held)}</dd>
        </div>
        <div>
          <dt>Upcoming shoots</dt>
          <dd>{upcoming.length}</dd>
        </div>
        <div>
          <dt>Live creators</dt>
          <dd>{creators.filter((c) => !c.under_review).length}</dd>
        </div>
        <Link to={viewPath({ view: 'money' })} className="ct-stats__link">
          Money <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
        </Link>
      </dl>

      <div className="ct-grid">
        <div className="ct-col ct-col--main">
          <section className="ct-card ct-needs" aria-labelledby="fd-needs-title">
            <div className="ct-card__head">
              <h2 id="fd-needs-title">Needs you</h2>
              {needs.length > 0 && <span className="ct-count">{needs.length}</span>}
            </div>
            {needs.length ? (
              <NeedsList items={needs.slice(0, SHOWN)} />
            ) : (
              <div className="ct-clear">
                <span className="ct-clear__tick" aria-hidden="true">
                  <Check className="h-4 w-4" strokeWidth={3} />
                </span>
                <div>
                  <strong>You’re all caught up.</strong>
                  <small>Applications, problems and stuck payments show up here.</small>
                </div>
              </div>
            )}
            {needs.length > SHOWN && (
              <Link to={viewPath({ view: 'needs' })} className="fd-foot">
                See all {needs.length} <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.5} />
              </Link>
            )}
          </section>

          <section className="ct-card" aria-labelledby="fd-stages-title">
            <div className="ct-card__head">
              <h2 id="fd-stages-title">Where every shoot stands</h2>
            </div>
            <div className="fd-stages">
              {STAGES.filter((stage) => stage.key !== 'stopped').map((stage) => (
                <Link key={stage.key} to={viewPath({ view: 'shoots', stage: stage.key })} className={`fd-stage ${stage.key === 'booked' ? 'is-lit' : ''} ${stages[stage.key] ? '' : 'is-zero'}`}>
                  <strong>{stages[stage.key]}</strong>
                  <span>{stage.label}</span>
                  <ArrowUpRight aria-hidden="true" strokeWidth={2.4} />
                </Link>
              ))}
            </div>
          </section>

          <FeesChart weeks={weeks} goal={WEEKLY_GOAL} total={total} />
        </div>

        <div className="ct-col ct-col--side">
          <NextShoot shoot={next} />
          <Roster creators={creators} />
        </div>
      </div>
    </div>
  );
}
