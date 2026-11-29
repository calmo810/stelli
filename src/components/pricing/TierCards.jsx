import React from 'react';
import Reveal from '@/components/shared/Reveal';

const COPY = {
  low: { band: 'var(--fc-lime)', line: 'A short session at one spot. Enough for a few great shots.' },
  mid: { band: 'var(--fc-cyan)', line: 'Room for a couple of looks or locations.' },
  high: { band: 'var(--fc-magenta)', line: 'Make a day of it: more spots, more outfits, more photos.' },
};

/** The three package levels creators offer, with typical prices across Stelli. */
export default function TierCards({ tiers }) {
  return (
    <section className="pr-section" aria-labelledby="pr-tiers-title">
      <div className="fc-wrap">
        <div className="fc-shead">
          <Reveal className=""><h2 id="pr-tiers-title" className="fc-h2"><span>Three kinds of package.</span><span className="fc-quiet">Each creator names their own.</span></h2></Reveal>
          <Reveal className="" delay={0.08}><p className="fc-body">Creators offer up to three packages. These are typical prices across Stelli right now, before the service fee.</p></Reveal>
        </div>
        <ul className="pr-tiers">
          {tiers.map((tier, i) => (
            <li key={tier.level}>
              <Reveal delay={i * 0.08} className={`pr-tier ${tier.level === 'mid' ? 'pr-tier--feature' : ''}`}>
                <span className="pr-tier__band" style={{ background: COPY[tier.level].band }} aria-hidden="true" />
                <h3>{tier.label}</h3>
                {tier.length && <span className="pr-tier__len">{tier.length}</span>}
                <span className="pr-tier__price">
                  {tier.typical ? <>Typically around<b>${tier.typical}</b></> : <>Price<b>Quoted</b></>}
                </span>
                <p>{COPY[tier.level].line}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
