import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { APPROVED_CREATORS_QUERY_KEY } from '@/lib/creatorBrowse';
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

/** What a shoot costs on Stelli: typical prices from creators' real packages, and the checkout math. */
export default function Pricing() {
  // Same list (and cache) as the home rail and For Creators.
  const { data: approved = [], isLoading } = useQuery({
    queryKey: APPROVED_CREATORS_QUERY_KEY,
    queryFn: async () => (await base44.entities.Lensman.filter({ status: 'approved' })).filter((c) => !c.under_review),
  });
  const guide = priceGuide(approved);

  return (
    <div className="st-page st-ink fc">
      <div className="fc-sheet">
        <PricingHero start={guide.start} loading={isLoading} />
        <TierCards tiers={guide.tiers} />
        <WhatYouPay start={guide.start} />
        <Included />
        <CancelPolicy />
        <PricingFaq />
        <PricingCloser />
      </div>
    </div>
  );
}
