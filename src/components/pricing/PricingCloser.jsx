import React from 'react';
import Reveal from '@/components/shared/Reveal';
import StarField from '@/components/forCreators/StarField';
import PillLink from '@/components/forCreators/PillLink';

/** The last ask: go find someone to shoot it. */
export default function PricingCloser() {
  return (
    <div className="fc-closer-wrap">
      <section className="fc-closer fc-ink" aria-labelledby="pr-closer-title">
        <StarField theme="dark" />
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
