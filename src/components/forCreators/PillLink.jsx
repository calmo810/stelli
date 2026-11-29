import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

/** The For Creators pill: ink, lime, ghost or line, with an optional arrow disc at the end. */
export default function PillLink({ to, tone = 'ink', size = '', arrow = false, className = '', children }) {
  const classes = [
    'fc-pill',
    `fc-pill--${tone}`,
    size && `fc-pill--${size}`,
    arrow && 'fc-pill--arrow',
    className,
  ].filter(Boolean).join(' ');

  return (
    <Link to={to} className={classes}>
      {children}
      {arrow && (
        <span className="fc-pill__ico" aria-hidden="true">
          <ArrowRight />
        </span>
      )}
    </Link>
  );
}
