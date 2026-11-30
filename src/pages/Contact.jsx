import React from 'react';
import PageShell from '@/components/shared/PageShell';
import { PageHeader, Card, Btn } from '@/components/system';

const EMAIL = 'getstelli@gmail.com';
const LINK = 'text-[19px] font-semibold text-fg underline decoration-line-2 underline-offset-4 transition-colors hover:text-accent2';

/** How to reach Stelli: email, Instagram, and the FAQ. */
export default function Contact() {
  return (
    <PageShell width="narrow">
      <PageHeader
        kicker="Contact"
        title="Talk to us."
        lede="Questions about a booking, a payout, or joining the collective? Every message reaches a real person on the Stelli team."
      />

      <div className="mt-8 grid gap-4">
        <Card tone="soft">
          <p className="st-kicker mb-2">Email</p>
          <a href={`mailto:${EMAIL}`} className={LINK}>
            {EMAIL}
          </a>
          <p className="mt-3 text-[14.5px] leading-[1.65] text-fg-3">
            Best for bookings, payments, account questions and anything that needs a written answer.
          </p>
        </Card>

        <Card tone="soft">
          <p className="st-kicker mb-2">Instagram</p>
          <a href="https://instagram.com/getstelli" target="_blank" rel="noreferrer" className={LINK}>
            @getstelli
          </a>
          <p className="mt-3 text-[14.5px] leading-[1.65] text-fg-3">
            New work, new creators, and behind the scenes around Elon.
          </p>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Btn href={`mailto:${EMAIL}`} variant="lime" arrow="end">
          Email Stelli
        </Btn>
        <Btn to="/faq" variant="outline">
          Read the FAQ
        </Btn>
      </div>
    </PageShell>
  );
}