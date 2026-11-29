import React from 'react';
import { Check } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import StarField from '@/components/forCreators/StarField';
import PillLink from '@/components/forCreators/PillLink';
import { FEE_PERCENT } from '@/components/forCreators/constants';

const PROMISES = ['Free to request a quote', 'Pay only when you accept', 'Payment held until delivery'];

const scrollToPay = () => document.getElementById('pr-pay')?.scrollIntoView({ behavior: 'smooth', block: 'start' });

/** "Shoots start around $80": the typical starting package, worked out from creators' real prices. */
export default function PricingHero({ start, loading }) {
  return (
    <section className="fc-hero pr-hero" aria-labelledby="pr-title">
      <StarField />
      <div className="fc-hero__inner">
        <Reveal className=""><p className="fc-kicker">Pricing</p></Reveal>
        <Reveal className="" delay={0.08}>
          <h1 id="pr-title" className="fc-display" style={{ marginTop: 18 }}>
            {start && <>Shoots start around <mark className="pr-sticker">${start}</mark>*</>}
            {!start && loading && <>Shoots start around…</>}
            {!start && !loading && <>Every shoot, quoted just for you.</>}
          </h1>
        </Reveal>
        <Reveal className="" delay={0.16}>
          <p className="fc-lede" style={{ maxWidth: '34em', margin: '28px auto 0' }}>
            Every Stelli creator sets their own rates and sends you a private quote for your shoot. Here's what shoots
            usually cost, and exactly what you'll pay.
          </p>
          <div className="fc-hero__ctas">
            <PillLink to="/creators" size="lg" arrow>Browse creators</PillLink>
            <button type="button" className="fc-pill fc-pill--ghost fc-pill--lg" onClick={scrollToPay}>See what you'll pay</button>
          </div>
          <ul className="fc-hero__meta">
            {PROMISES.map((line) => (
              <li key={line}><span className="fc-dot" aria-hidden="true"><Check /></span>{line}</li>
            ))}
          </ul>
          {start && (
            <p className="pr-note">
              *The typical starting package across Stelli creators, before the {FEE_PERCENT} service fee. Your
              creator's quote is the final price.
            </p>
          )}
        </Reveal>
      </div>
    </section>
  );
}
