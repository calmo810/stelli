import React from 'react';
import { Mail } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';
import ChromeStar from '@/components/shared/ChromeStar';
import FaqList from '@/components/faq/FaqList';
import AskStelli from '@/components/faq/AskStelli';
import { FAQ_EMAIL } from '@/lib/faqThread';
import '@/styles/forCreators.css';
import '@/styles/faq.css';

// The chrome Stelli stars, framing the headline (sizes and spots live in faq.css).
const HERO_STARS = [
  { pos: 'a', variant: 'large', delay: 0 },
  { pos: 'b', variant: 'medium', delay: 1.4 },
  { pos: 'c', variant: 'small', delay: 0.7 },
  { pos: 'd', variant: 'small', delay: 2.1 },
];

/**
 * The FAQ: the short answers as an open list, with Stelli's AI beside them for
 * anything the list doesn't cover. Built on the For Creators sheet (.fc), like
 * the Pricing page.
 */
export default function Faq() {
  return (
    <div className="st-page st-ink fc">
      <div className="fc-sheet">
        <header className="fc-wrap fq-hero">
          <div className="fq-stars" aria-hidden="true">
            {HERO_STARS.map((s) => (
              <ChromeStar key={s.pos} variant={s.variant} delay={s.delay} className={`fq-star fq-star--${s.pos}`} />
            ))}
          </div>
          <Reveal className="">
            <p className="fc-kicker">FAQ</p>
          </Reveal>
          <Reveal className="" delay={0.06}>
            <h1 id="fq-title" className="fc-display fq-title">
              Questions? <mark className="fq-sticker fc-serif">Ask away.</mark>
            </h1>
          </Reveal>
          <Reveal className="" delay={0.12}>
            <p className="fc-lede fq-lede">
              The short answers are right here. For anything else, ask Stelli and get an answer in seconds.
            </p>
          </Reveal>
        </header>

        <section className="fc-wrap fq-grid" aria-labelledby="fq-title">
          <Reveal className="fq-grid__list" delay={0.1}>
            <FaqList />
          </Reveal>
          <Reveal className="fq-grid__chat" delay={0.18}>
            <AskStelli />
          </Reveal>
        </section>

        <footer className="fc-wrap fq-foot">
          <div className="fq-foot__card">
            <div>
              <p className="fq-foot__title">Still have a question?</p>
              <p className="fq-foot__body">A real person on the Stelli team reads every email.</p>
            </div>
            <a href={`mailto:${FAQ_EMAIL}`} className="fc-pill fc-pill--ink fc-pill--arrow fq-foot__cta">
              {FAQ_EMAIL}
              <span className="fc-pill__ico" aria-hidden="true">
                <Mail />
              </span>
            </a>
          </div>
        </footer>
      </div>
    </div>
  );
}
