import React from 'react';
import { priceGuide } from '@/lib/priceGuide';
import PricingHero from '@/components/pricing/PricingHero';
import TierCards from '@/components/pricing/TierCards';
import WhatYouPay from '@/components/pricing/WhatYouPay';
import Included from '@/components/pricing/Included';
import CancelPolicy from '@/components/pricing/CancelPolicy';
import PricingFaq from '@/components/pricing/PricingFaq';
import PricingCloser from '@/components/pricing/PricingCloser';
import '@/styles/forCreators.css';
import '@/styles/pricing.css';

/** What a shoot costs on Stelli: the all-in price range for each package, and what you pay. */
export default function Pricing() {
  const guide = priceGuide();

  return (
    <div className="st-page st-ink fc">
      <div className="fc-sheet">
        <PricingHero start={guide.start} />
        <TierCards tiers={guide.tiers} />
        <WhatYouPay start={guide.tiers[1].range[0]} />
        <Included />
        <CancelPolicy />
        <PricingFaq />
        <PricingCloser />
      </div>
    </div>
  );
}
