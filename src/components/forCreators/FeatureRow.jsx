import React from 'react';
import { Check } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import PillLink from './PillLink';

/** One reason to join: the words on the left, the proof on the right. */
export default function FeatureRow({ kicker, dot, title, body, ticks = [], link = null, visual }) {
  return (
    <article className="fc-row">
      <Reveal className="fc-row__text">
        <p className="fc-kicker"><i style={/** @type {React.CSSProperties} */ ({ '--k': dot })} />{kicker}</p>
        <h2 className="fc-h3">{title}</h2>
        <p className="fc-body">{body}</p>
        <ul className="fc-ticks">
          {ticks.map((tick) => (
            <li key={tick}><span className="fc-dot" aria-hidden="true"><Check /></span>{tick}</li>
          ))}
        </ul>
        {link && <PillLink to={link.to} tone="ghost">{link.label}</PillLink>}
      </Reveal>
      <Reveal className="" delay={0.1}>{visual}</Reveal>
    </article>
  );
}
