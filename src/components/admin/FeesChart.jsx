import React, { useState } from 'react';
import { money } from '@/lib/format';

const weekLabel = (date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/**
 * Stelli's fees, week by week, against the weekly goal. One series, so no
 * legend: this week is lime, the weeks before it are quiet. Point at a week (or
 * tab to it) and the line up top says what it earned.
 */
export default function FeesChart({ weeks, goal, total }) {
  const [picked, setPicked] = useState(null);
  const current = weeks[weeks.length - 1];
  const shown = picked == null ? current : weeks[picked];
  const top = Math.max(goal, ...weeks.map((w) => w.total)) * 1.16; // headroom for the goal's label
  const height = (value) => `${Math.max(0, (value / top) * 100)}%`;

  return (
    <section className="ct-week fd-fees" aria-labelledby="fd-fees-title">
      <div className="fd-fees__head">
        <div>
          <h2 id="fd-fees-title">Fees earned</h2>
          <p>{money(total)} so far, all time</p>
        </div>
        <p className="fd-fees__now" aria-live="polite">
          <strong>{money(shown.total)}</strong>
          <span>{shown.current ? 'this week' : `week of ${weekLabel(shown.start)}`}</span>
        </p>
      </div>

      <div className="fd-fees__plot" onMouseLeave={() => setPicked(null)}>
        <div className="fd-fees__goal" style={{ bottom: height(goal) }}>
          <span>{money(goal)} goal</span>
        </div>
        {weeks.map((week, i) => (
          <button
            key={week.start.toISOString()}
            type="button"
            aria-label={`Week of ${weekLabel(week.start)}: ${money(week.total)}`}
            onMouseEnter={() => setPicked(i)}
            onFocus={() => setPicked(i)}
            onBlur={() => setPicked(null)}
            onClick={() => setPicked(i)}
            className={`${week.current ? 'is-now' : ''} ${picked === i ? 'is-picked' : ''} ${week.total ? '' : 'is-empty'}`}
          >
            <i style={{ height: height(week.total) }} />
          </button>
        ))}
      </div>
      <div className="fd-fees__axis" aria-hidden="true">
        {weeks.map((week, i) => (
          <span key={week.start.toISOString()} className={i % 2 === weeks.length % 2 ? 'is-minor' : ''}>
            {week.current ? 'Now' : weekLabel(week.start)}
          </span>
        ))}
      </div>
    </section>
  );
}
