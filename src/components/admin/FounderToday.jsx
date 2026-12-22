import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronRight, CircleDollarSign, Plus, SlidersHorizontal, TriangleAlert, UserPlus, UserRound } from 'lucide-react';
import DotNumber from '@/components/admin/DotNumber';
import ShootDial from '@/components/admin/ShootDial';
import { viewPath } from '@/components/admin/FounderShell';
import { cardImages } from '@/lib/creatorBrowse';
import { profilePath } from '@/lib/creatorProfile';
import { money, shootName, timeLabel } from '@/lib/format';
import { WEEKLY_GOAL, whenLabel } from '@/lib/founderToday';

const KIND_ICON = { booking: TriangleAlert, application: UserPlus, payouts: CircleDollarSign };
const two = (n) => String(n).padStart(2, '0');
/** Dollars in dots: "$540", "$5.60". */
const dotMoney = (amount) => money(amount).replace(/(\.\d)$/, '$10');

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

/** The minute hand, so the dots stay right while the page is open. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function Clock({ firstName }) {
  const now = useNow();
  return (
    <div className="gd-clock">
      <h1>Hello {firstName}!</h1>
      <div>
        <p>
          <DotNumber value={`${two(now.getHours() % 12 || 12)}:${two(now.getMinutes())}`} />
          <span>{now.toLocaleDateString('en-US', { weekday: 'long' })}</span>
        </p>
        <p>
          <DotNumber value={two(now.getDate())} />
          <span>{now.toLocaleDateString('en-US', { month: 'short' })}</span>
        </p>
      </div>
    </div>
  );
}

/** The next booked shoot, with the photographer who is shooting it. */
function NextShoot({ shoot, creators }) {
  const creator = creators.find((item) => item.id === shoot?.lensman_id);
  if (!shoot) {
    return (
      <section className="gd-next" aria-label="Next shoot">
        <div className="gd-next__card is-empty">
          <h2>Next shoot</h2>
          <span className="gd-ball" aria-hidden="true">
            <img src="/stars/chrome-star-large.webp" alt="" className="is-star" />
          </span>
          <p>Nothing booked yet</p>
        </div>
        <Link to={viewPath({ view: 'shoots' })} className="gd-next__note">
          <strong>All shoots</strong>
          <span>See every request</span>
          <ChevronRight aria-hidden="true" />
        </Link>
      </section>
    );
  }
  const photo = creator && (creator.profile_image || cardImages(creator)[0]);
  return (
    <section className="gd-next" aria-label="Next shoot">
      <div className="gd-next__card">
        {photo && <img src={photo} alt="" />}
        <h2>{shoot.lensman_name || 'Photographer'}</h2>
        <div className="gd-next__do">
          {creator && (
            <Link to={profilePath(creator)} aria-label={`${shoot.lensman_name}’s page`} title="Photographer’s page">
              <UserRound />
            </Link>
          )}
          <Link to={viewPath({ view: 'shoots', stage: 'booked' })} aria-label="All booked shoots" title="All booked shoots" className="is-lit">
            <CalendarDays />
          </Link>
        </div>
      </div>
      <Link to={viewPath({ view: 'shoots', stage: 'booked' })} className="gd-next__note">
        <strong>
          {shootName(shoot.event_type)} for {shoot.client_name || 'a client'}
        </strong>
        <span>{[whenLabel(shoot.event_date), timeLabel(shoot.event_time)].filter(Boolean).join(', ')}</span>
        <ChevronRight aria-hidden="true" />
      </Link>
    </section>
  );
}

/** Eight weeks of fees as one drawn line: a hump for every week that earned. */
function FeesTile({ weeks, total, held }) {
  const now = weeks[weeks.length - 1];
  const top = Math.max(1, ...weeks.map((week) => week.total));
  const step = 280 / weeks.length;
  const line = weeks
    .map((week, i) => {
      const x = i * step;
      const h = week.total ? 14 + (week.total / top) * 40 : 0;
      return h ? `L${x + 5} 62C${x + 5} ${62 - h * 1.32} ${x + step - 5} ${62 - h * 1.32} ${x + step - 5} 62` : `L${x + step} 62`;
    })
    .join('');
  const best = weeks.reduce((a, b) => (b.total > a.total ? b : a), weeks[0]);
  const day = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <Link to={viewPath({ view: 'money' })} className="gd-tile gd-tile--fees" aria-label={`Fees earned: ${money(now.total)} this week, ${money(total)} all time, ${money(held)} held for clients. Open money.`}>
      <h2>Fees earned</h2>
      <div className="gd-tile__top">
        <p>
          <DotNumber value={dotMoney(total)} />
          <span>all time</span>
        </p>
        <ul className="gd-key">
          <li className="is-on">{money(now.total)} this week</li>
          <li>{money(held)} held</li>
        </ul>
      </div>
      <svg viewBox="0 0 280 66" preserveAspectRatio="none" aria-hidden="true">
        <path d={`M0 62${line}`} vectorEffect="non-scaling-stroke" />
        {weeks.map((week, i) => (week.total ? <path key={week.start.toISOString()} className="is-base" d={`M${i * step + 7} 62H${(i + 1) * step - 7}`} vectorEffect="non-scaling-stroke" /> : null))}
      </svg>
      <p className="gd-tile__foot">
        <span>{day(weeks[0].start)}</span>
        <span>{best.total ? `Best week: ${money(best.total)}, ${day(best.start)}` : 'No payouts in these 8 weeks'}</span>
        <span>Now</span>
      </p>
    </Link>
  );
}

