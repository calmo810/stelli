import React from 'react';
import { BadgeCheck, Camera, MessageCircle, Wallet } from 'lucide-react';
import Reveal from '@/components/shared/Reveal';

const STEPS = [
  { icon: BadgeCheck, title: 'Apply', body: 'Send your portfolio. The founders review every application before anyone joins the collective.' },
  { icon: Camera, title: 'Build your page', body: 'Add your name, one-liner, photo, portfolio, kit, where you shoot and your rates. Then put the link in your bio.' },
  { icon: MessageCircle, title: 'Quote and confirm', body: 'Requests land in your Stelli inbox. Send a private quote; the booking is confirmed once you accept and the client pays.' },
  { icon: Wallet, title: 'Shoot, deliver, get paid', body: 'Upload previews within 3 business days and edits within 7. Your payout is released after delivery.' },
];

/** From application to first payout, in four cards. */
export default function HowItWorks() {
  return (
    <section id="fc-how" className="fc-how" aria-labelledby="fc-how-title">
      <div className="fc-wrap">
        <div className="fc-shead">
          <Reveal className=""><h2 id="fc-how-title" className="fc-h2"><span>From application</span><span className="fc-quiet">to first payout.</span></h2></Reveal>
          <Reveal className="" delay={0.08}><p className="fc-body">Four steps, and the paperwork handles itself. You'll connect a Stripe account to receive payouts.</p></Reveal>
        </div>
        <ol className="fc-steps">
          {STEPS.map(({ icon: Icon, title, body }, i) => (
            <li key={title}>
              <Reveal delay={i * 0.08} className="fc-stepcard">
                <span className="fc-stepcard__n">{String(i + 1).padStart(2, '0')}</span>
                <span className="fc-stepcard__art" aria-hidden="true"><Icon /></span>
                <h3>{title}</h3>
                <p>{body}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
