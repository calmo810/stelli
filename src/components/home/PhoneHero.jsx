import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, SlidersHorizontal } from 'lucide-react';
import { CHROME_STARS } from '@/components/shared/ChromeStar';
import '@/styles/phoneHero.css';

// The phone home hero. Laptops keep HeroVideo; this only renders below the md
// breakpoint (see Home.jsx). App-like and simple: a search pill, one big soft
// gradient card with the main action, then shoot types to tap.

// A bento grid: one tall tile, two small, one wide.
const SHOOTS = [
  { title: 'Grad pics', line: 'Cap, gown, the fountain', to: '/creators?filter=grad', star: 'large', tone: 'lime', size: 'tall' },
  { title: 'Headshots', line: 'LinkedIn, résumé', to: '/creators?filter=headshots', star: 'medium', tone: 'violet', size: 'small' },
  { title: 'Events', line: 'Formals, club nights', to: '/creators?filter=events', star: 'small', tone: 'cyan', size: 'small' },
  { title: 'Take photos?', line: 'Get booked and paid. Join Stelli', to: '/register?role=creator', star: 'medium', tone: 'magenta', size: 'wide' },
];

/** Soft blurred colour blobs that drift very slowly behind a card. */
function Mesh({ tone }) {
  return (
    <span aria-hidden className={`ph-mesh ph-mesh--${tone}`}>
      <i />
      <i />
      <i />
    </span>
  );
}

export default function PhoneHero() {
  return (
    <section className="ph-hero" data-hero>
      <div className="ph-top">
        <Link to="/creators" className="ph-search">
          <Search aria-hidden className="ph-search__icon" />
          <span>Search grad pics, headshots…</span>
        </Link>
        <Link to="/creators" className="ph-filter" aria-label="Browse photographers with filters">
          <SlidersHorizontal aria-hidden />
        </Link>
      </div>

      <div className="ph-card">
        <Mesh tone="hero" />
        <span className="ph-badge">
          <span className="ph-badge__icon">
            <img src={CHROME_STARS.large} alt="" />
          </span>
          Elon
        </span>
        <div className="ph-card__copy">
          <h1 className="ph-title">
            You&apos;re the star.
            <em>We bring the camera.</em>
          </h1>
          <p className="ph-sub">Book vetted student photographers and filmmakers at Elon.</p>
          <p className="ph-note">Nothing is charged until you accept a quote</p>
        </div>
        <Link to="/creators" className="ph-cta">
          Find a photographer
          <ArrowRight aria-hidden className="ph-cta__arrow" />
        </Link>
      </div>

      <div className="ph-row">
        <h2>Pick a shoot</h2>
        <Link to="/creators">View all</Link>
      </div>
      <nav className="ph-shoots" aria-label="Shoot types">
        {SHOOTS.map((shoot) => (
          <Link key={shoot.title} to={shoot.to} className={`ph-shoot ph-shoot--${shoot.size}`}>
            <Mesh tone={shoot.tone} />
            <span className="ph-shoot__icon">
              <img src={CHROME_STARS[shoot.star]} alt="" />
            </span>
            <span className="ph-shoot__text">
              <b>{shoot.title}</b>
              <small>{shoot.line}</small>
            </span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
