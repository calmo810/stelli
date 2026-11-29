import React from 'react';
import { Link } from 'react-router-dom';
import { HOT_SHOOTS } from '@/lib/creatorProfile';
import { APPLY_PATH } from './constants';

/** The bubble over a picked shoot: who on Stelli shoots it, or an open invitation if nobody does yet. */
export default function ShootCaption({ shoot, count, loading }) {
  const hot = shoot && HOT_SHOOTS[shoot];
  const label = shoot ? shoot.toLowerCase() : '';

  return (
    <div className="fc-jar__caption" data-caption hidden={!shoot} role="status" aria-live="polite">
      {shoot && !loading && count > 0 && (
        <p><b>{count} {count === 1 ? 'creator' : 'creators'}</b> on Stelli shoot {label}.</p>
      )}
      {shoot && !loading && count === 0 && (
        <p><b>Nobody</b> on Stelli shoots {label} yet. <Link to={APPLY_PATH}>Be the first</Link></p>
      )}
      {shoot && loading && <p>{shoot}</p>}
      {hot && <span className="fc-jar__hot">{hot}</span>}
    </div>
  );
}
