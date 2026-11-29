import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import { profilePath } from '@/lib/creatorProfile';
import StarField from './StarField';
import TypedPhrase from './TypedPhrase';
import PillLink from './PillLink';
import { APPLY_PATH } from './constants';

const PROMISES = ['Portfolios reviewed by the founders', 'Clients pay before the shoot', 'You set your own prices'];

const scrollToSteps = () => document.getElementById('fc-how')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** Type-only hero over the star field. */
export default function Hero({ sample }) {
  return (
    <section className="fc-hero" aria-labelledby="fc-hero-title">
      <StarField />
      <div className="fc-hero__inner">
        <Reveal className="">
          <button type="button" className="fc-announce" onClick={scrollToSteps}>
            <span className="fc-announce__tag">Now open</span>
            <span className="fc-announce__long">Applications for the Constellation Collective</span>
            <span className="fc-announce__short">Collective applications</span>
            <ArrowRight aria-hidden="true" />
          </button>
        </Reveal>
        <Reveal className="" delay={0.08}>
          <div className="fc-lockup">
            <span className="fc-logo" aria-hidden="true" />
            <i aria-hidden="true" />
            <span>For photographers &amp; filmmakers</span>
          </div>
        </Reveal>
        <Reveal className="" delay={0.16}>
          <h1 id="fc-hero-title" className="fc-display">
            <span>Your next paying gig is</span>
            <span><TypedPhrase text="one click away." /></span>
          </h1>
        </Reveal>
        <Reveal className="" delay={0.24}>
          <p className="fc-lede">
            Stelli gives photographers and filmmakers a bio link that looks better than a DM, and books safer than
            one. Portfolio, booking, contract and payment, all behind one clean URL.
          </p>
          <div className="fc-hero__ctas">
            <PillLink to={APPLY_PATH} size="lg" arrow>Apply to join</PillLink>
            {sample && <PillLink to={profilePath(sample)} tone="ghost" size="lg">View a sample profile</PillLink>}
          </div>
          <ul className="fc-hero__meta">
            {PROMISES.map((line) => (
              <li key={line}><span className="fc-dot" aria-hidden="true"><Check /></span>{line}</li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
