import React from 'react';

// Booking a shoot over DMs, as most creators know it. `wide` items drop out on small screens.
const MESS = [
  { t: 'heyyy how much for pics', x: 4, y: 16, r: -4 },
  { t: 'like grad pics', x: 11, y: 31, r: 3 },
  { t: 'u free sat?? or sun. or next week idk', x: 27, y: 12, r: 2, wide: true },
  { t: 'I sent my rates above!', x: 36, y: 33, r: -2, kind: 'me' },
  { t: 'Seen 3d ago', x: 46, y: 44, kind: 'seen' },
  { t: 'my mom says $40 is a lot lol', x: 5, y: 52, r: -3 },
  { t: 'Payment request · $40', sub: 'Declined', x: 22, y: 68, r: 4, kind: 'pay' },
  { t: 'can u send the raws too', x: 49, y: 60, r: -5, wide: true },
  { t: 'This message was unsent', x: 58, y: 23, r: 3, kind: 'unsent' },
  { t: '47 unread', x: 74, y: 78, kind: 'badge' },
  { t: 'Missed call', x: 82, y: 42, r: -3, kind: 'missed' },
  { t: 'omg wait my friends want in too', x: 66, y: 9, r: 2 },
  { t: 'how much for 6 ppl', x: 64, y: 54, r: -2, wide: true },
  { t: 'r u still doing it sat??', x: 38, y: 82, r: 3 },
  { t: '?', x: 90, y: 22, r: -6 },
  { t: '', x: 86, y: 64, kind: 'typing' },
];

/** The "before": a booking lost somewhere in a DM inbox. */
export default function DmChaos() {
  return (
    <div className="fc-mess" aria-hidden="true">
      {MESS.map(({ t, sub, x, y, r = 0, kind = 'in', wide }, i) => (
        <div
          key={`${kind}-${i}`}
          className={`fc-mess__item fc-mess__item--${kind} ${wide ? 'fc-mess__item--wide' : ''}`}
          style={/** @type {React.CSSProperties} */ ({ '--x': `${x}%`, '--y': `${y}%`, '--r': `${r}deg` })}
        >
          {kind === 'typing' ? <span className="fc-mess__typing"><i /><i /><i /></span> : t}
          {sub && <small>{sub}</small>}
        </div>
      ))}
    </div>
  );
}
