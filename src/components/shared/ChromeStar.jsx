import React from 'react';

// One of the three chrome Stelli stars, cut from the brand art, with its own
// slow motion: a small float, a slight 3D tilt, and a band of light that
// sweeps across the metal now and then. Purely decorative.
export const CHROME_STARS = {
  large: '/stars/chrome-star-large.webp',
  medium: '/stars/chrome-star-medium.webp',
  small: '/stars/chrome-star-small.webp',
};

export default function ChromeStar({
  variant = 'medium',
  src: srcOverride = undefined,
  size = 32,
  delay = 0,
  className = '',
  style = undefined,
}) {
  const src = srcOverride || CHROME_STARS[variant] || CHROME_STARS.medium;
  return (
    <span
      aria-hidden
      className={`chrome-star ${className}`}
      style={{ '--star-size': `${size}px`, '--star-delay': `${delay}s`, ...style }}
    >
      <span className="chrome-star__body">
        <img src={src} alt="" draggable={false} className="chrome-star__img" />
        <span className="chrome-star__glint" style={{ WebkitMaskImage: `url(${src})`, maskImage: `url(${src})` }} />
      </span>
    </span>
  );
}
