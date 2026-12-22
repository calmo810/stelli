import React, { useRef, useState } from 'react';
import ChromeStar from '@/components/shared/ChromeStar';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { FAQ_THREAD, FAQ_EMAIL } from '@/lib/faqThread';
import useStelliChat from '@/hooks/useStelliChat';

/*
 * "Ask Stelli": a small chat beside the FAQ list.
 *
 * Tap a suggestion or type your own. Suggestions use the written answers;
 * anything typed goes to the Stelli AI (askStelli function), which can answer
 * in a few messages and attach links to creators or pages. If the AI can't
 * answer, the written answers (replyTo) step in. The chat is kept in this
 * browser, so it's still there after a refresh or a return visit.
 */

const GREETING = "Hi, I'm Stelli. Ask me anything about booking a shoot.";
const SUGGESTIONS = 3;
const STORE = 'stelli-faq-chat-v2';

/** Turn the support email into a link. */
function Linkified({ text }) {
  const parts = text.split(FAQ_EMAIL);
  if (parts.length === 1) return text;
  return parts.map((p, i) => (
    <React.Fragment key={i}>
      {p}
      {i < parts.length - 1 && <a href={`mailto:${FAQ_EMAIL}`}>{FAQ_EMAIL}</a>}
    </React.Fragment>
  ));
}

export default function AskStelli() {
  const { messages, asked, pending, typing, send, reset, logRef } = useStelliChat({ store: STORE });
  const [draft, setDraft] = useState('');
  const inputRef = useRef(null);

  const onSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    send(draft);
    setDraft('');
  };

  const startOver = () => {
    reset();
    inputRef.current?.focus();
  };

  const remaining = FAQ_THREAD.filter((f) => !asked.has(f.q)).slice(0, SUGGESTIONS);
  const showSuggestions = pending === 0 && remaining.length > 0;
  const items = [{ id: 'hello', from: 'them', text: GREETING, still: true }, ...messages];

  return (
    <aside className="fq-chat" aria-label="Ask Stelli">
      <div className="fq-chat__head">
        <span className="fq-chat__avatar" aria-hidden="true">
          <ChromeStar variant="large" size={30} delay={1} />
        </span>
        <div className="fq-chat__who">
          <p className="fq-chat__name">
            Ask Stelli <span className="fq-chat__ai">AI</span>
          </p>
          <p className="fq-chat__sub">
            <span className="fq-chat__live" aria-hidden="true" />
            Answers in seconds
          </p>
        </div>
        {messages.length > 0 && (
          <button type="button" className="fq-chat__reset" onClick={startOver}>
            <RotateCcw aria-hidden="true" />
            Start over
          </button>
        )}
      </div>

      <div ref={logRef} className="fq-chat__log" data-lenis-prevent role="log" aria-live="polite" aria-label="Conversation with Stelli">
        {items.map((m, i) => {
          const prev = items[i - 1];
          const gap = prev && prev.from !== m.from;
          return (
            <div key={m.id} className={`fq-msg ${m.from === 'me' ? 'is-me' : 'is-them'}${gap ? ' gap' : ''}${m.still ? ' still' : ''}`}>
              {m.link ? (
                <Link to={m.link.path} className="fq-msg__card">
                  <span>
                    <b>{m.link.label}</b>
                    <small>getstelli.com{m.link.path}</small>
                  </span>
                  <i aria-hidden="true">
                    <ArrowRight />
                  </i>
                </Link>
              ) : (
                <p className="fq-msg__bubble">
                  <Linkified text={m.text} />
                </p>
              )}
            </div>
          );
        })}
        {typing && (
          <div className="fq-msg is-them gap">
            <p className="fq-msg__bubble fq-typing" role="status" aria-label="Stelli is typing">
              <i />
              <i />
              <i />
            </p>
          </div>
        )}
      </div>

      <div className="fq-chat__foot">
        {showSuggestions && (
          <div className="fq-chat__chips" role="group" aria-label="Suggested questions">
            {remaining.map((f) => (
              <button key={f.q} type="button" className="fq-chip" onClick={() => send(f.q, f)}>
                {f.q}
              </button>
            ))}
          </div>
        )}
        <form className="fq-chat__form" onSubmit={onSubmit}>
          <label className="fq-chat__field">
            <span className="sr-only">Ask Stelli a question</span>
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask about booking, pricing, photos…"
              enterKeyHint="send"
              autoComplete="off"
              maxLength={240}
            />
          </label>
          <button type="submit" className="fq-chat__send" aria-label="Send" disabled={!draft.trim()}>
            <ArrowUp aria-hidden="true" />
          </button>
        </form>
        <p className="fq-chat__note">Stelli&apos;s AI can make mistakes. Your creator&apos;s quote is always the final price.</p>
      </div>
    </aside>
  );
}