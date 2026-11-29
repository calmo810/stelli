import React from 'react';
import { Sparkle } from 'lucide-react';
import PillLink from './PillLink';
import { APPLY_PATH } from './constants';

/** The last card in the rail: the empty spot for the next creator. */
export default function ApplyCard() {
  return (
    <div className="fc-ccard fc-ccard--apply fc-ink">
      <div className="fc-sparkles" aria-hidden="true">
        {[0, 1, 2].map((i) => <Sparkle key={i} fill="currentColor" strokeWidth={0} />)}
      </div>
      <div>
        <h3>Your work <span className="fc-serif">here.</span></h3>
        <p>Shoot portraits, events, product or film? Send us your portfolio and we'll take a look.</p>
        <PillLink to={APPLY_PATH} tone="lime" arrow>Apply to join</PillLink>
      </div>
    </div>
  );
}
