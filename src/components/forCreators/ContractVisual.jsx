import React from 'react';
import { Check } from 'lucide-react';

// Defaults from the Terms (sections 5, 8 and 9) unless a Booking Contract says otherwise.
const TERMS = [
  ['Format', 'The Content Day'],
  ['Deliverables', '30 edited photos'],
  ['Previews', 'Within 3 business days'],
  ['Final edits', 'Within 7 days'],
  ['Revisions', '1 round included'],
];
const CANCEL = [
  ['72+ hours before', 'Full refund'],
  ['48–72 hours before', 'You keep 50%'],
  ['Under 48 hours', 'You keep 100%'],
];

/** The Booking Contract both sides accept. */
export default function ContractVisual() {
  return (
    <div className="fc-card fc-card--sky" aria-hidden="true">
      <div className="fc-contract">
        <div className="fc-contract__head"><b>Booking Contract</b><span className="fc-badge"><Check />Confirmed</span></div>
        <dl>{TERMS.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>
        <div className="fc-cancel">
          <small>If the client cancels</small>
          <ul>{CANCEL.map(([k, v]) => <li key={k}><span>{k}</span><span>{v}</span></li>)}</ul>
        </div>
        <div className="fc-sigs">
          {['Client', 'Creator'].map((who) => (
            <div key={who} className="fc-sig"><b>{who}</b><Check />Accepted</div>
          ))}
        </div>
      </div>
    </div>
  );
}
