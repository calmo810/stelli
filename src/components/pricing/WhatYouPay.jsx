import React, { useState } from 'react';
import Reveal from '@/components/shared/Reveal';
import { clientTotal, serviceFee } from '@/lib/threadPricing';
import { FEE_PERCENT, money } from '@/components/forCreators/constants';

const MIN = 25;
const MAX = 500;

/** The checkout math, out in the open: creator's price, the service fee, the total. Same math as checkout. */
export default function WhatYouPay({ start }) {
  const [picked, setPicked] = useState(null);
  const price = picked ?? start ?? 100;
  const pct = ((price - MIN) / (MAX - MIN)) * 100;
  const tiles = [
    { label: "Creator's price", value: price, note: 'What your creator quotes' },
    { label: `Service fee (${FEE_PERCENT})`, value: serviceFee(price), note: 'Shown before you pay' },
    { label: 'You pay', value: clientTotal(price), note: 'Held until your photos land', you: true },
  ];

  return (
    <section id="pr-pay" className="pr-section" aria-labelledby="pr-pay-title">
      <div className="fc-wrap">
        <div className="fc-shead">
          <Reveal className=""><h2 id="pr-pay-title" className="fc-h2"><span>One price, one fee.</span><span className="fc-quiet">No surprises at checkout.</span></h2></Reveal>
          <Reveal className="" delay={0.08}><p className="fc-body">You pay your creator's price plus a {FEE_PERCENT} Stelli service fee, including on any add-ons. Tips are optional and carry no fee.</p></Reveal>
        </div>
        <Reveal className="fc-calc">
          <div>
            <label htmlFor="pr-price">Drag to try a price</label>
            <p className="fc-calc__price" aria-live="polite">{money(price)}</p>
            <input
              id="pr-price"
              className="fc-range"
              type="range"
              min={MIN}
              max={MAX}
              step={5}
              value={price}
              onChange={(e) => setPicked(Number(e.target.value))}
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
          <p className="fc-calc__note">Nothing is charged until you accept a quote. Before taxes, if any.</p>
        </Reveal>
      </div>
    </section>
  );
}
