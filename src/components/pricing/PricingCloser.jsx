import React from 'react';
import Reveal from '@/components/shared/Reveal';
import ChromeOrbit from '@/components/shared/ChromeOrbit';
import PillLink from '@/components/forCreators/PillLink';

/**
 * The last ask: go find someone to shoot it. Its backdrop is the chrome-star
 * orbit, so the page ends on the same stars as the home page. (The colored
 * starburst it used before, StarField, still runs on For creators and the
 * Pricing hero: swap <ChromeOrbit /> back in here to restore it.)
 */
export default function PricingCloser() {
  return (
    <div className="fc-closer-wrap">
      <section className="fc-closer fc-closer--orbit fc-ink" aria-labelledby="pr-closer-title">
        <ChromeOrbit />
        <Reveal className="fc-closer__inner">
          <h2 id="pr-closer-title" className="fc-display">Find your <span className="fc-serif" style={{ color: 'var(--fc-lime)' }}>photographer.</span></h2>
          <p className="fc-lede">Browse vetted creators, send a request, and get a quote for your shoot. Asking is free.</p>
          <div className="fc-closer__ctas">
            <PillLink to="/creators" tone="lime" size="lg" arrow>Browse creators</PillLink>
            <PillLink to="/faq" tone="line" size="lg">Ask Stelli a question</PillLink>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
