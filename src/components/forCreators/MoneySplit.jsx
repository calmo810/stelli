import React from 'react';
import { ShieldCheck, Wallet } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import FeeCalculator from './FeeCalculator';
import { FEE_PERCENT } from './constants';

/** Antigravity's two-column split, as your rates next to Stelli's share. Then the calculator. */
export default function MoneySplit() {
  return (
    <section className="fc-money" aria-labelledby="fc-money-title">
      <div className="fc-wrap">
        <h2 id="fc-money-title" className="sr-only">Pricing and fees</h2>
        <div className="fc-split">
          <Reveal className="">
            <span className="fc-badge"><Wallet aria-hidden="true" />Your rates</span>
            <h3 className="fc-h2"><span>You set the price.</span><span className="fc-quiet">Quote each client privately.</span></h3>
            <p className="fc-body">
              Every quote is sent inside the shoot thread, between you and the client. Add-ons like extra edits,
              extra hours or rush delivery are yours to define and price.
            </p>
          </Reveal>
          <Reveal className="" delay={0.08}>
            <span className="fc-badge"><ShieldCheck aria-hidden="true" />Stelli's share</span>
            <h3 className="fc-h2"><span>{FEE_PERCENT} per booking.</span><span className="fc-quiet">Out of the payout, not your pocket.</span></h3>
            <p className="fc-body">
              Stelli's platform fee is {FEE_PERCENT} of your agreed price, taken from the payout. Clients see all-in
              prices, with their own {FEE_PERCENT} service fee already inside, so a $100 quote shows to them as $114.
              Tips skip the fee entirely.
            </p>
          </Reveal>
        </div>
        <FeeCalculator />
      </div>
    </section>
  );
}
