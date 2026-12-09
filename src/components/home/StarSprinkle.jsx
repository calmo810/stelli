import React from 'react';
import ChromeStar from '@/components/shared/ChromeStar';

// The three chrome Stelli stars, one each, sprinkled down the home page. Kept
// to the edges and never in the way of a click.
const STARS = [
  { variant: 'large', top: '16%', left: '7%', size: 44, delay: 0 },
  { variant: 'medium', top: '30%', left: '88%', size: 34, delay: 1.4 },
  { variant: 'small', top: '66%', left: '5%', size: 28, delay: 0.7 },
];

export default function StarSprinkle() {
  return (
    <div aria-hidden className="absolute inset-0 z-20 overflow-hidden pointer-events-none">
      {STARS.map((star) => (
        <span
          key={star.variant}
          className="star-sprinkle absolute"
          style={{ top: star.top, left: star.left, width: star.size, height: star.size }}
        >
          <ChromeStar variant={star.variant} size={star.size} delay={star.delay} />
        </span>
      ))}
    </div>
  );
}
