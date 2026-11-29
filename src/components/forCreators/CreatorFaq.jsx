import React from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import { FAQ_ITEMS } from './faqItems';

/** The creator FAQ: a sticky title on the left, the answers on the right. */
export default function CreatorFaq() {
  return (
    <section className="fc-wrap fc-faq" aria-labelledby="fc-faq-title">
      <Reveal className="fc-faq__aside">
        <h2 id="fc-faq-title" className="fc-h2"><span>Questions,</span><span className="fc-quiet">answered.</span></h2>
        <p className="fc-body">
          The short version of how Stelli works for creators. The full details live in the{' '}
          <Link to="/terms" className="fc-link">Terms</Link>, or email{' '}
          <a href="mailto:getstelli@gmail.com" className="fc-link">getstelli@gmail.com</a>.
        </p>
      </Reveal>
      <Reveal className="" delay={0.08}>
        {FAQ_ITEMS.map(({ q, a }) => (
          <details key={q} className="fc-qa">
            <summary>{q}<i aria-hidden="true"><Plus /></i></summary>
            <div className="fc-qa__a">{a.map((line) => <p key={line}>{line}</p>)}</div>
          </details>
        ))}
      </Reveal>
    </section>
  );
}
