import React, { useState } from 'react';
import Reveal from '@/components/shared/Reveal';
import { clientTotal, creatorPayout } from '@/lib/threadPricing';
import { FEE_PERCENT, money } from './constants';

const MIN = 50;
const MAX = 1000;

/** Drag a price, see the all-in price the client sees and what lands with you. Same math as checkout. */
export default function FeeCalculator() {
  const [price, setPrice] = useState(250);
  const pct = ((price - MIN) / (MAX - MIN)) * 100;
  const tiles = [
    { label: 'Client sees', value: clientTotal(price), note: `All-in, with their ${FEE_PERCENT} service fee inside` },
    { label: 'Stelli fee', value: Math.round((price - creatorPayout(price)) * 100) / 100, note: `${FEE_PERCENT} of your price` },
    { label: 'You receive', value: creatorPayout(price), note: 'Released after you deliver', you: true },
  ];

  return (
    <Reveal className="fc-calc">
      <div>
        <label htmlFor="fc-price">Your price for a shoot</label>
        <p className="fc-calc__price" aria-live="polite">{money(price)}</p>
        <input
          id="fc-price"
          className="fc-range"
          type="range"
          min={MIN}
          max={MAX}
          step={10}
          value={price}
          onChange={(e) => setPrice(Number(e.target.value))}
          style={/** @type {React.CSSProperties} */ ({ '--pct': `${pct}%` })}
        />
        <div className="fc-calc__scale"><span>{money(MIN)}</span><span>{money(MAX)}</span></div>
      </div>
      <div className="fc-tiles">
        {tiles.map((tile) => (
          <div key={tile.label} className={`fc-tile ${tile.you ? 'fc-tile--you' : ''}`}>
            <small>{tile.label}</small><b>{money(tile.value)}</b><p>{tile.note}</p>
          </div>
        ))}
      </div>
      <p className="fc-calc__note">Before taxes and tips. Rates are locked in when a booking is confirmed.</p>
    </Reveal>
  );
}
