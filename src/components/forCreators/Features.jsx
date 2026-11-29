import React from 'react';
import FeatureRow from './FeatureRow';
import ProfileVisual from './ProfileVisual';
import PayVisual from './PayVisual';
import ContractVisual from './ContractVisual';

/** The three reasons to join, each with its proof. */
export default function Features({ slugs }) {
  return (
    <section className="fc-features" aria-label="Why creators join">
      <div className="fc-wrap">
        <FeatureRow
          kicker="Your page"
          dot="var(--fc-lime)"
          title="A profile worth putting in your bio"
          body={'Your Stelli page is your portfolio, booking link and credibility signal under one clean URL. Send it anywhere you\'d usually say "DM me."'}
          ticks={['Portfolio, specialties and kit in one place', 'A "Request a date" button that starts a real booking', 'A verified badge that says a founder reviewed your work']}
          link={{ to: '/creators', label: 'See live profiles' }}
          visual={<ProfileVisual slugs={slugs} />}
        />
        <FeatureRow
          kicker="Your pay"
          dot="var(--fc-cyan)"
          title="Book safely, not through DMs"
          body="Stop chasing clients, getting ghosted, or waiting on a Venmo that never comes. Clients pay when the booking is confirmed. Stelli holds the money and releases it to you after you deliver your final edits."
          ticks={['Quotes stay private, between you and the client', 'Payouts through Stripe, straight to your account', 'Tips go to you with no Stelli fee']}
          visual={<PayVisual />}
        />
        <FeatureRow
          kicker="Your terms"
          dot="var(--fc-magenta)"
          title="Every booking comes with a contract"
          body="Date, deliverables, deadlines and cancellation terms are written into a Booking Contract that you and the client both accept on Stelli. If a client cancels late, your time is still paid for."
          ticks={['Cancel 72+ hours out: the client is refunded in full', '48–72 hours out: you keep 50% of your price', 'Under 48 hours, or a no-show: you keep 100%']}
          link={{ to: '/terms', label: 'Read the terms' }}
          visual={<ContractVisual />}
        />
      </div>
    </section>
  );
}
