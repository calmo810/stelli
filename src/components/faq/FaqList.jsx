import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus } from 'lucide-react';
import { FAQ_THREAD } from '@/lib/faqThread';

/** Every common question, answered in a line or two. The first one starts open. */
export default function FaqList() {
  return (
    <div className="fq-list">
      {FAQ_THREAD.map(({ q, a, link }, i) => (
        <details key={q} className="fc-qa fq-qa" open={i === 0}>
          <summary>
            <span className="fq-qa__n" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="fq-qa__q">{q}</span>
            <i aria-hidden="true">
              <Plus />
            </i>
          </summary>
          <div className="fc-qa__a fq-qa__a">
            <p>{a}</p>
            {link && (
              <Link to={link.path} className="fq-qa__link">
                {link.label}
                <ArrowRight aria-hidden="true" />
              </Link>
            )}
          </div>
        </details>
      ))}
    </div>
  );
}
