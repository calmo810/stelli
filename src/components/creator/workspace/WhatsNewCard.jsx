import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import { base44 } from '@/api/base44Client';

const PREF_KEY = 'stelli_portal_ai';

const readPref = () => {
  try {
    return localStorage.getItem(PREF_KEY) !== 'off';
  } catch {
    return true;
  }
};

/** The plain list: what changed, one line each. */
function PlainList({ items }) {
  return (
    <ul className="ct-news__list">
      {items.map((item) => (
        <li key={item.key}>
          <Link to={item.to} className="ct-news__row">
            <span className="min-w-0 flex-1">{item.label}</span>
            <span aria-hidden>→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * The small note at the end of Today. The AI summary is optional: switched off,
 * the card shows the same things as a plain list.
 */
export default function WhatsNewCard({ items = [], facts = [] }) {
  const [aiOn, setAiOn] = useState(readPref);

  const toggle = () => {
    const next = !aiOn;
    setAiOn(next);
    try {
      localStorage.setItem(PREF_KEY, next ? 'on' : 'off');
    } catch {
      // A browser that blocks storage just forgets the choice.
    }
  };

  const { data: summary, isLoading } = useQuery({
    queryKey: ['creator-whats-new', facts.join('|')],
    enabled: aiOn && facts.length > 0,
    staleTime: 5 * 60 * 1000,
    retry: false,
    queryFn: async () => {
      const response = await base44.functions.invoke('summarizeCreatorUpdates', { facts });
      return response.data?.summary || null;
    },
  });

  if (!items.length) return null;

  return (
    <section className="ct-card ct-news__card">
      <div className="flex items-center justify-between gap-3">
        <h2 className="ct-news__title">
          <Sparkles className="h-3.5 w-3.5" strokeWidth={2.4} /> What&apos;s new
        </h2>
        <button
          type="button"
          role="switch"
          aria-checked={aiOn}
          aria-label="Summarize with AI"
          onClick={toggle}
          className={`wk-switch ${aiOn ? 'is-on' : ''}`}
        >
          <span>AI</span>
          <span className="wk-switch-track">
            <span className="wk-switch-thumb" />
          </span>
        </button>
      </div>

      {aiOn && isLoading ? (
        <div className="mt-3 space-y-2">
          <span className="wk-fill block h-3.5 w-[86%] animate-pulse rounded-full" />
          <span className="wk-fill block h-3.5 w-[62%] animate-pulse rounded-full" />
        </div>
      ) : aiOn && summary ? (
        <p className="ct-news__summary">{summary}</p>
      ) : (
        <PlainList items={items} />
      )}
    </section>
  );
}