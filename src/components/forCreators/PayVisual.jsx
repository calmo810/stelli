import React, { useRef } from 'react';
import { useInView } from 'framer-motion';
import { Check } from 'lucide-react';
import { EXAMPLE, money } from './constants';

const STEPS = [
  [`Client paid ${money(EXAMPLE.client)}.`, `${money(EXAMPLE.payout)} held for you`],
  ['Shoot day.', 'Previews within 3 business days'],
  ['Final edits delivered', ''],
  [`${money(EXAMPLE.payout)} released to you`, ''],
];

/** A shoot thread from request to payout; the steps light up as it scrolls into view. */
export default function PayVisual() {
  const ref = useRef(null);
  const live = useInView(ref, { once: true, amount: 0.45 });

  return (
    <div ref={ref} className={`fc-card fc-card--ink fc-ink ${live ? 'fc-live' : ''}`} aria-hidden="true">
      <div className="fc-thread">
        <div className="fc-msg"><small>Client</small>Hi! Could you shoot our brand's spring content day? Saturday, around 2pm.</div>
        <div className="fc-quote">
          <div className="fc-quote__top"><small>Your quote · The Content Day</small><b>{money(EXAMPLE.price)}</b></div>
          <p>30 edited photos · edits within 7 days</p>
        </div>
        <div className="fc-status">
          {STEPS.map(([bold, rest], i) => (
            <div key={bold} className="fc-step" style={/** @type {React.CSSProperties} */ ({ '--i': i })}>
              <i><Check /></i>
              <span><b>{bold}</b>{rest && ` ${rest}`}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
