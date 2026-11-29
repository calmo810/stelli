import React from 'react';
import { Link } from 'react-router-dom';
import Reveal from '@/components/shared/Reveal';

// From the cancellation table in the Terms (section 9), the client's side.
const ROWS = [
  ['72 hours or more before the shoot', 'Full refund, service fee included'],
  ['48 to 72 hours before', 'Half the price and half the fee'],
  ['Under 48 hours, or a no-show', 'No refund'],
];

/** If plans change: what comes back, by how early you cancel. */
export default function CancelPolicy() {
  return (
    <section className="pr-section" aria-labelledby="pr-cancel-title">
      <div className="fc-wrap">
        <div className="fc-shead">
          <Reveal className=""><h2 id="pr-cancel-title" className="fc-h2"><span>If plans change.</span><span className="fc-quiet">Cancel early, get it all back.</span></h2></Reveal>
          <Reveal className="" delay={0.08}>
            <p className="fc-body">Your creator holds the date for you, so late cancellations cost something. The full rules are in the <Link to="/terms" className="fc-link">Terms</Link>.</p>
          </Reveal>
        </div>
        <Reveal className="pr-cancel">
          <table>
            <thead><tr><th scope="col">If you cancel</th><th scope="col">You get back</th></tr></thead>
            <tbody>{ROWS.map(([when, back]) => <tr key={when}><td>{when}</td><td>{back}</td></tr>)}</tbody>
          </table>
        </Reveal>
      </div>
    </section>
  );
}
