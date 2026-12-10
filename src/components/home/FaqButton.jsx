import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp, Plus } from 'lucide-react';
import ChromeStar from '@/components/shared/ChromeStar';
import { FAQ_THREAD } from '@/lib/faqThread';
import useStelliChat from '@/hooks/useStelliChat';
import '@/styles/homeFaq.css';

/*
 * The close of the home page: the three questions people ask first, answered
 * in place, beside the live "Ask Stelli" chat — tap a suggestion or type your
 * own question and the AI answers right there. Same look as the FAQ page
 * (list on the left, dark chat card on the right), set on the home page's ink.
 */

const LISTED = ['How much does it cost?', 'When do I pay?', 'How fast do I get photos?'];
const CHIPS = ['Can I cancel?', 'Do I own the photos?', 'Who are the creators?'];
const DEMO = 'Can I cancel?'; // asked by itself once the card comes into view, to show how it works

const byQ = (q) => FAQ_THREAD.find((item) => item.q === q);
const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function AskTeaser() {
  const { messages, typing, send, logRef } = useStelliChat();
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);
  const cardRef = useRef(null);
  const timer = useRef(null);
  const demoed = useRef(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  // The first time the card is on screen, Stelli answers one question by itself.
  useEffect(() => {
    const card = cardRef.current;
    if (!card || typeof IntersectionObserver === 'undefined') return undefined;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || demoed.current) return;
        demoed.current = true;
        seen.disconnect();
        timer.current = setTimeout(() => askRef.current(DEMO), reducedMotion() ? 0 : 600);
      },
      { threshold: 0.6 }
    );
    seen.observe(card);
    return () => seen.disconnect();
  }, []);

  const asked = new Set(messages.filter((m) => m.from === 'me').map((m) => m.text));
  const left = CHIPS.filter((q) => byQ(q) && !asked.has(q));

  const ask = (q) => {
    demoed.current = true;
    const item = byQ(q);
    if (item) send(q, item);
  };
  const askRef = useRef(ask);
  askRef.current = ask;

  const onSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    send(draft);
    setDraft('');
  };

  return (
    <div ref={cardRef} className="hf-chat" role="region" aria-label="Ask Stelli">
      <div className="hf-chat__head">
        <span className="hf-chat__avatar" aria-hidden="true">
          <span className="hf-logo" />
        </span>
        <div className="min-w-0">
          <p className="hf-chat__name">
            Ask Stelli <span className="hf-chat__ai">AI</span>
          </p>
          <p className="hf-chat__sub">
            <span className="hf-chat__live" aria-hidden="true" />
            Answers in seconds
          </p>
        </div>
      </div>

      <div ref={logRef} className="hf-chat__log" aria-live="polite">
        <div className="hf-msg is-them">
          <p className="hf-msg__bubble">Hi, I&rsquo;m Stelli. Tap a question, or ask me anything about booking a shoot.</p>
        </div>
        {messages.map((m) => (
          <div key={m.id} className={`hf-msg ${m.from === 'me' ? 'is-me gap' : 'is-them'}`}>
            {m.link ? (
              <Link to={m.link.path} className="hf-msg__card">
                <span>
                  <b>{m.link.label}</b>
                  <small>{m.link.path}</small>
                </span>
                <i aria-hidden="true">
                  <ArrowRight />
                </i>
              </Link>
            ) : (
              <p className="hf-msg__bubble">{m.text}</p>
            )}
          </div>
        ))}
        {typing && (
          <div className="hf-msg is-them">
            <span className="hf-msg__bubble hf-typing" aria-label="Stelli is typing">
              <i />
              <i />
              <i />
            </span>
          </div>
        )}
      </div>

      <div className="hf-chat__foot">
        {left.length > 0 && (
          <div className="hf-chat__chips">
            {left.map((q) => (
              <button key={q} type="button" className="hf-chip" onClick={() => ask(q)} disabled={typing}>
                {q}
              </button>
            ))}
          </div>
        )}
        <form className="hf-chat__field hf-chat__form" onSubmit={onSubmit}>
          <label className="hf-chat__label">
            <span className="sr-only">Ask Stelli a question</span>
            <input
              ref={inputRef}
              className="hf-chat__input"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask your own question…"
              enterKeyHint="send"
              autoComplete="off"
              maxLength={240}
            />
          </label>
          <button type="submit" className="hf-chat__send" aria-label="Send" disabled={!draft.trim()}>
            <ArrowUp aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}

export default function FaqButton() {
  const listed = LISTED.map(byQ).filter(Boolean);

  return (
    <section className="hf" aria-labelledby="hf-title">
      <div className="hf-wrap">
        <header className="hf-head">
          <div className="hf-stars" aria-hidden="true">
            <ChromeStar variant="medium" delay={0.6} className="hf-star hf-star--a" />
            <ChromeStar variant="small" delay={1.8} className="hf-star hf-star--b" />
          </div>
          <div>
            <p className="hf-kicker">FAQ</p>
            <h2 id="hf-title" className="hf-title font-display">
              Still weighing it up?{' '}
              <span className="hf-sticker-wrap">
                <span className="hf-sticker">Ask away.</span>
              </span>
            </h2>
          </div>
          <Link to="/faq" className="hf-all">
            All questions ›
          </Link>
        </header>

        <div className="hf-grid">
          <div className="hf-list">
            {listed.map(({ q, a, link }, i) => (
              <details key={q} className="hf-qa" open={i === 0}>
                <summary>
                  <span className="hf-qa__n" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="hf-qa__q">{q}</span>
                  <i aria-hidden="true">
                    <Plus />
                  </i>
                </summary>
                <div className="hf-qa__a">
                  <p>{a}</p>
                  {link && (
                    <Link to={link.path} className="hf-qa__link">
                      {link.label}
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </details>
            ))}
            <Link to="/faq" className="st-btn st-btn--lime hf-more">
              Read every answer <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <AskTeaser />
        </div>
      </div>
    </section>
  );
}