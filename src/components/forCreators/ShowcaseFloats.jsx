import React from 'react';
import { Calendar, FileText, Link as LinkIcon, MessageCircle, ShieldCheck } from 'lucide-react';
import { profileUrlPrefix } from '@/lib/creatorProfile';
import { EXAMPLE, money } from './constants';

const FLOATS = [
  { cls: 'fc-f2', tint: 'fc-t-lime', icon: Calendar, title: 'New request', sub: 'The Content Day · Saturday' },
  { cls: 'fc-f3', tint: 'fc-t-sky', icon: MessageCircle, title: 'Quote accepted', sub: `${money(EXAMPLE.price)} · 30 edited photos` },
  { cls: 'fc-f4', tint: 'fc-t-lilac', icon: FileText, title: 'Contract signed', sub: 'By both of you, on Stelli' },
  { cls: 'fc-f5', tint: 'fc-t-butter', icon: ShieldCheck, title: `${money(EXAMPLE.payout)} held for you`, sub: 'Released after you deliver' },
];

/** The booking, told in glass cards floating around the phone. */
export default function ShowcaseFloats() {
  return (
    <>
      <div className="fc-float fc-float--bio fc-f1">
        <div className="fc-bio__head">
          <span className="fc-bio__av"><i /></span>
          <div><b>your_handle</b><small>Photographer · Elon, NC</small></div>
        </div>
        <div className="fc-bio__link"><LinkIcon />{profileUrlPrefix()}you</div>
      </div>
      {FLOATS.map(({ cls, tint, icon: Icon, title, sub }) => (
        <div key={cls} className={`fc-float ${cls}`}>
          <span className={`fc-float__ico ${tint}`}><Icon /></span>
          <div><b>{title}</b><small>{sub}</small></div>
        </div>
      ))}
    </>
  );
}
