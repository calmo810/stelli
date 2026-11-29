import React from 'react';
import { Plus } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import { FEE_PERCENT } from '@/components/forCreators/constants';

const ITEMS = [
  {
    q: "Why isn't there one price?",
    a: "Every creator sets their own rates, and every shoot is a little different. Tell your creator what you're planning and they'll send a quote that fits it.",
  },
  {
    q: 'Does it cost anything to ask?',
    a: "No. Requesting a date and getting a quote is free. You're only charged when you accept a quote.",
  },
  {
    q: 'What is the service fee?',
    a: `A ${FEE_PERCENT} Stelli fee on your creator's price, including any add-ons. It's shown before you pay. Tips have no fee.`,
  },
  {
    q: 'Where does my money go?',
    a: 'Stelli holds your payment, and your creator is paid after your edited photos are delivered.',
  },
  {
    q: 'What if something goes wrong?',
    a: 'Report it in your shoot thread, or email getstelli@gmail.com, and a founder will look into it.',
  },
];

/** Money questions, answered short. */
export default function PricingFaq() {
  return (
    <section className="fc-wrap fc-faq" aria-labelledby="pr-faq-title">
      <Reveal className="fc-faq__aside">
        <h2 id="pr-faq-title" className="fc-h2"><span>Money questions,</span><span className="fc-quiet">answered.</span></h2>
      </Reveal>
      <Reveal className="" delay={0.08}>
        {ITEMS.map(({ q, a }) => (
          <details key={q} className="fc-qa">
            <summary>{q}<i aria-hidden="true"><Plus /></i></summary>
            <div className="fc-qa__a"><p>{a}</p></div>
          </details>
        ))}
      </Reveal>
    </section>
  );
}
