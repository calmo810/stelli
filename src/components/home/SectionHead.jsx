import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import ChromeStar from '@/components/shared/ChromeStar';

/** One heading for every home page section: a line, a lime sticker, and the way onward. */
export default function SectionHead({ id, title, sticker, star = '', to = '', more = '' }) {
  return (
    <header className="home-head">
      <h2 id={id} className="home-title">
        {title}{' '}
        <span className="home-sticker">
          {sticker}
          {star && <ChromeStar variant={star} delay={0.8} style={{ width: undefined }} />}
        </span>
      </h2>
      {to && (
        <Link to={to} className="home-more">
          {more} <ArrowRight aria-hidden="true" />
        </Link>
      )}
    </header>
  );
}
