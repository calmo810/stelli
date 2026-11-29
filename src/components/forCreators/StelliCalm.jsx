import React from 'react';
import { BadgeCheck, Check, Link as LinkIcon, MessageCircle, ShieldCheck } from 'lucide-react';
import { EXAMPLE, money } from './constants';

const LEFT = [
  { icon: LinkIcon, label: 'One link in your bio' },
  { icon: BadgeCheck, label: 'Vetted by the founders' },
];
const RIGHT = [
  { icon: MessageCircle, label: 'Private quotes' },
  { icon: ShieldCheck, label: 'Paid before the shoot' },
];
const ROWS = [
  ['Format', 'The Candid'],
  ['When', 'Saturday · 2:00 pm'],
  ['Where', 'Under the Oaks'],
  ['Deliverables', '30 edited photos'],
];

const Chip = ({ icon: Icon, label }) => (
  <span className="fc-calm__chip"><span><Icon /></span>{label}</span>
);

/** The "after": the same booking, confirmed on Stelli. */
export default function StelliCalm() {
  return (
    <div className="fc-calm" aria-hidden="true">
      <div className="fc-calm__col fc-calm__col--left">{LEFT.map((c) => <Chip key={c.label} {...c} />)}</div>
      <div className="fc-calm__card">
        <div className="fc-calm__head">
          <span className="fc-calm__av" />
          <div><b>your_handle</b><small>getstelli.com/creators/you</small></div>
          <span className="fc-badge"><Check />Confirmed</span>
        </div>
        <dl>{ROWS.map(([k, v]) => <React.Fragment key={k}><dt>{k}</dt><dd>{v}</dd></React.Fragment>)}</dl>
        <div className="fc-calm__money">
          <div><small>Your price</small><b>{money(EXAMPLE.price)}</b></div>
          <div className="is-you"><small>You receive</small><b>{money(EXAMPLE.payout)}</b></div>
        </div>
        <ul className="fc-calm__foot">
          <li><Check />Paid · held by Stelli</li>
          <li><Check />Contract signed</li>
        </ul>
      </div>
      <div className="fc-calm__col fc-calm__col--right">{RIGHT.map((c) => <Chip key={c.label} {...c} />)}</div>
    </div>
  );
}
