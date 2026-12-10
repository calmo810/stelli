import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { replyTo } from '@/lib/faqThread';
import { askStelli } from '@/lib/askStelli';

/*
 * One live conversation with Stelli, wherever it is shown: the FAQ page and
 * the home page card both run on this. Tapped suggestions use the written
 * answers; anything typed goes to the Stelli AI (the askStelli function),
 * which can answer in a few messages and attach links. If the AI can't
 * answer, the written answers (replyTo) step in.
 *
 * Pass a `store` key to keep the conversation in this browser between visits.
 */

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let uid = 0;
const nextId = () => `m${Date.now().toString(36)}${++uid}`;
const newSession = () =>
  (typeof crypto !== 'undefined' && crypto.randomUUID?.()) ||
  `s${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

const LEGACY_STORE = 'stelli-faq-chat-v1';

function readStore(key) {
  try {
    localStorage.removeItem(LEGACY_STORE); // the old phone chat
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    return saved && Array.isArray(saved.messages) ? saved : null;
  } catch {
    return null;
  }
}

function writeStore(key, chat) {
  try {
    localStorage.setItem(key, JSON.stringify(chat));
  } catch {
    /* private mode or storage full: the chat just won't persist */
  }
}

function clearStore(key) {
  try {
    localStorage.removeItem(key);
  } catch {
    /* nothing to forget */
  }
}

export default function useStelliChat({ store = null } = {}) {
  const [messages, setMessages] = useState([]);
  const [asked, setAsked] = useState(() => new Set());
  const [pending, setPending] = useState(0); // replies still on their way
  const [typing, setTyping] = useState(false);

  const logRef = useRef(null);
  const timers = useRef([]);
  const queueEnd = useRef(0);
  const sessionId = useRef(null);
  const messagesRef = useRef([]);
  messagesRef.current = messages;
  const pendingRef = useRef(0);
  pendingRef.current = pending;
  const restored = useRef(!store);

  // pick the conversation back up if this browser has one
  useLayoutEffect(() => {
    const saved = store ? readStore(store) : null;
    sessionId.current = saved?.sessionId || newSession();
    if (saved?.messages?.length) {
      setMessages(saved.messages.map((m) => ({ ...m, still: true })));
      setAsked(new Set(saved.asked || []));
    }
    restored.current = true;
  }, [store]);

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

  const reset = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    queueEnd.current = 0;
    if (store) clearStore(store);
    sessionId.current = newSession();
    setAsked(new Set());
    setTyping(false);
    setPending(0);
    setMessages([]);
  }, [store]);

  // keep the chat in this browser
  useEffect(() => {
    if (!store || !restored.current || !messages.length) return;
    writeStore(store, {
      sessionId: sessionId.current,
      asked: [...asked],
      messages: messages.slice(-60).map(({ id, from, text, link }) => ({ id, from, text, link })),
    });
  }, [store, messages, asked]);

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

  return { messages, asked, pending, typing, send, reset, logRef };
}