import React from 'react';
import { BadgeCheck, Camera, Clock, FileText, Image, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';

// Every line here is a default from the Terms (sections 2, 7, 8 and 10).
const PERKS = [
  { icon: BadgeCheck, title: 'A vetted creator', body: 'Every profile is reviewed by the founders before it goes live.' },
  { icon: Lock, title: 'A private quote', body: 'Your creator quotes your shoot in your thread. Free to ask.' },
  { icon: FileText, title: 'A booking contract', body: 'Date, deliverables and deadlines, accepted by both of you.' },
  { icon: ShieldCheck, title: 'Payment held', body: 'Stelli holds your payment until your edited photos are delivered.' },
  { icon: Camera, title: 'Previews in 3 business days', body: 'A first look at the shoot, soon after.' },
  { icon: Clock, title: 'Final edits within 7 days', body: 'Edited photos land in your Stelli album.' },
  { icon: RefreshCw, title: 'One round of revisions', body: 'Ask for reasonable changes to the edits.' },
  { icon: Image, title: 'The photos are yours', body: 'Once paid and delivered, the delivered photos are yours to keep and use.' },
];

/** What comes with every booking, whatever the price. */
export default function Included() {
  return (
    <section className="pr-section" aria-labelledby="pr-inc-title">
      <div className="fc-wrap">
        <div className="fc-shead">
          <Reveal className=""><h2 id="pr-inc-title" className="fc-h2"><span>What every booking includes.</span><span className="fc-quiet">At any price.</span></h2></Reveal>
          <Reveal className="" delay={0.08}><p className="fc-body">Delivery times are the defaults unless your booking contract says otherwise.</p></Reveal>
        </div>
        <ul className="pr-included">
          {PERKS.map(({ icon: Icon, title, body }, i) => (
            <li key={title}>
              <Reveal delay={(i % 4) * 0.06} className="pr-perk">
                <Icon aria-hidden="true" />
                <b>{title}</b>
                <span>{body}</span>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
