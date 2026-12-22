import React, { useEffect, useRef, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import CreatorCard from '@/components/browse/CreatorCard';
import QuickViewSheet from '@/components/browse/QuickViewSheet';
import ChromeStar from '@/components/shared/ChromeStar';
import SectionHead from '@/components/home/SectionHead';
import { APPROVED_CREATORS_QUERY_KEY } from '@/lib/creatorBrowse';

/**
 * The home page rail: the same creator card the browse page uses, laid out to
 * swipe. Four cards fill the column on a laptop, so a short list sits in one
 * tidy row and the arrows only show up when there is more to see.
 */
export default function MeetCreators() {
  const trackRef = useRef(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  const [openCreator, setOpenCreator] = useState(null);

  const { data: creators = [], isLoading } = useQuery({
    queryKey: APPROVED_CREATORS_QUERY_KEY,
    // A creator on hold (under review) is not shown while a founder looks.
    queryFn: async () => (await base44.entities.Lensman.filter({ status: 'approved' })).filter((c) => !c.under_review)
  });

  const shown = [...creators].
  sort((a, b) => (b.avg_rating || 0) - (a.avg_rating || 0) || (b.review_count || 0) - (a.review_count || 0)).
  slice(0, 8);

  const sync = () => {
    const el = trackRef.current;
    if (!el) return;
    setEdges({
      start: el.scrollLeft < 4,
      end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
    });
  };

  useEffect(() => {
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  }, [isLoading, shown.length]);

  const scroll = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const card = el.querySelector('[data-card]');
    const step = (card?.offsetWidth || 320) + (parseFloat(getComputedStyle(el).columnGap) || 16);
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const scrolls = !(edges.start && edges.end);

  return (
    <section className="home-sec" aria-labelledby="meet-title">
      <SectionHead id="meet-title" title="Meet the" sticker="creators." to="/creators" more="See all" />

      {isLoading ? (
        <div className="rail no-scrollbar" aria-label="Loading creators">
          {Array(4).fill(0).map((_, i) => (
            <Skeleton key={i} className="aspect-[4/5] rounded-[24px]" />
          ))}
        </div>
      ) : (
        <div ref={trackRef} onScroll={sync} className="rail no-scrollbar">
          {shown.map((creator, i) => (
            <div key={creator.id} data-card>
              <CreatorCard creator={creator} index={i} onOpen={setOpenCreator} />
            </div>
          ))}

          <Link data-card to="/register?role=creator" className="join">
            <p className="join__title">
              Your name
              <br />
              could be here.
            </p>
            <span aria-hidden className="join__stars">
              <ChromeStar variant="large" />
              <ChromeStar variant="medium" delay={1.2} />
              <ChromeStar variant="small" delay={2.1} />
            </span>
            <span className="join__foot">
              <span>Take photos? Apply.</span>
              <span aria-hidden>
                <ArrowRight />
              </span>
            </span>
          </Link>
        </div>
      )}

      {scrolls && !isLoading && (
        <div className="rail-nav">
          <button type="button" onClick={() => scroll(-1)} disabled={edges.start} aria-label="Previous creators" className="st-icon-btn disabled:opacity-30">
            <ArrowLeft />
          </button>
          <button type="button" onClick={() => scroll(1)} disabled={edges.end} aria-label="Next creators" className="st-icon-btn disabled:opacity-30">
            <ArrowRight />
          </button>
        </div>
      )}

      {openCreator && (
        <QuickViewSheet key={openCreator.id} creator={openCreator} onClose={() => setOpenCreator(null)} />
      )}
    </section>
  );
}
