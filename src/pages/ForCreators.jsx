import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import Reveal from '@/components/shared/Reveal';
import { APPROVED_CREATORS_QUERY_KEY } from '@/lib/creatorBrowse';
import { displayNameOf } from '@/lib/creatorProfile';
import Hero from '@/components/forCreators/Hero';
import Showcase from '@/components/forCreators/Showcase';
import ShootJar from '@/components/forCreators/ShootJar';
import Features from '@/components/forCreators/Features';
import Collective from '@/components/forCreators/Collective';
import MoneySplit from '@/components/forCreators/MoneySplit';
import HowItWorks from '@/components/forCreators/HowItWorks';
import CreatorFaq from '@/components/forCreators/CreatorFaq';
import Closer from '@/components/forCreators/Closer';
import '@/styles/forCreators.css';

const byName = (a, b) => displayNameOf(a).localeCompare(displayNameOf(b));
const newestFirst = (a, b) => String(b.created_date || '').localeCompare(String(a.created_date || ''));

/** The pitch to photographers and filmmakers, with real creators' pages as the proof. */
export default function ForCreators() {
  // Same list (and cache) as the home rail. A creator under review is not shown while a founder looks.
  const { data: approved = [], isLoading } = useQuery({
    queryKey: APPROVED_CREATORS_QUERY_KEY,
    queryFn: async () => (await base44.entities.Lensman.filter({ status: 'approved' })).filter((c) => !c.under_review),
  });

  // The sample is the newest approved creator with work up, never a hardcoded name.
  const sample = [...approved].sort(newestFirst).find((c) => c.portfolio_images?.length) || approved[0] || null;
  // Alphabetical, so the rail never reads as a ranking.
  const creators = [...approved].sort(byName);
  const slugs = creators.map((c) => c.slug).filter(Boolean);

  return (
    <div className="st-page st-ink fc">
      <div className="fc-sheet">
        <Hero sample={sample} />
        <Showcase sample={sample} />
        <ShootJar creators={approved} loading={isLoading} />
        <section className="fc-statement">
          <Reveal className="fc-wrap">
            <p>
              Stelli is a curated collective of photographers and filmmakers.{' '}
              <span className="fc-quiet">One link holds your portfolio, your contracts and your pay, so clients book you like a pro, not a DM.</span>
            </p>
          </Reveal>
        </section>
        <Features slugs={slugs} />
        <Collective creators={creators} loading={isLoading} />
        <MoneySplit />
        <HowItWorks />
        <CreatorFaq />
        <Closer />
      </div>
    </div>
  );
}
