import React, { useRef } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import useCursorPill from '@/hooks/useCursorPill';
import useDragScroll from '@/hooks/useDragScroll';
import CollectiveCard from './CollectiveCard';
import ApplyCard from './ApplyCard';
import PillLink from './PillLink';

/** The collective: every approved creator in one draggable rail, then a spot for the next one. */
export default function Collective({ creators, loading }) {
  const hostRef = useRef(null);
  const trackRef = useRef(null);
  useCursorPill(hostRef, trackRef, 'a.fc-ccard');
  const { edges, scrollBy } = useDragScroll(trackRef, [creators.length, loading]);

  return (
    <section className="fc-collective" aria-labelledby="fc-col-title">
      <div className="fc-wrap fc-shead">
        <Reveal className=""><h2 id="fc-col-title" className="fc-h2"><span>A collective</span><span className="fc-quiet">people want into.</span></h2></Reveal>
        <Reveal className="" delay={0.08}>
          <p className="fc-body">
            Creators join the Constellation Collective by application. The founders review every portfolio before a
            profile goes live, so being on Stelli means something to the people booking you.
          </p>
        </Reveal>
      </div>
      <div ref={hostRef} className="fc-carousel">
        <div ref={trackRef} className="fc-track" aria-label="Creators in the collective">
          {loading
            ? [0, 1, 2].map((i) => <div key={i} className="fc-ccard fc-ccard--skeleton" />)
            : creators.map((creator) => <CollectiveCard key={creator.id} creator={creator} />)}
          <ApplyCard />
        </div>
        <span className="fc-cpill" aria-hidden="true"><span><ArrowUpRight /></span>View profile</span>
        <div className="fc-wrap fc-carousel__ctrl">
          <PillLink to="/creators" tone="ghost" size="sm">Browse every creator</PillLink>
          <div className="fc-carousel__btns">
            <button type="button" className="fc-rbtn" onClick={() => scrollBy(-1)} disabled={edges.start} aria-label="Previous creators"><ChevronLeft /></button>
            <button type="button" className="fc-rbtn" onClick={() => scrollBy(1)} disabled={edges.end} aria-label="Next creators"><ChevronRight /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
