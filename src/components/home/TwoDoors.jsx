import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const DOORS = [
  {
    to: '/creators',
    tone: 'lime',
    word: 'need',
    cta: 'Find a creator',
    line: 'Pick someone. Get a private quote.',
  },
  {
    to: '/register?role=creator',
    tone: 'cyan',
    word: 'take',
    cta: 'Apply to join',
    line: 'Get booked. Get paid on delivery.',
  },
];

/** Two doors: one for people who need photos, one for people who take them. */
export default function TwoDoors() {
  return (
    <section className="home-sec" aria-label="Which one are you?">
      <div className="doors">
        {DOORS.map((door) => (
          <Link
            key={door.to}
            to={door.to}
            className={`group door door--${door.tone}`}
            onPointerMove={(event) => {
              const rect = event.currentTarget.getBoundingClientRect();
              event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`);
              event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`);
            }}
          >
            <span aria-hidden className="sheen" />
            <p className="door__word">
              I <em>{door.word}</em> photos.
            </p>
            <div className="door__foot">
              <p className="door__line">
                <b>{door.cta}</b>
                {door.line}
              </p>
              <span aria-hidden className="door__go">
                <ArrowRight />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
