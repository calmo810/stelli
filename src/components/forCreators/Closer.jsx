import React from 'react';
import Reveal from '@/components/shared/Reveal';
import StarField from './StarField';
import PillLink from './PillLink';
import { APPLY_PATH } from './constants';

/** The closing card: the dark star field, one last ask. */
export default function Closer() {
  return (
    <div className="fc-closer-wrap">
      <section className="fc-closer fc-ink" aria-labelledby="fc-closer-title">
        <StarField theme="dark" />
        <Reveal className="fc-closer__inner">
          <h2 id="fc-closer-title" className="fc-display">
            Stop sending clients to your <span className="fc-serif" style={{ color: 'var(--fc-lime)' }}>DMs.</span>
          </h2>
          <p className="fc-lede">Send them somewhere that makes you look booked, protected, and worth paying.</p>
          <div className="fc-closer__ctas">
            <PillLink to={APPLY_PATH} tone="lime" size="lg" arrow>Apply to join Stelli</PillLink>
            <PillLink to="/creators" tone="line" size="lg">Browse the collective</PillLink>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