function NeedsTile({ needs, loading }) {
  return (
    <section className="gd-tile gd-tile--needs" aria-labelledby="gd-needs">
      <h2 id="gd-needs">Needs you</h2>
      <div className="gd-tile__top">
        <p>
          <DotNumber value={two(needs.length)} />
          <span>{needs.length === 1 ? 'thing to do' : 'things to do'}</span>
        </p>
        <Link to={viewPath({ view: 'needs' })} className="gd-pill">
          Open
        </Link>
      </div>
      <ul className="gd-todo">
        {needs.slice(0, 3).map((item) => (
          <li key={item.id}>
            <Link to={viewPath(item.go)} className={item.urgent ? 'is-urgent' : ''}>
              <i aria-hidden="true" />
              <span>{item.title}</span>
              <ArrowUpRight aria-hidden="true" />
            </Link>
          </li>
        ))}
        {!needs.length && <li className="gd-todo__none">{loading ? 'Getting the latest…' : 'You’re all caught up.'}</li>}
      </ul>
    </section>
  );
}

/* Where the glass balls sit: x, y (centre) and width, in % of the cluster. */
const SPOTS = [
  [50, 42, 25],
  [28, 58, 20],
  [72, 56, 20.5],
  [12, 34, 13],
  [89, 34, 13.5],
  [39.5, 80, 14],
  [61.5, 82, 12.5],
];

function CreatorsTile({ creators }) {
  const live = creators.filter((creator) => !creator.under_review);
  const ready = live.filter((creator) => creator.payouts_enabled).length;
  // Faces take the big spots; their work fills in around them.
  const faces = live.slice(0, 5).map((creator) => ({ key: creator.id, creator, src: creator.profile_image || cardImages(creator)[0] }));
  const work = live.flatMap((creator) =>
    cardImages(creator)
      .filter((url) => url !== creator.profile_image)
      .slice(0, 2)
      .map((src, i) => ({ key: `${creator.id}-${i}`, src, turn: i }))
  );
  work.sort((a, b) => a.turn - b.turn);
  const balls = [...faces, ...work].slice(0, SPOTS.length);

  return (
    <section className="gd-tile gd-tile--people" aria-labelledby="gd-people">
      <h2 id="gd-people">Live creators</h2>
      <div className="gd-tile__top">
        <p>
          <DotNumber value={two(live.length)} />
          <span>{ready} ready to be paid</span>
        </p>
        <Link to={viewPath({ view: 'creators' })} className="gd-pill">
          See all
        </Link>
      </div>
      <div className="gd-balls">
        {balls.map((ball, i) => {
          const [x, y, d] = SPOTS[i];
          const style = { left: `${x}%`, top: `${y}%`, width: `${d}%`, zIndex: Math.round(d) };
          return ball.creator ? (
            <Link key={ball.key} to={profilePath(ball.creator)} className="gd-ball" style={style} aria-label={ball.creator.display_name || 'Creator'} title={ball.creator.display_name}>
              <img src={ball.src} alt="" loading="lazy" />
            </Link>
          ) : (
            <span key={ball.key} className="gd-ball" style={style} aria-hidden="true">
              <img src={ball.src} alt="" loading="lazy" />
            </span>
          );
        })}
        {!balls.length && <p className="gd-todo__none">Approve an application and they show up here.</p>}
      </div>
    </section>
  );
}

/** The top panel: the dial in the middle, the day down the side. */
export function TodayStage({ firstName, needs, stages, weeks, upcoming, creators }) {
  return (
    <div className="gd-stage">
      <img src="/stars/hd/chrome-star-large.webp" alt="" className="gd-stage__star" />
      <Link to={viewPath({ view: 'needs' })} className="gd-switch">
        <span aria-hidden="true">{(firstName[0] || 'S').toUpperCase()}</span>
        {needs.length ? 'Needs you' : 'All clear'}
        <b>{needs.length ? `+ ${needs.length}` : '0'}</b>
        <SlidersHorizontal aria-hidden="true" />
      </Link>
      <div className="gd-corner">
        <Link to="/creators" aria-label="See the live site" title="See the live site">
          <ArrowUpRight />
        </Link>
        <Link to={viewPath({ view: 'money', tab: 'charge' })} aria-label="Take a payment" title="Take a payment">
          <Plus />
        </Link>
      </div>
      <ShootDial stages={stages} week={weeks[weeks.length - 1].total} goal={WEEKLY_GOAL} />
      <Link to={viewPath({ view: 'money' })} className="gd-hold">
        <ChevronRight aria-hidden="true" /> Pay a creator
      </Link>
      <aside className="gd-side">
        <Clock firstName={firstName} />
        <NextShoot shoot={upcoming[0]} creators={creators} />
      </aside>
    </div>
  );
}

/** The three squares along the bottom. */
export function TodayTiles({ needs, weeks, total, held, creators, loading }) {
  return (
    <div className="gd-tiles">
      <FeesTile weeks={weeks} total={total} held={held} />
      <NeedsTile needs={needs} loading={loading} />
      <CreatorsTile creators={creators} />
    </div>
  );
}
