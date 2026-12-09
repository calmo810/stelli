import React from 'react';
import Reveal from '@/components/shared/Reveal';

const COPY = {
  low: { band: 'var(--fc-lime)', line: 'One spot, about 15 edited photos. Good for a new profile pic or a quick update.' },
  mid: { band: 'var(--fc-cyan)', line: 'Up to two spots and an outfit change, about 30 edited photos.' },
  high: { band: 'var(--fc-magenta)', line: 'As many spots and outfits as you want, about 50 edited photos. Made for group shoots, senior photos with your friends, simpler and better.' },
};

/** The three package levels creators offer, with Stelli's price range for each. */
export default function TierCards({ tiers }) {
  return (
    <section className="pr-section" aria-labelledby="pr-tiers-title">
      <div className="fc-wrap">
        <div className="fc-shead">
          <Reveal className=""><h2 id="pr-tiers-title" className="fc-h2"><span>Three kinds of package.</span><span className="fc-quiet">Each creator names their own.</span></h2></Reveal>
          <Reveal className="" delay={0.08}><p className="fc-body">Creators offer up to three packages. Here's the usual range for each, before the service fee. Your creator's quote is the final price.</p></Reveal>
        </div>
        <ul className="pr-tiers">
          {tiers.map((tier, i) => (
            <li key={tier.level}>
              <Reveal delay={i * 0.08} className={`pr-tier ${tier.level === 'mid' ? 'pr-tier--feature' : ''}`}>
                <span className="pr-tier__band" style={{ background: COPY[tier.level].band }} aria-hidden="true" />
                <div className="pr-tier__head">
                  <h3>{tier.label}</h3>
                  {tier.level === 'mid' && (
                    <div className="pr-tier__tag">
                      <span className="pr-tier__tag-cat">Senior photos</span>
                      <span className="pr-tier__tag-rec">Recommended</span>
                    </div>
                  )}
                </div>
                {tier.length && <span className="pr-tier__len">{tier.length}</span>}
                <span className="pr-tier__price">
                  Usually<b>${tier.range[0]}–{tier.range[1]}</b>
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