import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Search } from 'lucide-react';
import CreatorHoldButton from '@/components/admin/CreatorHoldButton';
import { profilePath } from '@/lib/creatorProfile';
import { cardImages } from '@/lib/creatorBrowse';

/** The people clients can book today, and what each one still needs before they can be paid. */
export default function FounderCreators({ creators, loading, error }) {
  const [search, setSearch] = useState('');
  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    return creators.filter(
      (creator) =>
        !term ||
        [creator.display_name, ...(creator.neighborhoods || []), ...(creator.specialties || [])].some((value) =>
          String(value || '').toLowerCase().includes(term)
        )
    );
  }, [creators, search]);

  if (error) return <p role="alert" className="st-note st-note--error">Creators couldn’t be loaded. Refresh the page and try again.</p>;
  if (loading) {
    return (
      <div className="fd-people" aria-label="Loading creators">
        {[0, 1, 2].map((i) => <div key={i} className="st-skeleton h-[270px]" />)}
      </div>
    );
  }

  return (
    <>
      {creators.length > 6 && (
        <label className="st-input-wrap fd-search">
          <span className="sr-only">Search creators</span>
          <Search aria-hidden="true" />
          <input type="search" className="st-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Name, specialty or place" />
        </label>
      )}
      {shown.length ? (
        <ul className="fd-people">
          {shown.map((creator) => {
            const name = creator.display_name || 'Stelli creator';
            const photos = cardImages(creator).filter((url) => url !== creator.profile_image).slice(0, 3);
            const specialties = (creator.specialties || []).filter(Boolean).slice(0, 3).join(' · ');
            return (
              <li key={creator.id} className="fd-person">
                <div className="fd-person__work" aria-hidden="true">
                  {photos.map((url) => <img key={url} src={url} alt="" loading="lazy" />)}
                </div>
                <div className="fd-person__who">
                  <span className="fd-face fd-face--lg">
                    {creator.profile_image ? <img src={creator.profile_image} alt="" loading="lazy" /> : name[0].toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <h2>{name}</h2>
                    <p>{specialties || 'No specialties listed yet'}</p>
                  </div>
                </div>
                <div className="fd-person__state">
                  <span className={`st-chip ${creator.under_review ? 'st-chip--blush' : 'st-chip--lime'}`}>{creator.under_review ? 'On hold' : 'Live'}</span>
                  <span className={`st-chip ${creator.payouts_enabled ? 'st-chip--lime' : 'st-chip--butter'}`}>
                    {creator.payouts_enabled ? 'Payouts on' : 'Payouts not set up'}
                  </span>
                  <span className="st-chip">{Number(creator.profile_views || 0)} views</span>
                </div>
                <div className="fd-person__foot">
                  <Link to={profilePath(creator)} className="st-btn st-btn--ink st-btn--sm">
                    View page <ArrowUpRight strokeWidth={2.4} />
                  </Link>
                  <CreatorHoldButton lensman={creator} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="fd-empty">{creators.length ? 'No one matches that search.' : 'Approve an application and they show up here.'}</p>
      )}
    </>
  );
}
