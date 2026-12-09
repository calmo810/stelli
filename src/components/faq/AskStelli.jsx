import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUp, RotateCcw } from 'lucide-react';
import { FAQ_THREAD, FAQ_EMAIL, replyTo } from '@/lib/faqThread';
import { askStelli } from '@/lib/askStelli';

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

const reducedMotion = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let uid = 0;
const nextId = () => `m${Date.now().toString(36)}${++uid}`;
const newSession = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID?.()) || `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

function loadChat() {
  try {
    localStorage.removeItem('stelli-faq-chat-v1'); // the old phone chat
    const saved = JSON.parse(localStorage.getItem(STORE) || 'null');
    return saved && Array.isArray(saved.messages) ? saved : null;
  } catch {
    return null;
  }
}
function saveChat(chat) {
  try {
    localStorage.setItem(STORE, JSON.stringify(chat));
  } catch {
    /* private mode or storage full: the chat just won't persist */
  }
}
function forgetChat() {
  try {
    localStorage.removeItem(STORE);
  } catch {
    /* nothing to forget */
  }
}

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
  const [messages, setMessages] = useState([]);
  const [asked, setAsked] = useState(() => new Set());
  const [pending, setPending] = useState(0); // replies still on their way
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [restored, setRestored] = useState(false);

  const logRef = useRef(null);
  const inputRef = useRef(null);
  const timers = useRef([]);
  const queueEnd = useRef(0);
  const sessionId = useRef(null);
  const messagesRef = useRef([]);
  messagesRef.current = messages;
  const pendingRef = useRef(0);
  pendingRef.current = pending;

  // pick the conversation back up if this browser has one
  useLayoutEffect(() => {
    const saved = loadChat();
    sessionId.current = saved?.sessionId || newSession();
    if (saved?.messages?.length) {
      setMessages(saved.messages.map((m) => ({ ...m, still: true })));
      setAsked(new Set(saved.asked || []));
    }
    setRestored(true);
  }, []);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, Math.max(0, ms)));
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /**
   * Stelli types for a beat, then the reply lands. Replies queue in order.
   * @param {string | { label: string, path: string }} say
   * @param {{ after?: number, typed?: number }} [opts]
   */
  const stelliSays = useCallback((say, { after = 500, typed = undefined } = {}) => {
    const t0 = Date.now();
    const quick = reducedMotion();
    const isLink = typeof say !== 'string';
    const start = Math.max(t0 + (quick ? 0 : after), queueEnd.current);
    const typeFor = quick ? 0 : typed ?? (isLink ? 300 : Math.max(600, Math.min(1400, say.length * 11)));
    queueEnd.current = start + typeFor + 150;
    setPending((n) => n + 1);
    later(() => setTyping(true), start - t0);
    later(() => {
      setMessages((all) => [...all, isLink ? { id: nextId(), from: 'them', link: say } : { id: nextId(), from: 'them', text: say }]);
      setPending((n) => n - 1);
    }, start - t0 + typeFor);
  }, []);

  const send = useCallback(
    async (text, answer) => {
      const clean = text.trim();
      if (!clean) return;
      const history = messagesRef.current
        .filter((m) => m.text)
        .slice(-10)
        .map((m) => ({ from: m.from, text: m.text }));
      setMessages((all) => [...all, { id: nextId(), from: 'me', text: clean }]);

      // A tapped suggestion already has its written answer.
      if (answer) {
        setAsked((s) => new Set(s).add(clean));
        stelliSays(answer.a, { after: 450 });
        if (answer.link) stelliSays(answer.link, { after: 100 });
        return;
      }

      // Anything typed goes to the Stelli AI; Stelli "types" while it thinks.
      const sentAt = Date.now();
      setPending((n) => n + 1);
      later(() => pendingRef.current > 0 && setTyping(true), reducedMotion() ? 0 : 400);
      const ai = await askStelli(clean, { history, sessionId: sessionId.current });
      const wait = reducedMotion() ? 0 : Math.max(0, 900 - (Date.now() - sentAt));
      setPending((n) => n - 1);

      if (ai) {
        ai.bubbles.forEach((b, i) =>
          stelliSays(b, i === 0 ? { after: wait, typed: Math.min(500, b.length * 6) } : { after: 200 })
        );
        ai.links.forEach((l) => stelliSays(l, { after: 100 }));
      } else {
        const r = replyTo(clean);
        if (r.faq) setAsked((s) => new Set(s).add(r.faq));
        stelliSays(r.text, { after: wait, typed: 450 });
      }
    },
    [stelliSays]
  );

  const onSubmit = (e) => {
    e.preventDefault();
    if (!draft.trim()) return;
    send(draft);
    setDraft('');
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    queueEnd.current = 0;
    forgetChat();
    sessionId.current = newSession();
    setAsked(new Set());
    setTyping(false);
    setPending(0);
    setDraft('');
    setMessages([]);
    inputRef.current?.focus();
  };

  // keep the chat in this browser
  useEffect(() => {
    if (!restored) return;
    if (!messages.length) return;
    saveChat({
      sessionId: sessionId.current,
      asked: [...asked],
      messages: messages.slice(-60).map(({ id, from, text, link }) => ({ id, from, text, link })),
    });
  }, [restored, messages, asked]);

  // the typing dots stay up while replies are queued
  useEffect(() => {
    if (pending === 0) setTyping(false);
  }, [pending]);

  // keep the newest message in view, inside the chat only (never scroll the page)
  useEffect(() => {
    const el = logRef.current;
    if (!el || !messages.length) return;
    requestAnimationFrame(() => el.scrollTo({ top: el.scrollHeight, behavior: reducedMotion() ? 'auto' : 'smooth' }));
  }, [messages, typing]);

  const remaining = FAQ_THREAD.filter((f) => !asked.has(f.q)).slice(0, SUGGESTIONS);
  const showSuggestions = pending === 0 && remaining.length > 0;
  const items = [{ id: 'hello', from: 'them', text: GREETING, still: true }, ...messages];

  return (
    <aside className="fq-chat" aria-label="Ask Stelli">
      <div className="fq-chat__head">
        <span className="fq-chat__avatar" aria-hidden="true">
          <span className="fc-logo" />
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
          <button type="button" className="fq-chat__reset" onClick={reset}>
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
